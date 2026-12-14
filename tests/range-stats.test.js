import { describe, expect, it } from 'vitest';
import { chartScale, middleHalf, quantile } from '../src/range-stats.js';

describe('range chart figures', () => {
  it('finds the middle half and the median of one value per hospital', () => {
    const t = middleHalf([1084.2, 1084.2, 1233, 1233, 1084.2, 1084.2]);
    expect(t.low).toBe(1084.2); expect(t.median).toBe(1084.2); expect(t.high).toBeCloseTo(1195.8, 2); expect(t.count).toBe(6);
    expect(middleHalf([])).toBeNull();
    expect(quantile([100, 200, 300, 400], 0.5)).toBe(250);
  });
  it('keeps one costly hospital from stretching the axis', () => {
    const cash = Array.from({ length: 29 }, (_, i) => 700 + i * 60).concat([9971.25]);
    const insured = Array.from({ length: 29 }, (_, i) => 650 + i * 50).concat([83292.09]);
    const scale = chartScale([{ values: cash }, { values: insured }], 600);
    expect(scale).toBeLessThan(5000);
    expect(scale).toBeGreaterThanOrEqual(2400);
  });
  it('never ends below the center price or past the highest value', () => {
    expect(chartScale([{ values: [200, 300] }], 1000)).toBeLessThanOrEqual(300);
    expect(chartScale([{ values: [200, 3000] }], 2500)).toBeGreaterThanOrEqual(2500 * 1.25 > 3000 ? 3000 : 3125);
  });
});
