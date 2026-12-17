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

test("staff Magic link opens the link screen", async ({ page }) => {
  await signedInCenter(page, {
    role: "staff",
    extra: async (p) => {
      await p.route("**/api/center-pro/centers/*/rescue/offers**", (route) => route.fulfill({ json: [{ id: "scan:MRI", exam: "MRI", label: "MRI (your listed price)", price: "600.00" }] }));
      await p.route((url) => /\/centers\/\d+\/rescue\/?$/.test(url.pathname), (route) => route.request().method() === "GET"
        ? route.fulfill({ json: [{ id: 1, scan: "MRI", price: "600.00", created_at: "2026-12-15T15:00:00Z", expires_at: "2026-12-22T15:00:00Z", status: "requested", booking_id: 7, sent_by: "Sam R." }] })
        : route.fulfill({ status: 201, json: { url: "http://localhost:5173/#center-pro/patient/x", expires_at: "2026-12-24T15:00:00Z", scan: "MRI", price: "600.00", delivery: { email: "sent", text: "not_configured" } } }));
    },
  });
  await page.goto("/#center-pro/overview");
  await page.getByText("Magic link", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "Send a magic link" })).toBeVisible();
  // SL1, SL2: listing prices show up with plain labels.
  await expect(page.getByRole("option", { name: "MRI (your listed price) · $600.00" })).toHaveCount(1);
  // SL5: links already sent.
  await expect(page.getByRole("region", { name: "Magic links sent" }).getByText("Requested")).toBeVisible();
  // SL6: send by email and mobile; text is not set up yet.
  await page.getByLabel("Scan and price").selectOption("scan:MRI");
  await page.getByLabel(/Patient email/).fill("patient@example.test");
  await page.getByLabel(/Patient mobile/).fill("(937) 555-0100");
  await page.getByLabel("The patient agreed to receive this link.").check();
  await page.getByRole("button", { name: "Send magic link" }).click();
  await expect(page.getByText("Email sent. Text messages are not set up yet; copy the link below.", { exact: false })).toBeVisible();
});

