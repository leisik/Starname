// Spaced repetition for training: what has been learned and what to review.
export const DAY = 86_400_000;
// Days to wait before an actor in box 0, 1, 2... is practised again.
export const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
export const MAX_BOX = INTERVAL_DAYS.length - 1;
// From this box on, an actor counts as learned.
export const LEARNED_BOX = 3;

export type Mastery = { box: number; due: number; right: number; wrong: number };
export type Progress = Record<string, Mastery>;

// Actors to review, the weakest first.
export function dueIds(progress: Progress, now: number, max: number): string[] {
  return Object.entries(progress)
    .filter(([, m]) => m.due <= now)
    .sort(([, a], [, b]) => a.box - b.box || a.due - b.due)
    .slice(0, max)
    .map(([id]) => id);
}

// A right answer on the first try moves the actor up a box; a miss sends it back to the start.
export function record(progress: Progress, id: string, correct: boolean, now: number): Progress {
  const old = progress[id] ?? { box: 0, due: 0, right: 0, wrong: 0 };
  const box = correct ? Math.min(MAX_BOX, old.box + 1) : 0;
  return {
    ...progress,
    [id]: {
      box,
      due: now + INTERVAL_DAYS[box] * DAY,
      right: old.right + (correct ? 1 : 0),
      wrong: old.wrong + (correct ? 0 : 1),
    },
  };
}

export const learnedCount = (progress: Progress) =>
  Object.values(progress).filter((m) => m.box >= LEARNED_BOX).length;

// A session is a list of steps: new actors are introduced first and asked about a few steps later.
export type Step = { kind: "intro" | "quiz"; card: number };

function insertAt(steps: Step[], index: number, step: Step): Step[] {
  const at = Math.min(index, steps.length);
  return [...steps.slice(0, at), step, ...steps.slice(at)];
}

export function buildSteps(isNew: readonly boolean[], gap = 3): Step[] {
  let steps: Step[] = isNew.map((fresh, card) => ({ kind: fresh ? "intro" : "quiz", card }));
  isNew.forEach((fresh, card) => {
    if (!fresh) return;
    const intro = steps.findIndex((s) => s.kind === "intro" && s.card === card);
    steps = insertAt(steps, intro + 1 + gap, { kind: "quiz", card });
  });
  return steps;
}

// Asks again a few steps after position `after`.
export function requeue(steps: Step[], after: number, card: number, gap = 3): Step[] {
  return insertAt(steps, after + 1 + gap, { kind: "quiz", card });
}
