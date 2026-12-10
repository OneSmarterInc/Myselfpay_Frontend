import {test,expect} from 'vitest';
import {chrFacilityOffer} from '../src/center-pro/chrFacilityOffer.js';
import {highestDisplayedPrice} from '../src/directory-offer.js';
const item=(mod,amount)=>({mod,amount,type:'fixed'});
const entry={name:'Pawar Imaging Center',states:'MI',mri:'MRI $900'};
test('workspace threshold includes all current approved exams, not the first MRI',()=>{
 expect(highestDisplayedPrice(chrFacilityOffer({entry,offers:[item('MRI',100),item('CT',400),item('Ultrasound',300),item('X-ray',200)]}))).toBe(400);
});
test('threshold changes in both directions and ignores stale entry price text',()=>{
 expect(highestDisplayedPrice(chrFacilityOffer({entry,offers:[item('MRI',100),item('CT',750)]}))).toBe(750);
 expect(highestDisplayedPrice(chrFacilityOffer({entry,offers:[item('MRI',100),item('CT',250)]}))).toBe(250);
});
test('quote prices are excluded and range upper bounds count',()=>{
 expect(highestDisplayedPrice(chrFacilityOffer({entry,offers:[item('MRI',100),{mod:'CT',amount:200,max:600,type:'range'},{mod:'Other',amount:900,type:'quote'}]}))).toBe(600);
});
