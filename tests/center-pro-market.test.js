import { describe, expect, it } from "vitest";
import { areaSentence, mapPaths, number } from "../src/center-pro/market.js";

describe("Your market helpers (walkthrough IN2, IN8)", () => {
  it("writes numbers and the area sentence", () => {
    expect(number(36678)).toBe("36,678");
    expect(number(null)).toBe("—");
    const zips = [{ zip_code: "44122", center: true, town: "Beachwood, OH" }, { zip_code: "44118" }, { zip_code: "44120" }];
    expect(areaSentence({ center_zip: "44122", zips })).toBe("Your area: ZIP 44122 (Beachwood, OH) and the 2 ZIPs that touch it.");
    expect(areaSentence({ center_zip: "44122", zips: zips.slice(0, 1) })).toBe("Your area: ZIP 44122 (Beachwood, OH).");
  });
  it("projects rings into the box with north up", () => {
    const square = [[[[-84, 40], [-83, 40], [-83, 41], [-84, 41], [-84, 40]]]];
    const map = { state: "OH", outline: square, zips: [{ zip: "45459", center: true, polygons: [[[[-83.8, 40.2], [-83.6, 40.2], [-83.6, 40.4], [-83.8, 40.2]]]] }] };
    const state = mapPaths(map, { width: 100 });
    expect(state.viewBox.startsWith("0 0 100 ")).toBe(true);
    expect(state.outline.startsWith("M0.0,")).toBe(true);
    const near = mapPaths(map, { width: 100, focus: true });
    expect(near.zips[0].label[0]).toBeCloseTo(50, 0);
  });
});
