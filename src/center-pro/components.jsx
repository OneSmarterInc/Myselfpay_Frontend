import Icon from "./Icon.jsx";
import { useEffect, useRef, useState } from "react";
export function Alert({ children, error = false }) {
  return (
    <div
      className={"notice " + (error ? "error" : "")}
      role={error ? "alert" : "status"}
    >
      {children}
    </div>
  );
}
export function Status({ value }) {
  return (
    <span
      className={"badge " + (value === "confirmed" ? "success" : value === "closed" ? "neutral" : "pending")}
    >
      {value === "confirmed" ? "Confirmed" : value === "closed" ? "Closed" : "Needs scheduling"}
    </span>
  );
}
export function money(value) {
  if (value === null || value === undefined || value === "") return "Quote required";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value));
}
export function dateTime(value, timezone) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
export function Pagination({ count, page, size, onPage }) {
  const pages = Math.max(1, Math.ceil(count / size));
  return (
    <div className="pagination">
      <span aria-live="polite">
        {count ? (page - 1) * size + 1 : 0}–{Math.min(page * size, count)} of{" "}
        {count} records
      </span>
      {pages > 1 && <div>
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <Icon name="back" /> Previous
        </button>
        <span>
          Page {page} of {pages}
        </span>
        <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          <Icon name="next" /> Next
        </button>
      </div>}
    </div>
  );
}
export function Drawer({ open, onClose, onNavigate, route, role, onSignOut, busy }) {
  const ref = useRef(null),
    timer = useRef(null);
  const [visible, setVisible] = useState(false);
  const [desktop, setDesktop] = useState(() => matchMedia("(min-width: 961px)").matches);
  useEffect(() => {
    const media = matchMedia("(min-width: 961px)");
    const update = () => { setDesktop(media.matches); };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    clearTimeout(timer.current);
    let frame;
    if (open && !desktop) {
      if (!ref.current.open) ref.current.showModal();
      document.body.style.overflow = "hidden";
      frame = requestAnimationFrame(() => setVisible(true));
    } else {
      setVisible(false);
      timer.current = setTimeout(
        () => {
          ref.current?.close();
          document.body.style.overflow = "";
        },
        matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220,
      );
    }
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer.current);
      document.body.style.overflow = "";
    };
  }, [open, desktop]);
  const links =
    role === "admin"
      ? [
          ["overview", "Overview", ["overview"]],
          ["admin-centers", "Centers and access", ["admin-centers"]],
          ["admin-audit", "Organization audit", ["admin-audit"]],
        ]
      : role === "staff"
        ? [
            ["overview", "Requests", ["overview", "requests", "schedule", "request", "rescue", "estimate"]],
            ["availability", "Scheduling", ["availability", "working-hours"]],
            ["audit", "Activity log", ["audit"]],
          ]
        : [
            ["overview", "Requests", ["overview", "inbox", "requests", "schedule", "request", "rescue", "estimate"]],
            ["self-pay-prices", "Prices", ["self-pay-prices", "pricing"]],
            ["previous-scans", "Insights", ["previous-scans", "nearby-companies", "outreach", "market"]],
            ["profiles", "My center", ["profiles", "working-hours", "availability"]],
            ["staff", "Team and activity", ["staff", "audit"]],
          ];
  const navigation = (
      <nav aria-label="Center Pro pages">
        {links.map(([id, label, routes]) => (
          <button
            key={id}
            aria-current={routes.includes(route.split("/")[0]) ? "page" : undefined}
            className={routes.includes(route.split("/")[0]) ? "active" : ""}
            onClick={() => {
              onClose();
              onNavigate(id);
            }}
          >
            <Icon name={({overview:role==="admin"?"overview":"inbox",availability:"calendar","self-pay-prices":"prices",profiles:"profile","previous-scans":"chart",staff:"staff",audit:"activity"})[id] || "profile"} /><span>{label}</span>
          </button>
        ))}
        {onSignOut && !desktop && <button type="button" className="sidebar-signout" disabled={busy} onClick={onSignOut}><Icon name="signout" /> Sign out</button>}
      </nav>
  );
  return (
    <>
      <aside className="workspace-sidebar" aria-label="Workspace navigation">
        <p className="sidebar-caption">{role === "admin" ? "Administrator workspace" : role === "staff" ? "Staff workspace" : "Owner workspace"}</p>
        {navigation}
      </aside>
    <dialog
      ref={ref}
      className={"drawer " + (visible ? "visible" : "")}
      aria-labelledby="menu-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        if (
          e.target === e.currentTarget &&
          (e.clientX > r.right || e.clientX < r.left)
        )
          onClose();
      }}
    >
      <div className="drawer-header">
        <h2 id="menu-title">Center Pro</h2>
        <button className="icon-button" onClick={onClose} aria-label="Close navigation" title="Close navigation">
          <Icon name="close" />
        </button>
      </div>
      <p className="muted">
        {role === "admin"
          ? "Administrator workspace"
          : role === "staff"
            ? "Staff workspace"
            : "Owner workspace"}
      </p>
      {navigation}
    </dialog>
    </>
  );
}

// Nearby employers stays hidden until the employer data is wired and its sources are cleared (Vikram, Dec 13).
// Set to true to show the tab again; the page, its note and its route are kept.
export const NEARBY_COMPANIES_READY = false;

export function WorkspaceSections({ route, role }) {
  const groups = role === "owner" ? [
    { label: "Requests", items: [["overview", "Overview"], ["inbox", "Inbox"], ["schedule", "Confirmed"]], aliases: ["requests"] },
    { label: "Prices", items: [["self-pay-prices", "Self-pay prices"], ["pricing", "Hospital comparison"]], aliases: [] },
    { label: "Insights", items: [["previous-scans", "Scans by ZIP code"], ...(NEARBY_COMPANIES_READY ? [["nearby-companies", "Nearby employers"]] : [])], aliases: ["outreach", "market", "nearby-companies"] },
    { label: "My center", items: [["profiles", "Profile"], ["working-hours", "Working hours"]], aliases: ["availability"] },
    { label: "Team and activity", items: [["staff", "Staff"], ["audit", "Activity log"]], aliases: [] },
  ] : role === "staff" ? [
    { label: "Requests", items: [["overview", "Overview"], ["requests", "Requests"], ["schedule", "Confirmed"]], aliases: [] },
    { label: "Scheduling", items: [["working-hours", "Working hours"]], aliases: ["availability"] },
  ] : [];
  const group = groups.find(g => g.items.some(([path]) => path === route) || g.aliases.includes(route));
  if (!group || group.items.length < 2) return null;
  const active = route === "rescue" ? "requests" : route;
  return <nav className="workspace-sections no-print" aria-label={`${group.label} sections`}>
    {group.items.map(([path, label]) => <a key={path} href={`#center-pro/${path}`} aria-current={active === path ? "page" : undefined}>{label}</a>)}
  </nav>;
}
