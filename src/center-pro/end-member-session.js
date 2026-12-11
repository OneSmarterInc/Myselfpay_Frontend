// A center signing in on a device ends any member session there, so the two never share a browser.
// It reads the member session first because the member logout needs that session's CSRF token.
export async function endMemberSession(fetcher = fetch) {
  try {
    const base = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");
    const me = await fetcher(base + "/me", {
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!me.ok) return false;
    const body = await me.json();
    if (!body?.member || body.member.tenant === "guest" || !body.csrf) return false;
    await fetcher(base + "/logout", {
      method: "POST",
      credentials: "include",
      headers: { Accept: "application/json", "Content-Type": "application/json", "X-CSRF-Token": body.csrf },
      body: "{}",
    });
    return true;
  } catch {
    return false;
  }
}
