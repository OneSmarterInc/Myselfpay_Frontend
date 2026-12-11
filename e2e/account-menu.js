// The header has one account control; its menu holds My requests, Profile, Center dashboard and Sign out.
export async function chooseFromAccountMenu(page, name) {
  await page.locator("#accountMenuButton").click();
  await page.getByRole("menuitem", { name, exact: true }).click();
  // Signing out now asks "Log out?" first; accept it so specs continue as before.
  if (name === "Sign out") await page.getByRole("dialog", { name: "Log out?", exact: true }).getByRole("button", { name: "Log out", exact: true }).click();
}
