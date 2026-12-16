import { test, expect } from "@playwright/test";
import { signedInCenter } from "./center-pro.js";

// End-of-review fixes from the Dec 16 live check (E2, E3, E9, E10, E11).
const day = 24 * 60 * 60 * 1000;
const waiting = [{ id: 21, reference: "MSP-OLD", patient_name: "Pat Old", exam: "MRI Knee", status: "pending", price: null, price_basis: "", created_at: new Date(Date.now() - 3 * day).toISOString(), preferred_windows: [{ date: "2020-01-06", period: "morning" }] }];

async function openFromSidebar(page, name) {
  await page.goto("/#center-pro/overview");
  await page.getByRole("complementary", { name: "Workspace navigation" }).getByRole("button", { name, exact: true }).click();
}

test("a passed preferred date says so in the list, and empty sections line up with their title", async ({ page }) => {
  await signedInCenter(page, {
    role: "staff",
    extra: async (p) => p.route("**/api/center-pro/centers/*/requests?**", (route) => {
      const view = new URL(route.request().url()).searchParams.get("view");
      const results = view === "waiting" ? waiting : [];
      return route.fulfill({ json: { count: results.length, results } });
    }),
  });
  await openFromSidebar(page, "Requests");
  await expect(page.getByText(/Prefers .* · passed/)).toBeVisible();
  const empty = page.getByText("No upcoming appointments.");
  const title = page.getByRole("heading", { name: /Upcoming appointments/ });
  const [emptyBox, titleBox] = [await empty.boundingBox(), await title.boundingBox()];
  expect(Math.abs(emptyBox.x - titleBox.x)).toBeLessThan(4);
});

test("staff Self-pay links opens the link screen", async ({ page }) => {
  await signedInCenter(page, {
    role: "staff",
    extra: async (p) => p.route("**/api/center-pro/centers/*/rescue/offers**", (route) => route.fulfill({ json: [{ id: 3, exam: "MRI Brain", price: "600.00" }] })),
  });
  await page.goto("/#center-pro/overview");
  await page.getByText("Self-pay links").click();
  await expect(page.getByRole("heading", { name: "Create a self-pay link" })).toBeVisible();
  await expect(page.getByRole("option", { name: /MRI Brain/ })).toHaveCount(1);
});

