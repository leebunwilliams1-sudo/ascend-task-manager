import { normalizeDay, resetAll } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    let day: string | undefined;
    try {
      const body = (await request.json()) as { day?: string };
      day = normalizeDay(body?.day);
    } catch {
      day = undefined;
    }
    const result = await resetAll(day);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("POST /api/reset failed", error);
    return Response.json({ ok: false, error: "Could not reset" }, { status: 500 });
  }
}
