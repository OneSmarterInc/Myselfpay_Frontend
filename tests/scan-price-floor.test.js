import { it, expect } from "vitest";
import { belowScanFloor, directoryOffer, storedPrices } from "../src/directory-offer.js";

const scraped = (center_price) => ({ name: "Synthetic Imaging", main_data_values: { center_price } });

it("hides scraped starting prices below each scan's floor", () => {
  const entry = scraped([
    "MRI starts at $60", "CT starts at $12", "X-ray starts at $11", "Ultrasound starts at $28",
    "Mammogram starts at $28", "PET starts at $99", "Other scans starts at $12",
  ].join("\n"));
  expect(storedPrices(entry)).toEqual([]);
  expect(directoryOffer(entry).type).toBe("quote");
});

it("keeps real prices at or above the floor", () => {
  const entry = scraped("MRI starts at $450\nCT starts at $100\nX-ray starts at $40\nPET starts at $1,200\nMRI Brain starts at $120");
  expect(storedPrices(entry).map(p => p.text)).toEqual(["MRI starts at $450", "CT starts at $100", "X-ray starts at $40", "PET starts at $1,200"]);
});

it("uses the other-scans floor for unknown labels and ignores other wording", () => {
  expect(belowScanFloor("Bone scan starts at $20")).toBe(true);
  expect(belowScanFloor("Bone scan starts at $30")).toBe(false);
  expect(belowScanFloor("Call for pricing")).toBe(false);
});
