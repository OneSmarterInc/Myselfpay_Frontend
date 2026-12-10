export function prioritizeCincinnatiCenter(offers, location) {
 const place=String(location||'').toLowerCase().replace(/[^a-z]+/g,' ').trim();
 if(/^(?:michigan(?: mi)?|mi)$/.test(place)){
  const pawar=offer=>/^pawar imaging center$/i.test(String(offer.entry?.name||'').trim()) && String(offer.entry?.states||'').trim().toUpperCase()==='MI';
  return [...offers.filter(pawar),...offers.filter(offer=>!pawar(offer))];
 }
 if(!/^cincinnati (?:oh|ohio)$/.test(place))return offers;
 const preferred=offer=>offer.entry?.booking_id==='portal-gitesh-email-test-center'
  || /^(?:gitesh|gitssh) imaging center$/i.test(String(offer.entry?.name||'').trim());
 return [...offers.filter(preferred),...offers.filter(offer=>!preferred(offer))];
}
