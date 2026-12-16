import { test, expect } from "@playwright/test";
import { signedInCenter } from "./center-pro.js";

// Portal B3 (walkthrough IN1 to IN9): one Your market page for the center's area.
const ring = (x, y, s = 0.05) => [[[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]]];
const market = {
  center_zip: "44122", state: "OH", area_basis: "touching_zcta",
  zips: [
    { zip_code: "44122", town: "Beachwood, OH", center: true, population: 36678, scans: { 2022: 14000, 2023: 14500, 2024: 15000, 2025: 15500, 2026: 16176 } },
    { zip_code: "44118", town: "Cleveland Heights, OH", center: false, population: 40000, scans: { 2022: 8000, 2023: 8500, 2024: 9000, 2025: 9400, 2026: 9824 } },
  ],
  population: { year: 2024, total: 76678 },
  scans: { years: [2022, 2023, 2024, 2025, 2026], estimate_years: [2025, 2026], trend: { 2022: 22000, 2023: 23000, 2024: 24000, 2025: 24900, 2026: 26000 } },
  listed_centers: 4,
  employers: { count: 12, as_of: "2026-12-08", top: Array.from({ length: 12 }, (_, i) => ({ company_name: i ? `Sample Employer ${i}` : "Eaton Corporation", zip_code: "44122", employees: 92000 - i * 1000 })) },
  organizations: [{ name: "CDC Physicians Organization", zip_code: "44122", website: "" }, { name: "Franklin & Seidelmann, LLC", zip_code: "44122", website: "https://example.org/" }],
  ratios: { scans_per_1000: 339, scans_per_center: 6500 },
  map: { state: "OH", outline: [ring(-84.8, 38.4, 4.3)], zips: [{ zip: "44122", center: true, polygons: [ring(-81.5, 41.46)] }, { zip: "44118", center: false, polygons: [ring(-81.56, 41.5)] }] },
};

test("Your market is one page: area, map, summary, trend, ZIPs, employers and organizations", async ({ page }) => {
  await signedInCenter(page, { extra: async (p) => p.route("**/api/center-pro/centers/*/market**", (r) => r.fulfill({ json: market })) });
  await page.goto("/#center-pro/overview");
  await page.getByRole("complementary", { name: "Workspace navigation" }).getByRole("button", { name: "Your market", exact: true }).click();
  await expect(page.getByText("Your area: ZIP 44122 (Beachwood, OH) and the 1 ZIP that touches it.")).toBeVisible();
  await expect(page.getByRole("img", { name: "ZIP 44122 and the 1 ZIPs that touch it" })).toBeVisible();
  await expect(page.getByText("76,678")).toBeVisible();
  await expect(page.getByText(/About 339 Medicare scans per 1,000 residents/)).toBeVisible();
  await expect(page.getByRole("listitem", { name: "2026 estimate: 26,000" })).toBeVisible();
  const employers = page.getByRole("region", { name: "Largest employers in your area" });
  await expect(employers.getByRole("row")).toHaveCount(11);
  await expect(employers.getByRole("columnheader")).toHaveText(["Company", "ZIP", "Employees"]);
  await employers.getByRole("button", { name: "Show 2 more" }).click();
  await expect(employers.getByRole("row")).toHaveCount(13);
  await expect(page.getByRole("heading", { name: "Organizations billing Medicare scans in your area" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Franklin/ })).toHaveAttribute("href", "https://example.org/");
  await expect(page.getByRole("navigation", { name: "Your market sections" })).toHaveCount(0);
  await expect(page.getByText(/person@|@example/)).toHaveCount(0);
});
