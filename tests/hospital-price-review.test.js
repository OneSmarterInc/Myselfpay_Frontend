import {availableHospitalPricesFirst} from '../src/hospital-price-review.js';
import {expect,it} from 'vitest';
import {californiaRanges,californiaPriceRange} from '../src/california-ranges.js';
it('flags high cash, gross and insurer ranges without changing source rows',()=>{
 const rows=[{cash_min:200,cash_max:26007,gross_min:200,gross_max:25420,insured_min:200,insured_max:83292.09}];
 const original=JSON.stringify(rows);
 expect(californiaRanges(rows).every(range=>range.values.length===0&&range.points.length===0)).toBe(true);
 expect(californiaPriceRange(200,83292.09)).toBe('$200.00 · Maximum requires confirmation');
 expect(JSON.stringify(rows)).toBe(original);
});
it('retains prices at the threshold and below',()=>{
 expect(californiaPriceRange(200,15000)).toBe('$200.00 to $15,000.00');
 expect(californiaRanges([{cash_min:200,cash_max:15000}])[0].values).toEqual([200,15000]);
});

it('shows available prices before partially flagged and fully flagged hospitals without mutating input',()=>{
 const rows=[{id:'all',cash_max:16000,gross_max:17000,insured_max:18000},{id:'partial',cash_max:100,insured_max:16000},{id:'availableA',cash_max:15000},{id:'availableB',cash_max:100}];
 expect(availableHospitalPricesFirst(rows).map(row=>row.id)).toEqual(['availableA','availableB','partial','all']);
 expect(rows[0].id).toBe('all');
 expect(availableHospitalPricesFirst(rows).slice(0,2).map(row=>row.id)).toEqual(['availableA','availableB']);
});

it('does not hide usable minimums or invent missing ones',()=>{
 expect(californiaPriceRange(211,32463.86)).toBe('$211.00 · Maximum requires confirmation');
 expect(californiaPriceRange(null,32463.86)).toBe('Price requires confirmation');
 expect(californiaPriceRange(16000,32463.86)).toBe('Price requires confirmation');
 expect(californiaPriceRange(0,32463.86)).toBe('$0.00 · Maximum requires confirmation');
});
