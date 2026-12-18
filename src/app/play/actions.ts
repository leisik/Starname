"use server";

// Server actions can be called by anyone, so every argument is checked.
// A person's name is only returned once the round has been closed.
import { buildHint, type Hint, HINT_LEVELS } from "@/lib/hints";
import { after } from "next/server";
import { judge } from "@/lib/match";
import { unseal } from "@/lib/seal";
import { supabase } from "@/lib/supabase";
import { UUID } from "@/lib/uuid";


// fullName stays null while the round is open.
export type Result = { correct: boolean; fullName: string | null; close?: boolean };

// Hints give away part of the name on purpose, only while the round is open.
export async function getHint(roundId: string, level: number): Promise<Hint> {
  if (typeof roundId !== "string" || !UUID.test(roundId)) {
    throw new Error("Invalid round");
  }
  if (!Number.isInteger(level) || level < 1 || level > HINT_LEVELS) {
    throw new Error("Invalid hint");
  }
  const { data, error } = await supabase()
    .from("rounds")
    .select("people(full_name, known_for)")
    .eq("id", roundId)
    .is("answered_at", null)
    .maybeSingle();
  if (error) throw new Error(`Could not load the hint: ${error.message}`);
  if (!data) throw new Error("Unknown or already answered round");
  const person = data.people as unknown as { full_name: string; known_for: string[] };
  return buildHint(level, person.full_name, person.known_for);
}

// Marks the round answered and reveals the name. The answered_at filter lets
// only one of two simultaneous requests through.
async function closeRound(
  roundId: string,
  correct: boolean,
  guess: string | null,
): Promise<Result> {
  const { data, error } = await supabase()
    .from("rounds")
    .update({
      answered_at: new Date().toISOString(),
      correct,
      guess: guess?.slice(0, 100) ?? null,
    })
    .eq("id", roundId)
    .is("answered_at", null)
    .select("people(full_name)")
    .maybeSingle();
  if (error) throw new Error(`Could not save the answer: ${error.message}`);
  if (!data) throw new Error("Unknown or already answered round");
  const person = data.people as unknown as { full_name: string };
  return { correct, fullName: person.full_name };
}

// A wrong guess leaves the round open: the player can try as often as they like.
export async function submitGuess(roundId: string, guess: string): Promise<Result> {
  if (typeof roundId !== "string" || !UUID.test(roundId)) {
    throw new Error("Invalid round");
  }
  if (typeof guess !== "string") throw new Error("Invalid guess");
  const { data, error } = await supabase()
    .from("rounds")
    .select("people(full_name, aliases)")
    .eq("id", roundId)
    .is("answered_at", null)
    .maybeSingle();
  if (error) throw new Error(`Could not check the answer: ${error.message}`);
  if (!data) throw new Error("Unknown or already answered round");
  const person = data.people as unknown as { full_name: string; aliases: string[] };

  const verdict = judge(guess, person.full_name, person.aliases);
  if (verdict !== "correct") {
    return { correct: false, fullName: null, close: verdict === "close" };
  }
  return closeRound(roundId, true, guess);
}

// Giving up. The name comes out of the sealed copy, so the player gets it at
// once and the database is updated after the response.
export async function skipRound(roundId: string, sealedName: string): Promise<Result> {
  if (typeof roundId !== "string" || !UUID.test(roundId)) {
    throw new Error("Invalid round");
  }
  const fullName = typeof sealedName === "string" ? unseal(roundId, sealedName) : null;
  if (fullName) {
    after(() =>
      closeRound(roundId, false, null).catch((error: Error) => console.error(error.message)),
    );
    return { correct: false, fullName };
  }
  // Nothing usable sent (a game saved by an older version): ask the database.
  return closeRound(roundId, false, null);
}
