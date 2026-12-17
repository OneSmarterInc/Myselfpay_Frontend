// Walkthrough IN7: plain helpers for the price report, tested on their own.

export function reportQuery(scope, zips = "") {
  const params = new URLSearchParams({ area: scope });
  if (scope === "zips") params.set("zips", (String(zips).match(/\b\d{5}\b/g) || []).join(","));
  return params.toString();
}

export function reportLine(row) {
  if (row.median == null) return row.compared ? "Too few centers to rank" : "No other centers priced";
  // Live check Dec 17: say the larger side, so a high price reads "Higher than 97%", not "Lower than 3%".
  if (row.lower_than_pct >= 50) return `Lower than ${row.lower_than_pct}% of centers`;
  if (row.higher_than_pct != null && row.higher_than_pct > 0) return `Higher than ${row.higher_than_pct}% of centers`;
  return row.lower_than_pct > 0 ? `Lower than ${row.lower_than_pct}% of centers` : "Not lower than any center compared";
}
