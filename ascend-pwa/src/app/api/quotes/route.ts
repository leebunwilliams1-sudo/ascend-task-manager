import { quoteBatch } from "@/lib/quotes";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const cursor = Number(url.searchParams.get("cursor") ?? "0");
  const seed = Number(url.searchParams.get("seed") ?? "7");
  const count = Number(url.searchParams.get("count") ?? "8");
  const quotes = quoteBatch(
    Number.isFinite(cursor) ? cursor : 0,
    Number.isFinite(seed) ? seed : 7,
    Math.max(1, Math.min(20, Number.isFinite(count) ? count : 8)),
  );
  return Response.json({ ok: true, quotes, nextCursor: (cursor || 0) + quotes.length });
}
