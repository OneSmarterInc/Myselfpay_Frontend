import { storedPrices } from "../directory-offer.js";

// Walkthrough O3, SP2, HC1, HC2: a center's price next to the hospital cash prices near it.
// Plain functions so the numbers are tested on their own.

export const COMPARED_SCANS = ["MRI", "CT"];

export function scanOf(label) {
  const text = String(label || "").trim();
  if (/^x[\s-]?ray/i.test(text)) return "X-ray";
  return (text.split(/[\s·:]/)[0] || "").toUpperCase();
}

// "MRI starts at $600" lines a listing carries from its public pages (scan floors already applied).
export function startingPrices(entry) {
  const prices = {};
  if (!entry) return prices;
  for (const { text } of storedPrices(entry)) {
    for (const line of String(text || "").split(/\r?\n/)) {
      const match = line.trim().match(/^(.+?)\s+starts at \$([\d,]+(?:\.\d+)?)$/i);
      if (!match) continue;
      const scan = scanOf(match[1]);
      const amount = Number(match[2].replaceAll(",", ""));
      if (scan && amount > 0 && (prices[scan] == null || amount < prices[scan])) prices[scan] = amount;
    }
  }
  return prices;
}

// Lowest listed price per scan: priced offers first (quotes and conflicts left out), then the
// listing's public "starts at" prices for scans with no priced offer.
export function lowestPrices(offers, entry) {
  const prices = {};
  for (const item of Array.isArray(offers) ? offers : []) {
    if (["quote", "conflict"].includes(item?.type)) continue;
    const amount = Number(item?.amount);
    const scan = scanOf(item?.mod || item?.exam);
    if (!scan || !Number.isFinite(amount) || amount <= 0) continue;
    if (prices[scan] == null || amount < prices[scan]) prices[scan] = amount;
  }
  for (const [scan, amount] of Object.entries(startingPrices(entry))) if (prices[scan] == null) prices[scan] = amount;
  return prices;
}

// Each hospital's lowest posted cash price for one scan: median, middle half, low and high.
export function hospitalMedian(result, scan) {
  const values = (result?.hospitals || [])
    .map(row => Number(row?.prices?.[scan]?.cash_price))
    .filter(value => Number.isFinite(value) && value > 0)
    .sort((a, b) => a - b);
  if (!values.length) return null;
  const at = share => {
    const position = (values.length - 1) * share, low = Math.floor(position), high = Math.min(low + 1, values.length - 1);
    return values[low] + (values[high] - values[low]) * (position - low);
  };
  return { median: at(0.5), count: values.length, low: values[0], p25: at(0.25), p75: at(0.75), high: values.at(-1) };
}

export function percentBelow(price, median) {
  if (!(price > 0) || !(median > 0) || price >= median) return null;
  return Math.round((1 - price / median) * 100);
}

export function wholeDollars(value) {
  const number = Number(value);
  return Number.isFinite(number) ? "$" + Math.round(number).toLocaleString("en-US") : "";
}

// HC2: the sentence a center can copy onto its website or a flyer.
export function headline({ scan, price, median, state = "Ohio" }) {
  const below = percentBelow(price, median);
  if (below == null) return "";
  return `Your ${scan} at ${wholeDollars(price)} is ${below}% below the median ${state} hospital cash price (${wholeDollars(median)}).`;
}

// SP3: "Members see: MRI from $600 · CT from $300".
export function membersSee(prices) {
  const order = ["MRI", "CT", "X-ray", "ULTRASOUND"];
  const scans = Object.keys(prices || {}).sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99) || a.localeCompare(b));
  if (!scans.length) return "";
  return "Members see: " + scans.map(scan => `${scan === "ULTRASOUND" ? "Ultrasound" : scan} from ${wholeDollars(prices[scan])}`).join(" · ");
}
