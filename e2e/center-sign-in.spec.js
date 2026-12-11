import { test, expect } from "@playwright/test";

const center = { id: 1, name: "Riverside Imaging", role: "owner", timezone: "America/New_York" };

test("a center signs in with its email and a six-digit code", async ({ page }) => {
  let signedIn = false;
  let requested = null;
  await page.route("**/api/me", (route) => route.fulfill({ status: 401, json: { error: "Not signed in" } }));
  await page.route("**/api/center-pro/session**", (route) =>
    route.fulfill({
      json: signedIn
        ? { user: { name: "Desk", is_admin: false }, centers: [center], csrf_token: "a".repeat(32) }
        : { user: null, centers: [], csrf_token: "a".repeat(32) },
    }),
  );
  await page.route("**/api/center-pro/auth/otp/request**", (route) => {
    requested = route.request().postDataJSON();
    return route.fulfill({ json: { challenge: "c1", detail: "We sent a six-digit code to d***@example.test." } });
  });
  await page.route("**/api/center-pro/auth/otp/verify**", (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ challenge: "c1", code: "123456" });
    signedIn = true;
    return route.fulfill({
      json: { user: { name: "Desk", is_admin: false }, centers: [center], csrf_token: "a".repeat(32) },
    });
  });
  await page.route("**/api/center-pro/overview**", (route) =>
    route.fulfill({ json: { pending: 0, confirmed: 0, total: 0, upcoming: 0 } }),
  );
  await page.route("**/api/center-pro/audit**", (route) => route.fulfill({ json: { count: 0, results: [] } }));
  await page.goto("/center-login");
  await expect(page.getByRole("heading", { name: "Center sign in" })).toBeVisible();
  await page.getByLabel("Work email").fill("desk@example.test");
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect.poll(() => requested).toMatchObject({ email: "desk@example.test" });
  await expect(page.getByRole("heading", { name: "Enter your sign-in code" })).toBeVisible();
  await expect(page.getByText("d***@example.test")).toBeVisible();
  await expect(page.getByRole("button", { name: "Verify and sign in" })).toBeDisabled();
  await page.getByLabel("Six-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  await expect(page.getByRole("heading", { name: "Center sign in" })).toHaveCount(0);
  await expect(page.getByText("Riverside Imaging").first()).toBeVisible();
});
