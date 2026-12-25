import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

// The rule sets for WCAG 2.0 and 2.1, levels A and AA.
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

test("home page has no detectable accessibility violations", async ({ page }) => {
  // The entry animations fade text in, which would upset the contrast check.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();

  expect(violations).toEqual([]);
});
