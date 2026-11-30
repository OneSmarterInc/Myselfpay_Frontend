import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PriceForm } from "../src/CenterWorkspace.jsx";

const center = (extra) => ({ id: "k1", name: "Test Imaging", mri: "", ct: "", other: "", ...extra });
const html = (c) => renderToStaticMarkup(<PriceForm center={c} submissions={[]} live={[]} />);

describe("center portal price form stays focused on editing", () => {
  it("omits redundant stored-price summaries", () => {
    const out = html(center({ mri: "MRI without contrast $450", ct: "CT $300 with contrast" }));
    expect(out).not.toContain("Shown to patients now");
    expect(out).not.toContain("MRI without contrast $450");
    expect(out).not.toContain("CT $300 with contrast");
    expect(out).not.toContain("Live on your listing");
  });
  it("shows nothing extra when the center has no stored price", () => {
    const out = html(center({ mri: "Call for pricing" }));
    expect(out).not.toContain("Shown to patients now");
    expect(out).toContain("Confirm these prices.");
    expect(out).toContain('type="checkbox"');
    expect(out).toContain("Submit prices for review");
  });
});
