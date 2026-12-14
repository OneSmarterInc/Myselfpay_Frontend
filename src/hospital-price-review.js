export const HOSPITAL_PRICE_REVIEW_LIMIT=15000;
export const requiresPriceConfirmation=values=>values.some(value=>value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value))&&Number(value)>HOSPITAL_PRICE_REVIEW_LIMIT);
export const reviewedPriceValues=values=>requiresPriceConfirmation(values)?[]:values;
export const hospitalPriceReviewNote='Prices above $15,000 require confirmation and are excluded from the graph. Original source prices are preserved; this is a review threshold, not a verified price limit.';
