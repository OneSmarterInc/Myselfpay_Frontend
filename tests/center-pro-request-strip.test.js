import { describe, expect, it } from "vitest";
import { waitedFor } from "../src/center-pro/Requests.jsx";

describe("requests strip (walkthrough V4)", () => {
  const now = new Date("2026-12-17T12:00:00Z");
  it("says how long the oldest request has waited", () => {
    expect(waitedFor("2026-12-17T11:30:00Z", now)).toBe("Oldest waiting under an hour");
    expect(waitedFor("2026-12-17T07:00:00Z", now)).toBe("Oldest waiting 5 hours");
    expect(waitedFor("2026-12-16T11:00:00Z", now)).toBe("Oldest waiting 1 day");
    expect(waitedFor("2026-12-14T12:00:00Z", now)).toBe("Oldest waiting 3 days");
    expect(waitedFor(null, now)).toBe("");
  });
});
