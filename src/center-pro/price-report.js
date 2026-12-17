// Walkthrough IN7: plain helpers for the price report, tested on their own.

export function reportQuery(scope, zips = "") {
  const params = new URLSearchParams({ area: scope });
  if (scope === "zips") params.set("zips", (String(zips).match(/\b\d{5}\b/g) || []).join(","));
  return params.toString();
}

export function reportLine(row) {
  if (row.median == null) return row.compared ? "Too few centers to rank" : "No other centers priced";
  if (row.lower_than_pct === 0) return "Not lower than any center compared";
  return `Lower than ${row.lower_than_pct}% of centers`;
}
