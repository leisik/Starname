"use server";

// Server actions can be called by anyone, so every argument is checked.
// A person's name is only returned once the round has been closed.
import { cookies } from "next/headers";
import { isMatch } from "@/lib/match";
import { supabase } from "@/lib/supabase";

const RECENT_COOKIE = "recent";
const RECENT_LIMIT = 50;
const PHOTO_BASE = "https://image.tmdb.org/t/p/w500";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type Round = { roundId: string; photoUrl: string };
export type Result = { correct: boolean; fullName: string };

export async function newRound(): Promise<Round> {
  const db = supabase();
  const jar = await cookies();
  const recent = (jar.get(RECENT_COOKIE)?.value ?? "")
    .split(".")
    .filter((id) => UUID.test(id))
    .slice(-RECENT_LIMIT);

  async function pick(exclude: string[]) {
    const { data, error } = await db.rpc("pick_person", { p_exclude: exclude });
    if (error) throw new Error(`Could not pick a person: ${error.message}`);
    return (data as { id: string; photo_path: string }[])[0];
  }
  const person = (await pick(recent)) ?? (await pick([]));
  if (!person) throw new Error("No people in the database");

  const { data: round, error } = await db
    .from("rounds")
    .insert({ person_id: person.id })
    .select("id")
    .single();
  if (error) throw new Error(`Could not start a round: ${error.message}`);

  jar.set(RECENT_COOKIE, [...recent, person.id].slice(-RECENT_LIMIT).join("."), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });

  return { roundId: round.id, photoUrl: PHOTO_BASE + person.photo_path };
}

async function closeRound(roundId: string, guess: string | null): Promise<Result> {
  if (typeof roundId !== "string" || !UUID.test(roundId)) {
    throw new Error("Invalid round");
  }
  const db = supabase();
  const { data, error } = await db
    .from("rounds")
    .select("people(full_name, aliases)")
    .eq("id", roundId)
    .maybeSingle();
  if (error) throw new Error(`Could not load the round: ${error.message}`);
  if (!data) throw new Error("Unknown round");
  const person = data.people as unknown as { full_name: string; aliases: string[] };

  const correct = guess !== null && isMatch(guess, person.full_name, person.aliases);

  // The answered_at filter lets only one of two simultaneous answers through.
  const update = await db
    .from("rounds")
    .update({
      answered_at: new Date().toISOString(),
      correct,
      guess: guess?.slice(0, 100) ?? null,
    })
    .eq("id", roundId)
    .is("answered_at", null)
    .select("id");
  if (update.error) throw new Error(`Could not save the answer: ${update.error.message}`);
  if (!update.data.length) throw new Error("Round already answered");

  return { correct, fullName: person.full_name };
}

export async function submitGuess(roundId: string, guess: string): Promise<Result> {
  if (typeof guess !== "string") throw new Error("Invalid guess");
  return closeRound(roundId, guess);
}

export async function skipRound(roundId: string): Promise<Result> {
  return closeRound(roundId, null);
}
