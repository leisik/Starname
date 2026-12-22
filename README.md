# Starname

A web game: you see a photo of a famous actor and type their full name.

Built with Next.js (App Router), Tailwind CSS and Supabase, with data and photos from TMDB.

## Setup

You need Node.js 22.12 or newer (24 LTS is a safe choice), and free accounts at [Supabase](https://supabase.com) and [TMDB](https://www.themoviedb.org).

### 1. Install

```bash
npm install
cp .env.example .env.local
```

`.env.local` holds your keys. Git ignores it; never commit it.

### 2. Create a Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Put the project URL in `NEXT_PUBLIC_SUPABASE_URL`.
3. Under **Project Settings → API Keys**, copy a **secret key** (`sb_secret_…`, or the legacy `service_role` key) into `SUPABASE_SERVICE_ROLE_KEY`. The publishable key will not work.

The secret key has full access to the database. Never give it a `NEXT_PUBLIC_` prefix.

### 3. Run the migration

Open the project's [SQL editor](https://supabase.com/dashboard/project/_/sql/new), paste the contents of each file in `supabase/migrations/`, in order, and click **Run**.

### 4. Get a TMDB token

In your TMDB account, open **Settings → API** and request an API key for personal use. Copy the **API Read Access Token** (the long one) into `TMDB_READ_TOKEN`.

### 5. Fill the database

```bash
npm run seed
```

This adds about 1,500 actors, taken from the lead casts of TMDB's most-voted movies, and takes several minutes. It is safe to run again. To try the TMDB side without writing anything:

```bash
npm run seed -- --limit=20 --dry-run
```

### 6. Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## How to play

- Pick a level: **Superstar** (the 150 best-known actors), **Star** (up to rank 400), **Familiar face** (up to 800) or **Deep cut** (the rest). Fame is the total TMDB votes of the movies an actor has a lead part in. Changing level ends your streak.
- Type the actor's first and last name and press Enter. Try as often as you like.
- **Almost!** means a spelling slip or swapped words. Capitals, accents, hyphens, middle names and "Jr." don't matter.
- **Hint** (or ?) reveals, one at a time: what the actor is known for, the length of the name, the first letter.
- **Don't know** (or Esc) shows the name and ends your streak.
- Score, streak and recent results are kept until you close the browser.

## Training

`/train` is for learning the faces. A session has 10 actors: new ones are introduced with their name, then you choose the right name out of four (all of the same gender, as TMDB records it). A miss comes back a few questions later, and actors you answer right return after longer and longer breaks (1, 3, 7, 14, 30 days). Progress is kept in your browser, not on a server.

Training needs `supabase/migrations/0002_training.sql`. After running it, run `npm run seed` again to store each actor's gender.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run seed` | Fill or update the database |

## Where things are

| Path | Contents |
|---|---|
| `src/components/Game.tsx` | The game screen |
| `src/app/play/actions.ts` | Checking guesses, hints, giving up |
| `src/app/api/rounds/route.ts`, `src/lib/rounds.ts` | Picking actors and creating rounds |
| `src/lib/match.ts` | Name matching |
| `src/lib/hints.ts` | What each hint shows |
| `src/lib/seal.ts` | Encrypts names sent ahead to the browser |
| `scripts/seed-tmdb.ts` | Seed script |
| `supabase/migrations/` | Database schema |

The database is reached only from the server, and row-level security is on for both tables. An actor's name is never readable in the browser before the round ends, apart from what hints give away. People have a `category` column, so other kinds of famous people can be added later.

## Deploying to Vercel

Import the repository in [Vercel](https://vercel.com) and add `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as environment variables. The app doesn't need `TMDB_READ_TOKEN` there: only the seed script uses it, and you run that, like the migration, from your own computer.

Link previews, canonical links and the sitemap use the Vercel production address. With a custom domain, set `NEXT_PUBLIC_SITE_URL` to it (for example `https://example.com`) and redeploy.

## Attribution

<img src="public/tmdb-logo.svg" alt="TMDB" width="120">

This product uses the TMDB API but is not endorsed or certified by TMDB.

The project is non-commercial: no ads or payments. TMDB requires a separate licence for commercial use.
