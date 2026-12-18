import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-5xl font-bold tracking-tight">Starname</h1>
      <p className="max-w-sm text-lg text-neutral-400">
        See a famous actor&apos;s photo and type their full name.
      </p>
      <Link
        href="/play"
        className="mt-4 rounded-lg bg-white px-10 py-3 text-lg font-semibold text-black"
      >
        Play
      </Link>
    </main>
  );
}
