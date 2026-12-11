import { describe, expect, it, vi } from "vitest";
import { endMemberSession } from "../src/center-pro/end-member-session.js";

const reply = (status, json) => ({ ok: status >= 200 && status < 300, status, json: async () => json });

describe("a center sign-in ends the member session on the device", () => {
  it("logs the member out with that session's CSRF token", async () => {
    const calls = [];
    const fetcher = vi.fn(async (url, options = {}) => {
      calls.push([url, options.method || "GET", options.headers?.["X-CSRF-Token"]]);
      return url.endsWith("/me") ? reply(200, { member: { id: "m1", tenant: "selfpay" }, csrf: "tok" }) : reply(200, { ok: true });
    });
    expect(await endMemberSession(fetcher)).toBe(true);
    expect(calls).toEqual([
      ["/api/me", "GET", undefined],
      ["/api/logout", "POST", "tok"],
    ]);
  });

  it("does nothing when nobody or only a guest is signed in", async () => {
    const none = vi.fn(async () => reply(401, { error: "Not signed in" }));
    expect(await endMemberSession(none)).toBe(false);
    expect(none).toHaveBeenCalledTimes(1);
    const guest = vi.fn(async () => reply(200, { member: { tenant: "guest" }, csrf: "tok" }));
    expect(await endMemberSession(guest)).toBe(false);
    expect(guest).toHaveBeenCalledTimes(1);
  });

  it("never throws when the network fails", async () => {
    expect(await endMemberSession(async () => { throw new Error("offline"); })).toBe(false);
  });
});
