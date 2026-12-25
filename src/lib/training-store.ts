// Training progress lives in this browser; there are no accounts.
import type { Progress } from "./leitner";
import type { Session } from "./training-types";

const PROGRESS_KEY = "starname:training";
const SESSION_KEY = "starname:training-session";
const VERSION = 1;

function read<T>(key: string): T | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null") as { v: number; data: T } | null;
    return saved?.v === VERSION ? saved.data : null;
  } catch {
    return null; // storage blocked or damaged: start fresh
  }
}

function write(key: string, data: unknown) {
  try {
    if (data === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify({ v: VERSION, data }));
  } catch {
    // Without storage training still works, it is just not remembered.
  }
}

export const loadProgress = () => read<Progress>(PROGRESS_KEY) ?? {};
export const saveProgress = (progress: Progress) => write(PROGRESS_KEY, progress);
export const loadSession = () => read<Session>(SESSION_KEY);
export const saveSession = (session: Session | null) => write(SESSION_KEY, session);
export const resetTraining = () => {
  write(PROGRESS_KEY, null);
  write(SESSION_KEY, null);
};
