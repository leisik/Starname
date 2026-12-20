import { MAX_REVIEWS } from "@/lib/training-types";
import { buildSession, MAX_SEEN } from "@/lib/training";
import { UUID } from "@/lib/uuid";

const ids = (value: unknown, max: number): string[] | null =>
  Array.isArray(value) && value.length <= max && value.every((v) => typeof v === "string" && UUID.test(v))
    ? (value as string[])
    : null;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { reviewIds?: unknown; seenIds?: unknown } | null;
  const reviewIds = ids(body?.reviewIds, MAX_REVIEWS);
  const seenIds = ids(body?.seenIds, MAX_SEEN);
  if (!reviewIds || !seenIds) return Response.json({ error: "Invalid request" }, { status: 400 });
  return Response.json(await buildSession(reviewIds, seenIds), {
    headers: { "Cache-Control": "no-store" },
  });
}
