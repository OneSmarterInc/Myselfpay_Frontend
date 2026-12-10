import { useState } from "react";

const memberIconPaths = {
  search: 'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  'requests:all': 'M5 4h14v17H5zM9 2v4M15 2v4M8 11h8M8 15h6',
  profile: 'M20 21v-2a6 6 0 0 0-6-6h-4a6 6 0 0 0-6 6v2M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  faq: 'M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3M12 17h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  about: 'M12 11v6M12 7h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  contact: 'M3 5h18v14H3zM3 5l9 7 9-7',
  'privacy-terms': 'M12 2l8 4v6c0 5-8 10-8 10S4 17 4 12V6zM9 12l2 2 4-4',
  signout: 'M9 21H3V3h6M9 12h12M16 7l5 5-5 5',
};
function MemberNavIcon({name}) {
  return <svg className="member-nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={memberIconPaths[name] || memberIconPaths.about} /></svg>;
}

export const memberGroups = [
  { key: "search", label: "Search", items: [] },
  {
    key: "requests:all",
    label: "My requests",
    items: [],
  },
  { key: "profile", label: "My profile", items: [] },
  { key: "faq", label: "FAQ", items: [] },
  { key: "about", label: "About", items: [] },
  { key: "contact", label: "Contact", items: [] },
  { key: "privacy-terms", label: "Terms & Privacy", items: [] },
];

export function currentKey(view, tab) {
  if (["account-faq", "account-about", "account-contact", "account-privacy-terms"].includes(view)) return view.slice(8);
  if (view === "dashboard") return tab === "profile" ? "profile" : "requests:all";
  if (view.startsWith("request/")) return "requests:all";
  if (view === "agent") return "search";
  if (view === "search" || view.startsWith("facility/") || view.startsWith("request")) return "search";
  return "";
}

export const centerGroups = [
  {
    key: "inbox",
    label: "Inbox",
    items: [
      ["inbox:open", "New"],
      ["inbox:approved", "Time confirmed"],
      ["inbox:closed", "Closed"],
      ["inbox:all", "All"],
    ],
  },
  { key: "prices", label: "Self-pay prices", items: [] },
  { key: "profile", label: "Center profiles", items: [] },
  {
    key: "help",
    label: "Help",
    items: [
      ["faq", "FAQ"],
      ["contact", "Contact"],
    ],
  },
];

function groupOf(groups, key) {
  const hit = groups.find((group) => group.key === key || group.items.some(([item]) => item === key));
  return hit ? hit.key : "";
}

export default function MemberSidebar({ initials, name, detail, current, onGo, open, onClose, total, groups = memberGroups, label = "Account menu", navLabel = "Dashboard sections" }) {
  const [opened, setOpened] = useState({});
  const active = groupOf(groups, current);
  const isOpen = (group) => (group.key in opened ? opened[group.key] : group.key === active);
  const go = (key) => {
    onGo(key);
    onClose?.();
  };
  return (
    <aside className={"dashboard-sidebar member-sidebar" + (open ? " is-open" : "")} aria-label={label}>
      {groups !== memberGroups && <div className="dashboard-account-mini">
        <span className="dashboard-avatar" aria-hidden="true">
          {initials}
        </span>
        <div>
          <strong>{name}</strong>
          <span>{detail}</span>
        </div>
      </div>}
      <nav className="dashboard-tabs" aria-label={navLabel}>
        {groups.map((group) =>
          group.items.length === 0 ? (
            <button
              type="button"
              key={group.key}
              className="side-parent"
              aria-label={group.label}
              aria-current={current === group.key ? "page" : undefined}
              onClick={() => go(group.key)}
            >
              {groups === memberGroups && <MemberNavIcon name={group.key} />}
              {group.label}
            </button>
          ) : (
            <div className="side-group" key={group.key}>
              <button
                type="button"
                className="side-parent"
                aria-label={group.label}
                aria-expanded={isOpen(group)}
                aria-current={group.key === active ? "true" : undefined}
                onClick={() => {
                  if (group.key !== active) {
                    setOpened((old) => ({ ...old, [group.key]: true }));
                    if (group.items.length && ["requests", "inbox"].includes(group.key)) go(group.items[0][0]);
                    return;
                  }
                  setOpened((old) => ({ ...old, [group.key]: !isOpen(group) }));
                }}
              >
                {group.label}
                {typeof total?.[group.key] === "number" && <span>{total[group.key]}</span>}
                <i aria-hidden="true">{isOpen(group) ? "–" : "+"}</i>
              </button>
              {isOpen(group) && (
                <div className="side-sub">
                  {group.items.map(([key, label]) => (
                    <button
                      type="button"
                      key={key}
                      aria-current={current === key ? "page" : undefined}
                      onClick={() => go(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ),
        )}
      </nav>
      <button type="button" className="side-signout" onClick={() => go("signout")}>
        {groups === memberGroups && <MemberNavIcon name="signout" />}
        Sign out
      </button>
    </aside>
  );
}
