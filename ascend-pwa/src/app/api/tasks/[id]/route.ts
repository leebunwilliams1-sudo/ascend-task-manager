import {
  completeTask,
  deleteTask,
  normalizeDay,
  uncompleteTask,
  updateTask,
} from "@/lib/data";
import type { TaskInput } from "@/lib/data";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isFinite(id) && id > 0 ? id : null;
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const taskId = parseId(id);
    if (!taskId) {
      return Response.json({ ok: false, error: "Invalid quest id" }, { status: 400 });
    }
    const body = (await request.json()) as { action?: string; day?: string } & TaskInput;
    const day = normalizeDay(body.day);

    if (body.action === "complete") {
      const result = await completeTask(taskId, day);
      if (!result) {
        return Response.json({ ok: false, error: "Quest not found" }, { status: 404 });
      }
      return Response.json({ ok: true, ...result });
    }

    if (body.action === "uncomplete") {
      const result = await uncompleteTask(taskId, day);
      if (!result) {
        return Response.json({ ok: false, error: "Quest not found" }, { status: 404 });
      }
      return Response.json({ ok: true, ...result });
    }

    if (body.action === "update") {
      const result = await updateTask(taskId, body, day);
      if (!result) {
        return Response.json({ ok: false, error: "A quest needs a title" }, { status: 400 });
      }
      return Response.json({ ok: true, ...result });
    }

    return Response.json({ ok: false, error: "Unknown action" }, { status: 400 });
  } catch (error) {
    console.error("PATCH /api/tasks/[id] failed", error);
    return Response.json({ ok: false, error: "Could not update quest" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const taskId = parseId(id);
    if (!taskId) {
      return Response.json({ ok: false, error: "Invalid quest id" }, { status: 400 });
    }
    const url = new URL(request.url);
    const day = normalizeDay(url.searchParams.get("day"));
    const result = await deleteTask(taskId, day);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("DELETE /api/tasks/[id] failed", error);
    return Response.json({ ok: false, error: "Could not delete quest" }, { status: 500 });
  }
}
