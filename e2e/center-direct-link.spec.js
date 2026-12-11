import { test, expect } from "@playwright/test";

const center = { id: 1, name: "Synthetic Imaging", role: "owner", timezone: "America/New_York" };

test("direct email portal link opens center sign-in and verifies before workspace access", async ({ page }) => {
  let verified = false;
  const session = () => ({ user: { name: "Desk", is_admin: false }, centers: [center], csrf_token: "a".repeat(32) });
  await page.route("**/api/me", (r) => r.fulfill({ status: 401, json: { error: "Not signed in" } }));
  await page.route("**/api/directory-summary", (r) => r.fulfill({ json: { listing_count: 0 } }));
  await page.route("**/api/center-pro/session**", (r) =>
    r.fulfill({ json: verified ? session() : { user: null, centers: [], csrf_token: "a".repeat(32) } }),
  );
  await page.route("**/api/center-pro/auth/otp/request**", (r) => {
    expect(r.request().postDataJSON().email).toBe("center@example.test");
    return r.fulfill({ json: { challenge: "synthetic-center", detail: "We sent a six-digit code." } });
  });
  await page.route("**/api/center-pro/auth/otp/verify**", (r) => {
    expect(r.request().postDataJSON().code).toBe("123456");
    verified = true;
    return r.fulfill({ json: session() });
  });
  await page.route("**/api/center-pro/overview**", (r) => r.fulfill({ json: { pending: 0, confirmed: 0, total: 0, upcoming: 0 } }));
  await page.route("**/api/center-pro/audit**", (r) => r.fulfill({ json: { count: 0, results: [] } }));
  await page.goto("/center-login");
  await expect(page.getByRole("heading", { name: "Center sign in", exact: true })).toBeVisible();
  await expect(page.getByLabel("Work email")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Find self-pay MRI and CT at imaging centers near you." })).toHaveCount(0);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByLabel("Work email").fill("center@example.test");
  await page.getByRole("button", { name: "Email me a code", exact: true }).click();
  await page.getByLabel("Six-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in", exact: true }).click();
  await expect(page).toHaveURL(/#center-pro\/overview$/);
  await expect(page.getByText("Synthetic Imaging").first()).toBeVisible();
});
