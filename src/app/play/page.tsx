import Game from "@/components/Game";

export default function PlayPage() {
  return (
    <main className="flex flex-1 flex-col items-center p-4">
      <h1 className="sr-only">Guess the actor</h1>
      <Game />
    </main>
  );
}
