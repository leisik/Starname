import type { Step } from "./leitner";

// What the browser gets for one question. The right option is sealed, and the
// card does not say which person it is, so the browser cannot tell the answer.
export type Card = {
  cardId: string;
  photoUrl: string;
  options: string[];
  sealed: string;
  // Only for actors being introduced, whose name is meant to be shown.
  intro?: { personId: string; name: string; knownFor: string[] };
};

export type Reveal = {
  chosen: number;
  correct: boolean;
  correctIndex: number;
  personId: string;
  knownFor: string[];
};

export type Session = {
  cards: Card[];
  steps: Step[];
  pos: number;
  // Per card: was the first answer right?
  firstTry: Record<number, boolean>;
  // Per card: filled in when the answer is revealed.
  facts: Record<number, { personId: string; correctIndex: number; knownFor: string[] }>;
  reveal: Reveal | null;
};

export const SESSION_SIZE = 10;
export const MAX_REVIEWS = 6;
