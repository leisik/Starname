import { test, expect } from "@playwright/test";

test.describe("home page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("offers both modes", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Starname" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Play", exact: true })).toHaveAttribute("href", "/play");
    await expect(page.getByRole("link", { name: "Training" })).toHaveAttribute("href", "/train");
  });

  test("credits TMDB", async ({ page }) => {
    await expect(page.getByText("not endorsed or certified by TMDB")).toBeVisible();
    await expect(page.getByAltText("The Movie Database (TMDB)")).toBeVisible();
  });
});
