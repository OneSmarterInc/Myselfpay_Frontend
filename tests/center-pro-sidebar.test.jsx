import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Drawer, NEARBY_COMPANIES_READY, WorkspaceSections } from "../src/center-pro/components.jsx";

globalThis.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });

const nav = (role, route) => {
  const html = renderToStaticMarkup(<Drawer role={role} route={route} open={false} onClose={() => {}} onNavigate={() => {}} />);
  const labels = [...html.matchAll(/<span>([^<]+)<\/span>/g)].map((m) => m[1]);
  const active = [...new Set([...html.matchAll(/class="active[^"]*"[^>]*>.*?<span>([^<]+)<\/span>/g)].map((m) => m[1]))];
  return { html, labels, active };
};

describe("center portal sidebar", () => {
  // Walkthrough Dec 16 (R1, MC1, H1).
  it("shows six items and Help to an owner (Your listing, walkthrough F27)", () => {
    expect(nav("owner", "overview").labels.slice(0, 7)).toEqual(["Home", "Requests", "Prices", "Your listing", "Your market", "My center", "Help"]);
  });
  it("keeps every owner page under one active item", () => {
    const pages = { Home: ["overview"], Requests: ["requests", "inbox", "schedule", "request/12"], Prices: ["self-pay-prices", "pricing"], "Your listing": ["listing"], "Your market": ["previous-scans", "nearby-companies", "population", "outreach"], "My center": ["my-center", "profiles", "working-hours", "availability", "staff", "audit"], Help: ["help"] };
    for (const [label, routes] of Object.entries(pages)) for (const route of routes) expect(nav("owner", route).active, route).toEqual([label]);
  });
  it("shows staff their items and admins their own", () => {
    expect(nav("staff", "requests").labels.slice(0, 5)).toEqual(["Home", "Requests", "Scheduling", "Activity log", "Help"]);
    expect(nav("admin", "overview").labels.slice(0, 3)).toEqual(["Overview", "Centers and access", "Organization audit"]);
  });
  it("shows Nearby employers beside Scans by ZIP code", () => {
    expect(NEARBY_COMPANIES_READY).toBe(true);
    expect(renderToStaticMarkup(<WorkspaceSections route="previous-scans" role="owner" />)).toContain("Nearby employers");
  });
  it("keeps tabs only on Prices and Your market", () => {
    const tabs = (route) => [...renderToStaticMarkup(<WorkspaceSections route={route} role="owner" />).matchAll(/href="#center-pro\/([^"]+)"/g)].map((m) => m[1]);
    expect(tabs("overview")).toEqual([]);
    expect(tabs("requests")).toEqual([]);
    expect(tabs("pricing")).toEqual(["self-pay-prices", "pricing"]);
    expect(tabs("previous-scans")).toEqual(NEARBY_COMPANIES_READY ? ["previous-scans", "nearby-companies", "population"] : ["previous-scans", "population"]);
    expect(tabs("nearby-companies")).toEqual(NEARBY_COMPANIES_READY ? ["previous-scans", "nearby-companies", "population"] : ["previous-scans", "population"]);
    expect(tabs("my-center")).toEqual([]);
    expect(tabs("audit")).toEqual([]);
  });
});
