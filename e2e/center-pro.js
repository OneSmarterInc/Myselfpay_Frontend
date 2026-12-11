// Shared mocks for the live center portal (/api/center-pro). A center is signed in with a synthetic session.
export const center = { id: 1, name: "Riverside Imaging", role: "owner", timezone: "America/New_York" };
const csrf = "a".repeat(32);

export async function signedInCenter(page, { role = "owner", requests = [], overview, extra } = {}) {
  const me = { ...center, role };
  const control = { expired: false };
  // Anything a page asks for that a spec does not mock gets an empty answer, so the real backend never signs the center out.
  await page.route("**/api/center-pro/**", (route) => route.fulfill({ json: { count: 0, results: [] } }));
  await page.route("**/api/me", (route) => route.fulfill({ status: 401, json: { error: "Not signed in" } }));
  await page.route("**/api/notifications**", (route) => route.fulfill({ json: { notifications: [], unread: 0 } }));
  await page.route("**/api/center-pro/session**", (route) =>
    route.fulfill({
      json: control.expired
        ? { user: null, centers: [], csrf_token: csrf }
        : { user: { name: "Desk", is_admin: false }, centers: [me], csrf_token: csrf },
    }),
  );
  await page.route("**/api/center-pro/centers/*/overview**", (route) =>
    route.fulfill({ json: overview || { pending: requests.filter((r) => r.status === "pending").length, confirmed: requests.filter((r) => r.status === "confirmed").length, total: requests.length, upcoming: 0 } }),
  );
  await page.route("**/api/center-pro/centers/*/audit**", (route) => route.fulfill({ json: { count: 0, results: [] } }));
  await page.route("**/api/center-pro/centers/*/requests?**", (route) =>
    route.fulfill({ json: { count: requests.length, page: 1, size: 5, results: requests } }),
  );
  if (extra) await extra(page);
  return control;
}
