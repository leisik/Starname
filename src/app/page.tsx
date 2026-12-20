import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const STEPS = [
  "Look at the photo",
  "Type the actor's first and last name",
  "Stuck? Take a hint",
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-between gap-8 px-6 pt-12 pb-4 text-center">
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <h1 className="animate-rise text-6xl font-bold tracking-tight">
          Star<span className="text-amber-400">name</span>
        </h1>
        <p className="max-w-xs animate-rise text-lg text-neutral-400 [animation-delay:80ms]">
          See a famous actor&apos;s photo and type their full name.
        </p>
        <ol className="mt-6 flex w-full animate-rise flex-col gap-2 text-left [animation-delay:160ms]">
          {STEPS.map((step, i) => (
            <li key={step} className="flex items-center gap-3 rounded-2xl bg-neutral-900 p-3 ring-1 ring-white/10">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-400 font-bold text-black">
                {i + 1}
              </span>
              <span className="text-sm">{step}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="flex w-full animate-rise flex-col gap-2 [animation-delay:240ms]">
        <Link href="/play" className="btn block rounded-2xl bg-amber-400 py-4 text-lg font-bold text-black">
          Play
        </Link>
        <Link
          href="/train"
          className="btn block rounded-2xl bg-neutral-900 py-4 text-lg font-bold ring-1 ring-inset ring-neutral-700 hover:ring-neutral-500"
        >
          Training
        </Link>
      </div>
    </main>
  );
}
