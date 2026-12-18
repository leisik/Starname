// Decides whether a typed guess names a person.

const MAX_GUESS_LENGTH = 100;
const SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv"]);

// Letters that NFD does not split into a base letter and an accent.
const SPECIAL_LETTERS: Record<string, string> = {
  ł: "l", ø: "o", đ: "d", ð: "d", ı: "i", ß: "ss", æ: "ae", œ: "oe", þ: "th",
};

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[łøđðıßæœþ]/g, (c) => SPECIAL_LETTERS[c])
    .replace(/['’`.]/g, "")
    .replace(/[^\p{L}\p{N}-]+/gu, " ")
    .trim();
}

const words = (text: string) => normalize(text).split(" ").filter(Boolean);

// "gordon-levitt" is one word of a name, but may be typed as two.
const parts = (list: string[]) => list.flatMap((w) => w.split("-")).filter(Boolean);

// Edits needed to turn one word into the other; swapping two neighbouring
// letters counts as one.
function distance(a: string, b: string): number {
  let before: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], before[j - 2] + 1);
      }
    }
    before = prev;
    prev = row;
  }
  return prev[b.length];
}

type SameWord = (typed: string, actual: string) => boolean;

const exactWord: SameWord = (typed, actual) => typed === actual;

// One slip in a word of 3+ letters, two in a long one.
const nearWord: SameWord = (typed, actual) => {
  const allowed = actual.length > 7 ? 2 : actual.length > 2 ? 1 : 0;
  return typed === actual || distance(typed, actual) <= allowed;
};

// Pairs up the words in order. Several words on one side may be joined to
// match one on the other, so "di caprio" matches "dicaprio".
function align(typed: string[], actual: string[], same: SameWord): boolean {
  if (!typed.length || !actual.length) return !typed.length && !actual.length;
  for (let n = 1; n <= typed.length; n++) {
    if (same(typed.slice(0, n).join(""), actual[0]) &&
        align(typed.slice(n), actual.slice(1), same)) return true;
  }
  for (let n = 2; n <= actual.length; n++) {
    if (same(typed[0], actual.slice(0, n).join("")) &&
        align(typed.slice(1), actual.slice(n), same)) return true;
  }
  return false;
}

const withoutSuffix = (list: string[]) =>
  list.length > 2 && SUFFIXES.has(list[list.length - 1]) ? list.slice(0, -1) : list;

// Accepted forms of the main name: suffix, initials and middle names are optional.
function shortForms(fullName: string): string[][] {
  const all = withoutSuffix(words(fullName));
  const noInitials = all.filter((w) => w.length > 1);
  const forms = [all, noInitials];
  if (all.length > 2 && all[0].length > 1) forms.push([all[0], all[all.length - 1]]);
  return forms;
}

export type Verdict = "correct" | "close" | "wrong";

// "close" means a spelling slip or the words in the wrong order.
export function judge(
  guess: string,
  fullName: string,
  aliases: readonly string[] = [],
): Verdict {
  if (guess.length > MAX_GUESS_LENGTH) return "wrong";
  const typed = withoutSuffix(words(guess));
  // A first name or surname alone is never enough, nor a hint of being close.
  if (typed.length < 2) return "wrong";

  const forms = [
    ...shortForms(fullName),
    ...aliases.map((alias) => withoutSuffix(words(alias))),
  ]
    .map(parts)
    .filter((form) => form.length >= 2);
  const matches = (list: string[], same: SameWord) =>
    forms.some((form) => align(parts(list), form, same));

  if (matches(typed, exactWord)) return "correct";
  if (matches(typed, nearWord) || matches([...typed].reverse(), nearWord)) return "close";
  return "wrong";
}
