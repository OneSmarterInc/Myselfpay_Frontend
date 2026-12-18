import { test, expect } from "@playwright/test";

// Walkthrough SL7: a patient asks a center for a magic link from the Request a time dialog.
async function openRequestDialog(page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Search prices", exact: true }).click();
  await page.getByRole("button", { name: "Try sample: knee MRI in Cincinnati" }).click();
  await page.locator("[data-detail]").first().click();
  await page.locator("[data-appointment]").first().click();
  await expect(page.getByRole("heading", { name: /^Request a time at / })).toBeVisible();
}

test("a center that takes magic links offers one by email", async ({ page }) => {
  let posted = null;
  await page.route(/\/api\/center-pro\/magic-link/, async (route) => {
    const request = route.request();
    if (request.method() === "GET") {
      expect(new URL(request.url()).searchParams.get("listing")).toBeTruthy();
      return route.fulfill({ json: { available: true, text: false } });
    }
    posted = request.postDataJSON();
    return route.fulfill({ status: 201, json: { center: "Sample Imaging", expires_at: "2026-12-25T00:00:00Z", delivery: { email: "sent", text: "not_requested" } } });
  });
  await page.route(/\/api\/center-pro\/session/, (route) => route.fulfill({ json: { csrf_token: "a".repeat(32) } }));
  await openRequestDialog(page);
  await expect(page.getByRole("heading", { name: "Or get a magic link" })).toBeVisible();
  await expect(page.getByLabel("Mobile")).toHaveCount(0);
  const send = page.getByRole("button", { name: "Send me a magic link" });
  await expect(send).toBeDisabled();
  await page.getByLabel("Email").fill("pat@example.test");
  await send.click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await expect(page.locator(".magic-link-request")).toContainText("We sent a magic link from Sample Imaging.");
  expect(posted.email).toBe("pat@example.test");
  expect(posted.phone).toBe("");
  await expect(page.getByRole("button", { name: "Continue with my phone", exact: true })).toBeVisible();
});

test("a center without magic links shows only the phone sign-in", async ({ page }) => {
  await page.route(/\/api\/center-pro\/magic-link/, (route) => route.fulfill({ json: { available: false, text: false } }));
  await openRequestDialog(page);
  await expect(page.getByRole("button", { name: "Continue with my phone", exact: true })).toBeVisible();
  await expect(page.locator(".magic-link-request")).toHaveCount(0);
});

test("an error from the server is shown and the patient can retry", async ({ page }) => {
  await page.route(/\/api\/center-pro\/session/, (route) => route.fulfill({ json: { csrf_token: "a".repeat(32) } }));
  await page.route(/\/api\/center-pro\/magic-link/, (route) => route.request().method() === "GET"
    ? route.fulfill({ json: { available: true, text: true } })
    : route.fulfill({ status: 400, json: { detail: "We already sent you links for this center today. Check your email or texts, or try again tomorrow." } }));
  await openRequestDialog(page);
  await expect(page.getByLabel("Mobile")).toBeVisible();
  await page.getByLabel("Mobile").fill("9375550100");
  await page.getByRole("button", { name: "Send me a magic link" }).click();
  await expect(page.getByRole("alert")).toContainText("already sent you links");
  await expect(page.getByRole("button", { name: "Send me a magic link" })).toBeEnabled();
});
