// A route handler, not a server action: actions run one at a time, so loading
// rounds ahead would hold up the player's next click.
import { MAX_BATCH, newRounds } from "@/lib/rounds";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const count = (body as { count?: unknown } | null)?.count;
  if (typeof count !== "number" || !Number.isInteger(count) || count < 1 || count > MAX_BATCH) {
    return Response.json({ error: "Invalid count" }, { status: 400 });
  }
  return Response.json(await newRounds(count));
}
