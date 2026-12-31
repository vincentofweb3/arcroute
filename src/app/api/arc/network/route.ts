import { fetchArcNetwork } from "@/lib/arc";
import { jsonOk, upstreamFailure } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await fetchArcNetwork();
    return jsonOk(snapshot);
  } catch (error) {
    return upstreamFailure(error, "Arc RPC");
  }
}
