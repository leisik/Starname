import "server-only";
// The browser gets no readable name: only an id, a photo and a sealed name.
import { cookies } from "next/headers";
import { findLevel, type LevelId } from "@/lib/levels";
import { seal } from "@/lib/seal";
import { supabase } from "@/lib/supabase";
import { UUID } from "@/lib/uuid";

const RECENT_COOKIE = "recent";
const RECENT_LIMIT = 50;
export const MAX_BATCH = 6;
const PHOTO_BASE = "https://image.tmdb.org/t/p/w500";

export type Round = { roundId: string; photoUrl: string; sealedName: string };

// Creates several rounds at once, so the browser can load photos ahead.
export async function newRounds(count: number, level: LevelId): Promise<Round[]> {
  const { from, to } = findLevel(level)!;
  const db = supabase();
  const jar = await cookies();
  const recent = (jar.get(RECENT_COOKIE)?.value ?? "")
    .split(".")
    .filter((id) => UUID.test(id))
    .slice(-RECENT_LIMIT);

  type Person = { id: string; photo_path: string; full_name: string };
  async function pick(exclude: string[]) {
    const { data, error } = await db.rpc("pick_person", {
      p_exclude: exclude,
      p_from: from,
      p_to: to,
    });
    if (error) throw new Error(`Could not pick a person: ${error.message}`);
    return (data as Person[])[0];
  }

  // Picked in parallel, so the same person can come up twice; keep one.
  const picks = await Promise.all(Array.from({ length: count }, () => pick(recent)));
  const found = new Map(picks.filter(Boolean).map((p) => [p.id, p]));
  if (!found.size) {
    const any = await pick([]);
    if (!any) throw new Error("No people in the database");
    found.set(any.id, any);
  }

  const { data: rounds, error } = await db
    .from("rounds")
    .insert([...found.keys()].map((id) => ({ person_id: id })))
    .select("id, person_id");
  if (error) throw new Error(`Could not start a round: ${error.message}`);

  jar.set(RECENT_COOKIE, [...recent, ...found.keys()].slice(-RECENT_LIMIT).join("."), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });

  return rounds.map((round) => {
    const person = found.get(round.person_id)!;
    return {
      roundId: round.id,
      photoUrl: PHOTO_BASE + person.photo_path,
      sealedName: seal(round.id, person.full_name),
    };
  });
}
