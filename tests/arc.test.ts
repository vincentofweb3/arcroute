import { describe, expect, it } from "vitest";
import { fetchArcNetwork } from "@/lib/arc";
import { jsonError, jsonOk, upstreamFailure } from "@/lib/api-response";
import { UpstreamError, type FetchLike } from "@/lib/upstream";

function rpcResponse(result: unknown, id: number): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id, result }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

describe("fetchArcNetwork", () => {
  it("reads chain ID and latest block from the official testnet RPC", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fetchImpl: FetchLike = async (input, init) => {
      calls.push({ url: String(input), init });
      const payload = JSON.parse(String(init?.body)) as { id: number; method: string };
      if (payload.method === "eth_chainId") {
        return rpcResponse("0x4cef52", payload.id);
      }
      if (payload.method === "eth_blockNumber") {
        return rpcResponse("0x4c716dd", payload.id);
      }
      throw new Error(`Unexpected method ${payload.method}`);
    };

    const snapshot = await fetchArcNetwork({
      fetchImpl,
      now: () => new Date("2026-12-31T04:00:03.000Z"),
    });

    expect(calls).toHaveLength(2);
    expect(calls.every((call) => call.url === "https://rpc.testnet.arc.io")).toBe(
      true,
    );
    expect(calls.every((call) => call.init?.method === "POST")).toBe(true);
    expect(calls.every((call) => call.init?.cache === "no-store")).toBe(true);
    expect(snapshot).toEqual({
      network: "Arc Testnet",
      chainId: 5042002,
      chainIdHex: "0x4cef52",
      blockNumber: BigInt("0x4c716dd").toString(),
      blockNumberHex: "0x4c716dd",
      fetchedAt: "2026-12-31T04:00:03.000Z",
      rpcUrl: "https://rpc.testnet.arc.io",
    });
  });

  it("refuses to mislabel a snapshot from another chain", async () => {
    const fetchImpl: FetchLike = async (_input, init) => {
      const payload = JSON.parse(String(init?.body)) as { id: number; method: string };
      return rpcResponse(
        payload.method === "eth_chainId" ? "0x13b2" : "0x255f914",
        payload.id,
      );
    };
    await expect(fetchArcNetwork({ fetchImpl })).rejects.toMatchObject({
      name: "UpstreamError",
      service: "arc",
      kind: "invalid_response",
      message: expect.stringContaining("5042"),
    });
  });

  it("surfaces JSON-RPC errors as upstream failures", async () => {
    const fetchImpl: FetchLike = async (_input, init) => {
      const payload = JSON.parse(String(init?.body)) as { id: number };
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: payload.id,
          error: { code: -32000, message: "rate limited" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };
    await expect(
      fetchArcNetwork({ fetchImpl, sleepImpl: async () => {} }),
    ).rejects.toMatchObject({
      service: "arc",
      kind: "http",
    });
  });

  it("rejects malformed quantities and HTTP errors", async () => {
    const malformed: FetchLike = async (_input, init) => {
      const payload = JSON.parse(String(init?.body)) as { id: number; method: string };
      return rpcResponse(
        payload.method === "eth_chainId" ? "not-hex" : "0x10",
        payload.id,
      );
    };
    await expect(fetchArcNetwork({ fetchImpl: malformed })).rejects.toMatchObject({
      kind: "invalid_response",
    });

    const unavailable: FetchLike = async () =>
      new Response("upstream unavailable", { status: 503 });
    await expect(
      fetchArcNetwork({
        fetchImpl: unavailable,
        sleepImpl: async () => {},
      }),
    ).rejects.toMatchObject({
      kind: "http",
      status: 503,
    });
  });

  it("normalizes timeout failures", async () => {
    const fetchImpl: FetchLike = async () => {
      const error = new Error("timed out");
      error.name = "TimeoutError";
      throw error;
    };
    await expect(
      fetchArcNetwork({ fetchImpl, sleepImpl: async () => {} }),
    ).rejects.toMatchObject({
      kind: "timeout",
    });
  });

  it("retries fast transient RPC failures (network and per-attempt timeout) with backoff, then succeeds", async () => {
    let calls = 0;
    const sleeps: number[] = [];
    const fetchImpl: FetchLike = async (_input, init) => {
      calls += 1;
      if (calls === 1) {
        // Cold-connection failure observed on the public RPC (~0.5 s, no response).
        throw new TypeError("fetch failed");
      }
      if (calls === 2) {
        // A silently dropped socket hits the per-attempt timeout.
        const error = new Error("timed out");
        error.name = "TimeoutError";
        throw error;
      }
      const payload = JSON.parse(String(init?.body)) as { id: number; method: string };
      return rpcResponse(
        payload.method === "eth_chainId" ? "0x4cef52" : "0x10",
        payload.id,
      );
    };

    const snapshot = await fetchArcNetwork({
      fetchImpl,
      sleepImpl: async (ms) => {
        sleeps.push(ms);
      },
      now: () => new Date("2026-12-31T04:00:03.000Z"),
    });

    expect(snapshot.blockNumber).toBe("16");
    expect(calls).toBe(4);
    expect(sleeps).toEqual([100, 200]);
  });

  it("stops after six attempts on persistent transient failures", async () => {
    let calls = 0;
    const fetchImpl: FetchLike = async () => {
      calls += 1;
      return new Response("gateway down", { status: 502 });
    };

    await expect(
      fetchArcNetwork({ fetchImpl, sleepImpl: async () => {} }),
    ).rejects.toMatchObject({ kind: "http", status: 502 });
    expect(calls).toBe(6);
  });

  it("never retries a chain ID mismatch and does not retry invalid payloads", async () => {
    let mismatchCalls = 0;
    const mismatch: FetchLike = async (_input, init) => {
      mismatchCalls += 1;
      const payload = JSON.parse(String(init?.body)) as { id: number; method: string };
      return rpcResponse(
        payload.method === "eth_chainId" ? "0x13b2" : "0x255f914",
        payload.id,
      );
    };
    await expect(
      fetchArcNetwork({ fetchImpl: mismatch, sleepImpl: async () => {} }),
    ).rejects.toMatchObject({ kind: "invalid_response" });
    expect(mismatchCalls).toBe(2);

    let malformedCalls = 0;
    const malformed: FetchLike = async (_input, init) => {
      malformedCalls += 1;
      const payload = JSON.parse(String(init?.body)) as { id: number; method: string };
      return rpcResponse(
        payload.method === "eth_chainId" ? "not-hex" : "0x10",
        payload.id,
      );
    };
    await expect(
      fetchArcNetwork({ fetchImpl: malformed, sleepImpl: async () => {} }),
    ).rejects.toMatchObject({ kind: "invalid_response" });
    expect(malformedCalls).toBe(1);
  });
});

describe("API error mapping", () => {
  it("maps upstream timeouts and failures to stable status codes", () => {
    const timeout = upstreamFailure(
      new UpstreamError("iris", "timeout", "timed out"),
      "Circle Iris",
    );
    expect(timeout.status).toBe(504);

    const upstream = upstreamFailure(
      new UpstreamError("iris", "http", "bad gateway", 500),
      "Circle Iris",
    );
    expect(upstream.status).toBe(502);

    const chainMismatch = upstreamFailure(
      new UpstreamError("arc", "invalid_response", "Arc RPC reported chain ID 5042 instead of 5042002."),
      "Arc RPC",
    );
    expect(chainMismatch.status).toBe(502);

    const unknown = upstreamFailure(new Error("secret detail"), "Circle Iris");
    expect(unknown.status).toBe(500);
  });

  it("writes no-store headers on JSON successes and errors", async () => {
    const ok = jsonOk({ hello: "world" });
    expect(ok.status).toBe(200);
    expect(ok.headers.get("cache-control")).toBe("no-store");
    expect(await ok.json()).toEqual({ hello: "world" });

    const invalid = jsonError(400, "invalid_hash", "Bad hash");
    expect(invalid.status).toBe(400);
    expect(invalid.headers.get("cache-control")).toBe("no-store");
    expect(await invalid.json()).toEqual({
      error: { code: "invalid_hash", message: "Bad hash" },
    });
  });
});
