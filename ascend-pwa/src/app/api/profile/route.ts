import { normalizeDay, updateProfile } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      dailyGoal?: number;
      soundOn?: boolean;
      day?: string;
    };
    const result = await updateProfile(body, normalizeDay(body.day));
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("PATCH /api/profile failed", error);
    return Response.json({ ok: false, error: "Could not update profile" }, { status: 500 });
  }
}
