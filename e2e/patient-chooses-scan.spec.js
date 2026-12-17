import { test, expect } from "@playwright/test";

// Walkthrough SL6: a link sent without a scan; the patient picks the scan, then the times.
test("a patient link with no scan lets the patient choose one", async ({ page }) => {
  let posted = null;
  await page.route("**/api/center-pro/patient/**", (route) => {
    if (route.request().method() === "POST") {
      posted = route.request().postDataJSON();
      return route.fulfill({ status: 201, json: { reference: "REQ-ABC", detail: "Request received. Staff must confirm an appointment." } });
    }
    return route.fulfill({ json: { center: "Sample Imaging", timezone: "America/New_York", exam: null, price: null, status: "not_requested", reference: null, appointment: null,
      working_hours: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, opens: "07:00:00", closes: "19:00:00", closed: false })),
      offers: [{ id: "4", label: "MRI without contrast", price: "400.00" }, { id: "scan:CT", label: "CT (your listed price)", price: "300.00" }] } });
  });
  await page.goto("/#center-pro/patient/token123");
  await expect(page.getByRole("heading", { name: "Request your scan" })).toBeVisible();
  await page.getByLabel("Scan").selectOption("4");
  await expect(page.locator("dd", { hasText: "$400.00" })).toBeVisible();
  await page.getByRole("button", { name: "Continue to request a time" }).click();
  await page.getByLabel("Your name").fill("Pat Doe");
  const day = (n) => { const d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10); };
  for (let i = 0; i < 3; i++) {
    await page.getByLabel(`Preference ${i + 1} date`).fill(day(3 + i));
    await page.getByLabel(`Preference ${i + 1} period`).selectOption("morning");
  }
  await page.getByRole("button", { name: "Send request to center" }).click();
  await expect(page.getByText("Reference: REQ-ABC")).toBeVisible();
  expect(posted.offer_id).toBe("4");
});
