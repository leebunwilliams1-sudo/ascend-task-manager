import { clearCompleted, createTask, normalizeDay } from "@/lib/data";
import type { TaskInput } from "@/lib/data";

export const dynamic = "force-dynamic";

type Body = TaskInput & { day?: string };

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const result = await createTask(body, normalizeDay(body.day));
    if (!result) {
      return Response.json({ ok: false, error: "A quest needs a title" }, { status: 400 });
    }
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("POST /api/tasks failed", error);
    return Response.json({ ok: false, error: "Could not create quest" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    let day: string | undefined;
    try {
      const body = (await request.json()) as { day?: string };
      day = normalizeDay(body?.day);
    } catch {
      day = undefined;
    }
    const result = await clearCompleted(day);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("DELETE /api/tasks failed", error);
    return Response.json({ ok: false, error: "Could not clear quests" }, { status: 500 });
  }
}
