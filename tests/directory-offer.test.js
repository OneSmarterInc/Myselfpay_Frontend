import { it, expect } from "vitest";
import {
  directoryOffer,
  storedPrices,
  cardPriceSummary,
  mostPricesFirst,
  availablePriceCount,
  highestDisplayedPrice,
} from "../src/directory-offer.js";
import { originalUI } from "../src/original-ui.js";

it("renders directory centers with the standard card, comparison and real booking identity", () => {
  const entry = {
    name: "Synthetic Center",
    booking_id: "real-center-id",
    area: "Ohio",
    source: "https://example.com",
    checked: "2026-10-30",
    phone_number: "5135550123",
  };
  const offer = directoryOffer(entry);
  expect(offer.amount).toBeNull();
  expect(directoryOffer({ ...entry, distance_miles: 12 }).id).toBe(offer.id);
  const state = {
    selected: [offer.id],
    location: "National",
    mod: "",
    messages: [],
    searched: true,
    nearbyUnpriced: [entry],
  };
  const ui = originalUI({
    state,
    offers: [offer],
    DIRECTORY: [entry],
    results: [],
  });
  const html = ui.search();
  expect(html).toContain('type="checkbox"');
  expect(html).toContain("Price on request");
  expect(html).not.toContain("Price includes");
  expect(html).toContain("Order required. Ask how to send it");
  expect(html).toContain('data-appointment="real-center-id"');
  expect(html).not.toContain('href="tel:');
  expect(html).toContain('data-chr="directory-real-center-id"');
  expect(html).toContain('CHR index');
  expect(html).not.toContain("Facilities to contact for a quote");
  expect(html).toContain('data-booking-offer=""');
  expect(html).toContain("View details");
  expect(ui.compare()).toContain("Synthetic Center");
  expect(ui.detail(offer.id)).not.toContain("Listing unavailable");
  const directory = ui.directoryRows([entry]);
  expect(directory).toContain('<details class="lead">');
  expect(directory).toContain("<strong>Synthetic Center</strong>");
  expect(directory).toContain("See prices");
  expect(directory).toContain("Directions");
  expect(directory).toContain("Provider source");
});

it("shows stored service prices with protocol and screening restrictions intact", () => {
  const entry = {
    name: "Stored price center",
    booking_id: "priced",
    checked: "2026-10-01",
    mri: "$399 per noncontrast scan/body region",
    ct: "RESTRICTED: coronary calcium-scoring screening CT $79",
    other: "Ultrasound from $115; X-ray from $33",
  };
  const offer = directoryOffer(entry);
  const state = {
    selected: [offer.id],
    location: "National",
    mod: "",
    messages: [],
    searched: true,
    nearbyUnpriced: [entry],
  };
  const ui = originalUI({
    state,
    offers: [offer],
    DIRECTORY: [entry],
    results: [],
  });
  expect(ui.price(offer)).toBe(
    "MRI: $399 per noncontrast scan/body region\nCT: RESTRICTED: coronary calcium-scoring screening CT $79\nOther imaging: Ultrasound from $115; X-ray from $33",
  );
  expect(ui.search()).not.toContain("Ask for a price");
  expect(ui.search()).toContain("Published prices · confirm scope");
  expect(ui.detail(offer.id)).toContain("screening CT $79");
  expect(cardPriceSummary(offer)).toBe("MRI: $399\nCT: $79 (screening only)");
  expect(ui.search()).not.toContain("Ultrasound from $115");
  expect(ui.detail(offer.id)).toContain("Ultrasound from $115");
  expect(ui.compare()).toContain("noncontrast scan/body region");
  expect(ui.compare()).toContain("Compare facilities");
  expect(ui.compare()).toContain("MRI: $399");
  expect(ui.compare()).toContain("Ask the facility");
  expect(storedPrices(entry, "MRI")).toEqual([
    { service: "MRI", text: entry.mri },
  ]);
  expect(
    directoryOffer({ ...entry, mri: "Quote required" }, { mod: "MRI" })
      .published_prices,
  ).toEqual([]);
  expect(offer.amount).toBeNull();
});

it("keeps starting prices and explicit ranges concise without turning fees into exam prices", () => {
  expect(
    cardPriceSummary(
      directoryOffer({
        name: "Starting",
        mri: "From $265 without contrast",
        ct: "From $130 without contrast",
      }),
    ),
  ).toBe("MRI: $265 onwards\nCT: $130 onwards");
  expect(
    cardPriceSummary(
      directoryOffer({ name: "Range", mri: "$400–$600 depending on exam" }),
    ),
  ).toBe("MRI: $400 onwards");
  expect(
    cardPriceSummary(
      directoryOffer({
        name: "Fees",
        mri: "Scan $500 plus a $100 reading fee",
      }),
    ),
  ).toBe("MRI: $500");
});

it("escapes stored price descriptions before rendering them", () => {
  const entry = {
    name: "Synthetic",
    booking_id: "escape",
    mri: "$500 <img src=x onerror=alert(1)>",
    checked: "",
  };
  const offer = directoryOffer(entry);
  const ui = originalUI({
    state: { selected: [], location: "National" },
    offers: [offer],
    DIRECTORY: [],
    results: [],
  });
  expect(ui.detail(offer.id)).toContain("&lt;img");
  expect(ui.detail(offer.id)).not.toContain("<img src=x");
});

it("shows the stored MRI price and contrast supplement on the search card", () => {
  const entry = {
    name: "Advantage Diagnostics � Columbus South",
    booking_id: "columbus-south",
    mri: "MRI $400; studies ordered with contrast +$100. Specialized protocols have separate prices.",
    ct: "Not listed at this branch",
    other: "Routine X-ray $100",
  };
  const offer = directoryOffer(entry);
  const summary = "MRI: $400";
  expect(cardPriceSummary(offer)).toBe(summary);
  const ui = originalUI({
    state: {
      selected: [],
      location: "Ohio",
      mod: "",
      searched: true,
      messages: [],
    },
    offers: [offer],
    results: [offer],
    DIRECTORY: [entry],
  });
  expect(ui.search()).toContain("$400");
  expect(ui.search()).not.toContain("+$100");
  expect(ui.detail(offer.id)).toContain("+$100");
  expect(ui.search()).not.toContain("MRI: See price details");
  expect(ui.detail(offer.id)).toContain("Routine X-ray $100");
});

it("prefers without contrast even when the with-contrast price is listed first", () => {
  const offer = directoryOffer({
    name: "Contrast choices",
    mri: "$800 with contrast; $750 without contrast; $850 with/without",
    ct: "With contrast $500; Without contrast $400; With and without $600",
  });
  expect(cardPriceSummary(offer)).toBe("MRI: $750\nCT: $400");
});
it("uses with contrast next and marks ranges onwards", () => {
  expect(
    cardPriceSummary(
      directoryOffer({
        name: "Fallback",
        mri: "With contrast $800; With and without $850",
        ct: "$500 to $700 depending on exam",
      }),
    ),
  ).toBe("MRI: $800\nCT: $500 onwards");
  expect(
    cardPriceSummary(
      directoryOffer({ name: "Range", mri: "Without contrast $500\u2013$700" }),
    ),
  ).toBe("MRI: $500 onwards");
});
it("does not present standalone supplements as exam prices", () => {
  expect(
    cardPriceSummary(
      directoryOffer({ name: "Fee", mri: "Contrast surcharge $100" }),
    ),
  ).toBe("MRI: See price details");
});

it("marks ranges with a currency symbol only on the lower endpoint", () => {
  expect(
    cardPriceSummary(
      directoryOffer({ name: "Range", mri: "$500 to 700", ct: "$300-450" }),
    ),
  ).toBe("MRI: $500 onwards\nCT: $300 onwards");
});


it("shows the lowest workbook price once per scan type", () => {
  const offer=directoryOffer({name:"Workbook Center",workbook_prices:true,price_verification:"unverified",mri:"Without contrast $499; with contrast $599",ct:"$200",other:"Ultrasound $150"});
  expect(cardPriceSummary(offer)).toBe("MRI $499 without contrast\nCT $200\nUltrasound $150");
});


it("removes workbook source commentary while retaining starting prices and scan names",()=>{
 const offer=directoryOffer({workbook_prices:true,mri:"$265 — UNVERIFIED source price(s); scan and conditions below.\nFrom $265 without contrast",ct:"$130 — UNVERIFIED source price(s); scan and conditions below.\nFrom $130 without contrast",other:"$140 / $115 / $33 — UNVERIFIED source price(s); scan and conditions below.\nMammogram from $140; ultrasound from $115 (most body parts); X-ray from $33 (2 views)"});
 expect(cardPriceSummary(offer)).toBe("MRI from $265 without contrast\nCT from $130 without contrast\nMammogram from $140\nUltrasound from $115\nX-ray from $33");
});
it("does not invent contrast and keeps combined protocols and ranges",()=>{
 expect(cardPriceSummary(directoryOffer({workbook_prices:true,mri:"$330",ct:"With and without contrast $300–$450"}))).toBe("MRI $330\nCT from $300 with and without contrast");
});


it("defaults to the most distinct available prices and keeps missing prices last",()=>{
 const empty=directoryOffer({name:"Empty"});
 const single=directoryOffer({name:"Single",mri:"$350",workbook_prices:true});
 const many=directoryOffer({name:"Many",mri:"Without contrast $400; with contrast $500",ct:"$300",other:"X-ray $33",workbook_prices:true});
 const tied=directoryOffer({name:"Tied",ct:"$200",workbook_prices:true});
 expect(availablePriceCount(many)).toBe(3);
 expect(mostPricesFirst([empty,single,many,tied]).map(o=>o.entry.name)).toEqual(["Many","Single","Tied","Empty"]);
 expect(availablePriceCount(directoryOffer({mri:"$265 — UNVERIFIED source price(s)\nFrom $265 without contrast",workbook_prices:true}))).toBe(1);
});


it("selects numeric minimums across repeated prices without changing the source",()=>{
 const entry={workbook_prices:true,mri:"$3430.44; $3651.96; $5782.14; $3338.40; $3338.40",ct:"$3688.62; $2389.92; $4557.54",other:"X-ray $100; X-ray $80"};
 const offer=directoryOffer(entry);
 expect(cardPriceSummary(offer)).toBe("MRI $3338.40\nCT $2389.92\nX-ray $80");
 expect(offer.entry.mri).toBe(entry.mri);
});


it("ranks four priced scan types ahead of many repeated MRI and CT prices",()=>{
 const kootenai=directoryOffer({name:"Kootenai",workbook_prices:true,mri:"$1384.50; $1500; $2000; $3000",ct:"$862.50; $900; $1100"});
 const postFalls=directoryOffer({name:"Post Falls",workbook_prices:true,mri:"$550 without contrast",ct:"$500 without contrast",other:"Ultrasound $499; X-ray $95"});
 expect(availablePriceCount(kootenai)).toBe(2);expect(availablePriceCount(postFalls)).toBe(4);
 expect(mostPricesFirst([kootenai,postFalls])[0]).toBe(postFalls);
 const entries=[kootenai.entry,postFalls.entry];
 const ui=originalUI({state:{searched:true,selected:[],location:"Boise City, ID",sort:"distance",nearToMe:false,messages:[],nearbyUnpriced:entries},DIRECTORY:entries,offers:[kootenai,postFalls],results:[]});
 const html=ui.search();expect(html.indexOf('<h3>Post Falls</h3>')).toBeLessThan(html.indexOf('<h3>Kootenai</h3>'));
});


it("uses the highest displayed scan price for CHR comparison and no price returns null",()=>{
 const heartland=directoryOffer({workbook_prices:true,mri:"$575",ct:"$325",other:"Ultrasound $150; X-ray $60"});
 expect(highestDisplayedPrice(heartland)).toBe(575);
 expect(highestDisplayedPrice(directoryOffer({workbook_prices:true,mri:"$300",ct:"$400",other:"Ultrasound $750"}))).toBe(750);
 expect(highestDisplayedPrice(directoryOffer({mri:"Quote required"}))).toBeNull();
});

it("highest displayed price includes the upper end of a mapped range", () => {
  expect(highestDisplayedPrice({type:"range",amount:100,max:700,entry:{}})).toBe(700);
});
