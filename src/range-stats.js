// Summary figures for the hospital range chart: where most hospitals sit, and a
// scale that one very expensive hospital cannot stretch.
const finite = values => values.map(Number).filter(value => Number.isFinite(value) && value > 0).sort((a, b) => a - b);

export function quantile(sorted, q) {
  if (!sorted.length) return null;
  const at = (sorted.length - 1) * q, low = Math.floor(at), high = Math.ceil(at);
  return sorted[low] + (sorted[high] - sorted[low]) * (at - low);
}

// Middle half (25th to 75th percentile) and median of one value per hospital.
export function middleHalf(points) {
  const sorted = finite(points);
  if (!sorted.length) return null;
  return { low: quantile(sorted, 0.25), median: quantile(sorted, 0.5), high: quantile(sorted, 0.75), count: sorted.length };
}

function niceUp(value) {
  const unit = 10 ** Math.floor(Math.log10(value));
  const factor = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(step => step * unit >= value) || 10;
  return factor * unit;
}

// Axis end: a little past the 90th percentile of every range, never below the
// center's price, never past the highest value. Bars that go further get an arrow.
export function chartScale(ranges, facilityPrice) {
  const all = finite(ranges.flatMap(item => item.values || []));
  if (!all.length) return niceUp(Math.max(1, Number(facilityPrice) || 1) * 1.25);
  const p90 = Math.max(...ranges.map(item => quantile(finite(item.values || []), 0.9) || 0));
  const target = Math.max(p90 * 1.1, (Number(facilityPrice) || 0) * 1.25);
  return niceUp(Math.min(Math.max(target, 1), all[all.length - 1]));
}
