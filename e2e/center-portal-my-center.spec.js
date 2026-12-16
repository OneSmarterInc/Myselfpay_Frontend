import { test, expect } from "@playwright/test";
import { signedInCenter } from "./center-pro.js";

// Walkthrough Dec 16 (MC1 to MC4): one My center page with four cards.
const listing = { id: "entry-1", name: "Riverside Imaging", entity: "Imaging center", address: "100 Main St, Dayton, OH 45402", zip: "44122", states: "OH", phone: "+19375550100", source: "https://riverside.example" };

async function myCenter(page, posts) {
  await signedInCenter(page, {
    extra: async (p) => {
      await p.route("**/api/center/dashboard**", (route) => route.fulfill({ json: { email: "desk@example.com", centers: [listing], requests: [], profile_edits: [], center_csrf: "t" } }));
      await p.route("**/api/center-pro/centers/*/emails**", (route) => route.fulfill({ json: { emails: [{ id: 1, email: "desk@example.com", is_default: true }] } }));
      await p.route(/\/api\/zip-state\?zip=/, (route) => {
        const zip = new URL(route.request().url()).searchParams.get("zip");
        return route.fulfill({ json: zip === "44122" ? { zip_code: "44122", state: "OH", town: "Beachwood, OH" } : { zip_code: zip, state: "OH", town: "Dayton, OH" } });
      });
      await p.route("**/api/center/profile**", (route) => { posts.push(route.request().postDataJSON()); return route.fulfill({ json: { message: "Sent for review." } }); });
      await p.route("**/api/center-pro/centers/*/hours**", (route) => route.fulfill({ json: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ weekday: d, opens: "08:00", closes: "17:00", closed: d >= 5 })) }));
      await p.route("**/api/center-pro/centers/*/staff?**", (route) => route.fulfill({ json: { count: 1, results: [{ id: 5, name: "Sam", email: "sam@example.test", active: true }] } }));
    },
  });
}

test("My center shows the listing with the ZIP town, hours, team and recent changes on one page", async ({ page }) => {
  const posts = [];
  await myCenter(page, posts);
  await page.goto("/#center-pro/overview");
  await page.getByRole("complementary", { name: "Workspace navigation" }).getByRole("button", { name: "My center", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your listing" })).toBeVisible();
  await expect(page.getByText("44122 · Beachwood, OH · Ohio")).toBeVisible();
  await expect(page.getByText(/ZIP 44122 is usually Beachwood, OH, but your address says Dayton/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Where requests go" })).toBeVisible();
  await expect(page.getByText("Mon–Fri")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Team" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Add staff" })).toHaveCount(0);
  await page.getByRole("button", { name: "+ Add staff" }).click();
  await expect(page.getByRole("heading", { name: "Add staff" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Recent changes/ })).toBeVisible();
  await expect(page.getByRole("navigation", { name: /sections/ })).toHaveCount(0);
});

test("Edit listing sends every changed field for review in one go", async ({ page }) => {
  const posts = [];
  await myCenter(page, posts);
  await page.goto("/#center-pro/overview");
  await page.getByRole("complementary", { name: "Workspace navigation" }).getByRole("button", { name: "My center", exact: true }).click();
  await page.getByRole("button", { name: "Edit listing" }).click();
  await page.getByLabel("Center name").fill("Riverside Imaging Dayton");
  await page.getByLabel("ZIP code").fill("45402");
  await expect(page.getByText(/ZIP 45402 · Dayton, OH · Ohio/)).toBeVisible();
  await page.getByRole("button", { name: "Send for review" }).click();
  await expect(page.getByText("2 changes were sent for review.")).toBeVisible();
  expect(posts).toEqual([
    { id: "entry-1", field: "name", value: "Riverside Imaging Dayton" },
    { id: "entry-1", field: "zip", value: "45402", state: "OH" },
  ]);
});
