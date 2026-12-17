// Walkthrough V1, V3: a small bar for one scan. Light track from the lowest to the highest hospital
// cash price, dark band for the middle half, a tick at the median and a red marker at your price.
import { wholeDollars } from "./price-position.js";
import "./range-bar.css";

export default function RangeBar({ row }) {
  if (!row?.median || row.low == null) return null;
  // Scale to the middle of the market, not the single priciest hospital; longer bars end in an arrow.
  const top = Math.max(row.p75 || row.median, row.price || 0) * 1.6;
  const pct = value => `${Math.max(0, Math.min(100, (value / top) * 100))}%`;
  const label = `Ohio hospitals ${wholeDollars(row.low)} to ${wholeDollars(row.high)}, middle half ${wholeDollars(row.p25)} to ${wholeDollars(row.p75)}, median ${wholeDollars(row.median)}; your price ${wholeDollars(row.price)}`;
  return <div className="range-bar" role="img" aria-label={label}>
    <span className={"range-bar-track" + (row.high > top ? " range-bar-more" : "")} style={{ left: pct(row.low), width: `calc(${pct(Math.min(row.high, top))} - ${pct(row.low)})` }} />
    <span className="range-bar-band" style={{ left: pct(row.p25), width: `calc(${pct(row.p75)} - ${pct(row.p25)})` }} />
    <span className="range-bar-median" style={{ left: pct(row.median) }} />
    {row.price > 0 && <span className="range-bar-you" style={{ left: pct(row.price) }}><b>You {wholeDollars(row.price)}</b></span>}
  </div>;
}
