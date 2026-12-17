// Walkthrough O3, SP2, HC1: one fetch per center, shared by Home, Prices and Hospital comparison.
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api.js";
import { chrFacilityOffer } from "./chrFacilityOffer.js";
import { chrLocation } from "../chr-location.js";
import { initialZip, validZip } from "../imaging-prices.js";
import { COMPARED_SCANS, hospitalMedian, lowestPrices, percentBelow } from "./price-position.js";

const cache = new Map();
const TTL = 10 * 60 * 1000;

async function load(centerId) {
  const listing = await api(`/centers/${centerId}/chr-offer`);
  const prices = lowestPrices(listing?.offers, listing?.entry);
  const offer = chrFacilityOffer(listing || {});
  const { ohio, city, latitude, longitude } = chrLocation(offer);
  const zip = initialZip(offer.entry || {});
  const saved = offer.entry?.locations || [];
  const stateOnly = saved.length === 1 && saved[0].precision === "state";
  const medians = {};
  if (ohio && (validZip(zip) || stateOnly || !zip)) {
    await Promise.all(COMPARED_SCANS.filter(scan => prices[scan] != null).map(async scan => {
      const params = new URLSearchParams({ zip: stateOnly ? "" : zip, view: "filtered", exam: scan, state: "OH" });
      if (stateOnly) params.set("scope", "state");
      else {
        if (city) params.set("city", city);
        if (latitude !== undefined && longitude !== undefined) { params.set("latitude", latitude); params.set("longitude", longitude); }
      }
      try { medians[scan] = hospitalMedian(await api(`/centers/${centerId}/chr-index?${params}`), scan); }
      catch { medians[scan] = null; }
    }));
  }
  const rows = Object.keys(prices).map(scan => {
    const median = medians[scan]?.median ?? null;
    const m = medians[scan] || {};
    return { scan, price: prices[scan], median, hospitals: m.count || 0, low: m.low ?? null, p25: m.p25 ?? null, p75: m.p75 ?? null, high: m.high ?? null, below: percentBelow(prices[scan], median), compared: COMPARED_SCANS.includes(scan) && ohio };
  }).sort((a, b) => (COMPARED_SCANS.indexOf(a.scan) + 1 || 9) - (COMPARED_SCANS.indexOf(b.scan) + 1 || 9) || a.scan.localeCompare(b.scan));
  return { rows, prices, ohio, state: "Ohio" };
}

export function usePricePosition(centerId) {
  const [state, setState] = useState(() => {
    const hit = centerId && cache.get(centerId);
    return hit && Date.now() - hit.at < TTL ? { loading: false, data: hit.data, error: "" } : { loading: Boolean(centerId), data: null, error: "" };
  });
  useEffect(() => {
    if (!centerId) return;
    const hit = cache.get(centerId);
    if (hit && Date.now() - hit.at < TTL) { setState({ loading: false, data: hit.data, error: "" }); return; }
    let live = true;
    setState(previous => ({ ...previous, loading: true, error: "" }));
    load(centerId).then(data => { cache.set(centerId, { at: Date.now(), data }); if (live) setState({ loading: false, data, error: "" }); })
      .catch(error => { if (live) setState({ loading: false, data: null, error: error.message || "Prices could not be loaded." }); });
    return () => { live = false; };
  }, [centerId]);
  return state;
}

// SP2: the legacy price grid reads the comparison from here; outside the portal it is null.
export const PricePositionContext = createContext(null);
export const usePricePositionContext = () => useContext(PricePositionContext);
