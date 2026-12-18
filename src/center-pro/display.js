// Plain-language display helpers for the center portal (walkthrough Dec 12).

// "America/New_York" -> "Eastern Time"
export function zoneName(timezone) {
  if (!timezone) return "";
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZone: timezone, timeZoneName: "longGeneric" })
      .formatToParts(new Date()).find(item => item.type === "timeZoneName");
    return part?.value || timezone;
  } catch {
    return timezone;
  }
}

// Requests sent without a chosen scan used to read "Please contact me".
export function examLabel(exam) {
  const value = String(exam || "").trim();
  return !value || value === "Please contact me" ? "Scan not chosen. Ask the patient." : value;
}

// {date:"2026-12-11", period:"morning"} -> "Dec 11, 2026, morning"
export function preferenceLabel(value) {
  if (!value || typeof value !== "object") return String(value || "");
  const [year, month, day] = String(value.date || "").split("-").map(Number);
  const date = year && month && day
    ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day)))
    : String(value.date || "");
  const period = value.period === "morning" ? "morning" : value.period === "afternoon" ? "afternoon" : "";
  return [date, period].filter(Boolean).join(", ");
}

// Short form for list rows (walkthrough R1).
export function shortExamLabel(exam) {
  const value = String(exam || "").trim();
  return !value || value === "Please contact me" ? "Not chosen" : value;
}

const DAY = 24 * 60 * 60 * 1000;

// "today", "yesterday", "3 days ago" for when a request arrived (walkthrough I2).
export function receivedLabel(createdAt, now = Date.now()) {
  const days = Math.floor((now - Date.parse(createdAt)) / DAY);
  return Number.isNaN(days) ? "" : days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
}

// A waiting request older than a day risks losing the patient (walkthrough I3).
export function waitingLabel(createdAt, now = Date.now()) {
  const days = Math.floor((now - Date.parse(createdAt)) / DAY);
  return Number.isNaN(days) || days < 1 ? "" : `Waiting ${days} ${days === 1 ? "day" : "days"}`;
}

// True when every preferred date is before today in the center's time zone (walkthrough D2).
export function allPreferencesPassed(windows, timezone, now = new Date()) {
  const dates = (windows || []).map(value => typeof value === "object" ? value?.date : String(value || "").slice(0, 10)).filter(Boolean);
  if (!dates.length) return false;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: timezone || "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return dates.every(date => date < today);
}

// Walkthrough RQ5, C2: a confirmed time shows its whole window, "Dec 24, 2026, 8:00 AM–12:00 PM".
export function appointmentLabel(slot, timezone) {
  if (!slot?.starts_at) return "";
  const start = new Date(slot.starts_at);
  const day = new Intl.DateTimeFormat("en-US", { timeZone: timezone, dateStyle: "medium" }).format(start);
  const clock = (value) => new Intl.DateTimeFormat("en-US", { timeZone: timezone, hour: "numeric", minute: "2-digit" }).format(value);
  return slot.ends_at ? `${day}, ${clock(start)}–${clock(new Date(slot.ends_at))}` : `${day}, ${clock(start)}`;
}
