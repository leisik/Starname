"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { checkAnswer } from "@/app/train/actions";
import { buildSteps, dueIds, learnedCount, type Progress, record, requeue } from "@/lib/leitner";
import { MAX_REVIEWS, type Card, type Session } from "@/lib/training-types";
import { loadProgress, loadSession, resetTraining, saveProgress, saveSession } from "@/lib/training-store";

const AUTO_NEXT_MS = 900;

type Phase = "loading" | "idle" | "starting" | "error";

async function fetchSession(progress: Progress): Promise<Card[]> {
  const response = await fetch("/api/train/session", {
    method: "POST",
    body: JSON.stringify({
      reviewIds: dueIds(progress, Date.now(), MAX_REVIEWS),
      seenIds: Object.keys(progress),
    }),
  });
  if (!response.ok) throw new Error("Could not start a session");
  return response.json();
}

const BUTTON = "btn h-12 w-full rounded-2xl font-bold";

export default function Trainer() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [progress, setProgress] = useState<Progress>({});
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  // The time is read in handlers and effects, not while rendering.
  const [now, setNow] = useState(0);

  useEffect(() => {
    // Storage exists only in the browser, so it can only be read after mounting.
    /* eslint-disable react-hooks/set-state-in-effect */
    setProgress(loadProgress());
    setSession(loadSession());
    setNow(Date.now());
    setPhase("idle");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (phase !== "loading") saveSession(session);
  }, [session, phase]);
  useEffect(() => {
    if (phase !== "loading") saveProgress(progress);
  }, [progress, phase]);

  const step = session?.steps[session.pos];
  const card = session && step ? session.cards[step.card] : null;
  const reveal = session?.reveal ?? null;

  async function start() {
    setPhase("starting");
    try {
      const cards = await fetchSession(progress);
      for (const c of cards) new window.Image().src = c.photoUrl; // photos arrive before they are needed
      setSession({
        cards,
        steps: buildSteps(cards.map((c) => !!c.intro)),
        pos: 0,
        firstTry: {},
        facts: {},
        reveal: null,
      });
      setPhase("idle");
    } catch {
      setPhase("error");
    }
  }

  function next() {
    setSession((s) => (s ? { ...s, pos: s.pos + 1, reveal: null } : s));
  }

  async function choose(index: number) {
    if (!session || !step || !card || step.kind !== "quiz" || session.reveal || checking !== null) return;
    setChecking(index);
    setFailed(false);
    try {
      const result = await checkAnswer(card.cardId, index, card.sealed);
      const first = session.firstTry[step.card] === undefined;
      setSession({
        ...session,
        // Only the first answer counts for progress; a miss is asked again soon.
        steps: first && !result.correct ? requeue(session.steps, session.pos, step.card) : session.steps,
        firstTry: first ? { ...session.firstTry, [step.card]: result.correct } : session.firstTry,
        facts: {
          ...session.facts,
          [step.card]: { personId: result.personId, correctIndex: result.correctIndex, knownFor: result.knownFor },
        },
        reveal: result,
      });
      if (first) setProgress((p) => record(p, result.personId, result.correct, Date.now()));
    } catch {
      setFailed(true);
    } finally {
      setChecking(null);
    }
  }

  // A right answer moves on by itself; after a miss the player reads and continues.
  useEffect(() => {
    if (!reveal?.correct) return;
    const timer = setTimeout(next, AUTO_NEXT_MS);
    return () => clearTimeout(timer);
  }, [reveal]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !session || !step) return;
      if (step.kind === "quiz" && !session.reveal && /^[1-4]$/.test(e.key)) void choose(Number(e.key) - 1);
      else if ((e.key === "Enter" || e.key === " ") && (step.kind === "intro" || session.reveal)) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const stats = {
    seen: Object.keys(progress).length,
    learned: learnedCount(progress),
    due: dueIds(progress, now, Infinity).length,
  };

  // ---- Start screen -------------------------------------------------------
  if (!session) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between gap-6 px-6 pt-10 pb-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <h1 className="animate-rise text-4xl font-bold tracking-tight">Training</h1>
          <p className="animate-rise text-neutral-400 [animation-delay:80ms]">
            Ten actors per session. New ones are introduced first, then you pick the right name out of four.
            Actors you miss come back sooner.
          </p>
          {phase !== "loading" && (
            <dl className="mt-2 grid w-full animate-rise grid-cols-3 gap-2 [animation-delay:160ms]">
              {[
                ["Learned", stats.learned],
                ["Seen", stats.seen],
                ["To review", stats.due],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-neutral-900 p-3 ring-1 ring-white/10">
                  <dd className="text-2xl font-bold tabular-nums">{value}</dd>
                  <dt className="text-xs uppercase tracking-wide text-neutral-400">{label}</dt>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="flex flex-col gap-2">
          {phase === "error" && <p className="text-center text-sm text-red-400">Could not start. Try again.</p>}
          <button onClick={() => void start()} disabled={phase === "loading" || phase === "starting"} className={`${BUTTON} bg-amber-400 text-black`}>
            {phase === "starting" ? "Preparing…" : stats.seen ? "Start session" : "Start training"}
          </button>
          <Link href="/" className={`${BUTTON} flex items-center justify-center bg-neutral-900 ring-1 ring-inset ring-neutral-700`}>
            Back
          </Link>
          {stats.seen > 0 && (
            <button
              onClick={() => {
                if (window.confirm("Forget all training progress on this device?")) {
                  resetTraining();
                  setProgress({});
                }
              }}
              className="mt-1 text-xs text-neutral-500 underline underline-offset-2"
            >
              Reset progress
            </button>
          )}
        </div>
      </div>
    );
  }

  // ---- Summary ------------------------------------------------------------
  if (!step || !card) {
    const asked = Object.keys(session.firstTry).map(Number);
    const missed = asked.filter((i) => !session.firstTry[i]);
    const right = asked.length - missed.length;
    return (
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col gap-4 px-4 pt-4 pb-1">
        <div className="animate-rise text-center">
          <h1 className="text-3xl font-bold">{missed.length === 0 ? "Perfect!" : "Session complete"}</h1>
          <p className="mt-1 text-neutral-400">
            {right} of {asked.length} right on the first try · {stats.learned} actors learned
          </p>
        </div>
        <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
          {missed.map((i) => (
            <li key={i} className="flex items-center gap-3 rounded-2xl bg-neutral-900 p-2 ring-1 ring-red-400/40">
              <span className="relative size-14 shrink-0 overflow-hidden rounded-xl">
                <Image src={session.cards[i].photoUrl} alt="" fill unoptimized className="object-cover object-top" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{session.cards[i].options[session.facts[i].correctIndex]}</span>
                <span className="block truncate text-xs text-neutral-400">{session.facts[i].knownFor.join(" · ")}</span>
              </span>
            </li>
          ))}
          {missed.length === 0 && <li className="py-8 text-center text-neutral-400">You got every one right.</li>}
        </ul>
        <div className="flex flex-col gap-2">
          <button
            onClick={() => {
              setSession(null);
              void start();
            }}
            className={`${BUTTON} bg-amber-400 text-black`}
          >
            Train again
          </button>
          <button onClick={() => {
              setNow(Date.now());
              setSession(null);
            }} className={`${BUTTON} bg-neutral-900 ring-1 ring-inset ring-neutral-700`}>
            Done
          </button>
        </div>
      </div>
    );
  }

  // ---- A step: introduction or question -----------------------------------
  const intro = step.kind === "intro";
  const facts = session.facts[step.card];
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col gap-2 px-4 pt-3 pb-1 [@media(max-height:700px)]:gap-1.5">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" className="text-xl font-bold tracking-tight">
          Star<span className="text-amber-400">name</span>
        </Link>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={session.steps.length}
          aria-valuenow={session.pos}
          className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-800"
        >
          <div className="h-full rounded-full bg-amber-400 transition-[width] duration-300" style={{ width: `${(session.pos / session.steps.length) * 100}%` }} />
        </div>
        <span className="text-sm tabular-nums text-neutral-400">
          {session.pos + 1}/{session.steps.length}
        </span>
      </header>

      <div className="relative flex min-h-0 flex-1 items-center justify-center [container-type:size]">
        <div
          key={session.pos}
          className={`relative aspect-[2/3] w-[min(100cqw,66.6cqh)] animate-card-in overflow-hidden rounded-3xl bg-neutral-900 ring-2 transition-shadow duration-300 ${
            reveal ? (reveal.correct ? "shadow-[0_0_48px] shadow-green-500/40 ring-green-400" : "shadow-[0_0_48px] shadow-red-500/40 ring-red-400") : "ring-white/10"
          }`}
        >
          <Image src={card.photoUrl} alt={intro ? `Photo of ${card.intro?.name}` : "Photo of the actor to name"} fill unoptimized loading="eager" className="object-cover" />
        </div>
      </div>

      <p aria-live="polite" className="min-h-5 truncate text-center text-sm text-neutral-400">
        {intro && "New actor — take a good look"}
        {!intro && !reveal && "Who is this?"}
        {reveal && facts && facts.knownFor.length > 0 && `Known for: ${facts.knownFor.join(" · ")}`}
      </p>

      {intro ? (
        <div key={`intro-${session.pos}`} className="flex animate-rise flex-col gap-2">
          <p className="rounded-2xl bg-neutral-900 py-3 text-center text-2xl font-bold ring-1 ring-white/10 [@media(max-height:700px)]:py-2 [@media(max-height:700px)]:text-xl">
            {card.intro?.name}
          </p>
          {card.intro && card.intro.knownFor.length > 0 && (
            <p className="truncate text-center text-sm text-neutral-400">Known for: {card.intro.knownFor.join(" · ")}</p>
          )}
          <button onClick={next} className={`${BUTTON} bg-amber-400 text-black`}>
            Got it <kbd className="ml-2 hidden rounded border border-black/30 px-1.5 py-0.5 font-sans text-[10px] [@media(pointer:fine)]:inline">Enter</kbd>
          </button>
        </div>
      ) : (
        <div key={`quiz-${session.pos}`} className="flex flex-col gap-2 [@media(max-height:700px)]:gap-1.5">
          {card.options.map((name, i) => {
            const isRight = reveal?.correctIndex === i;
            const isWrong = reveal && reveal.chosen === i && !reveal.correct;
            return (
              <button
                key={name}
                disabled={!!reveal || checking !== null}
                onClick={() => void choose(i)}
                style={{ animationDelay: `${i * 40}ms` }}
                className={`btn flex h-12 animate-rise items-center gap-3 rounded-2xl px-4 text-left text-base font-semibold ring-1 ring-inset [@media(max-height:700px)]:h-10 ${
                  isRight
                    ? "bg-green-500 text-black ring-green-400"
                    : isWrong
                      ? "bg-red-500 text-white ring-red-400"
                      : checking === i
                        ? "bg-neutral-700 ring-neutral-500"
                        : "bg-neutral-900 ring-neutral-700 enabled:hover:ring-neutral-500"
                } ${reveal && !isRight && !isWrong ? "!opacity-40" : ""}`}
              >
                <kbd className="hidden w-5 shrink-0 text-xs font-normal opacity-60 [@media(pointer:fine)]:inline">{i + 1}</kbd>
                <span className="truncate">{name}</span>
                {isRight && <span aria-hidden className="ml-auto">✓</span>}
                {isWrong && <span aria-hidden className="ml-auto">✗</span>}
              </button>
            );
          })}
          {/* Keeps its space, so nothing moves when the answer arrives. */}
          <div className="h-12 [@media(max-height:700px)]:h-10">
            {reveal && !reveal.correct && (
              <button onClick={next} className={`${BUTTON} animate-rise bg-amber-400 text-black [@media(max-height:700px)]:h-10`}>
                Continue <kbd className="ml-2 hidden rounded border border-black/30 px-1.5 py-0.5 font-sans text-[10px] [@media(pointer:fine)]:inline">Enter</kbd>
              </button>
            )}
            {failed && <p className="pt-3 text-center text-sm text-red-400">Something went wrong. Tap an option to try again.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
