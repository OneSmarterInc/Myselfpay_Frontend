import {expect,it} from 'vitest';
import {californiaRanges,californiaPriceRange} from '../src/california-ranges.js';
it('flags high cash, gross and insurer ranges without changing source rows',()=>{
 const rows=[{cash_min:200,cash_max:26007,gross_min:200,gross_max:25420,insured_min:200,insured_max:83292.09}];
 const original=JSON.stringify(rows);
 expect(californiaRanges(rows).every(range=>range.values.length===0&&range.points.length===0)).toBe(true);
 expect(californiaPriceRange(200,83292.09)).toBe('Price requires confirmation');
 expect(JSON.stringify(rows)).toBe(original);
});
it('retains prices at the threshold and below',()=>{
 expect(californiaPriceRange(200,15000)).toBe('$200.00 to $15,000.00');
 expect(californiaRanges([{cash_min:200,cash_max:15000}])[0].values).toEqual([200,15000]);
});
