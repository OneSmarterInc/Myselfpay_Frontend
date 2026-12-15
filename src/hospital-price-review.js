export const HOSPITAL_PRICE_REVIEW_LIMIT=15000;
export const requiresPriceConfirmation=values=>values.some(value=>value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value))&&Number(value)>HOSPITAL_PRICE_REVIEW_LIMIT);
export const reviewedPriceValues=values=>requiresPriceConfirmation(values)?[]:values;
export const hospitalPriceReviewNote='Prices above $15,000 require confirmation and are excluded from the graph. Original source prices are preserved; this is a review threshold, not a verified price limit.';

// Preserve existing order within each group; never reorder the source array.
export function availableHospitalPricesFirst(rows,priceGroups=row=>[[row.cash_min,row.cash_max],[row.gross_min,row.gross_max],[row.insured_min,row.insured_max]]){
 const flagged=row=>priceGroups(row).filter(requiresPriceConfirmation).length;
 return [...rows].sort((a,b)=>flagged(a)-flagged(b));
}
