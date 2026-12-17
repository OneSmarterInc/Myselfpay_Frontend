import { test, expect } from "@playwright/test";
import { signedInCenter } from "./center-pro.js";

// Walkthrough Dec 16 (R1, MC1, H1).
test("an owner sees Home, Requests, Prices, Your listing, Your market, My center and Help", async ({ page }) => {
  await signedInCenter(page);
  await page.goto("/#center-pro/overview");
  const sidebar = page.getByRole("complementary", { name: "Workspace navigation" });
  await expect(sidebar.getByRole("button")).toHaveText(["Home", "Requests", "Prices", "Your listing", "Your market", "My center", "Help"]);
  await expect(page.getByRole("navigation", { name: "Requests sections" })).toHaveCount(0);
  await sidebar.getByRole("button", { name: "Prices", exact: true }).click();
  const prices = page.getByRole("navigation", { name: "Prices sections" });
  await expect(prices.getByRole("link")).toHaveText(["Self-pay prices", "Hospital comparison"]);
  await sidebar.getByRole("button", { name: "Your market", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your market", exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Your market sections" })).toHaveCount(0);
  await sidebar.getByRole("button", { name: "Help", exact: true }).click();
  await expect(page.getByRole("heading", { name: "What does MySelfPay cost my center?" })).toBeVisible();
});

test("staff see Home, Requests, Working hours, Activity log and Help, and no pricing", async ({ page }) => {
  await signedInCenter(page, { role: "staff" });
  await page.goto("/#center-pro/overview");
  const sidebar = page.getByRole("complementary", { name: "Workspace navigation" });
  await expect(sidebar.getByRole("button")).toHaveText(["Home", "Requests", "Working hours", "Activity log", "Help"]);
  // ST3: staff Help shows staff questions only.
  await sidebar.getByRole("button", { name: "Help", exact: true }).click();
  await expect(page.getByRole("heading", { name: "How do I send a patient a self-pay link?" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What does MySelfPay cost my center?" })).toHaveCount(0);
});

test("staff who open the staff page by link see a notice, and the portal keeps working", async ({ page }) => {
  await signedInCenter(page, { role: "staff" });
  await page.goto("/#center-pro/overview");
  await expect(page.getByRole("button", { name: "Working hours", exact: true })).toBeVisible();
  await page.evaluate(() => { location.hash = "#center-pro/staff"; });
  await expect(page.getByText("Only center owners can manage staff access.")).toBeVisible();
  await page.getByRole("complementary", { name: "Workspace navigation" }).getByRole("button", { name: "Requests", exact: true }).click();
  await expect(page.getByText("This screen could not be displayed")).toHaveCount(0);
});

test("staff who open an owner insight by link see the owners-only notice", async ({ page }) => {
  await signedInCenter(page, { role: "staff" });
  await page.goto("/#center-pro/overview");
  await expect(page.getByRole("button", { name: "Working hours", exact: true })).toBeVisible();
  await page.evaluate(() => { location.hash = "#center-pro/nearby-companies"; });
  await expect(page.getByText("Your market is available to center owners only.")).toBeVisible();
});
