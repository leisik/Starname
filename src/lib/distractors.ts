import { normalize } from "./match";

export type Named = { full_name: string; aliases?: string[] };

const words = (name: string) => normalize(name).split(/[\s-]+/).filter((w) => w.length > 2);

// Wrong answers that are fair: no one who is the same person, and no one who
// shares a first name or surname with the answer or with another wrong answer.
export function pickDistractors<T extends Named>(
  target: Named,
  candidates: readonly T[],
  count = 3,
): T[] {
  const same = new Set([target.full_name, ...(target.aliases ?? [])].map(normalize));
  const used = new Set(words(target.full_name));
  const chosen: T[] = [];
  for (const candidate of candidates) {
    if (chosen.length === count) break;
    if (same.has(normalize(candidate.full_name))) continue;
    const parts = words(candidate.full_name);
    if (parts.some((w) => used.has(w))) continue;
    chosen.push(candidate);
    parts.forEach((w) => used.add(w));
  }
  return chosen;
}
