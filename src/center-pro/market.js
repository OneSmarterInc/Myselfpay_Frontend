// Walkthrough IN2, IN8: plain helpers for the Your market page, tested on their own.

export function number(value) {
  return value == null || value === "" || !Number.isFinite(Number(value)) ? "—" : Number(value).toLocaleString("en-US");
}

export function areaSentence(data) {
  const own = (data.zips || []).find(row => row.center);
  const town = own?.town ? ` (${own.town})` : "";
  const others = (data.zips || []).length - 1;
  if (others <= 0) return `Your area: ZIP ${data.center_zip}${town}.`;
  return `Your area: ZIP ${data.center_zip}${town} and the ${others} ${others === 1 ? "ZIP that touches" : "ZIPs that touch"} it.`;
}

// Longitude and latitude to SVG: equirectangular, with longitude shrunk by the cosine of the
// middle latitude so the shape holds. North is up. "focus" frames the area instead of the state.
export function mapPaths(map, { width = 320, focus = false } = {}) {
  const framed = focus ? map.zips.flatMap(z => z.polygons) : map.outline;
  const points = framed.flat(2);
  const lons = points.map(p => p[0]), lats = points.map(p => p[1]);
  let [minLon, maxLon, minLat, maxLat] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
  if (focus) { const padLon = (maxLon - minLon) * 0.06, padLat = (maxLat - minLat) * 0.06; minLon -= padLon; maxLon += padLon; minLat -= padLat; maxLat += padLat; }
  const k = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
  const scale = width / ((maxLon - minLon) * k || 1);
  const height = Math.round((maxLat - minLat) * scale);
  const project = ([lon, lat]) => [(lon - minLon) * k * scale, (maxLat - lat) * scale];
  const xy = point => project(point).map(v => v.toFixed(1)).join(",");
  const path = polygons => polygons.map(polygon => polygon.map(ring => "M" + ring.map(xy).join("L") + "Z").join("")).join("");
  // Label point: the middle of the largest outer ring's box.
  const label = polygons => {
    const ring = polygons.map(polygon => polygon[0]).sort((a, b) => b.length - a.length)[0] || [];
    const box = ring.map(project);
    const xs = box.map(p => p[0]), ys = box.map(p => p[1]);
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  };
  return {
    viewBox: `0 0 ${width} ${height}`,
    width, height,
    outline: path(map.outline),
    zips: map.zips.map(z => ({ zip: z.zip, center: z.center, d: path(z.polygons), label: label(z.polygons) })),
  };
}
