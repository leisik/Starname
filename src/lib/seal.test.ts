import { beforeAll, describe, expect, it } from "vitest";
import { seal, unseal } from "./seal";

beforeAll(() => {
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key";
});

describe("seal", () => {
  it("opens only for the round it was made for", () => {
    const sealed = seal("round-1", "Penélope Cruz");
    expect(unseal("round-1", sealed)).toBe("Penélope Cruz");
    expect(unseal("round-2", sealed)).toBeNull();
    expect(unseal("round-1", "nonsense")).toBeNull();
  });

  it("hides the name and its length", () => {
    const long = seal("r", "Helena Bonham Carter");
    expect(Buffer.from(long, "base64url").toString("utf8")).not.toContain("Helena");
    expect(seal("r", "Bo Li")).toHaveLength(long.length);
  });
});
