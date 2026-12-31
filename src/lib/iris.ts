import { TRACKED_SOURCE_DOMAINS } from "./chains";
import type {
  AttestationStatus,
  FeesResponse,
  MessageHashResult,
  TxResult,
} from "./types";
import {
  isRecord,
  requestJson,
  UpstreamError,
  UPSTREAM_TIMEOUT_MS,
  type FetchLike,
} from "./upstream";
import {
  isValidHash,
  isValidTransactionHash,
} from "./validation";

export const IRIS_SANDBOX_BASE = "https://iris-api-sandbox.circle.com";

type CallOptions = {
  fetchImpl?: FetchLike;
  timeoutMs?: number;
  now?: () => Date;
};

export function isIrisNotFound(status: number, body: unknown): boolean {
  if (status !== 404) {
    return false;
  }
  if (isRecord(body) && typeof body.error === "string") {
    return /not found/i.test(body.error);
  }
  return true;
}

function parseHexPreview(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    !/^0x[0-9a-fA-F]+$/.test(value) ||
    value.length <= 2
  ) {
    return null;
  }
  if (value.length <= 20) {
    return value;
  }
  return `${value.slice(0, 10)}…${value.slice(-6)}`;
}

function isSignedAttestation(value: unknown): boolean {
  return (
    typeof value === "string" &&
    /^0x[0-9a-fA-F]+$/.test(value) &&
    value.length > 2
  );
}

function normalizeStatus(raw: string): AttestationStatus {
  return raw.toLowerCase() === "complete" ? "complete" : "pending";
}

function toUnsignedDecimalString(value: unknown): string | null {
  if (typeof value === "string" && /^\d+$/.test(value)) {
    return value;
  }
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) {
    return value.toString();
  }
  return null;
}

function toDomain(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) {
    return value;
  }
  if (typeof value === "string" && /^\d+$/.test(value)) {
    const parsed = Number.parseInt(value, 10);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

function addressOrNull(value: unknown): string | null {
  return typeof value === "string" && /^0x[0-9a-fA-F]{40}$/.test(value)
    ? value
    : null;
}

/**
 * GET /v2/burn/USDC/fees/{sourceDomain}/{destDomain}
 * Returns the Fast (threshold 1000) and Standard (threshold 2000) minimum fees
 * in basis points, as published by Circle's Iris sandbox.
 */
export async function fetchCctpFees(
  sourceDomain: number,
  destDomain: number,
  options: CallOptions = {},
): Promise<FeesResponse> {
  if (
    !Number.isInteger(sourceDomain) ||
    !Number.isInteger(destDomain) ||
    sourceDomain < 0 ||
    destDomain < 0
  ) {
    throw new TypeError("Domain IDs must be non-negative integers.");
  }

  const url = `${IRIS_SANDBOX_BASE}/v2/burn/USDC/fees/${sourceDomain}/${destDomain}`;
  const { status, body } = await requestJson(
    url,
    { method: "GET", headers: { Accept: "application/json" } },
    {
      service: "iris",
      fetchImpl: options.fetchImpl,
      timeoutMs: options.timeoutMs ?? UPSTREAM_TIMEOUT_MS,
    },
  );

  if (status !== 200) {
    throw new UpstreamError(
      "iris",
      "http",
      `Iris fee API returned HTTP ${status}.`,
      status,
    );
  }

  if (!Array.isArray(body)) {
    throw new UpstreamError(
      "iris",
      "invalid_response",
      "Iris fee API returned an unexpected payload.",
    );
  }

  const parseTier = (threshold: 1000 | 2000) => {
    const entry = body.find(
      (item): item is Record<string, unknown> =>
        isRecord(item) && item.finalityThreshold === threshold,
    );
    const rate = entry?.minimumFee;
    if (typeof rate !== "number" || !Number.isFinite(rate) || rate < 0) {
      throw new UpstreamError(
        "iris",
        "invalid_response",
        `Iris fee API omitted the ${threshold} threshold rate.`,
      );
    }
    return { finalityThreshold: threshold, minimumFeeBps: rate };
  };

  const fast = parseTier(1000);
  const standard = parseTier(2000);
  const now = options.now ?? (() => new Date());

  return {
    sourceDomain,
    destinationDomain: destDomain,
    fast,
    standard,
    fetchedAt: now().toISOString(),
    sourceUrl: url,
  };
}

/**
 * Looks up a message hash through the documented legacy attestation endpoint:
 * GET /v1/attestations/{messageHash}. V2's messages endpoint cannot accept a
 * bare message hash (it requires a source domain plus tx hash or nonce).
 * Returns null on a documented 404.
 */
export async function lookupAttestationByMessageHash(
  messageHash: string,
  options: CallOptions = {},
): Promise<MessageHashResult | null> {
  if (!isValidHash(messageHash)) {
    throw new TypeError("messageHash must be a 0x-prefixed 32-byte hex hash.");
  }

  const url = `${IRIS_SANDBOX_BASE}/v1/attestations/${messageHash}`;
  const { status, body } = await requestJson(
    url,
    { method: "GET", headers: { Accept: "application/json" } },
    {
      service: "iris",
      fetchImpl: options.fetchImpl,
      timeoutMs: options.timeoutMs ?? UPSTREAM_TIMEOUT_MS,
    },
  );

  if (status === 404) {
    return null;
  }
  if (status !== 200) {
    throw new UpstreamError(
      "iris",
      "http",
      `Iris attestation API returned HTTP ${status}.`,
      status,
    );
  }
  if (!isRecord(body) || typeof body.status !== "string") {
    throw new UpstreamError(
      "iris",
      "invalid_response",
      "Iris attestation API returned an unexpected payload.",
    );
  }

  const now = options.now ?? (() => new Date());

  return {
    kind: "message",
    messageHash: messageHash.toLowerCase(),
    status: normalizeStatus(body.status),
    rawStatus: body.status,
    attestationAvailable: isSignedAttestation(body.attestation),
    attestationPreview: parseHexPreview(body.attestation),
    fetchedAt: now().toISOString(),
    sourceUrl: url,
  };
}

function normalizeTxMessage(
  queriedDomain: number,
  lookupHash: string,
  body: Record<string, unknown>,
  sourceUrl: string,
  fetchedAt: string,
): TxResult {
  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new UpstreamError(
      "iris",
      "invalid_response",
      "Iris messages API returned no message records.",
    );
  }

  const records = messages.filter(isRecord);
  if (records.length === 0) {
    throw new UpstreamError(
      "iris",
      "invalid_response",
      "Iris messages API returned malformed message records.",
    );
  }

  // Prefer the record routed to Arc (domain 26) if a burn emitted more than one.
  const chosen =
    records.find((record) => {
      const decoded = isRecord(record.decodedMessage)
        ? record.decodedMessage
        : null;
      return decoded !== null && toDomain(decoded.destinationDomain) === 26;
    }) ?? records[0];

  if (typeof chosen.status !== "string" || chosen.status === "") {
    throw new UpstreamError(
      "iris",
      "invalid_response",
      "Iris message record is missing its status.",
    );
  }

  const decoded = isRecord(chosen.decodedMessage) ? chosen.decodedMessage : {};
  const decodedBody = isRecord(decoded.decodedMessageBody)
    ? decoded.decodedMessageBody
    : {};

  const sourceDomain = toDomain(decoded.sourceDomain) ?? queriedDomain;
  const destinationDomain = toDomain(decoded.destinationDomain);

  const sourceTxHash = isValidTransactionHash(body.sourceTxHash)
    ? body.sourceTxHash
    : lookupHash;

  return {
    kind: "tx",
    sourceTxHash: sourceTxHash.toLowerCase(),
    sourceDomain,
    destinationDomain,
    status: normalizeStatus(chosen.status),
    rawStatus: chosen.status,
    cctpVersion:
      typeof chosen.cctpVersion === "number" &&
      Number.isInteger(chosen.cctpVersion)
        ? chosen.cctpVersion
        : null,
    messageCount: messages.length,
    amountMicro: toUnsignedDecimalString(decodedBody.amount),
    maxFeeMicro: toUnsignedDecimalString(decodedBody.maxFee),
    feeExecutedMicro: toUnsignedDecimalString(decodedBody.feeExecuted),
    mintRecipient: addressOrNull(decodedBody.mintRecipient),
    burnToken: addressOrNull(decodedBody.burnToken),
    attestationAvailable: isSignedAttestation(chosen.attestation),
    attestationPreview: parseHexPreview(chosen.attestation),
    destinationMintTxHash: isValidTransactionHash(chosen.destinationMintTxHash)
      ? chosen.destinationMintTxHash.toLowerCase()
      : null,
    forwardState:
      typeof chosen.forwardState === "string" ? chosen.forwardState : null,
    delayReason:
      typeof chosen.delayReason === "string" ? chosen.delayReason : null,
    fetchedAt,
    sourceUrl,
  };
}

/**
 * Looks up a source transaction hash via V2:
 * GET /v2/messages/{sourceDomainId}?transactionHash=…
 * Tries the four supported testnet source domains in parallel. Returns null
 * only when every domain gives a documented not-found (404 or empty list).
 * If no domain has the message and any domain errored, throws instead of
 * claiming it was not found.
 */
export async function lookupAttestationByTxHash(
  txHash: string,
  options: CallOptions = {},
): Promise<TxResult | null> {
  if (!isValidHash(txHash)) {
    throw new TypeError("txHash must be a 0x-prefixed 32-byte hex hash.");
  }

  const now = options.now ?? (() => new Date());
  const timeoutMs = options.timeoutMs ?? UPSTREAM_TIMEOUT_MS;

  const attempts = await Promise.allSettled(
    TRACKED_SOURCE_DOMAINS.map(async (domain): Promise<TxResult | null> => {
      const url = `${IRIS_SANDBOX_BASE}/v2/messages/${domain}?transactionHash=${txHash}`;
      const { status, body } = await requestJson(
        url,
        { method: "GET", headers: { Accept: "application/json" } },
        { service: "iris", fetchImpl: options.fetchImpl, timeoutMs },
      );

      if (status === 404) {
        return null;
      }
      if (status !== 200) {
        throw new UpstreamError(
          "iris",
          "http",
          `Iris messages API returned HTTP ${status} for source domain ${domain}.`,
          status,
        );
      }
      if (!isRecord(body) || !Array.isArray(body.messages)) {
        throw new UpstreamError(
          "iris",
          "invalid_response",
          `Iris messages API returned an unexpected payload for source domain ${domain}.`,
        );
      }
      if (body.messages.length === 0) {
        return null;
      }

      return normalizeTxMessage(domain, txHash, body, url, now().toISOString());
    }),
  );

  for (const attempt of attempts) {
    if (attempt.status === "fulfilled" && attempt.value !== null) {
      return attempt.value;
    }
  }

  const failure = attempts.find(
    (attempt): attempt is PromiseRejectedResult =>
      attempt.status === "rejected",
  );
  if (failure) {
    if (failure.reason instanceof UpstreamError) {
      throw failure.reason;
    }
    throw new UpstreamError(
      "iris",
      "network",
      "Iris messages lookup could not be completed.",
    );
  }

  return null;
}
