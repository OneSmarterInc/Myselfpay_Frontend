// Display only ZIP codes saved on the center, never the visitor's search ZIP.
export function cardLocation(offer) {
  const entry = offer.entry || {};
  if (entry.main_data_values) {
    const d = entry.main_data_values;
    const state = String(d.center_state || "").trim();
    const zip = String(d.center_zip || "").trim();
    return [state, zip ? "ZIP " + zip : ""].filter(Boolean).join(" · ");
  }
  // A reviewed state change supersedes old offer labels and unverified ZIPs.
  const saved = entry.locations || [];
  if (saved.length === 1 && saved[0].precision === 'state' && saved[0].state) {
    return String(saved[0].label || saved[0].state).trim();
  }
  if (entry.workbook_prices && String(entry.zip_codes||'').split(';').filter(s=>s.trim()).length>1 && !offer.nearest_location) return String(offer.region || entry.area || entry.states || '').trim();
  const locations = offer.nearest_location ? [offer.nearest_location] : offer.locations?.length ? offer.locations : (entry.locations || []);
  const zip5 = value => String(value || '').trim().match(/^(\d{5})(?:-\d{4})?$/)?.[1];
  const zip = zip5(entry.zip || entry.zip_code || entry.postal_code)
    || locations.map(location => zip5(location.zip || location.zip_code || location.postal_code)).find(Boolean)
    || String(entry.address || entry.coverage || '').match(/\b\d{5}(?:-\d{4})?\b/)?.[0]?.slice(0, 5);
  const region = String(offer.region || entry.area || entry.states || '').trim();
  return zip && !new RegExp(`\\b${zip}\\b`).test(region) ? `${region}${region ? ' ' : ''}(${zip})` : region;
}

// Approved portal edits publish to address; coverage remains descriptive text.
export function cardAddress(entry = {}) {
  if (entry.main_data_values) return String(entry.main_data_values.center_address || '').trim();
  const address = String(entry.address || '').trim();
  if (address) return address;
  const coverage = String(entry.coverage || '').replace(/\(?\d{3}\)?[-. ]?\d{3}[-. ]\d{4}/g, '').replace(/[.\s]+$/, '').trim();
  return /^\d+\s+\S/.test(coverage) ? coverage : '';
}
