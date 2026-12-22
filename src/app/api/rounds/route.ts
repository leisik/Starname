// A route handler, not a server action: actions run one at a time, so loading
// rounds ahead would hold up the player's next click.
import { findLevel } from "@/lib/levels";
import { MAX_BATCH, newRounds } from "@/lib/rounds";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const { count, level: levelId } = (body ?? {}) as { count?: unknown; level?: unknown };
  if (typeof count !== "number" || !Number.isInteger(count) || count < 1 || count > MAX_BATCH) {
    return Response.json({ error: "Invalid count" }, { status: 400 });
  }
  const level = findLevel(levelId);
  if (!level) return Response.json({ error: "Invalid level" }, { status: 400 });
  return Response.json(await newRounds(count, level.id));
}
