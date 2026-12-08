import QRCode from "qrcode";
import { getTunnelInfo } from "@/lib/tunnel";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requested = new URL(request.url).searchParams.get("u");
  const info = getTunnelInfo();
  const target =
    requested && /^https?:\/\/[^\s]+$/i.test(requested) && requested.length < 500
      ? requested
      : info.url;

  if (!target) {
    return new Response("No phone link yet", { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const svg = await QRCode.toString(target, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#ffffffff", light: "#00000000" },
  });

  return new Response(svg, {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "no-store" },
  });
}
