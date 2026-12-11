import { test, expect } from "@playwright/test";
import { signedInCenter } from "./center-pro.js";

test("an owner sees five sidebar items, and each page keeps its tabs", async ({ page }) => {
  await signedInCenter(page);
  await page.goto("/#center-pro/overview");
  const sidebar = page.getByRole("complementary", { name: "Workspace navigation" });
  await expect(sidebar.getByRole("button")).toHaveText(["Requests", "Prices", "Insights", "My center", "Team and activity"]);
  const tabs = page.getByRole("navigation", { name: "Requests sections" });
  await expect(tabs.getByRole("link")).toHaveText(["Overview", "Inbox", "Confirmed"]);
  await expect(tabs.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
  await sidebar.getByRole("button", { name: "Prices", exact: true }).click();
  const prices = page.getByRole("navigation", { name: "Prices sections" });
  await expect(prices.getByRole("link")).toHaveText(["Self-pay prices", "Current offers"]);
  await page.goto("/#center-pro/previous-scans");
  await expect(page.getByRole("navigation", { name: "Insights sections" }).getByRole("link")).toHaveText(["Radiology count", "Nearby companies"]);
  await page.goto("/#center-pro/staff");
  await expect(page.getByRole("navigation", { name: "Team and activity sections" }).getByRole("link")).toHaveText(["Staff", "Activity log"]);
});

test("staff see three items and no pricing", async ({ page }) => {
  await signedInCenter(page, { role: "staff" });
  await page.goto("/#center-pro/overview");
  const sidebar = page.getByRole("complementary", { name: "Workspace navigation" });
  await expect(sidebar.getByRole("button")).toHaveText(["Requests", "Scheduling", "Activity log"]);
});
