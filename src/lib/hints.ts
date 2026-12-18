// Builds hints that give away only part of a name.
// In the order they are revealed.
export const HINT_NAMES = ["Known for", "Name length", "First letter"] as const;
export const HINT_LEVELS = HINT_NAMES.length;

export type Hint = { mask: string; movies: string[] };

// "Tom Hanks" -> "___ _____"; punctuation stays visible.
export function maskName(name: string, showFirstLetter = false): string {
  const masked = name.replace(/[\p{L}\p{M}\p{N}]/gu, "_");
  return showFirstLetter ? Array.from(name)[0] + masked.slice(1) : masked;
}

// Some titles contain the actor's name ("Being John Malkovich"): blank it out.
export function hideName(title: string, name: string): string {
  const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const banned = new Set(fold(name).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1));
  return title.replace(/[\p{L}\p{M}\p{N}]+/gu, (word) =>
    banned.has(fold(word)) ? "___" : word,
  );
}

export function buildHint(level: number, name: string, knownFor: string[]): Hint {
  return {
    movies: knownFor.map((title) => hideName(title, name)),
    mask: level >= 2 ? maskName(name, level >= 3) : "",
  };
}
