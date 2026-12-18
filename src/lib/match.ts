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

function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const skipA = a.length >= b.length ? 1 : 0;
  const skipB = b.length >= a.length ? 1 : 0;
  return a.slice(i + skipA) === b.slice(i + skipB);
}

const sameWord = (typed: string, actual: string) =>
  typed === actual || (actual.length > 4 && withinOneEdit(typed, actual));

// Pairs up the words in order. Several words on one side may be joined to
// match one on the other, so "di caprio" matches "dicaprio".
function align(typed: string[], actual: string[]): boolean {
  if (!typed.length || !actual.length) return !typed.length && !actual.length;
  for (let n = 1; n <= typed.length; n++) {
    if (sameWord(typed.slice(0, n).join(""), actual[0]) &&
        align(typed.slice(n), actual.slice(1))) return true;
  }
  for (let n = 2; n <= actual.length; n++) {
    if (sameWord(typed[0], actual.slice(0, n).join("")) &&
        align(typed.slice(1), actual.slice(n))) return true;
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

export function isMatch(
  guess: string,
  fullName: string,
  aliases: readonly string[] = [],
): boolean {
  if (guess.length > MAX_GUESS_LENGTH) return false;
  const typed = withoutSuffix(words(guess));
  // A first name or surname alone is never enough.
  if (typed.length < 2) return false;

  const forms = [
    ...shortForms(fullName),
    ...aliases.map((alias) => withoutSuffix(words(alias))),
  ];
  const typedParts = parts(typed);
  return forms.some((form) => {
    const actual = parts(form);
    return actual.length >= 2 && align(typedParts, actual);
  });
}
