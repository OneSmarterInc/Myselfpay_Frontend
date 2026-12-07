export function searchZip(location) {
  return String(location || '').match(/^\s*(\d{5})(?:-\d{4})?(?:\s*,\s*[A-Za-z ]+)?\s*$/)?.[1] || '';
}
export function centerZips(offer) {
  const entry=offer.entry || {};
  const locations=offer.locations?.length ? offer.locations : (entry.locations || []);
  const values=[...locations.flatMap(l=>[l.zip,l.zip_code,l.postal_code]),entry.zip,entry.zip_code,entry.postal_code,entry.zip_codes,entry.main_data_values?.center_zip];
  const codes=values.flatMap(value=>[...String(value||'').matchAll(/(?<!\d)(\d{5})(?:-\d{4})?(?!\d)/g)].map(match=>match[1]));
  for(const text of [entry.address,entry.coverage,offer.region]) codes.push(...[...String(text||'').matchAll(/\b[A-Z]{2}\s+(\d{5})(?:-\d{4})?\b/g)].map(match=>match[1]));
  return [...new Set(codes)];
}
export function arrangeZipResults(offers,location) {
  const zip=searchZip(location);
  if(!zip)return {offers,zip:'',exact:false};
  const rank=offer=>Math.min(...centerZips(offer).map(code=>{const delta=Number(code)-Number(zip);return Math.abs(delta)*2-(delta>0?1:0)}));
  const distance=offer=>Number.isFinite(offer.distance_miles)?offer.distance_miles:Infinity;
  const sorted=[...offers].sort((a,b)=>{
    const ar=rank(a),br=rank(b);
    return (ar<br?-1:ar>br?1:0)||(distance(a)<distance(b)?-1:distance(a)>distance(b)?1:0);
  });
  return {offers:sorted,zip,exact:offers.some(offer=>centerZips(offer).includes(zip))};
}
