// Difficulty levels: bands of actors by fame rank, best known first.
export const LEVELS = [
  { id: 1, name: "Superstar", from: 1, to: 150 },
  { id: 2, name: "Star", from: 151, to: 400 },
  { id: 3, name: "Familiar face", from: 401, to: 800 },
  { id: 4, name: "Deep cut", from: 801, to: null },
] as const;

export type LevelId = (typeof LEVELS)[number]["id"];

export const findLevel = (id: unknown) => LEVELS.find((level) => level.id === id);
