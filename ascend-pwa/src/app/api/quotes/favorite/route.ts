import { normalizeDay, toggleQuoteLike } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      quoteKey?: string;
      quoteText?: string;
      author?: string;
      day?: string;
    };
    if (!body.quoteKey) {
      return Response.json({ ok: false, error: "Missing quote" }, { status: 400 });
    }
    const result = await toggleQuoteLike(
      {
        quoteKey: body.quoteKey,
        quoteText: body.quoteText ?? "",
        author: body.author ?? "Unknown",
      },
      normalizeDay(body.day),
    );
    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error("POST /api/quotes/favorite failed", error);
    return Response.json({ ok: false, error: "Could not save quote" }, { status: 500 });
  }
}
