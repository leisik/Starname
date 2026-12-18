import type { Metadata } from "next";
import Game from "@/components/Game";

export const metadata: Metadata = {
  title: "Play",
  alternates: { canonical: "/play" },
};

export default function PlayPage() {
  return (
    <main className="flex min-h-0 flex-1 flex-col items-center px-4 pt-3">
      <h1 className="sr-only">Guess the actor</h1>
      <Game />
    </main>
  );
}
