import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Drawer, NEARBY_COMPANIES_READY, WorkspaceSections } from "../src/center-pro/components.jsx";

globalThis.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });

const nav = (role, route) => {
  const html = renderToStaticMarkup(<Drawer role={role} route={route} open={false} onClose={() => {}} onNavigate={() => {}} />);
  const labels = [...html.matchAll(/<span>([^<]+)<\/span>/g)].map((m) => m[1]);
  const active = [...new Set([...html.matchAll(/class="active"[^>]*>.*?<span>([^<]+)<\/span>/g)].map((m) => m[1]))];
  return { html, labels, active };
};

describe("center portal sidebar", () => {
  it("shows five items to an owner", () => {
    expect(nav("owner", "overview").labels.slice(0, 5)).toEqual(["Requests", "Prices", "Insights", "My center", "Team and activity"]);
  });
  it("keeps every owner page under one active item", () => {
    const pages = { Requests: ["overview", "inbox", "schedule", "request/12"], Prices: ["self-pay-prices", "pricing"], Insights: ["previous-scans", "nearby-companies", "population", "outreach"], "My center": ["profiles", "working-hours", "availability"], "Team and activity": ["staff", "audit"] };
    for (const [label, routes] of Object.entries(pages)) for (const route of routes) expect(nav("owner", route).active, route).toEqual([label]);
  });
  it("shows staff three items and admins their own", () => {
    expect(nav("staff", "requests").labels.slice(0, 3)).toEqual(["Requests", "Scheduling", "Activity log"]);
    expect(nav("admin", "overview").labels.slice(0, 3)).toEqual(["Overview", "Centers and access", "Organization audit"]);
  });
  it("shows Nearby employers beside Scans by ZIP code", () => {
    expect(NEARBY_COMPANIES_READY).toBe(true);
    expect(renderToStaticMarkup(<WorkspaceSections route="previous-scans" role="owner" />)).toContain("Nearby employers");
  });
  it("offers tabs that reach each owner page", () => {
    const tabs = (route) => [...renderToStaticMarkup(<WorkspaceSections route={route} role="owner" />).matchAll(/href="#center-pro\/([^"]+)"/g)].map((m) => m[1]);
    expect(tabs("overview")).toEqual(["overview", "inbox", "schedule"]);
    expect(tabs("pricing")).toEqual(["self-pay-prices", "pricing"]);
    expect(tabs("previous-scans")).toEqual(NEARBY_COMPANIES_READY ? ["previous-scans", "nearby-companies", "population"] : ["previous-scans", "population"]);
    expect(tabs("nearby-companies")).toEqual(NEARBY_COMPANIES_READY ? ["previous-scans", "nearby-companies", "population"] : ["previous-scans", "population"]);
    expect(tabs("availability")).toEqual(["profiles", "working-hours"]);
    expect(tabs("audit")).toEqual(["staff", "audit"]);
  });
});
