import { describe, expect, it } from "vitest";
import {
  fetchCctpFees,
  lookupAttestationByMessageHash,
  lookupAttestationByTxHash,
} from "@/lib/iris";
import { UpstreamError, type FetchLike } from "@/lib/upstream";

const HASH = `0x${"ab".repeat(32)}`;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function timeoutError(): Error {
  const error = new Error("The operation timed out.");
  error.name = "TimeoutError";
  return error;
}

describe("fetchCctpFees", () => {
  it("parses live-shaped Fast and Standard bps rates", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fetchImpl: FetchLike = async (input, init) => {
      calls.push({ url: String(input), init });
      return jsonResponse([
        { finalityThreshold: 1000, minimumFee: 0.325 },
        { finalityThreshold: 2000, minimumFee: 0 },
      ]);
    };

    const result = await fetchCctpFees(6, 26, {
      fetchImpl,
      now: () => new Date("2026-12-31T04:00:00.000Z"),
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(
      "https://iris-api-sandbox.circle.com/v2/burn/USDC/fees/6/26",
    );
    expect(calls[0].init?.cache).toBe("no-store");
    expect(result).toEqual({
      sourceDomain: 6,
      destinationDomain: 26,
      fast: { finalityThreshold: 1000, minimumFeeBps: 0.325 },
      standard: { finalityThreshold: 2000, minimumFeeBps: 0 },
      fetchedAt: "2026-12-31T04:00:00.000Z",
      sourceUrl:
        "https://iris-api-sandbox.circle.com/v2/burn/USDC/fees/6/26",
    });
  });

  it("throws an http UpstreamError on non-200 responses", async () => {
    const fetchImpl: FetchLike = async () => jsonResponse({ error: "boom" }, 500);
    await expect(fetchCctpFees(6, 26, { fetchImpl })).rejects.toMatchObject({
      name: "UpstreamError",
      service: "iris",
      kind: "http",
      status: 500,
    });
  });

  it("rejects malformed payloads instead of inventing a rate", async () => {
    const fetchImpl: FetchLike = async () =>
      jsonResponse([{ finalityThreshold: 2000, minimumFee: 0 }]);
    await expect(fetchCctpFees(6, 26, { fetchImpl })).rejects.toMatchObject({
      kind: "invalid_response",
    });

    const badRate: FetchLike = async () =>
      jsonResponse([
        { finalityThreshold: 1000, minimumFee: "0.325" },
        { finalityThreshold: 2000, minimumFee: 0 },
      ]);
    await expect(fetchCctpFees(6, 26, { fetchImpl: badRate })).rejects.toMatchObject({
      kind: "invalid_response",
    });
  });

  it("normalizes timeout and network failures", async () => {
    const timeout: FetchLike = async () => {
      throw timeoutError();
    };
    await expect(fetchCctpFees(6, 26, { fetchImpl: timeout })).rejects.toMatchObject({
      kind: "timeout",
    });

    const offline: FetchLike = async () => {
      throw new TypeError("fetch failed");
    };
    await expect(fetchCctpFees(6, 26, { fetchImpl: offline })).rejects.toMatchObject({
      kind: "network",
    });
  });

  it("rejects invalid domain ids before fetching", async () => {
    let called = false;
    const fetchImpl: FetchLike = async () => {
      called = true;
      return jsonResponse([]);
    };
    await expect(fetchCctpFees(-1, 26, { fetchImpl })).rejects.toBeInstanceOf(
      TypeError,
    );
    expect(called).toBe(false);
  });
});

describe("lookupAttestationByMessageHash", () => {
  it("returns a complete attestation with a preview, not the full signature", async () => {
    const signature = `0x${"cd".repeat(65)}`;
    const fetchImpl: FetchLike = async (input) => {
      expect(String(input)).toBe(
        `https://iris-api-sandbox.circle.com/v1/attestations/${HASH}`,
      );
      return jsonResponse({ status: "complete", attestation: signature });
    };
    const result = await lookupAttestationByMessageHash(HASH, {
      fetchImpl,
      now: () => new Date("2026-12-31T04:00:01.000Z"),
    });
    expect(result).toMatchObject({
      kind: "message",
      messageHash: HASH,
      status: "complete",
      rawStatus: "complete",
      attestationAvailable: true,
      fetchedAt: "2026-12-31T04:00:01.000Z",
    });
    expect(result?.attestationPreview).toBe(`0x${"cd".repeat(4)}…${"cd".repeat(3)}`);
    expect(result?.attestationPreview?.length).toBeLessThan(signature.length);
  });

  it("treats the live string PENDING and null alike as unsigned", async () => {
    const pendingString: FetchLike = async () =>
      jsonResponse({ status: "pending_confirmations", attestation: "PENDING" });
    const first = await lookupAttestationByMessageHash(HASH, {
      fetchImpl: pendingString,
    });
    expect(first).toMatchObject({
      status: "pending",
      rawStatus: "pending_confirmations",
      attestationAvailable: false,
      attestationPreview: null,
    });

    const pendingNull: FetchLike = async () =>
      jsonResponse({ status: "pending_confirmations", attestation: null });
    const second = await lookupAttestationByMessageHash(HASH, {
      fetchImpl: pendingNull,
    });
    expect(second?.attestationAvailable).toBe(false);
    expect(second?.attestationPreview).toBeNull();
  });

  it("returns null only for a documented 404", async () => {
    const notFound: FetchLike = async () =>
      jsonResponse({ error: "Message hash not found" }, 404);
    await expect(
      lookupAttestationByMessageHash(HASH, { fetchImpl: notFound }),
    ).resolves.toBeNull();

    const serverError: FetchLike = async () =>
      jsonResponse({ error: "upstream" }, 503);
    await expect(
      lookupAttestationByMessageHash(HASH, { fetchImpl: serverError }),
    ).rejects.toMatchObject({ kind: "http", status: 503 });
  });

  it("rejects malformed 200 payloads", async () => {
    const fetchImpl: FetchLike = async () => jsonResponse({ status: 3 });
    await expect(
      lookupAttestationByMessageHash(HASH, { fetchImpl }),
    ).rejects.toMatchObject({ kind: "invalid_response" });
  });
});

describe("lookupAttestationByTxHash", () => {
  const sampleV2 = {
    sourceTxHash: HASH,
    messages: [
      {
        message: "0x1234",
        attestation: `0x${"ef".repeat(65)}`,
        cctpVersion: 2,
        status: "complete",
        delayReason: null,
        forwardState: "COMPLETE",
        destinationMintTxHash: `0x${"12".repeat(32)}`,
        decodedMessage: {
          sourceDomain: "6",
          destinationDomain: "26",
          nonce: "0x1234",
          minFinalityThreshold: "1000",
          finalityThresholdExecuted: "1000",
          decodedMessageBody: {
            burnToken: "0x036cbd53842c5426634e7929541ec2318f3dcf7e",
            mintRecipient: "0x5f996329d367f43c61a49bf902eb283645fefcca",
            amount: "30000",
            maxFee: "1",
            feeExecuted: "1",
          },
        },
      },
    ],
  };

  it("checks the four supported domains and normalizes a complete transfer", async () => {
    const requested: string[] = [];
    const fetchImpl: FetchLike = async (input) => {
      const url = String(input);
      requested.push(url);
      if (url.includes("/v2/messages/6?")) {
        return jsonResponse(sampleV2);
      }
      return jsonResponse({ error: "Message not found for provided parameters" }, 404);
    };

    const result = await lookupAttestationByTxHash(HASH, {
      fetchImpl,
      now: () => new Date("2026-12-31T04:00:02.000Z"),
    });

    expect(requested).toHaveLength(4);
    expect(requested.map((url) => url.match(/messages\/(\d+)/)?.[1])).toEqual([
      "6", "0", "3", "2",
    ]);
    expect(result).toMatchObject({
      kind: "tx",
      sourceTxHash: HASH,
      sourceDomain: 6,
      destinationDomain: 26,
      status: "complete",
      cctpVersion: 2,
      messageCount: 1,
      amountMicro: "30000",
      maxFeeMicro: "1",
      feeExecutedMicro: "1",
      burnToken: "0x036cbd53842c5426634e7929541ec2318f3dcf7e",
      mintRecipient: "0x5f996329d367f43c61a49bf902eb283645fefcca",
      attestationAvailable: true,
      destinationMintTxHash: `0x${"12".repeat(32)}`,
      forwardState: "COMPLETE",
      delayReason: null,
    });
  });

  it("normalizes a pending transfer with a delay reason", async () => {
    const pending = {
      sourceTxHash: HASH,
      messages: [
        {
          attestation: "PENDING",
          cctpVersion: 2,
          status: "pending_confirmations",
          delayReason: "insufficient_fee",
          decodedMessage: {
            sourceDomain: "0",
            destinationDomain: "26",
            decodedMessageBody: { amount: "1000000", maxFee: "25", feeExecuted: "0" },
          },
        },
      ],
    };
    const fetchImpl: FetchLike = async (input) =>
      String(input).includes("/v2/messages/0?")
        ? jsonResponse(pending)
        : jsonResponse({ error: "Message not found" }, 404);

    const result = await lookupAttestationByTxHash(HASH, { fetchImpl });
    expect(result).toMatchObject({
      sourceDomain: 0,
      destinationDomain: 26,
      status: "pending",
      rawStatus: "pending_confirmations",
      attestationAvailable: false,
      attestationPreview: null,
      delayReason: "insufficient_fee",
      destinationMintTxHash: null,
    });
  });

  it("returns null only when all four domains report not found", async () => {
    const fetchImpl: FetchLike = async () =>
      jsonResponse({ error: "Message not found for provided parameters" }, 404);
    await expect(
      lookupAttestationByTxHash(HASH, { fetchImpl }),
    ).resolves.toBeNull();
  });

  it("throws instead of returning not found when any domain lookup fails", async () => {
    const fetchImpl: FetchLike = async (input) =>
      String(input).includes("/v2/messages/3?")
        ? jsonResponse({ error: "upstream down" }, 500)
        : jsonResponse({ error: "Message not found" }, 404);

    await expect(lookupAttestationByTxHash(HASH, { fetchImpl })).rejects.toEqual(
      expect.objectContaining<Partial<UpstreamError>>({
        kind: "http",
        status: 500,
      }),
    );
  });

  it("surfaces a timeout when no other domain has the message", async () => {
    const fetchImpl: FetchLike = async (input) => {
      if (String(input).includes("/v2/messages/2?")) {
        throw timeoutError();
      }
      return jsonResponse({ error: "Message not found" }, 404);
    };
    await expect(lookupAttestationByTxHash(HASH, { fetchImpl })).rejects.toMatchObject({
      kind: "timeout",
    });
  });

  it("rejects malformed payloads", async () => {
    const fetchImpl: FetchLike = async (input) =>
      String(input).includes("/v2/messages/6?")
        ? jsonResponse({ sourceTxHash: HASH, messages: "nope" })
        : jsonResponse({ error: "not found" }, 404);
    await expect(lookupAttestationByTxHash(HASH, { fetchImpl })).rejects.toMatchObject({
      kind: "invalid_response",
    });
  });

  it("prefers the Arc-destined message when a transaction emitted several", async () => {
    const multi = {
      sourceTxHash: HASH,
      messages: [
        {
          status: "complete",
          decodedMessage: {
            sourceDomain: "6",
            destinationDomain: "0",
            decodedMessageBody: { amount: "100" },
          },
        },
        {
          status: "pending_confirmations",
          decodedMessage: {
            sourceDomain: "6",
            destinationDomain: "26",
            decodedMessageBody: { amount: "200" },
          },
        },
      ],
    };
    const fetchImpl: FetchLike = async (input) =>
      String(input).includes("/v2/messages/6?")
        ? jsonResponse(multi)
        : jsonResponse({ error: "not found" }, 404);
    const result = await lookupAttestationByTxHash(HASH, { fetchImpl });
    expect(result).toMatchObject({
      destinationDomain: 26,
      status: "pending",
      amountMicro: "200",
      messageCount: 2,
    });
  });
});
