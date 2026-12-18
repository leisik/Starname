import { describe, expect, it } from "vitest";
import { judge, normalize } from "./match";

describe("normalize", () => {
  it("lowercases, trims and strips accents and punctuation", () => {
    expect(normalize("  Penélope   CRUZ ")).toBe("penelope cruz");
    expect(normalize("Lupita Nyong'o")).toBe("lupita nyongo");
    expect(normalize("Stellan Skarsgård")).toBe("stellan skarsgard");
    expect(normalize("Paweł Małaszyński")).toBe("pawel malaszynski");
  });
});

describe("judge", () => {
  it.each([
    ["penelope cruz", "Penélope Cruz"],
    ["leonardo di caprio", "Leonardo DiCaprio"],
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
    expect(judge(guess, name)).toBe("correct");
  });

  it.each([
    ["katherine heigl", "Catherine Heigl"],
    ["catehrine heigl", "Catherine Heigl"], // swapped letters
    ["scarlet johanson", "Scarlett Johansson"],
    ["scarlt johansson", "Scarlett Johansson"],
    ["tim hanks", "Tom Hanks"],
    ["hanks tom", "Tom Hanks"],
  ])("calls '%s' close to %s", (guess, name) => {
    expect(judge(guess, name)).toBe("close");
  });

  it.each([
    ["tom", "Tom Hanks"],
    ["hanks", "Tom Hanks"],
    ["", "Tom Hanks"],
    ["tom cruise", "Tom Hanks"],
    ["joseph gordon", "Joseph Gordon-Levitt"],
    ["bonham carter", "Helena Bonham Carter"],
    ["zen daya", "Zendaya"],
    ["tom hanks ".repeat(20), "Tom Hanks"],
  ])("calls '%s' wrong for %s", (guess, name) => {
    expect(judge(guess, name)).toBe("wrong");
  });

  it("accepts an alias, but still needs two words", () => {
    const aliases = ["The Rock", "Dwayne"];
    expect(judge("the rock", "Dwayne Johnson", aliases)).toBe("correct");
    expect(judge("dwayne", "Dwayne Johnson", aliases)).toBe("wrong");
  });
});
