import {it,expect} from 'vitest';
import {ohioHospitalHeading,ohioHospitalRows,ohioHospitalSummary} from '../src/ohio-ranges.js';
it('combines the exams it is given into one hospital range',()=>{
 const rows=ohioHospitalRows([{ccn:'one',prices:{MRI:{self_pay_min:500,self_pay_max:900,gross_min:600,gross_charge:1500,insured_min:400,insured_max:1200,codes_priced:12},CT:{self_pay_min:350,self_pay_max:700,gross_min:450,gross_charge:1000,insured_min:300,insured_max:800,codes_priced:8}}}]);
 expect(rows).toHaveLength(1);expect(rows[0].prices.Combined).toEqual({self_pay_min:350,self_pay_max:900,gross_min:450,gross_charge:1500,insured_min:300,insured_max:1200});
});
it('says how many hospitals, where, which scan and above which price',()=>{
 const rows=Array.from({length:30},(_,i)=>({source_records:1,ccn:String(i)}));
 expect(ohioHospitalHeading({exam:'MRI',price:600})).toBe('Ohio hospital MRI prices above yours');
 expect(ohioHospitalSummary(rows,{exam:'MRI',price:600})).toBe('30 Ohio hospitals within 50 miles publish MRI cash prices above your $600 price. The bars run from the lowest to the highest of those prices.');
 expect(ohioHospitalSummary(rows,{exam:'MRI',price:600,statewide:true})).toBe('30 hospitals across Ohio publish MRI cash prices above your $600 price. The bars run from the lowest to the highest of those prices.');
});
it('uses the $100 cut-off wording when the center has no price above $100',()=>{
 const rows=[{source_records:0}];
 expect(ohioHospitalHeading({exam:'CT',price:null})).toBe('Ohio hospital CT prices');
 expect(ohioHospitalSummary(rows,{exam:'CT',price:null})).toBe('1 Ohio hospital within 50 miles publishes CT cash prices of $100 and above. The bars run from the lowest to the highest of those prices.');
 expect(ohioHospitalSummary([],{stateName:'Delaware',exam:'MRI',price:700})).toBe('No Delaware hospitals within 50 miles publish MRI cash prices above your $700 price.');
});
