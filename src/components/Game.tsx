"use client";

import Image from "next/image";
import { type FormEvent, useEffect, useRef, useState } from "react";
import {
  newRound,
  type Result,
  type Round,
  skipRound,
  submitGuess,
} from "@/app/play/actions";

const REVEAL_MS = 2000;

type Status = "loading" | "playing" | "checking" | "result" | "error";

export default function Game() {
  const [status, setStatus] = useState<Status>("loading");
  const [round, setRound] = useState<Round | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [guess, setGuess] = useState("");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const started = useRef(false);

  async function loadRound() {
    try {
      const next = await newRound();
      setRound(next);
      setResult(null);
      setGuess("");
      setStatus("playing");
    } catch {
      setStatus("error");
    }
  }

  useEffect(() => {
    // The guard stops development mode from creating two rounds.
    if (started.current) return;
    started.current = true;
    void loadRound();
  }, []);

  useEffect(() => {
    if (status === "playing") input.current?.focus();
  }, [status, round]);

  useEffect(() => {
    if (status !== "result") return;
    const timer = setTimeout(() => {
      setStatus("loading");
      void loadRound();
    }, REVEAL_MS);
    return () => clearTimeout(timer);
  }, [status]);

  async function answer(send: (roundId: string) => Promise<Result>) {
    if (status !== "playing" || !round) return;
    setStatus("checking");
    try {
      const next = await send(round.roundId);
      setResult(next);
      setScore((s) => s + (next.correct ? 1 : 0));
      setStreak((s) => (next.correct ? s + 1 : 0));
      setStatus("result");
    } catch {
      setStatus("error");
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (guess.trim()) void answer((id) => submitGuess(id, guess));
  }

  function retry() {
    setStatus("loading");
    void loadRound();
  }

  const playing = status === "playing";

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <div className="flex w-full justify-between text-sm text-neutral-400">
        <span>Score: {score}</span>
        <span>Streak: {streak}</span>
      </div>

      <div className="relative aspect-[2/3] h-[55dvh] max-w-full overflow-hidden rounded-xl bg-neutral-900">
        {round && (
          <Image
            key={round.roundId}
            src={round.photoUrl}
            alt="Photo of the actor to guess"
            fill
            unoptimized
            loading="eager"
            className="object-cover"
          />
        )}
      </div>

      <p aria-live="polite" className="min-h-7 text-center text-lg font-semibold">
        {result && (
          <span className={result.correct ? "text-green-400" : "text-red-400"}>
            {result.correct ? "✓" : "✗"} {result.fullName}
          </span>
        )}
      </p>

      {status === "error" ? (
        <div className="flex flex-col items-center gap-2">
          <p className="text-neutral-400">Something went wrong.</p>
          <button onClick={retry} className="rounded-lg bg-white px-5 py-3 font-semibold text-black">
            Next actor
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="flex w-full flex-col gap-2">
          <input
            ref={input}
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            readOnly={!playing}
            maxLength={100}
            placeholder="First and last name"
            aria-label="Actor's full name"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="words"
            spellCheck={false}
            enterKeyHint="send"
            className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-xl outline-none focus:border-neutral-300"
          />
          {/* preventDefault keeps the input focused and the phone keyboard open */}
          <div className="flex gap-2" onMouseDown={(e) => e.preventDefault()}>
            <button
              type="button"
              disabled={!playing}
              onClick={() => void answer(skipRound)}
              className="rounded-lg border border-neutral-700 px-5 py-3 disabled:opacity-40"
            >
              Skip
            </button>
            <button
              type="submit"
              disabled={!playing || !guess.trim()}
              className="flex-1 rounded-lg bg-white py-3 font-semibold text-black disabled:opacity-40"
            >
              Submit
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
