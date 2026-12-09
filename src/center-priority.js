export function prioritizeCincinnatiCenter(offers, location) {
 const place=String(location||'').toLowerCase().replace(/[^a-z]+/g,' ').trim();
 if(!/^cincinnati (?:oh|ohio)$/.test(place))return offers;
 const preferred=offer=>offer.entry?.booking_id==='portal-gitesh-email-test-center'
  || /^(?:gitesh|gitssh) imaging center$/i.test(String(offer.entry?.name||'').trim());
 return [...offers.filter(preferred),...offers.filter(offer=>!preferred(offer))];
}
