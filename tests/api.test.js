import { afterEach, describe, expect, it, vi } from "vitest";
import { api, APIError, establishSession, setCsrf } from "../src/api.js";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  setCsrf("");
});

function mockResponse(body, status = 200, headers = {}) {
  const fetch = vi.fn().mockImplementation(async () => new Response(JSON.stringify(body), {
    status, headers: { "Content-Type": "application/json", ...headers },
  }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("React client for the Django REST Framework API", () => {
  it("automatically recovers a stale CSRF token before retrying OTP once", async () => {
    const fetch = mockResponse({ verification_id:"sent" });
    fetch.mockResolvedValueOnce(new Response(JSON.stringify({error:"CSRF token required."}),{status:403}));
    fetch.mockResolvedValueOnce(new Response(JSON.stringify({csrf:"fresh-token",member:{id:"guest"}}),{status:200}));
    await expect(api("/registration/mobile/code",{phone:"+15550123333"})).resolves.toEqual({verification_id:"sent"});
    expect(fetch.mock.calls.map(([url])=>url)).toEqual(["/api/registration/mobile/code","/api/me","/api/registration/mobile/code"]);
    expect(fetch.mock.calls[2][1].headers["X-CSRF-Token"]).toBe("fresh-token");
  });
  it("does not retry a second CSRF rejection or other 403 errors", async () => {
    const fetch = mockResponse({error:"CSRF token required."},403);
    fetch.mockResolvedValueOnce(new Response(JSON.stringify({error:"CSRF token required."}),{status:403}));
    fetch.mockResolvedValueOnce(new Response(JSON.stringify({csrf:"fresh-token"}),{status:200}));
    await expect(api("/registration/mobile/code",{})).rejects.toMatchObject({status:403});
    expect(fetch).toHaveBeenCalledTimes(3);
    fetch.mockClear();
    fetch.mockResolvedValue(new Response(JSON.stringify({error:"Permission denied."}),{status:403}));
    await expect(api("/registration/mobile/code",{})).rejects.toMatchObject({status:403});
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("coalesces overlapping directory reads but retries after completion", async () => {
    let finish;
    const fetch = vi.fn(() => new Promise((resolve) => { finish = resolve; }));
    vi.stubGlobal("fetch", fetch);
    const a = api("/directory-summary"), b = api("/directory-summary");
    expect(fetch).toHaveBeenCalledOnce();
    finish(new Response(JSON.stringify({ listing_count: 50 }), { status: 200 }));
    await expect(a).resolves.toMatchObject({ listing_count: 50 });
    await expect(b).resolves.toMatchObject({ listing_count: 50 });
    fetch.mockResolvedValue(new Response(JSON.stringify({ listing_count: 51 }), { status: 200 }));
    await expect(api("/directory-summary")).resolves.toMatchObject({ listing_count: 51 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("does not share booking sends or metadata reads across account changes", async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }));
    vi.stubGlobal("fetch", fetch);
    await Promise.all([api("/booking/email-code", { email: "a@example.com" }), api("/booking/email-code", { email: "a@example.com" })]);
    expect(fetch).toHaveBeenCalledTimes(2);
    setCsrf("session-one");
    const a = api("/catalog?metadata=1");
    setCsrf("session-two");
    const b = api("/catalog?metadata=1");
    await Promise.all([a, b]);
    expect(fetch).toHaveBeenCalledTimes(4);
  });
  it("renders nested API errors as readable text", async () => {
    mockResponse({ error: { message: "Location service unavailable." } }, 404);
    const error = await api("/v1/spatial-bundle/test").catch((e) => e);
    expect(error.message).toContain("Location service unavailable.");
    expect(error.message).not.toContain("[object Object]");
  });
  it("aborts a stalled request and reports unconfirmed delivery without retrying", async () => {
    vi.useFakeTimers();
    const fetch = vi.fn(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options.signal.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
        }),
    );
    vi.stubGlobal("fetch", fetch);
    const result = expect(
      api("/booking/email-code", { email: "synthetic@example.com" }),
    ).rejects.toThrow("Delivery is not confirmed");
    await vi.advanceTimersByTimeAsync(45000);
    await result;
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("does not accept a successful guest response when the cookie is missing", async () => {
    const fetch = mockResponse({
      member: { name: "Guest" },
      csrf: "guest-csrf",
    });
    fetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ member: { name: "Guest" }, csrf: "guest-csrf" }),
        { status: 200 },
      ),
    );
    fetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: "Authentication credentials were not provided.",
        }),
        { status: 401 },
      ),
    );
    await expect(establishSession("/guest", {})).rejects.toThrow(
      "could not keep your session",
    );
  });

  it("clears expired session credentials and signals the UI on protected 401s", async () => {
    const dispatch = vi.fn();
    vi.stubGlobal("dispatchEvent", dispatch);
    setCsrf("old-csrf");
    const fetch = mockResponse(
      { error: "Authentication credentials were not provided." },
      401,
    );
    await expect(api("/catalog")).rejects.toMatchObject({ status: 401 });
    expect(dispatch).toHaveBeenCalledOnce();
    fetch.mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 200 }),
    );
    await api("/directory-summary");
    expect(fetch.mock.calls[1][1].headers["X-CSRF-Token"]).toBeUndefined();
  });
  it("sends JSON negotiation, cookie credentials and the returned CSRF token", async () => {
    const fetch = mockResponse({
      member: { name: "Guest" },
      csrf: "session-csrf",
    });
    await api("/guest", {});
    fetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ offers: [] }), { status: 200 }),
    );
    await api("/search", { location: "Ohio" });
    expect(fetch.mock.calls[1][1]).toMatchObject({
      credentials: "include",
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-CSRF-Token": "session-csrf",
      },
    });
  });

  it("turns DRF field errors into visible messages and retains field details", async () => {
    mockResponse(
      {
        error: "Please check the highlighted fields.",
        details: { email: ["Enter a valid email address."] },
      },
      400,
    );
    const error = await api("/register", {}).catch((e) => e);
    expect(error).toBeInstanceOf(APIError);
    expect(error.message).toContain("email: Enter a valid email address.");
    expect(error.fieldErrors.email).toEqual(["Enter a valid email address."]);
    expect(error.status).toBe(400);
  });

  it("supports standard DRF detail errors and rate-limit retry headers", async () => {
    mockResponse({ detail: "Request was throttled." }, 429, {
      "Retry-After": "45",
    });
    const error = await api("/guest", {}).catch((e) => e);
    expect(error.message).toBe("Request was throttled.");
    expect(error.retryAfter).toBe(45);
  });
});


describe("short-lived reference read cache",()=>{
 it("coalesces CHR requests, shares equivalent thresholds and isolates response objects",async()=>{
  setCsrf('chr-cache-test');const fetch=mockResponse({hospitals:[{hospital_name:'Original'}]});
  const a=api('/chr-index?state=KY&view=hospitals&threshold=500&mri=400&ct=500');
  const b=api('/chr-index?ct=300&mri=500&threshold=500&view=hospitals&state=KY');
  const [first,second]=await Promise.all([a,b]);expect(fetch).toHaveBeenCalledTimes(1);
  first.hospitals[0].hospital_name='Changed';expect(second.hospitals[0].hospital_name).toBe('Original');
  expect((await api('/chr-index?state=KY&view=hospitals&threshold=500')).hospitals[0].hospital_name).toBe('Original');
  await api('/chr-index?state=KY&view=hospitals&threshold=575');expect(fetch).toHaveBeenCalledTimes(2);
 });
 it("reuses identical searches briefly and invalidates after mutation or session change",async()=>{
  setCsrf('search-cache-test');const fetch=mockResponse({offers:[]});
  await api('/search',{location:'Ohio'});await api('/search',{location:'Ohio'});expect(fetch).toHaveBeenCalledTimes(1);
  await api('/search',{location:'Kentucky'});expect(fetch).toHaveBeenCalledTimes(2);
  await api('/preferences',{});await api('/search',{location:'Ohio'});expect(fetch).toHaveBeenCalledTimes(4);
  setCsrf('different-session');await api('/search',{location:'Ohio'});expect(fetch).toHaveBeenCalledTimes(5);
 });
 it("does not cache errors and expires search results after fifteen seconds",async()=>{
  setCsrf('expiry-cache-test');vi.useFakeTimers();vi.setSystemTime(0);
  const fetch=mockResponse({offers:[]});fetch.mockResolvedValueOnce(new Response(JSON.stringify({error:'Temporary failure'}),{status:503}));
  await expect(api('/search',{location:'Ohio'})).rejects.toThrow('Temporary failure');
  await api('/search',{location:'Ohio'});await api('/search',{location:'Ohio'});expect(fetch).toHaveBeenCalledTimes(2);
  vi.setSystemTime(15001);await api('/search',{location:'Ohio'});expect(fetch).toHaveBeenCalledTimes(3);
 });
});
