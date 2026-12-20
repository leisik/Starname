// Encrypts an actor's name so it can travel with its round without being
// readable in the browser. The server opens it on "Give up", which saves a
// database lookup while the player waits.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// Texts are padded to a fixed size, so the length gives nothing away.
const DEFAULT_SIZE = 128;

function key() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("Supabase is not configured in .env.local");
  return createHash("sha256").update(`starname-seal:${secret}`).digest();
}

export function seal(roundId: string, text: string, size = DEFAULT_SIZE): string {
  if (Buffer.byteLength(text) > size) throw new Error("Text too long to seal");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(roundId)); // only opens for this round
  const padded = Buffer.alloc(size);
  padded.write(text);
  const body = Buffer.concat([cipher.update(padded), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

// null for anything that was not sealed by this server for this round.
export function unseal(roundId: string, sealed: string): string | null {
  try {
    const data = Buffer.from(sealed, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key(), data.subarray(0, 12));
    decipher.setAAD(Buffer.from(roundId));
    decipher.setAuthTag(data.subarray(12, 28));
    const padded = Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]);
    return padded.toString("utf8").replace(/\0+$/, "");
  } catch {
    return null;
  }
}
