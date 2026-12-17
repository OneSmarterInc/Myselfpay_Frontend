import { describe, expect, it } from "vitest";
import { reportLine, reportQuery } from "../src/center-pro/price-report.js";

describe("price report helpers (walkthrough IN7)", () => {
  it("builds the query for each area", () => {
    expect(reportQuery("area")).toBe("area=area");
    expect(reportQuery("zips", "44122, 44118 and 4412")).toBe("area=zips&zips=44122%2C44118");
    expect(reportQuery("national")).toBe("area=national");
  });
  it("words the rank", () => {
    expect(reportLine({ median: 900, lower_than_pct: 67, higher_than_pct: 33, compared: 3 })).toBe("Lower than 67% of centers");
    expect(reportLine({ median: 265, lower_than_pct: 3, higher_than_pct: 97, compared: 1481 })).toBe("Higher than 97% of centers");
    expect(reportLine({ median: 900, lower_than_pct: 0, higher_than_pct: 0, compared: 3 })).toBe("Not lower than any center compared");
    expect(reportLine({ median: null, compared: 2 })).toBe("Too few centers to rank");
    expect(reportLine({ median: null, compared: 0 })).toBe("No other centers priced");
  });
});
