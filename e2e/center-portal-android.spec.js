import { test, expect } from "@playwright/test";
import { signedInCenter } from "./center-pro.js";

test.use({
  userAgent:
    "Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36 MySelfPayAndroid/1.0.9",
  viewport: { width: 390, height: 844 },
  hasTouch: true,
});

test("the Android app shows the center workspace without a footer or sideways scrolling", async ({ page }) => {
  await signedInCenter(page, { requests: [{ id: 11, reference: "MSP-AAA", patient_name: "Sam Rivera", exam: "MRI Knee", status: "pending" }] });
  await page.goto("/#center-pro/overview");
  await expect(page.getByRole("button", { name: "Open navigation" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Requests sections" })).toBeVisible();
  await expect(page.locator(".site-footer")).toBeHidden();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("navigation", { name: "Requests sections" }).getByRole("link", { name: "Inbox" }).click();
  await expect(page.getByRole("cell", { name: /MSP-AAA/ })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
