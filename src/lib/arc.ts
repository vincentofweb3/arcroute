import { ARC_TESTNET } from "./chains";
import type { ArcNetworkResponse } from "./types";
import {
  isRecord,
  requestJson,
  UpstreamError,
  UPSTREAM_TIMEOUT_MS,
  type FetchLike,
} from "./upstream";
import { isValidHexQuantity } from "./validation";

export type ArcFetchOptions = {
  fetchImpl?: FetchLike;
  timeoutMs?: number;
  now?: () => Date;
  rpcUrl?: string;
  /** Override for tests; defaults to a real timer. */
  sleepImpl?: (ms: number) => Promise<void>;
  /** Total attempts for transient RPC failures; defaults to 6. */
  maxAttempts?: number;
  /** Per-attempt RPC timeout so a hung socket can be retried; defaults to 2.5 s. */
  attemptTimeoutMs?: number;
};

const MAX_ATTEMPTS = 6;
const ATTEMPT_TIMEOUT_MS = 2_500;
const RETRY_DELAY_MS = 100;

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function timeoutError(): UpstreamError {
  return new UpstreamError(
    "arc",
    "timeout",
    `arc request timed out after ${UPSTREAM_TIMEOUT_MS} ms.`,
  );
}

async function rpcCall(
  rpcUrl: string,
  method: string,
  id: number,
  options: ArcFetchOptions,
  timeoutMs: number,
): Promise<string> {
  const { status, body } = await requestJson(
    rpcUrl,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id,
        method,
        params: [],
      }),
    },
    {
      service: "arc",
      fetchImpl: options.fetchImpl,
      timeoutMs,
    },
  );

  if (status < 200 || status >= 300) {
    throw new UpstreamError(
      "arc",
      "http",
      `Arc RPC returned HTTP ${status}.`,
      status,
    );
  }

  if (!isRecord(body)) {
    throw new UpstreamError(
      "arc",
      "invalid_response",
      "Arc RPC returned an unreadable response.",
    );
  }

  if (isRecord(body.error)) {
    throw new UpstreamError(
      "arc",
      "http",
      "Arc RPC returned a JSON-RPC error.",
    );
  }

  if (!isValidHexQuantity(body.result)) {
    throw new UpstreamError(
      "arc",
      "invalid_response",
      `Arc RPC returned an invalid ${method} result.`,
    );
  }

  return body.result;
}

/**
 * One reading: eth_chainId then eth_blockNumber, sequential on purpose.
 *
 * The public Arc Testnet RPC intermittently drops one of two concurrent
 * requests on a fresh connection. Two short sequential calls on the same
 * keep-alive connection succeed reliably once the socket is warm.
 */
async function readArcSnapshot(
  rpcUrl: string,
  options: ArcFetchOptions,
  now: () => Date,
  deadline: number,
  attemptTimeoutMs: number,
): Promise<ArcNetworkResponse> {
  const budgetForCall = () => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      throw timeoutError();
    }
    return Math.max(
      1,
      Math.min(
        options.timeoutMs ?? UPSTREAM_TIMEOUT_MS,
        attemptTimeoutMs,
        remaining,
      ),
    );
  };

  const chainIdHex = await rpcCall(
    rpcUrl,
    "eth_chainId",
    1,
    options,
    budgetForCall(),
  );
  const blockNumberHex = await rpcCall(
    rpcUrl,
    "eth_blockNumber",
    2,
    options,
    budgetForCall(),
  );

  let chainIdBig: bigint;
  let blockNumberBig: bigint;
  try {
    chainIdBig = BigInt(chainIdHex);
    blockNumberBig = BigInt(blockNumberHex);
  } catch {
    throw new UpstreamError(
      "arc",
      "invalid_response",
      "Arc RPC returned a non-numeric quantity.",
    );
  }

  if (chainIdBig !== BigInt(ARC_TESTNET.chainId)) {
    throw new UpstreamError(
      "arc",
      "invalid_response",
      `Arc RPC reported chain ID ${chainIdBig.toString()} instead of ${ARC_TESTNET.chainId}.`,
    );
  }

  if (blockNumberBig < 0n) {
    throw new UpstreamError(
      "arc",
      "invalid_response",
      "Arc RPC returned a negative block number.",
    );
  }

  return {
    network: ARC_TESTNET.name,
    chainId: Number(chainIdBig),
    chainIdHex,
    blockNumber: blockNumberBig.toString(),
    blockNumberHex,
    fetchedAt: now().toISOString(),
    rpcUrl,
  };
}

/**
 * Reads eth_chainId and eth_blockNumber from the official Arc Testnet RPC
 * server-side. Refuses to return a snapshot if the RPC reports any chain other
 * than Arc Testnet (5042002).
 *
 * The public RPC is Cloudflare-fronted and intermittently fails fast (~0.5 s)
 * on a new connection, so transient network, HTTP, and per-attempt timeout
 * failures are retried up to 6 times inside one overall timeout budget. Each
 * attempt is capped at 2.5 s so a silently dropped socket can be retried
 * instead of consuming the whole budget. Invalid responses and chain
 * mismatches are never retried.
 */
export async function fetchArcNetwork(
  options: ArcFetchOptions = {},
): Promise<ArcNetworkResponse> {
  const rpcUrl = options.rpcUrl ?? ARC_TESTNET.rpcUrl;
  const now = options.now ?? (() => new Date());
  const sleep = options.sleepImpl ?? defaultSleep;
  const maxAttempts = Math.max(1, options.maxAttempts ?? MAX_ATTEMPTS);
  const timeoutMs = options.timeoutMs ?? UPSTREAM_TIMEOUT_MS;
  const attemptTimeoutMs = Math.max(
    1,
    Math.min(options.attemptTimeoutMs ?? ATTEMPT_TIMEOUT_MS, timeoutMs),
  );
  const deadline = Date.now() + timeoutMs;

  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await readArcSnapshot(
        rpcUrl,
        options,
        now,
        deadline,
        attemptTimeoutMs,
      );
    } catch (error) {
      lastError = error;
      const retryable =
        error instanceof UpstreamError &&
        (error.kind === "network" ||
          error.kind === "http" ||
          error.kind === "timeout");
      if (!retryable || attempt === maxAttempts) {
        throw error;
      }
      const wait = Math.min(
        RETRY_DELAY_MS * attempt,
        Math.max(0, deadline - Date.now()),
      );
      if (wait <= 0) {
        throw error;
      }
      await sleep(wait);
    }
  }

  throw lastError ?? timeoutError();
}
