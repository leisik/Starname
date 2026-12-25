import "server-only";
// Builds the questions for a training session.
import { randomUUID } from "node:crypto";
import { pickDistractors } from "@/lib/distractors";
import { seal } from "@/lib/seal";
import { supabase } from "@/lib/supabase";
import { type Card, SESSION_SIZE } from "@/lib/training-types";

const PHOTO_BASE = "https://image.tmdb.org/t/p/w500";
const SEAL_SIZE = 512;
export const MAX_SEEN = 3000;

type Person = {
  id: string;
  full_name: string;
  aliases: string[];
  photo_path: string;
  known_for: string[];
};

function shuffle<T>(list: readonly T[]): T[] {
  const items = [...list];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

const trimTitles = (titles: string[]) => titles.slice(0, 3).map((t) => t.slice(0, 60));

async function makeCard(person: Person, isNew: boolean): Promise<Card> {
  const { data, error } = await supabase().rpc("pick_options", { p_person: person.id });
  if (error) throw new Error(`Could not pick options: ${error.message}`);
  const wrong = pickDistractors(person, data as Person[]);
  if (wrong.length < 3) throw new Error("Not enough similar people for the options");

  const names = shuffle([person.full_name, ...wrong.map((w) => w.full_name)]);
  const cardId = randomUUID();
  const knownFor = trimTitles(person.known_for);
  return {
    cardId,
    photoUrl: PHOTO_BASE + person.photo_path,
    options: names,
    sealed: seal(
      cardId,
      JSON.stringify({ i: names.indexOf(person.full_name), p: person.id, k: knownFor }),
      SEAL_SIZE,
    ),
    intro: isNew ? { personId: person.id, name: person.full_name, knownFor } : undefined,
  };
}

// Actors to review come first, then new ones, best known first.
export async function buildSession(reviewIds: string[], seenIds: string[]): Promise<Card[]> {
  const db = supabase();
  const reviews: Person[] = [];
  if (reviewIds.length) {
    const { data, error } = await db.from("people").select("*").in("id", reviewIds);
    if (error) throw new Error(`Could not load actors: ${error.message}`);
    reviews.push(...(data as Person[]));
  }

  const newCount = SESSION_SIZE - reviews.length;
  let fresh: Person[] = [];
  if (newCount > 0) {
    const { data, error } = await db.rpc("pick_new", {
      p_seen: [...new Set([...seenIds, ...reviewIds])],
      p_limit: newCount * 3,
    });
    if (error) throw new Error(`Could not pick new actors: ${error.message}`);
    // Mixed up a little, so sessions are not all the same.
    fresh = shuffle(data as Person[]).slice(0, newCount);
  }

  return Promise.all([
    ...reviews.map((p) => makeCard(p, false)),
    ...fresh.map((p) => makeCard(p, true)),
  ]);
}
