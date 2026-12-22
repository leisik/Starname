"use client";

import Image from "next/image";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  getHint,
  type Result,
  skipRound,
  submitGuess,
} from "@/app/play/actions";
import Keyboard from "@/components/Keyboard";
import { type Hint, HINT_LEVELS, HINT_NAMES } from "@/lib/hints";
import { LEVELS, type LevelId } from "@/lib/levels";
import type { Round } from "@/lib/rounds";
import { loadSession, saveSession } from "@/lib/session";

const REVEAL_MS = 2000;
// Actors loaded ahead, photos included, so the next one opens at once.
const QUEUE_SIZE = 5;
const HISTORY_SIZE = 7;

type Past = { roundId: string; photoUrl: string; name: string; correct: boolean };

type ShownHint = Hint & { level: number };

type Saved = {
  level?: LevelId;
  score: number;
  streak: number;
  history: Past[];
  // The open round, if any, comes first; then the ones loaded ahead.
  rounds: Round[];
  hint: ShownHint | null;
};

async function fetchRounds(count: number, level: LevelId): Promise<Round[]> {
  const response = await fetch("/api/rounds", {
    method: "POST",
    body: JSON.stringify({ count, level }),
  });
  if (!response.ok) throw new Error("Could not load rounds");
  return response.json();
}

// The surname, for the small label in the history.
const shortName = (name: string) =>
  name.replace(/,? (jr|sr|ii|iii|iv)\.?$/i, "").split(" ").at(-1);

type Status = "loading" | "playing" | "checking" | "result" | "error";

// Touch screens get the on-screen keyboard.
const TOUCH = "(pointer: coarse)";
function useTouch() {
  return useSyncExternalStore(
    (changed) => {
      const query = window.matchMedia(TOUCH);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => window.matchMedia(TOUCH).matches,
    () => false,
  );
}

export default function Game() {
  const touch = useTouch();
  const [status, setStatus] = useState<Status>("loading");
  const [round, setRound] = useState<Round | null>(null);
  const [level, setLevel] = useState<LevelId>(1);
  const [result, setResult] = useState<Result | null>(null);
  const [guess, setGuess] = useState("");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [history, setHistory] = useState<Past[]>([]);
  const [hint, setHint] = useState<ShownHint | null>(null);
  const [hinting, setHinting] = useState(false);
  const [miss, setMiss] = useState<"wrong" | "close" | null>(null);
  // The previous card, animating out on top of the new one.
  const [outgoing, setOutgoing] = useState<Round | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const started = useRef(false);
  // Read by refill, which can run before a level change has rendered.
  const levelRef = useRef<LevelId>(1);
  const queue = useRef<Round[]>([]);
  const refilling = useRef<Promise<void> | null>(null);

  // Tops up the queue and downloads the photos before they are needed.
  function refill(): Promise<void> {
    const missing = QUEUE_SIZE - queue.current.length;
    if (!refilling.current && missing > 0) {
      const wanted = levelRef.current;
      const request: Promise<void> = fetchRounds(missing, wanted)
        .then((rounds) => {
          // The player changed level while these were on the way.
          if (levelRef.current !== wanted) return;
          for (const r of rounds) new window.Image().src = r.photoUrl;
          queue.current.push(...rounds);
        })
        .finally(() => {
          if (refilling.current === request) refilling.current = null;
        });
      refilling.current = request;
    }
    return refilling.current ?? Promise.resolve();
  }

  function show(next: Round) {
    setOutgoing(round);
    setRound(next);
    setResult(null);
    setGuess("");
    setHint(null);
    setMiss(null);
    setStatus("playing");
  }

  // Immediate when an actor is waiting in the queue.
  async function loadRound() {
    const ready = queue.current.shift();
    if (ready) return show(ready);
    setStatus("loading");
    try {
      await refill();
      const next = queue.current.shift();
      if (!next) throw new Error("No rounds");
      show(next);
    } catch {
      setStatus("error");
    }
  }

  useEffect(() => {
    // The guard stops development mode from creating two rounds.
    if (started.current) return;
    started.current = true;
    // Storage exists only in the browser, so it can only be read after mounting.
    /* eslint-disable react-hooks/set-state-in-effect */
    const saved = loadSession<Saved>();
    // A game saved before levels existed has rounds from every level: drop it.
    if (!saved?.level) {
      void loadRound();
      return;
    }
    levelRef.current = saved.level;
    setLevel(saved.level);
    setScore(saved.score);
    setStreak(saved.streak);
    setHistory(saved.history);
    for (const r of saved.rounds) new window.Image().src = r.photoUrl;
    queue.current = saved.rounds;
    void loadRound().then(() => setHint(saved.hint));
    /* eslint-enable react-hooks/set-state-in-effect */
    // loadRound only touches refs and state setters, so any render's copy will do.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // A failure is retried when the queue runs out.
    if (round) refill().then(refill).catch(() => {});
    // refill only touches refs.
  }, [round]);

  useEffect(() => {
    // Not while loading: that would overwrite the saved game before it is read.
    if (status === "loading" || status === "error" || !round) return;
    const open = status !== "result";
    saveSession<Saved>({
      level,
      score,
      streak,
      history,
      rounds: open ? [round, ...queue.current] : queue.current,
      hint: open ? hint : null,
    });
  }, [status, level, round, score, streak, history, hint]);

  useEffect(() => {
    if (status !== "playing") return;
    input.current?.focus();
    // After a wrong guess, typing replaces it; a close one is kept to be fixed.
    if (miss !== "close") input.current?.select();
    // miss changes together with status, so it needs no dependency of its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, round]);

  useEffect(() => {
    if (status !== "result") return;
    const timer = setTimeout(() => void loadRound(), REVEAL_MS);
    return () => clearTimeout(timer);
    // loadRound only touches refs and state setters, so any render's copy will do.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  async function answer(send: (current: Round) => Promise<Result>) {
    if (status !== "playing" || !round) return;
    setStatus("checking");
    setMiss(null);
    try {
      const next = await send(round);
      if (next.fullName === null) {
        setMiss(next.close ? "close" : "wrong");
        setStatus("playing");
        return;
      }
      setResult(next);
      const past = {
        roundId: round.roundId,
        photoUrl: round.photoUrl,
        name: next.fullName,
        correct: next.correct,
      };
      setHistory((list) => [past, ...list].slice(0, HISTORY_SIZE));
      setScore((value) => value + (next.correct ? 1 : 0));
      setStreak((value) => (next.correct ? value + 1 : 0));
      setStatus("result");
    } catch {
      setStatus("error");
    }
  }

  // The open actor is dropped, so the streak ends: no skipping for free.
  function changeLevel(next: LevelId) {
    if (next === level || status === "loading" || status === "checking") return;
    levelRef.current = next;
    queue.current = [];
    refilling.current = null;
    setLevel(next);
    setStreak(0);
    setResult(null);
    setHint(null);
    setMiss(null);
    setGuess("");
    void loadRound();
  }

  const hintLevel = hint?.level ?? 0;

  async function showHint() {
    if (status !== "playing" || !round || hinting || hintLevel >= HINT_LEVELS) return;
    setHinting(true);
    try {
      const next = await getHint(round.roundId, hintLevel + 1);
      setHint({ ...next, level: hintLevel + 1 });
    } catch {
      // The button stays available, so the player can try again.
    } finally {
      setHinting(false);
    }
  }

  function submit() {
    if (status === "result") void loadRound();
    else if (guess.trim()) void answer((current) => submitGuess(current.roundId, guess));
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    submit();
  }

  function giveUp() {
    void answer((current) => skipRound(current.roundId, current.sealedName));
  }

  // The on-screen keys edit at the cursor, replacing any selection, as a real
  // keyboard does. They work on the field itself, so holding a key stays current.
  function edit(text: string, deleting = false) {
    const field = input.current;
    if (!field || field.readOnly) return;
    let start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    if (deleting && start === end) start = Math.max(0, start - 1);
    if (text === " " && (start === 0 || field.value[start - 1] === " ")) return;
    if (field.value.length - (end - start) + text.length > field.maxLength) return;
    field.focus();
    field.setRangeText(text, start, end, "end");
    setGuess(field.value);
    setMiss(null);
  }

  const playing = status === "playing";
  const secondary =
    "btn h-12 rounded-xl border border-neutral-800 bg-neutral-900 px-4 text-sm font-medium enabled:hover:border-neutral-500";

  return (
    <div className="flex min-h-0 w-full max-w-md flex-1 flex-col gap-3 [@media(max-height:700px)]:gap-2">
      <header className="flex items-center justify-between">
        <Link href="/" className="text-xl font-bold tracking-tight">
          Star<span className="text-amber-400">name</span>
        </Link>
        <dl className="flex gap-2">
          {[
            { label: "Score", value: score },
            { label: "Streak", value: streak },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-baseline gap-2 rounded-full bg-neutral-900 px-3 py-1.5 ring-1 ring-white/10">
              <dt className="text-xs uppercase tracking-wide text-neutral-400">{label}</dt>
              {/* The key restarts the animation when the number changes. */}
              <dd key={value} className="min-w-4 animate-pop text-center text-base font-bold tabular-nums">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      <div
        role="group"
        aria-label="Difficulty"
        className="grid grid-cols-4 gap-1 rounded-xl bg-neutral-900 p-1 ring-1 ring-white/10"
        // preventDefault keeps the input focused
        onMouseDown={(e) => e.preventDefault()}
      >
        {LEVELS.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === level}
            disabled={status === "loading" || status === "checking"}
            onClick={() => changeLevel(id)}
            className={`rounded-lg py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              id === level ? "bg-amber-400 text-black" : "text-neutral-400 enabled:hover:text-white"
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center [container-type:size]">
        <div
          key={round?.roundId ?? "empty"}
          className={`group relative aspect-[2/3] w-[min(100cqw,66.6cqh)] overflow-hidden rounded-3xl bg-neutral-900 ring-2 transition-shadow duration-300 ${
            result
              ? result.correct
                ? "shadow-[0_0_48px] shadow-green-500/40 ring-green-400"
                : "shadow-[0_0_48px] shadow-red-500/40 ring-red-400"
              : "ring-white/10"
          } ${round ? "animate-card-in" : "animate-pulse"}`}
        >
          {round && (
            <Image
              src={round.photoUrl}
              alt="Photo of the actor to guess"
              fill
              unoptimized
              loading="eager"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
          )}
        </div>

        {outgoing && (
          <div
            key={outgoing.roundId}
            aria-hidden
            onAnimationEnd={() => setOutgoing(null)}
            className="pointer-events-none absolute aspect-[2/3] w-[min(100cqw,66.6cqh)] animate-card-out overflow-hidden rounded-3xl"
          >
            <Image src={outgoing.photoUrl} alt="" fill unoptimized className="object-cover" />
          </div>
        )}

        {/* Lies over the photo, so the layout never jumps. */}
        <div aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-2 flex flex-col items-center gap-2 text-center">
          {miss && (
            <p className={`animate-pop rounded-full px-4 py-1.5 text-sm font-semibold shadow-lg ${miss === "close" ? "bg-amber-400 text-black" : "bg-red-500 text-white"}`}>
              {miss === "close" ? "Almost! Check your spelling" : "Not quite, try again"}
            </p>
          )}
          {result && (
            <p className={`animate-pop rounded-full px-5 py-2 text-lg font-bold text-black shadow-lg ${result.correct ? "bg-green-400" : "bg-red-400"}`}>
              {result.correct ? "✓" : "✗"} {result.fullName}
            </p>
          )}
          {hint && !result && (
            <div className="flex max-w-full animate-rise flex-col items-center gap-1 rounded-2xl bg-black/75 px-4 py-2 backdrop-blur">
              {hint.movies.length > 0 && (
                <p className="text-xs text-neutral-300">Known for: {hint.movies.join(" · ")}</p>
              )}
              {hint.mask && (
                <p className="flex flex-wrap justify-center gap-x-4 font-mono text-xl tracking-[0.18em]">
                  {hint.mask.split(" ").map((word, i) => (
                    <span key={i}>
                      {Array.from(word).map((char, j) => (
                        // A revealed letter gets a new key, so it pops in again.
                        <span
                          key={`${j}${char}`}
                          className="inline-block animate-pop"
                          style={{ animationDelay: `${(i * 6 + j) * 25}ms` }}
                        >
                          {char}
                        </span>
                      ))}
                    </span>
                  ))}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <ol aria-label="Last results, newest first" className="grid grid-cols-7 gap-1 [@media(max-height:620px)]:hidden">
          {Array.from({ length: HISTORY_SIZE }, (_, i) => {
            const past = history[i];
            if (!past) {
              return (
                <li key={`empty-${i}`} aria-hidden className="flex flex-col items-center gap-1">
                  <span className="size-10 rounded-full border border-dashed border-neutral-800" />
                  <span className="h-3.5 [@media(max-height:760px)]:hidden" />
                </li>
              );
            }
            return (
              <li key={past.roundId} title={past.name} className="flex min-w-0 animate-pop flex-col items-center gap-1">
                <span className={`relative size-10 rounded-full ring-2 ${past.correct ? "ring-green-400" : "ring-red-400"}`}>
                  <Image src={past.photoUrl} alt="" fill unoptimized className="rounded-full object-cover object-top" />
                  <span className={`absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full text-[10px] font-bold text-black ${past.correct ? "bg-green-400" : "bg-red-400"}`}>
                    {past.correct ? "✓" : "✗"}
                  </span>
                </span>
                <span className={`w-full truncate text-center text-[10px] leading-3.5 [@media(max-height:760px)]:hidden ${past.correct ? "text-green-400" : "text-red-400"}`}>
                  <span className="sr-only">{past.correct ? "Correct: " : "Missed: "}</span>
                  {shortName(past.name)}
                </span>
              </li>
            );
          })}
        </ol>

      {status === "error" ? (
        <div className="flex flex-col items-center gap-2">
          <p className="text-neutral-400">Something went wrong.</p>
          <button onClick={() => void loadRound()} className="btn h-12 w-full rounded-xl bg-white font-semibold text-black">
            Next actor
          </button>
        </div>
      ) : (
        <form
          onSubmit={onSubmit}
          className={`flex w-full flex-col gap-2 ${touch ? "pb-1" : ""} ${miss ? "animate-shake" : ""}`}
        >
          <input
            ref={input}
            value={guess}
            onChange={(e) => {
              setGuess(e.target.value);
              setMiss(null);
            }}
            readOnly={!playing}
            // A held-down Enter must not skip past the name.
            onKeyDown={(e) => {
              if (e.repeat && e.key === "Enter") e.preventDefault();
              // Holding Escape must not run through several actors.
              if (e.key === "Escape" && !e.repeat) giveUp();
              // Names never contain "?", so it can ask for a hint.
              if (e.key === "?") {
                e.preventDefault();
                if (!e.repeat) void showHint();
              }
            }}
            maxLength={100}
            placeholder="First and last name"
            aria-label="Actor's full name"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="words"
            spellCheck={false}
            enterKeyHint="send"
            // Keeps the phone keyboard shut; the cursor and selection still work.
            inputMode={touch ? "none" : "text"}
            className={`h-13 capitalize placeholder:normal-case ${touch ? "!h-11 [@media(max-height:700px)]:!h-10" : ""} w-full rounded-xl border bg-neutral-900 px-4 text-lg outline-none transition-[border-color,box-shadow] duration-200 focus:ring-4 ${
              miss === "close"
                ? "border-amber-400 focus:ring-amber-400/20"
                : miss
                ? "border-red-400 focus:ring-red-500/20"
                : "border-neutral-800 hover:border-neutral-600 focus:border-neutral-400 focus:ring-white/10"
            }`}
          />
          {touch ? (
            <Keyboard
              onLetter={(letter) => edit(letter)}
              onDelete={() => edit("", true)}
              onSubmit={submit}
              onGiveUp={giveUp}
              onHint={() => void showHint()}
              submitLabel={status === "result" ? "Next" : "Submit"}
              hintLabel={`Hint ${hintLevel}/${HINT_LEVELS}`}
              nextHint={HINT_NAMES[hintLevel] ?? "No more"}
              canSubmit={status === "result" || (playing && !!guess.trim())}
              canGiveUp={playing}
              canHint={playing && !hinting && hintLevel < HINT_LEVELS}
            />
          ) : (
            // preventDefault keeps the input focused
            <div className="flex gap-2" onMouseDown={(e) => e.preventDefault()}>
              <button type="button" disabled={!playing} onClick={giveUp} className={secondary}>
                Don&apos;t know
                <kbd className="ml-2 rounded border border-neutral-700 px-1.5 py-0.5 font-sans text-[10px] text-neutral-400">Esc</kbd>
              </button>
              {/* The wrapper takes the hover, so the label also shows on a disabled button. */}
              <div className="group relative flex">
                <button
                  type="button"
                  disabled={!playing || hinting || hintLevel >= HINT_LEVELS}
                  onClick={() => void showHint()}
                  aria-describedby="next-hint"
                  className={secondary}
                >
                  Hint {hintLevel}/{HINT_LEVELS}
                  <kbd className="ml-2 rounded border border-neutral-700 px-1.5 py-0.5 font-sans text-[10px] text-neutral-400">?</kbd>
                </button>
                <span
                  id="next-hint"
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md bg-neutral-100 px-2.5 py-1 text-xs font-medium text-black opacity-0 shadow-lg transition-[opacity,translate] duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-has-focus-visible:translate-y-0 group-has-focus-visible:opacity-100"
                >
                  {HINT_NAMES[hintLevel] ?? "No more hints"}
                </span>
              </div>
              <button
                type="submit"
                disabled={status !== "result" && (!playing || !guess.trim())}
                className="btn h-12 flex-1 rounded-xl bg-amber-400 font-semibold text-black"
              >
                {status === "result" ? "Next" : "Submit"}
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
