import { NextResponse } from "next/server";
import type { ApiErrorBody } from "./types";
import { UpstreamError } from "./upstream";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export function jsonOk<T>(body: T, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

export function jsonError(
  status: number,
  code: string,
  message: string,
): NextResponse {
  const payload: ApiErrorBody = { error: { code, message } };
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

/**
 * Converts an upstream failure into a stable client-facing error. Internal
 * upstream messages are not echoed except for Arc's chain-ID mismatch, which
 * is actionable and non-sensitive.
 */
export function upstreamFailure(
  error: unknown,
  serviceLabel: string,
): NextResponse {
  if (error instanceof UpstreamError) {
    if (error.kind === "timeout") {
      return jsonError(
        504,
        "upstream_timeout",
        `${serviceLabel} did not respond in time. Try again.`,
      );
    }
    if (
      error.service === "arc" &&
      error.kind === "invalid_response" &&
      error.message.startsWith("Arc RPC reported chain ID")
    ) {
      return jsonError(502, "chain_mismatch", error.message);
    }
    return jsonError(
      502,
      "upstream_error",
      `${serviceLabel} returned an error or an unexpected response. Try again.`,
    );
  }

  return jsonError(
    500,
    "internal_error",
    "ArcRoute could not complete that request.",
  );
}
