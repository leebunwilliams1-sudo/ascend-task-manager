import { createTasksBulk, normalizeDay } from "@/lib/data";
import type { TaskInput } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { tasks?: TaskInput[]; day?: string };
    if (!Array.isArray(body.tasks) || body.tasks.length === 0) {
      return Response.json({ ok: false, error: "Nothing to import" }, { status: 400 });
    }
    const result = await createTasksBulk(body.tasks, normalizeDay(body.day));
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("POST /api/tasks/bulk failed", error);
    return Response.json({ ok: false, error: "Could not import quests" }, { status: 500 });
  }
}
