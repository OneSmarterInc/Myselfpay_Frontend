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
