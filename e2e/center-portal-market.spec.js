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
  await page.route("**/api/center-pro/centers/*/price-report**", (r) => {
    const url = new URL(r.request().url());
    r.fulfill({ json: { area: url.searchParams.get("area"), label: url.searchParams.get("area") === "national" ? "Nationwide" : "ZIP 44122 and the ZIPs that touch it", centers_in_area: 9, min_for_median: 3, min_for_range: 5,
      rows: [{ scan: "MRI", your_price: 600, your_confirmed: true, compared: 6, center_confirmed: 2, public: 4, median: 900, lower_than_pct: 83, higher_than_pct: 17, p25: 700, p75: 1100 }, { scan: "CT", your_price: 300, your_confirmed: false, compared: 2, center_confirmed: 0, public: 2, median: null, lower_than_pct: null, higher_than_pct: null, p25: null, p75: null }] } });
  });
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
  const report = page.getByRole("region", { name: "Compare your prices with other centers" });
  await report.getByRole("radio", { name: "Nationwide" }).check();
  await report.getByRole("button", { name: "Make report" }).click();
  await expect(report.getByText(/Self-pay price comparison · Nationwide/)).toBeVisible();
  await expect(report.getByRole("row", { name: /MRI \$600 6.*\$900 Lower than 83% of centers \$700 to \$1,100/ })).toBeVisible();
  await expect(report.getByRole("row", { name: /CT \$300 2.*Too few centers to rank/ })).toBeVisible();
  await expect(report.getByRole("button", { name: "Download PDF" })).toBeVisible();
});
