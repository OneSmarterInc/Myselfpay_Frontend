import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PriceForm, scrapeDate } from "../src/CenterWorkspace.jsx";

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

it("gives every exam two price columns (walkthrough SP1) and retains a pending custom exam",()=>{
 const out=renderToStaticMarkup(<PriceForm center={center({})} submissions={[{entry_key:'k1',exam:'Mammogram',contrast:'unknown',amount_cents:25000,status:'pending'}]} live={[]}/>);
 for(const exam of ['MRI','CT','Ultrasound','X-ray','Mammogram'])for(const label of ['Price','With contrast (if different)'])expect(out).toContain(`aria-label="${exam} ${label}"`);
 expect(out).toContain('Add exam');expect(out).toContain('250.00');
});

it("prefills imported starting prices under Price, not With contrast",()=>{
 const out=html(center({mri:"MRI starts at $600",ct:"CT starts at $300",other:"X-ray starts at $400\nDEXA starts at $100"}));
 for(const [exam,amount] of [["MRI","600.00"],["CT","300.00"],["X-ray","400.00"],["DEXA","100.00"]]) {
  expect(out).toMatch(new RegExp(`aria-label="${exam} Price"[^>]*value="${amount}"`));
  expect(out).toMatch(new RegExp(`aria-label="${exam} With contrast \\(if different\\)"[^>]*value=""`));
 }
});
it("keeps reviewed protocol prices and shows the latest pending edit",()=>{
 const out=renderToStaticMarkup(<PriceForm center={center({mri:"MRI starts at $600"})} live={[{id:'live',entry_key:'k1',exam:'MRI',contrast:'without',amount_cents:70000,price_type:'fixed'}]} submissions={[{entry_key:'k1',exam:'MRI',contrast:'without',amount_cents:75000,status:'pending'}]}/>);
 expect(out).toMatch(/aria-label="MRI Price"[^>]*value="750.00"/);
 expect(out).toContain("Also listed: $600.00 (contrast not specified)");
});
it("does not infer editable prices from arbitrary source dollar amounts",()=>{
 const out=html(center({mri:"MRI contrast supplement $50; call for a quote"}));
 expect(out).toMatch(/aria-label="MRI Price"[^>]*value=""/);
});

it("dates every price: found, checked or updated (live check, Dec 17)",()=>{
 expect(scrapeDate({main_data_values:{scraper_date:'12/01/2026'}})).toBe('Dec 1, 2026');
 expect(scrapeDate({checked:'2026-11-20'})).toBe('Nov 20, 2026');
 expect(scrapeDate({scraper_date:'12/01/2026'})).toBe('Dec 1, 2026');
 expect(scrapeDate({})).toBe('');
 const out=renderToStaticMarkup(<PriceForm center={{id:'k1',name:'T',main_data_values:{center_price:'MRI starts at $600',scraper_date:'12/01/2026'}}} live={[{id:'l',entry_key:'k1',exam:'CT',contrast:'without',amount_cents:30000,price_type:'fixed',confirmed:true,updated:Date.UTC(2026,11,9,15)/1000}]} submissions={[]}/>);
 expect(out).toContain('From your website · found Dec 1, 2026');
 expect(out).toContain('You sent this · updated Dec 9, 2026');
});

it("shows price cards in the portal, with the hospital range (walkthrough V3)",async()=>{
 const { PricePositionContext } = await import("../src/center-pro/usePricePosition.js");
 const position={loading:false,data:{ohio:true,prices:{MRI:600,CT:300},rows:[{scan:"MRI",price:600,median:1084,low:621,p25:1084,p75:1818,high:9971,compared:true}]}};
 const out=renderToStaticMarkup(<PricePositionContext.Provider value={position}><PriceForm center={{id:'k1',name:'T',main_data_values:{center_price:'MRI starts at $600\nCT starts at $300',scraper_date:'12/01/2026'}}} live={[]} submissions={[]}/></PricePositionContext.Provider>);
 expect(out).toContain('Members see: MRI from $600 · CT from $300');
 expect(out).toContain('45% below</strong> the Ohio hospital median $1,084');
 expect(out).toContain('No hospital prices nearby');
 expect(out).toContain('From your website · found Dec 1, 2026');
 expect(out).toContain('Edit or add prices');
 expect(out).not.toContain('<table');
});
