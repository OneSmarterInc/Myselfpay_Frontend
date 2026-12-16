// Existing result cards remain usable while other app requests are loading.
export function resultAction(attributes={}){
 return ['data-appointment','data-chr','data-detail'].some(key=>Boolean(attributes[key]));
}
