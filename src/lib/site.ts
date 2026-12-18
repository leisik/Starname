// The public address, used in link previews, canonical links and the sitemap.
// Set NEXT_PUBLIC_SITE_URL for a custom domain; Vercel's own is used otherwise.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (vercel ? `https://${vercel}` : "http://localhost:3000")
).replace(/\/+$/, "");

export const SITE_TITLE = "Starname – Guess the Actor from a Photo";
export const SITE_DESCRIPTION =
  "A free guessing game: see a photo of a famous actor and type their full name. Use hints, build your streak.";
