import { describe, expect, it } from "vitest";
import { buildHint, hideName, maskName } from "./hints";

describe("maskName", () => {
  it("hides letters and keeps spaces and punctuation", () => {
    expect(maskName("Tom Hanks")).toBe("___ _____");
    expect(maskName("Penélope Cruz")).toBe("________ ____");
    expect(maskName("J.K. Simmons")).toBe("_._. _______");
    expect(maskName("Joseph Gordon-Levitt")).toBe("______ ______-______");
  });

  it("can show the first letter", () => {
    expect(maskName("Tom Hanks", true)).toBe("T__ _____");
  });
});

describe("hideName", () => {
  it("blanks the actor's name in a title", () => {
    expect(hideName("Being John Malkovich", "John Malkovich")).toBe("Being ___ ___");
    expect(hideName("The Terminal", "Tom Hanks")).toBe("The Terminal");
  });
});

describe("buildHint", () => {
  it("adds one thing per level", () => {
    const hint = (level: number) => buildHint(level, "Tom Hanks", ["Big"]);
    expect(hint(1)).toEqual({ mask: "", movies: ["Big"] });
    expect(hint(2)).toEqual({ mask: "___ _____", movies: ["Big"] });
    expect(hint(3)).toEqual({ mask: "T__ _____", movies: ["Big"] });
  });
});
