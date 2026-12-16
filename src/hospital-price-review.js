export const HOSPITAL_PRICE_REVIEW_LIMIT=15000;
export const requiresPriceConfirmation=values=>values.some(value=>value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value))&&Number(value)>HOSPITAL_PRICE_REVIEW_LIMIT);
export const reviewedPriceValues=values=>requiresPriceConfirmation(values)?[]:values;
export const hospitalPriceReviewNote='We leave prices above $15,000 out of the chart until we confirm them. The hospital\'s published figures stay in our data.';

// Preserve existing order within each group; never reorder the source array.
export function availableHospitalPricesFirst(rows,priceGroups=row=>[[row.cash_min,row.cash_max],[row.gross_min,row.gross_max],[row.insured_min,row.insured_max]]){
 const flagged=row=>priceGroups(row).filter(requiresPriceConfirmation).length;
 return [...rows].sort((a,b)=>flagged(a)-flagged(b));
}
