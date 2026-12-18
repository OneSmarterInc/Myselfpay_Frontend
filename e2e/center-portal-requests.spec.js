import { test, expect } from "@playwright/test";
import { signedInCenter } from "./center-pro.js";

// Walkthrough Dec 16 (R1): Requests is one page in the sidebar with three sections.
async function openRequests(page) {
  await page.goto("/#center-pro/overview");
  await page.getByRole("complementary", { name: "Workspace navigation" }).getByRole("button", { name: "Requests", exact: true }).click();
}

const day = 24 * 60 * 60 * 1000;
const rows = [
  { id: 11, reference: "MSP-AAA", patient_name: "Sam Rivera", exam: "MRI Knee", status: "pending", price: "600.00", price_basis: "listed", created_at: new Date(Date.now() - 3 * day).toISOString(), preferred_windows: [{ date: "2027-01-05", period: "morning" }] },
  { id: 12, reference: "MSP-BBB", patient_name: "Jo Chen", exam: "CT Head", status: "pending", price: null, price_basis: "", created_at: new Date().toISOString(), preferred_windows: [] },
];

function serve(queries, byView) {
  return async (p) => {
    await p.route("**/api/center-pro/centers/*/requests?**", (route) => {
      const params = Object.fromEntries(new URL(route.request().url()).searchParams);
      queries.push(params);
      const results = (byView[params.view] || []).filter((row) => !params.search || JSON.stringify(row).toLowerCase().includes(params.search.toLowerCase()));
      return route.fulfill({ json: { count: results.length, page: 1, size: 20, results } });
    });
  };
}

test("one Requests page shows waiting, upcoming and past sections with patient, scan, price and wait", async ({ page }) => {
  const queries = [];
  await signedInCenter(page, { role: "staff", requests: rows, extra: serve(queries, { waiting: rows, upcoming: [], past: [{ ...rows[1], id: 13, reference: "MSP-OLD", patient_name: "Ann Old", status: "closed" }] }) });
  await openRequests(page);
  await expect(page).toHaveURL(/#center-pro\/requests/);
  const waiting = page.getByRole("region", { name: "Waiting for a time" });
  await expect(waiting.getByRole("cell", { name: /Sam Rivera/ })).toBeVisible();
  await expect(waiting.getByRole("cell", { name: "MRI Knee" })).toBeVisible();
  await expect(waiting.getByRole("cell", { name: /\$600(?!\.)/ })).toBeVisible();
  await expect(waiting.getByText("Waiting 3 days")).toBeVisible();
  await expect(waiting.getByRole("cell", { name: /Not quoted/ })).toBeVisible();
  await expect.poll(() => queries.find((q) => q.view === "waiting")?.ordering).toBe("created_at");
  await expect(page.getByRole("region", { name: "Upcoming appointments" }).getByText("No upcoming appointments.")).toBeVisible();
  await expect(page.getByRole("group", { name: "Request status" })).toHaveCount(0);
  const past = page.getByRole("group", { name: "Past and closed" });
  await past.getByText("Past and closed").click();
  await past.getByLabel("Search").fill("old");
  await expect.poll(() => queries.filter((q) => q.view === "past").at(-1)?.search).toBe("old");
  await expect(past.getByRole("cell", { name: /Ann Old/ })).toBeVisible();
  await waiting.getByRole("button", { name: "Schedule" }).first().click();
  await expect(page).toHaveURL(/#center-pro\/request\/11/);
});

test("empty sections say so", async ({ page }) => {
  await signedInCenter(page, { role: "staff", requests: [], extra: serve([], {}) });
  await openRequests(page);
  await expect(page.getByText("No requests are waiting. New patient requests appear here.")).toBeVisible();
  await expect(page.getByText("No upcoming appointments.")).toBeVisible();
});

test("an expired session returns the center to sign in", async ({ page }) => {
  const session = await signedInCenter(page, { role: "staff", requests: rows, extra: serve([], { waiting: rows }) });
  await openRequests(page);
  await expect(page.getByRole("cell", { name: /Sam Rivera/ })).toBeVisible();
  session.expired = true;
  await page.evaluate(() => window.dispatchEvent(new Event("pro-session-expired")));
  await expect(page.getByRole("heading", { name: "Center sign in" })).toBeVisible();
});
