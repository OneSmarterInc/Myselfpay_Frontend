import {requiresPriceConfirmation,reviewedPriceValues} from './hospital-price-review.js';
const numbers=values=>values.filter(value=>value!==null&&value!==undefined&&value!=='').map(Number).filter(value=>Number.isFinite(value)&&value>=0);
const lows=(rows,a,b)=>rows.map(row=>numbers(reviewedPriceValues([row[a],row[b]]))).filter(pair=>pair.length).map(pair=>Math.min(...pair));
export function californiaRanges(rows){
 return [
  // points: each hospital's lowest figure, used for the middle half and median.
  {key:'cash',label:'Hospital cash price',values:rows.flatMap(row=>numbers(reviewedPriceValues([row.cash_min,row.cash_max]))),points:lows(rows,'cash_min','cash_max')},
  {key:'gross',label:'List price (gross charge)',values:rows.flatMap(row=>numbers(reviewedPriceValues([row.gross_min,row.gross_max]))),points:lows(rows,'gross_min','gross_max')},
  {key:'insured',label:'Insurer rates',values:rows.flatMap(row=>numbers(reviewedPriceValues([row.insured_min,row.insured_max]))),points:lows(rows,'insured_min','insured_max')},
 ];
}
export function californiaPriceRange(low,high){
 const values=numbers([low,high]);
 if(!values.length)return 'Not supplied';
 const dollars=value=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:6}).format(value);
 const min=Math.min(...values),max=Math.max(...values);
 if(requiresPriceConfirmation(values))return requiresPriceConfirmation([min])?'Price requires confirmation':`${dollars(min)} · Maximum requires confirmation`;
 return min===max?dollars(min):`${dollars(min)} to ${dollars(max)}`;
}

export function californiaReference(value){
 if(value===null||value===undefined||value===''||typeof value==='boolean')return null;
 const number=Number(value);
 return Number.isFinite(number)&&number>0?number:null;
}

export function californiaRangeLabel(values){
 const valid=numbers(values);
 return valid.length?californiaPriceRange(Math.min(...valid),Math.max(...valid)):'Not supplied';
}
