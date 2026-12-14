// Present Ohio's exam groups as one hospital range, matching other state cards.
export function ohioHospitalRows(hospitals = []) {
  const number=value=>value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value))&&Number(value)>0?Number(value):null;
  return hospitals.map(row=>{
    const prices=Object.values(row.prices||{});
    const bound=(key,choose)=>{const values=prices.map(p=>number(p[key])).filter(v=>v!==null);return values.length?choose(...values):null;};
    return {...row,source_records:prices.reduce((sum,p)=>sum+(Number.isInteger(p.codes_priced)&&p.codes_priced>0?p.codes_priced:0),0),prices:{Combined:{self_pay_min:bound('self_pay_min',Math.min),self_pay_max:bound('self_pay_max',Math.max),gross_min:bound('gross_min',Math.min),gross_charge:bound('gross_charge',Math.max),insured_min:bound('insured_min',Math.min),insured_max:bound('insured_max',Math.max)}}};
  }).filter(row=>row.prices.Combined.self_pay_min!==null);
}
const money=value=>`$${Number(value).toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:2})}`;
// Heading names the exam and says the chart shows prices above the center's own price.
export function ohioHospitalHeading({stateName='Ohio',exam='',price=null}={}) {
  if(!exam)return `${stateName} hospital prices`;
  return Number(price)>100?`${stateName} hospital ${exam} prices above yours`:`${stateName} hospital ${exam} prices`;
}
// One plain sentence: how many hospitals, where, which prices, and what the bars show.
export function ohioHospitalSummary(rows,{stateName='Ohio',exam='',price=null,statewide=false}={}) {
  const n=rows.length;
  const who=statewide?`${n} hospital${n===1?'':'s'} across ${stateName}`:`${n} ${stateName} hospital${n===1?'':'s'} within 50 miles`;
  const scans=exam?`${exam} cash prices`:'MRI and CT cash prices';
  const cut=Number(price)>100?`above your ${money(price)} price`:'of $100 and above';
  if(!n)return `No ${statewide?`hospitals across ${stateName}`:`${stateName} hospitals within 50 miles`} publish ${scans} ${cut}.`;
  return `${who} publish${n===1?'es':''} ${scans} ${cut}. The bars run from the lowest to the highest of those prices.`;
}
