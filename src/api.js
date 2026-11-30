import { beginLoading } from "./loading-state.js";
const base = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");
let csrf = "";
let sessionVersion = 0;
const directoryReads = new Map();
let referenceEpoch = 0;
const referenceReads = new Map();
const referencePending = new Map();
const copyReference = value => structuredClone(value);
function referenceKey(path, data, method) {
  if (method === "POST" && path === "/search") return `${sessionVersion}:search:${JSON.stringify(data)}`;
  if (method !== "GET" || !/^\/(?:chr-index(?:\?|$)|center-pro\/centers\/\d+\/chr-index(?:\?|$))/.test(path)) return null;
  const [route,query=""] = path.split("?");
  const params = new URLSearchParams(query);
  if (params.get("view")==="hospitals" && Number.isFinite(Number(params.get("threshold"))) && Number(params.get("threshold"))>0) { params.delete("mri");params.delete("ct"); }
  params.sort();
  return `${sessionVersion}:${route}?${params}`;
}
function referenceRead(key, path, data, method) {
  const saved=referenceReads.get(key);
  if(saved && saved.expires>Date.now())return Promise.resolve(copyReference(saved.value));
  if(referencePending.has(key))return referencePending.get(key).then(copyReference);
  const version=sessionVersion, epoch=referenceEpoch;
  const pending=performRequest(path,data,method).then(value=>{
    if(version===sessionVersion && epoch===referenceEpoch){
      referenceReads.delete(key);
      referenceReads.set(key,{value:copyReference(value),expires:Date.now()+(path==="/search"?15000:60000)});
      while(referenceReads.size>32)referenceReads.delete(referenceReads.keys().next().value);
    }
    return value;
  }).finally(()=>{if(referencePending.get(key)===pending)referencePending.delete(key);});
  referencePending.set(key,pending);
  return pending.then(copyReference);
}

function validationMessages(value, field = "") {
  if (typeof value === "string") {
    const label = field.replaceAll("_", " ");
    return [label ? `${label}: ${value}` : value];
  }
  if (Array.isArray(value))
    return value.flatMap((item) => validationMessages(item, field));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) =>
      validationMessages(
        item,
        key === "non_field_errors" ? field : field ? `${field}.${key}` : key,
      ),
    );
  }
  return [];
}

export class APIError extends Error {
  constructor(body, response) {
    const fields = body.details || (body.error || body.detail ? {} : body);
    const messages = validationMessages(fields);
    const generalMessages = validationMessages(body.error || body.detail);
    super(
      messages.join(" ") ||
        generalMessages.join(" ") ||
        "Request failed. Please retry.",
    );
    this.name = "APIError";
    this.status = response.status;
    this.details = body;
    this.fieldErrors = fields;
    this.code = body.code;
    const retry = response.headers.get("Retry-After") || body.retry_after;
    this.retryAfter = Number.isFinite(Number(retry)) ? Number(retry) : 0;
  }
}

export function setCsrf(value) {
  if (csrf !== (value || "")) {
    sessionVersion++;
    referenceReads.clear();referencePending.clear();
  }
  csrf = value || "";
}

export async function establishSession(path, data) {
  await api(path, data);
  // A successful login response alone does not prove that the browser accepted
  // its HttpOnly cookie. Check it before showing authenticated screens.
  try {
    return await api("/me");
  } catch (error) {
    if (error.status !== 401) throw error;
    setCsrf("");
    throw new Error(
      "Your browser could not keep your session. Reload this page and try again.",
    );
  }
}
export function api(
  path,
  data,
  method = data === undefined ? "GET" : "POST",
) {
  const reference=referenceKey(path,data,method);
  if(reference)return referenceRead(reference,path,data,method);
  if(method!=="GET"){referenceEpoch++;referenceReads.clear();referencePending.clear();}
  // Coalesce overlapping directory startup reads only. Never cache account,
  // booking or verification responses, and never share across login changes.
  const key = method === "GET" && ["/directory-summary", "/catalog?metadata=1"].includes(path)
    ? `${sessionVersion}:${path}` : null;
  if (key && directoryReads.has(key)) return directoryReads.get(key);
  const pending = performRequest(path, data, method);
  if (!key) return pending;
  const shared = pending.finally(() => {
    if (directoryReads.get(key) === shared) directoryReads.delete(key);
  });
  directoryReads.set(key, shared);
  return shared;
}

async function performRequest(
  path,
  data,
  method = data === undefined ? "GET" : "POST",
) {
  const controller = new AbortController();
  const endLoading = beginLoading();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    return await request(path, data, method, controller.signal);
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(
        "The server took too long to respond. Delivery is not confirmed. Check your inbox or request status before trying again.",
      );
    }
    throw error;
  } finally {
    endLoading();
    clearTimeout(timer);
  }
}

async function request(
  path,
  data,
  method = data === undefined ? "GET" : "POST",
  signal,
  recoverCsrf = true,
) {
  const requestSessionVersion = sessionVersion;
  const response = await fetch(base + path, {
    signal,
    method,
    credentials: "include",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(data === undefined ? {} : { "Content-Type": "application/json" }),
      ...(csrf ? { "X-CSRF-Token": csrf } : {}),
    },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  });
  if (response.status === 204) return null;
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error(
      "The server returned an unreadable response. Please retry.",
    );
  }
  if (!response.ok) {
    // Authentication rejects CSRF before executing the view. Recover the
    // cookie-bound token and retry only this explicit rejection, never delivery
    // failures/timeouts where an OTP or booking might already have been sent.
    if (recoverCsrf && response.status === 403 &&
        (body.error === "CSRF token required." || body.detail === "CSRF token required.") &&
        requestSessionVersion === sessionVersion) {
      const session = await request("/me", undefined, "GET", signal, false);
      if (session?.csrf) return request(path, data, method, signal, false);
    }

    const publicSessionPaths = ["/me", "/guest", "/login", "/register"];
    if (
      response.status === 401 &&
      !publicSessionPaths.includes(path) &&
      !path.startsWith("/booking/") &&
      !path.startsWith("/center/") &&
      requestSessionVersion === sessionVersion
    ) {
      setCsrf("");
      globalThis.dispatchEvent?.(new Event("selfpay:session-expired"));
    }
    throw new APIError(body, response);
  }
  if (body.csrf) setCsrf(body.csrf);
  return body;
}
