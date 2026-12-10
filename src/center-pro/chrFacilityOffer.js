import {directoryOffer} from '../directory-offer.js';

export function chrFacilityOffer({entry,offer,offers}) {
 const current=Array.isArray(offers)?offers:offer?[offer]:[];
 const selected=current[0]?{...current[0],entry}:directoryOffer(entry);
 const prices=current.filter(item=>!['quote','conflict'].includes(item.type)&&Number.isFinite(item.amount)&&item.amount>0);
 if(prices.length)selected.card_prices=prices.map(item=>`${item.mod||'Imaging'}: $${item.type==='range'&&Number.isFinite(item.max)?Math.max(item.amount,item.max):item.amount}`);
 return selected;
}
