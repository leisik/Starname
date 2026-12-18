import { describe, expect, it } from "vitest";
import { isMatch, normalize } from "./match";

describe("normalize", () => {
  it("lowercases, trims and strips accents and punctuation", () => {
    expect(normalize("  Penélope   CRUZ ")).toBe("penelope cruz");
    expect(normalize("Lupita Nyong'o")).toBe("lupita nyongo");
    expect(normalize("Stellan Skarsgård")).toBe("stellan skarsgard");
    expect(normalize("Paweł Małaszyński")).toBe("pawel malaszynski");
  });
});

describe("isMatch", () => {
  it.each([
    ["penelope cruz", "Penélope Cruz"],
    ["leonardo di caprio", "Leonardo DiCaprio"],
    ["scarlet johanson", "Scarlett Johansson"],
    ["samuel jackson", "Samuel L. Jackson"],
    ["samuel l jackson", "Samuel L. Jackson"],
    ["robert downey", "Robert Downey Jr."],
    ["robert downey jr.", "Robert Downey Jr."],
    ["helena carter", "Helena Bonham Carter"],
    ["joseph gordon levitt", "Joseph Gordon-Levitt"],
    ["joseph gordonlevitt", "Joseph Gordon-Levitt"],
    ["jk simmons", "J.K. Simmons"],
    ["j k simmons", "J.K. Simmons"],
    ["night shyamalan", "M. Night Shyamalan"],
  ])("accepts %s for %s", (guess, name) => {
    expect(isMatch(guess, name)).toBe(true);
  });

  it.each([
    ["tom", "Tom Hanks"],
    ["hanks", "Tom Hanks"],
    ["", "Tom Hanks"],
    ["tom cruise", "Tom Hanks"],
    ["hanks tom", "Tom Hanks"],
    ["tim hanks", "Tom Hanks"], // no typos in short words
    ["scarlt johansson", "Scarlett Johansson"], // two typos in one word
    ["joseph gordon", "Joseph Gordon-Levitt"],
    ["bonham carter", "Helena Bonham Carter"],
    ["zen daya", "Zendaya"],
    ["tom hanks ".repeat(20), "Tom Hanks"],
  ])("rejects '%s' for %s", (guess, name) => {
    expect(isMatch(guess, name)).toBe(false);
  });

  it("accepts an alias, but still needs two words", () => {
    const aliases = ["The Rock", "Dwayne"];
    expect(isMatch("the rock", "Dwayne Johnson", aliases)).toBe(true);
    expect(isMatch("dwayne", "Dwayne Johnson", aliases)).toBe(false);
  });
});
