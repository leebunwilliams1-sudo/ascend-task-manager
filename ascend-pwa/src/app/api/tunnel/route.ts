import { getTunnelInfo } from "@/lib/tunnel";

export const dynamic = "force-dynamic";

export async function GET() {
  const info = getTunnelInfo();
  return Response.json(
    { ok: true, ...info },
    { headers: { "Cache-Control": "no-store" } },
  );
}
