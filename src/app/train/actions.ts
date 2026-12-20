"use server";

import { unseal } from "@/lib/seal";
import type { Reveal } from "@/lib/training-types";

// Opens the sealed answer of a card and compares it with the player's choice.
export async function checkAnswer(cardId: string, choice: number, sealed: string): Promise<Reveal> {
  if (typeof cardId !== "string" || typeof sealed !== "string") throw new Error("Invalid answer");
  if (!Number.isInteger(choice) || choice < 0 || choice > 3) throw new Error("Invalid choice");
  const text = unseal(cardId, sealed);
  if (!text) throw new Error("Invalid card");
  const { i, p, k } = JSON.parse(text) as { i: number; p: string; k: string[] };
  return { chosen: choice, correct: choice === i, correctIndex: i, personId: p, knownFor: k };
}
