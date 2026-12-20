import { describe, expect, it } from "vitest";
import { pickDistractors } from "./distractors";

const person = (full_name: string) => ({ full_name });

describe("pickDistractors", () => {
  it("skips the same person, shared names and look-alikes of each other", () => {
    const picked = pickDistractors(
      { full_name: "Chris Evans", aliases: ["Christopher Robert Evans"] },
      [
        person("Christopher Robert Evans"),
        person("Chris Pine"),
        person("Scarlett Evans"),
        person("Ryan Gosling"),
        person("Ryan Reynolds"),
        person("Mark Ruffalo"),
        person("Tom Hardy"),
      ],
    );
    expect(picked.map((p) => p.full_name)).toEqual(["Ryan Gosling", "Mark Ruffalo", "Tom Hardy"]);
  });

  it("ignores accents and returns fewer when there are not enough", () => {
    expect(pickDistractors(person("Penélope Cruz"), [person("Penelope Ann Miller"), person("Salma Hayek")])).toEqual([
      person("Salma Hayek"),
    ]);
  });
});
