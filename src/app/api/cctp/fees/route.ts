import type { NextRequest } from "next/server";
import { jsonError, jsonOk, upstreamFailure } from "@/lib/api-response";
import { ARC_TESTNET, getSourceChain } from "@/lib/chains";
import { fetchCctpFees } from "@/lib/iris";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sourceId = request.nextUrl.searchParams.get("source") ?? "";
  const source = getSourceChain(sourceId);

  if (!source) {
    return jsonError(
      400,
      "invalid_source",
      "Choose a supported source testnet: Base Sepolia, Ethereum Sepolia, Arbitrum Sepolia, or OP Sepolia.",
    );
  }

  try {
    const fees = await fetchCctpFees(source.domain, ARC_TESTNET.domain);
    return jsonOk(fees);
  } catch (error) {
    return upstreamFailure(error, "Circle Iris");
  }
}
