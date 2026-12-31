import type { NextRequest } from "next/server";
import { jsonError, jsonOk, upstreamFailure } from "@/lib/api-response";
import {
  lookupAttestationByMessageHash,
  lookupAttestationByTxHash,
} from "@/lib/iris";
import { isLookupType, normalizeHash } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const type = params.get("type");

  if (!isLookupType(type)) {
    return jsonError(
      400,
      "invalid_type",
      "Choose a source transaction hash or a Circle message hash.",
    );
  }

  const hashResult = normalizeHash(params.get("hash") ?? "");
  if (!hashResult.ok) {
    return jsonError(400, "invalid_hash", hashResult.error);
  }

  try {
    const result =
      type === "tx"
        ? await lookupAttestationByTxHash(hashResult.hash)
        : await lookupAttestationByMessageHash(hashResult.hash);

    if (result === null) {
      return jsonError(
        404,
        "not_found",
        type === "tx"
          ? "No CCTP message found for that transaction on the four supported testnet sources."
          : "Circle Iris has no attestation record for that message hash.",
      );
    }

    return jsonOk(result);
  } catch (error) {
    return upstreamFailure(error, "Circle Iris");
  }
}
