const normalize = value => String(value || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export function matchesCenterName(item, query = "") {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const name = normalize(item?.entry?.name || item?.name);
  return words.every(word => name.includes(word));
}
