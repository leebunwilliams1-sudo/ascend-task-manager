import { getSyncedState, normalizeDay } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const day = normalizeDay(url.searchParams.get("day"));
    const state = await getSyncedState(day);
    return Response.json({ ok: true, state });
  } catch (error) {
    console.error("GET /api/state failed", error);
    return Response.json({ ok: false, error: "Could not load state" }, { status: 500 });
  }
}
