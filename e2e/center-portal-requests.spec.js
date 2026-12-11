import { test, expect } from "@playwright/test";
import { signedInCenter } from "./center-pro.js";

// The portal opens on the overview after sign-in, so a center reaches the list from the Requests tab.
async function openRequests(page) {
  await page.goto("/#center-pro/overview");
  await page.getByRole("navigation", { name: "Requests sections" }).getByRole("link", { name: "Requests", exact: true }).click();
}

const rows = [
  { id: 11, reference: "MSP-AAA", patient_name: "Sam Rivera", exam: "MRI Knee", status: "pending" },
  { id: 12, reference: "MSP-BBB", patient_name: "Jo Chen", exam: "CT Head", status: "pending" },
];

test("the request list filters by status and by search, and opens a request", async ({ page }) => {
  const queries = [];
  await signedInCenter(page, {
    role: "staff",
    requests: rows,
    extra: async (p) => {
      await p.route("**/api/center-pro/centers/*/requests?**", (route) => {
        const url = new URL(route.request().url());
        queries.push(Object.fromEntries(url.searchParams));
        return route.fulfill({ json: { count: rows.length, page: 1, size: 5, results: rows } });
      });
    },
  });
  await openRequests(page);
  await expect(page.getByRole("cell", { name: /MSP-AAA/ })).toBeVisible();
  await expect(page.getByRole("cell", { name: "MRI Knee" })).toBeVisible();
  await page.getByRole("group", { name: "Request status" }).getByRole("button", { name: "Needs scheduling" }).click();
  await expect.poll(() => queries.at(-1)?.status).toBe("pending");
  await page.getByLabel("Search").fill("rivera");
  await expect.poll(() => queries.at(-1)?.search).toBe("rivera");
  await page.getByRole("button", { name: "Details" }).first().click();
  await expect(page).toHaveURL(/#center-pro\/request\/11/);
});

test("an empty list says so and offers to clear the filters", async ({ page }) => {
  await signedInCenter(page, { role: "staff", requests: [] });
  await openRequests(page);
  await expect(page.getByRole("heading", { name: "No matching requests" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Clear filters" })).toBeVisible();
});

test("an expired session returns the center to sign in", async ({ page }) => {
  const session = await signedInCenter(page, { role: "staff", requests: rows });
  await openRequests(page);
  await expect(page.getByRole("cell", { name: /MSP-AAA/ })).toBeVisible();
  session.expired = true;
  await page.evaluate(() => window.dispatchEvent(new Event("pro-session-expired")));
  await expect(page.getByRole("heading", { name: "Center sign in" })).toBeVisible();
});
