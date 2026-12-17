import { test, expect } from "@playwright/test";
import { signedInCenter } from "./center-pro.js";

// Portal B2 (walkthrough O1 to O7, F27, HC1 to HC4): Home shows what MySelfPay brought the center.
const listing = { entry: { name: "Riverside Imaging", locations: [{ state: "OH", zip: "45459", city: "Dayton", latitude: 39.63, longitude: -84.16 }] }, offers: [{ id: "o-mri", mod: "MRI", amount: 600 }, { id: "o-ct", mod: "CT", amount: 300 }] };
const hospital = (n, exam, cash) => ({ ccn: `${exam}${n}`, hospital_name: `Sample Hospital ${n}`, city: "Dayton", zip5: "45409", distance_miles: n, prices: { [exam]: { cash_price: cash, self_pay_min: cash, self_pay_max: cash + 150.5, gross_min: cash * 2, gross_charge: cash * 3, insured_min: cash * 0.8, insured_max: cash * 0.9 } } });
const comparison = (exam) => ({ zip: "45459", hospital_count: 3, matches: { [exam]: 3 }, thresholds: { [exam]: 100 }, threshold_basis: "Default", range_screened: true,
  hospitals: exam === "MRI" ? [hospital(1, "MRI", 900), hospital(2, "MRI", 1084), hospital(3, "MRI", 2026.5)] : [hospital(1, "CT", 450), hospital(2, "CT", 500), hospital(3, "CT", 700)] });

async function owner(page) {
  return signedInCenter(page, {
    overview: { pending: 2, confirmed: 3, total: 6, upcoming: 1, requests_month: 4, confirmed_month: 2 },
    extra: async (p) => {
      await p.route("**/api/center-pro/centers/*/month-summary**", (r) => r.fulfill({ json: { month_start: new Date().toISOString(), requests: 4, confirmed: 2, value: "900.00", priced_confirmed: 2, weeks: Array.from({ length: 12 }, (_, i) => ({ week_start: `2026-${String(9 + Math.floor((i * 7 + 28) / 30)).padStart(2, "0")}-${String(((i * 7) % 28) + 1).padStart(2, "0")}`, received: i % 4, confirmed: i % 2 })) } }));
      await p.route("**/api/center-pro/centers/*/listing-stats**", (r) => {
        const days = Number(new URL(r.request().url()).searchParams.get("days"));
        r.fulfill({ json: { days, counts: { facility_opened: days === 7 ? 5 : 41, tap_call: 6, tap_website: 3, tap_directions: 2, hospital_compare: 1, request_started: 4, request_sent: 4, request_confirmed: 2 }, views_by_scan: [{ scan: "MRI", count: 30 }, { scan: "CT", count: 11 }], weeks: Array.from({ length: 12 }, (_, i) => ({ week_start: `2026-${String(9 + Math.floor(i / 4)).padStart(2, "0")}-${String((i % 4) * 7 + 1).padStart(2, "0")}`, views: 2 + i, contacts: Math.floor(i / 2), requests: i % 3 })) } });
      });
      await p.route("**/api/center-pro/centers/*/rescue/offers**", (r) => r.fulfill({ json: [{ id: 7, exam: "MRI Brain", price: "600.00" }] }));
      await p.route("**/api/center-pro/centers/*/chr-offer**", (r) => r.fulfill({ json: listing }));
      await p.route("**/api/center-pro/centers/*/chr-index**", (r) => r.fulfill({ json: comparison(new URL(r.request().url()).searchParams.get("exam")) }));
    },
  });
}

test("Home shows this month's value, price position, listing reach and owner quick actions", async ({ page }) => {
  await owner(page);
  await page.goto("/#center-pro/overview");
  const totals = page.getByRole("region", { name: "Overview totals" });
  await expect(totals.getByText("Confirmed this month")).toBeVisible();
  await expect(totals.getByText("Requests this month")).toBeVisible();
  await expect(page.getByText("Value of confirmed scans")).toBeVisible();
  await expect(page.getByText("$900", { exact: true })).toBeVisible();
  const prices = page.getByRole("region", { name: "Your price vs Ohio hospitals" });
  await expect(prices.getByText("45% below the median $1,084")).toBeVisible();
  await expect(prices.getByText("40% below the median $500")).toBeVisible();
  await expect(prices.getByRole("img", { name: /^Ohio hospitals \$900 to \$2,027, .*your price \$600$/ })).toBeVisible();
  await expect(page.getByRole("list", { name: "Requests per week, last 12 weeks" }).getByRole("listitem")).toHaveCount(12);
  await expect(page.getByRole("region", { name: "Your listing, last 30 days" }).getByText("41")).toBeVisible();
  const actions = page.locator(".dashboard-shortcuts");
  for (const name of ["Respond to waiting requests", "Self-pay links", "Prices", "Working hours"]) await expect(actions.getByRole("button", { name: new RegExp("^" + name) })).toBeVisible();
  await actions.getByRole("button", { name: /^Self-pay links/ }).click();
  await expect(page.getByRole("heading", { name: "Create a self-pay link" })).toBeVisible();
});

test("Your listing shows counts by period and views by scan", async ({ page }) => {
  await owner(page);
  await page.goto("/#center-pro/overview");
  await page.getByRole("complementary", { name: "Workspace navigation" }).getByRole("button", { name: "Your listing", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your listing" })).toBeVisible();
  const steps = page.getByRole("region", { name: "Listing activity" });
  await expect(steps.getByText("41")).toBeVisible();
  await page.getByRole("button", { name: "Last 7 days" }).click();
  await expect(steps.getByText("5", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Views by scan" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "From views to confirmed scans" })).toBeVisible();
  await expect(page.getByText("36% of the step above")).toBeVisible();
  await expect(page.getByRole("img", { name: /^Views, contacts and requests per week since/ })).toBeVisible();
});

test("Hospital comparison leads with a copyable line, a row per scan and whole dollars", async ({ page }) => {
  await owner(page);
  await page.goto("/#center-pro/overview");
  await page.getByRole("button", { name: "Hospital comparison" }).click();
  await expect(page.getByText("Your MRI at $600 is 45% below the median Ohio hospital cash price ($1,084).")).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy" })).toBeVisible();
  await expect(page.getByText("Prices hospitals publish; not personal quotes.")).toBeVisible();
  await expect(page.getByText("$2,027 to $2,177")).toBeVisible();
  await expect(page.getByText(/2,026\.5/)).toHaveCount(0);
  await page.getByRole("button", { name: "Show chart" }).click();
  await expect(page.getByText("Your CT at $300 is 40% below the median Ohio hospital cash price ($500).")).toBeVisible();
});

test("staff Home has this month's counts and no owner cards", async ({ page }) => {
  await signedInCenter(page, { role: "staff", overview: { pending: 0, confirmed: 1, total: 2, upcoming: 1, requests_month: 2, confirmed_month: 1 } });
  await page.goto("/#center-pro/overview");
  await expect(page.getByText("Requests this month")).toBeVisible();
  await expect(page.getByRole("region", { name: "Your price vs Ohio hospitals" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Respond to waiting requests/ })).toHaveCount(0);
});

test("Requests opens with waiting, this week and this month (walkthrough V4)", async ({ page }) => {
  await signedInCenter(page, { overview: { pending: 2, confirmed: 3, total: 6, upcoming: 4, upcoming_week: 1, requests_month: 5, confirmed_month: 3, oldest_waiting_at: new Date(Date.now() - 3 * 86400000 - 3600000).toISOString() } });
  await page.goto("/#center-pro/overview");
  await page.getByRole("complementary", { name: "Workspace navigation" }).getByRole("button", { name: "Requests", exact: true }).click();
  const strip = page.getByRole("region", { name: "Requests at a glance" });
  await expect(strip.getByText("Oldest waiting 3 days")).toBeVisible();
  await expect(strip.getByText("4 upcoming in all")).toBeVisible();
  await expect(strip.getByText("5 requests this month")).toBeVisible();
});
