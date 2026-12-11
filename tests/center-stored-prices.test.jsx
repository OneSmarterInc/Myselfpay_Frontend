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
    expect(out).toContain("I confirm these are the self-pay prices my center will honor.");
    expect(out).toContain('type="checkbox"');
    expect(out).toContain("Submit prices for review");
  });
});

it("gives every exam all four price columns and retains a pending custom exam",()=>{
 const out=renderToStaticMarkup(<PriceForm center={center({})} submissions={[{entry_key:'k1',exam:'Mammogram',contrast:'unknown',amount_cents:25000,status:'pending'}]} live={[]}/>);
 for(const exam of ['MRI','CT','Ultrasound','X-ray','Mammogram'])for(const label of ['Without contrast','With contrast','Same price with or without contrast','Contrast not specified'])expect(out).toContain(`aria-label="${exam} ${label}"`);
 expect(out).toContain('Add exam');expect(out).toContain('250.00');
});

it("prefills imported starting prices only in contrast-not-specified cells",()=>{
 const out=html(center({mri:"MRI starts at $600",ct:"CT starts at $300",other:"X-ray starts at $400\nDEXA starts at $100"}));
 for(const [exam,amount] of [["MRI","600.00"],["CT","300.00"],["X-ray","400.00"],["DEXA","100.00"]]) {
  expect(out).toMatch(new RegExp(`aria-label="${exam} Contrast not specified"[^>]*value="${amount}"`));
  expect(out).toMatch(new RegExp(`aria-label="${exam} Without contrast"[^>]*value=""`));
 }
});
it("keeps reviewed protocol prices and shows the latest pending edit",()=>{
 const out=renderToStaticMarkup(<PriceForm center={center({mri:"MRI starts at $600"})} live={[{id:'live',entry_key:'k1',exam:'MRI',contrast:'without',amount_cents:70000,price_type:'fixed'}]} submissions={[{entry_key:'k1',exam:'MRI',contrast:'without',amount_cents:75000,status:'pending'}]}/>);
 expect(out).toMatch(/aria-label="MRI Without contrast"[^>]*value="750.00"/);
 expect(out).toMatch(/aria-label="MRI Contrast not specified"[^>]*value="600.00"/);
});
it("does not infer editable prices from arbitrary source dollar amounts",()=>{
 const out=html(center({mri:"MRI contrast supplement $50; call for a quote"}));
 expect(out).toMatch(/aria-label="MRI Contrast not specified"[^>]*value=""/);
});
