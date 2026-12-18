// Keeps a game across refreshes until the browser is closed. The data sits in
// localStorage, shared by tabs; a session cookie, which the browser drops when
// it closes, tells whether the data is still current.
const KEY = "starname:game";
const MARKER = "starname_session=1";

export function loadSession<T>(): T | null {
  try {
    if (!document.cookie.split("; ").includes(MARKER)) {
      localStorage.removeItem(KEY);
      return null;
    }
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as T | null;
  } catch {
    return null; // storage blocked or damaged: start fresh
  }
}

export function saveSession<T>(game: T): void {
  try {
    document.cookie = `${MARKER}; path=/; SameSite=Lax`;
    localStorage.setItem(KEY, JSON.stringify(game));
  } catch {
    // Without storage the game still works, it just is not remembered.
  }
}
