# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Starname is a web game: the player sees a photo of a famous actor and types their full name. Next.js App Router (`src/`), Tailwind, Supabase, TMDB; deploys to Vercel (not yet deployed). Free tiers only, non-commercial (no ads or payments). No state libraries, ORM or auth.

## Commands

Node comes from nvm: run `source ~/.nvm/nvm.sh` first if `node` is not found.

- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run seed` (needs `.env.local`; `-- --limit=20 --dry-run` writes nothing)

## Rules

- Supabase is accessed only from the server, with the service role key; RLS is on for every table.
- An actor's name must never reach the client before the round is answered in readable form (rounds carry it encrypted, `src/lib/seal.ts`). Training mode shows the name of an actor being introduced, and its four options, one of them sealed as the right one. The only exception is what the player asks for as a hint (`src/lib/hints.ts`).
- Store TMDB's `profile_path` only, never image files.
- Every page shows the TMDB logo and the "not endorsed or certified by TMDB" notice.
- The data model must allow categories other than actors (`people.category`).
