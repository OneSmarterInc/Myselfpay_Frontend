// Anonymous usage counts for the funnel (see backend docs/USAGE_EVENTS.md).
// Sends only the event type, a random visit token kept in memory, and optional
// center key, exam, two-letter state and result count. Never names, phone
// numbers, emails, ZIP codes or free text.
const base = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");
const nativeApp = /MySelfPay(?:Android|iOS)\//.test(globalThis.navigator?.userAgent || "");
const CENTER = /^[A-Za-z0-9:._/-]{1,200}$/;
let session = "";
let queue = [];
let timer = null;
let visited = false;

function token() {
  if (session) return session;
  const bytes = new Uint8Array(22);
  globalThis.crypto?.getRandomValues?.(bytes);
  session = Array.from(bytes, b => "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_"[b % 64]).join("").slice(0, 22);
  return session;
}

export function usageEvent(event, fields = {}) {
  const item = { event, session: token() };
  if (fields.center && CENTER.test(String(fields.center))) item.center = String(fields.center);
  if (fields.exam) item.exam = String(fields.exam).slice(0, 40);
  if (/^[A-Za-z]{2}$/.test(String(fields.state || ""))) item.state = String(fields.state).toUpperCase();
  if (Number.isInteger(fields.count) && fields.count >= 0) item.count = fields.count;
  return item;
}

export function flush() {
  clearTimeout(timer); timer = null;
  if (!queue.length || typeof fetch !== "function") { queue = []; return; }
  const events = queue.splice(0, 20);
  try {
    fetch(base + "/events", {
      method: "POST", keepalive: true, credentials: "omit", cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel: nativeApp ? "app" : "web", events }),
    }).catch(() => {});
  } catch { /* Counting never interrupts the visit. */ }
  if (queue.length) flush();
}

export function track(event, fields) {
  try {
    queue.push(usageEvent(event, fields));
    if (queue.length >= 20) flush();
    else if (!timer) timer = setTimeout(flush, 2000);
  } catch { /* Counting never interrupts the visit. */ }
}

// What a click on a listing means, read from the markup the UI already renders.
export function clickEvent(target) {
  const el = target?.closest?.("a,button,[data-detail],[data-appointment],[data-chr]");
  if (!el) return null;
  const card = el.closest(".card,article,dialog,section,li") || globalThis.document;
  const centerOf = () => card.querySelector?.("[data-appointment]")?.dataset?.appointment
    || el.dataset?.appointment || el.dataset?.detail || el.dataset?.chr
    || card.querySelector?.("[data-detail],[data-chr]")?.dataset?.detail
    || card.querySelector?.("[data-chr]")?.dataset?.chr || "";
  if (el.dataset?.appointment) return ["request_started", { center: el.dataset.appointment }];
  if (el.dataset?.chr) return ["hospital_compare", { center: centerOf() }];
  if (el.dataset?.detail) return ["facility_opened", { center: centerOf() }];
  if (el.tagName === "A") {
    const href = el.getAttribute("href") || "";
    if (href.startsWith("tel:")) return ["tap_call", { center: centerOf() }];
    if (/google\.com\/maps|maps\.apple\.com/.test(href)) return ["tap_directions", { center: centerOf() }];
    if (/^https?:/.test(href) && /^\s*website\s*$/i.test(el.textContent || "")) return ["tap_website", { center: centerOf() }];
  }
  return null;
}

// Center staff screens (portal, emailed confirm links) are not patient visits.
export function centerScreen(loc = globalThis.location) {
  const path = String(loc?.pathname || "").replace(/\/+$/, "");
  const hash = String(loc?.hash || "");
  return path === "/center-login" || path === "/center-portal" || /^#\/?(center|clinic)/.test(hash);
}

export function startUsage() {
  if (visited || typeof document === "undefined" || import.meta.env?.MODE === "test") return;
  visited = true;
  if (!centerScreen()) track("visit");
  document.addEventListener("click", event => {
    try { if (centerScreen()) return; const found = clickEvent(event.target); if (found) track(...found); } catch { /* ignore */ }
  }, true);
  globalThis.addEventListener?.("pagehide", flush);
}

// Every center the results screen lists: priced, programs and centers without a price.
export function searchResultCount(data) {
  return ['offers', 'programs', 'program_entries', 'nearby_unpriced'].reduce((n, key) => n + (Array.isArray(data?.[key]) ? data[key].length : 0), 0);
}
