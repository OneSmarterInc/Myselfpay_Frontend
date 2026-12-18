import { test, expect } from "@playwright/test";

// Phone fix (Dec 18): on View details the center name ran one letter per line.
for (const width of [320, 375, 414, 820]) {
  test(`facility details keep a readable name column at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await page.getByRole("button", { name: "Search prices", exact: true }).click();
    await page.locator("#mod").selectOption("MRI");
    await page.locator("#location").fill("Cincinnati");
    await page.getByRole("button", { name: "Find options", exact: true }).click();
    await page.locator("article.card [data-detail]").first().click();
    const main = page.locator(".facility-profile-main").first();
    const card = page.locator(".facility-combined-card").first();
    await expect(main).toBeVisible();
    const [mainBox, cardBox] = [await main.boundingBox(), await card.boundingBox()];
    expect(mainBox.width).toBeGreaterThan(cardBox.width * 0.7);
    const title = await page.locator(".facility-combined-card h1").first().boundingBox();
    expect(title.height).toBeLessThan(120);
  });
}
