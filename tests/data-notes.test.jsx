import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HospitalPricesNote, ScanCountsNote } from "../src/center-pro/DataNotes.jsx";

describe("inline data notes", () => {
  it("explains hospital prices and the center cut-off in place", () => {
    const html = renderToStaticMarkup(<HospitalPricesNote />);
    expect(html).toContain("<details");
    expect(html).toContain("CMS Hospital Price Transparency rule");
    expect(html).toContain("hospital prices above your own price");
    expect(html).toContain("$100 and above");
  });
  it("gives members the $100 rule without center wording", () => {
    const html = renderToStaticMarkup(<HospitalPricesNote center={false} />);
    expect(html).not.toContain("your own price");
    expect(html).toContain("$100 and above");
  });
  it("separates actual counts from estimates for scans", () => {
    const html = renderToStaticMarkup(<ScanCountsNote />);
    expect(html).toContain("2022 to 2024: actual counts.");
    expect(html).toContain("2025 and 2026: estimates.");
    expect(html).toContain("href=\"/data-sources\"");
  });
});
