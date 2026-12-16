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
  await expect(prices.getByRole("link")).toHaveText(["Self-pay prices", "Hospital comparison"]);
  await page.goto("/#center-pro/previous-scans");
  await expect(page.getByRole("heading", { name: /Medicare scans in ZIP|Scans by ZIP code/ }).first()).toBeVisible();
  await page.goto("/#center-pro/staff");
  await expect(page.getByRole("navigation", { name: "Team and activity sections" }).getByRole("link")).toHaveText(["Staff", "Activity log"]);
});

test("staff see three items and no pricing", async ({ page }) => {
  await signedInCenter(page, { role: "staff" });
  await page.goto("/#center-pro/overview");
  const sidebar = page.getByRole("complementary", { name: "Workspace navigation" });
  await expect(sidebar.getByRole("button")).toHaveText(["Requests", "Scheduling", "Activity log"]);
});

test("staff who open the staff page by link see a notice, and the portal keeps working", async ({ page }) => {
  await signedInCenter(page, { role: "staff" });
  await page.goto("/#center-pro/overview");
  await expect(page.getByRole("button", { name: "Scheduling", exact: true })).toBeVisible();
  await page.evaluate(() => { location.hash = "#center-pro/staff"; });
  await expect(page.getByText("Only center owners can manage staff access.")).toBeVisible();
  await page.getByRole("complementary", { name: "Workspace navigation" }).getByRole("button", { name: "Requests", exact: true }).click();
  await expect(page.getByText("This screen could not be displayed")).toHaveCount(0);
});

test("staff who open an owner insight by link see the owners-only notice", async ({ page }) => {
  await signedInCenter(page, { role: "staff" });
  await page.goto("/#center-pro/overview");
  await expect(page.getByRole("button", { name: "Scheduling", exact: true })).toBeVisible();
  await page.evaluate(() => { location.hash = "#center-pro/nearby-companies"; });
  await expect(page.getByText("Employer insights are available to center owners only.")).toBeVisible();
});
