// Seeds `people` with lead actors of TMDB's most-voted movies. Safe to re-run.
//   npm run seed                          full run (1500 people)
//   npm run seed -- --limit=20 --dry-run  try TMDB only, write nothing
import { createClient } from "@supabase/supabase-js";

const DELAY_MS = 50;
const CAST_PER_MOVIE = 5;
const BATCH_SIZE = 100;
const ANIMATION_GENRE = 16; // skipped: voice actors are hard to know by face

const dryRun = process.argv.includes("--dry-run");
const limit = Number(
  process.argv.find((a) => a.startsWith("--limit="))?.split("=")[1] ?? 1500,
);

// Names to show instead of TMDB's, by TMDB id. TMDB's name stays as an alias.
const NAME_OVERRIDES: Record<number, string> = {
  3136: "Salma Hayek", // TMDB: "Salma Hayek Pinault"
};

type Movie = { id: number; title: string; vote_count: number };
type CastMember = {
  id: number;
  order: number;
  known_for_department: string;
  profile_path: string | null;
};
type Person = {
  id: number;
  name: string;
  also_known_as: string[];
  popularity: number;
  profile_path: string | null;
  adult: boolean;
  gender: number;
};

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name} in .env.local`);
  return value;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function tmdb<T>(path: string): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    await sleep(DELAY_MS);
    const res = await fetch(`https://api.themoviedb.org/3${path}`, {
      headers: { Authorization: `Bearer ${env("TMDB_READ_TOKEN")}` },
      signal: AbortSignal.timeout(15_000),
    }).catch((error: unknown) => {
      if (attempt >= 5) throw error;
      return null;
    });
    if (res?.ok) return (await res.json()) as T;
    if (res && ((res.status !== 429 && res.status < 500) || attempt >= 5)) {
      throw new Error(`TMDB ${res.status} for ${path}`);
    }
    const retryAfter = Number(res?.headers.get("retry-after"));
    await sleep(retryAfter > 0 ? retryAfter * 1000 : attempt * 1000);
  }
}

const isLatin = (s: string) =>
  /\p{Script=Latin}/u.test(s) && !/(?!\p{Script=Latin})\p{L}/u.test(s);

const wordCount = (s: string) => s.trim().split(/\s+/).length;

async function main() {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    throw new Error("Could not read .env.local; run from the project folder");
  }

  const db = dryRun
    ? null
    : createClient(
        env("NEXT_PUBLIC_SUPABASE_URL"),
        env("SUPABASE_SERVICE_ROLE_KEY"),
        { auth: { persistSession: false } },
      );
  if (db) {
    // Fail now, not after minutes of fetching.
    const { error } = await db.from("people").select("fame").limit(1);
    if (error) {
      throw new Error(
        `Supabase: ${error.message}\nHave the files in supabase/migrations/ been run?`,
      );
    }
  }

  const seen = new Set<number>();
  const knownFor = new Map<number, string[]>();
  const fame = new Map<number, number>();
  const scanned = new Set<number>();
  let rows: Record<string, unknown>[] = [];
  let saved = 0;

  async function flush() {
    if (db && rows.length) {
      const { error } = await db
        .from("people")
        .upsert(rows, { onConflict: "tmdb_id" });
      if (error) throw new Error(`Supabase: ${error.message}`);
    }
    saved += rows.length;
    rows = [];
    console.log(`${saved}/${limit} people`);
  }

  const accepted: Person[] = [];

  // TMDB serves at most 500 pages.
  for (let page = 1; page <= 500 && accepted.length < limit; page++) {
    const movies = await tmdb<{ results: Movie[] }>(
      `/discover/movie?sort_by=vote_count.desc&include_adult=false&without_genres=${ANIMATION_GENRE}&page=${page}`,
    );
    if (!movies.results.length) break;

    for (const movie of movies.results) {
      if (accepted.length >= limit) break;
      // Pages can overlap; a movie must count once.
      if (scanned.has(movie.id)) continue;
      scanned.add(movie.id);
      const { cast } = await tmdb<{ cast: CastMember[] }>(
        `/movie/${movie.id}/credits`,
      );

      for (const member of cast) {
        if (member.order >= CAST_PER_MOVIE) continue;
        if (member.known_for_department !== "Acting") continue;
        if (!member.profile_path) continue;

        fame.set(member.id, (fame.get(member.id) ?? 0) + movie.vote_count);
        const titles = knownFor.get(member.id) ?? [];
        if (titles.length < 3 && !titles.includes(movie.title)) {
          knownFor.set(member.id, [...titles, movie.title]);
        }
        if (seen.has(member.id) || accepted.length >= limit) continue;
        seen.add(member.id);

        const person = await tmdb<Person>(`/person/${member.id}`);
        // One-word stage names can't be answered under the two-word rule.
        if (person.adult || !person.profile_path) continue;
        if (!isLatin(person.name) || wordCount(person.name) < 2) continue;
        accepted.push(person);
        if (accepted.length % BATCH_SIZE === 0) console.log(`found ${accepted.length}`);
      }
    }
  }

  // Written after the scan so known_for includes every movie seen.
  for (const person of accepted) {
    const name = NAME_OVERRIDES[person.id] ?? person.name.trim();
    rows.push({
      tmdb_id: person.id,
      full_name: name,
      aliases: [
        ...new Set([person.name, ...person.also_known_as].map((a) => a.trim())),
      ].filter((a) => isLatin(a) && a !== name),
      category: "actor",
      photo_path: person.profile_path,
      popularity: person.popularity,
      fame: fame.get(person.id) ?? 0,
      gender: person.gender ?? 0,
      known_for: knownFor.get(person.id) ?? [],
    });
    if (rows.length === BATCH_SIZE) await flush();
  }
  if (rows.length) {
    if (dryRun) console.log(rows.slice(0, 8));
    await flush();
  }
  console.log(dryRun ? "Dry run: nothing written." : "Done.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
