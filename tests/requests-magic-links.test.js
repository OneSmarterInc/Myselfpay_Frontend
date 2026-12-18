import { it, expect } from "vitest";
import { money } from "../src/center-pro/components.jsx";
import { appointmentLabel } from "../src/center-pro/display.js";
import { confirmedNote } from "../src/center-pro/RequestDetails.jsx";

it("shows whole dollars without cents (RQ6)", () => {
  expect(money("300.00")).toBe("$300");
  expect(money(1084.2)).toBe("$1,084.20");
  expect(money("1500")).toBe("$1,500");
  expect(money(null)).toBe("Quote required");
});

it("shows a confirmed window from start to end (RQ5, C2)", () => {
  const slot = { starts_at: "2026-12-24T13:00:00Z", ends_at: "2026-12-24T17:00:00Z" };
  expect(appointmentLabel(slot, "America/New_York")).toBe("Dec 24, 2026, 8:00 AM–12:00 PM");
  expect(appointmentLabel({ starts_at: slot.starts_at }, "America/New_York")).toBe("Dec 24, 2026, 8:00 AM");
});

it("says what the patient was told (C1)", () => {
  expect(confirmedNote({ email: "sent", text: "not_requested" })).toBe("Appointment confirmed. We emailed the patient.");
  expect(confirmedNote({ email: "sent", text: "sent" })).toBe("Appointment confirmed. We emailed and texted the patient.");
  expect(confirmedNote({ email: "failed", text: "not_configured" })).toBe("Appointment confirmed. We could not notify the patient. Call them with the time.");
  expect(confirmedNote(null)).toBe("Appointment confirmed. Patient notification has not been sent.");
});
