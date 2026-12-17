import { describe, expect, it } from "vitest";
import { headline, hospitalMedian, lowestPrices, startingPrices, membersSee, percentBelow, scanOf, wholeDollars } from "../src/center-pro/price-position.js";

describe("price position (walkthrough O3, SP2, SP3, HC1, HC2, HC4)", () => {
  it("reads the scan from a label", () => {
    expect(scanOf("MRI Brain without contrast")).toBe("MRI");
    expect(scanOf("CT · head")).toBe("CT");
    expect(scanOf("X-ray chest")).toBe("X-ray");
    expect(scanOf("Xray")).toBe("X-ray");
  });
  it("keeps the lowest real price per scan", () => {
    expect(lowestPrices([{ mod: "MRI", amount: 700 }, { mod: "MRI", amount: 600 }, { mod: "CT", amount: 300 }, { mod: "CT", amount: null }, { mod: "PET", type: "quote", amount: 50 }]))
      .toEqual({ MRI: 600, CT: 300 });
  });
  it("takes the median of each hospital's cash price for the scan", () => {
    const result = { hospitals: [1200, 900, 1084, 3000].map(cash_price => ({ prices: { MRI: { cash_price } } })).concat([{ prices: { CT: { cash_price: 400 } } }]) };
    expect(hospitalMedian(result, "MRI")).toEqual({ median: 1142, count: 4, low: 900, p25: 1038, p75: 1650, high: 3000 });
    expect(hospitalMedian(result, "CT")).toMatchObject({ median: 400, count: 1, low: 400, high: 400 });
    expect(hospitalMedian({ hospitals: [] }, "MRI")).toBeNull();
  });
  it("says how much lower, only when lower", () => {
    expect(percentBelow(600, 1084)).toBe(45);
    expect(percentBelow(1200, 1084)).toBeNull();
    expect(percentBelow(0, 1084)).toBeNull();
  });
  it("writes whole dollars and the copy line", () => {
    expect(wholeDollars(2026.5)).toBe("$2,027");
    expect(headline({ scan: "MRI", price: 600, median: 1084 })).toBe("Your MRI at $600 is 45% below the median Ohio hospital cash price ($1,084).");
    expect(headline({ scan: "MRI", price: 1200, median: 1084 })).toBe("");
  });
  it("lists what members see, MRI first", () => {
    expect(membersSee({ CT: 300, "X-ray": 400, MRI: 600 })).toBe("Members see: MRI from $600 · CT from $300 · X-ray from $400");
    expect(membersSee({})).toBe("");
  });
  it("falls back to the listing's public starts-at prices (live check, Dec 17)", () => {
    const entry = { main_data_values: { center_price: "MRI starts at $600\nCT starts at $300\nX-ray starts at $40\nMRI starts at $90" } };
    expect(startingPrices(entry)).toEqual({ MRI: 600, CT: 300, "X-ray": 40 });
    expect(lowestPrices([{ mod: "MRI", amount: 550 }], entry)).toEqual({ MRI: 550, CT: 300, "X-ray": 40 });
    expect(lowestPrices([], null)).toEqual({});
  });
});
