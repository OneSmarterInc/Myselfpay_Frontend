import { describe, expect, it } from "vitest";
import { mergeSameMoment, activityWhen } from "../src/center-pro/activity.js";

describe("walkthrough RA3 and RA4", () => {
  it("merges two appointment changes to one request in the same minute", () => {
    const rows = mergeSameMoment([
      { id: "a", action: "appointment.alternative_time", reference: "REQ-1", created_at: "2026-12-09T11:09:20Z" },
      { id: "b", action: "appointment.confirmed", reference: "REQ-1", created_at: "2026-12-09T11:09:05Z" },
      { id: "c", action: "appointment.confirmed", reference: "REQ-2", created_at: "2026-12-09T11:09:01Z" },
    ]);
    expect(rows.map((r) => r.id)).toEqual(["a", "c"]);
    expect(rows[0].mergedLabel).toBe("Appointment confirmed at a new time");
  });
  it("leaves the year off dates in the current year", () => {
    const now = new Date();
    expect(activityWhen(now.toISOString(), "America/New_York")).not.toContain(String(now.getFullYear()));
    expect(activityWhen("2020-03-04T15:00:00Z", "America/New_York")).toContain("2020");
  });
});
