// Only explicit starting-price summaries can seed an unspecified-contrast editor cell.
export function importedStartingPrices(center = {}) {
  const text = center.main_data_values?.center_price
    ?? [center.mri, center.ct, center.other].filter(Boolean).join("\n");
  const found = new Map();
  for (const raw of String(text).split(/\r?\n/)) {
    const match = raw.trim().match(/^(.+?)\s+starts at\s+\$([\d,]+(?:\.\d{1,2})?)$/i);
    if (!match) continue;
    const exam = match[1].trim().replace(/^x[ -]?ray$/i, "X-ray");
    const amount = Number(match[2].replaceAll(",", ""));
    if (!Number.isFinite(amount) || amount <= 0 || amount > 99999.99) continue;
    const key = exam.toLowerCase();
    if (!found.has(key)) found.set(key, {entry_key:center.id,exam,contrast:"unknown",amount_cents:Math.round(amount*100),price_type:"from",interpretation_included:"unknown"});
  }
  return [...found.values()];
}
