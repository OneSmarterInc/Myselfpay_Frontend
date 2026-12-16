import { useState } from "react";
import CenterWorkspace from "../CenterWorkspace.jsx";
import ManageStaff from "./ManageStaff.jsx";
import { Scheduling } from "./CompletePages.jsx";
import { useResource } from "./useResource.js";
import { Alert, dateTime } from "./components.jsx";
import { activityActor, activityLabel } from "./activity.js";
import "./my-center.css";

// Walkthrough Dec 16 (MC1): one My center page with four cards and no tabs.
export default function MyCenter({ center, navigate }) {
  return (
    <div className="my-center">
      <div className="page-heading">
        <h1>My center</h1>
        <p>Your listing, where requests go, your hours and your team.</p>
      </div>
      <CenterWorkspace embedded ownerCenterId={center.id} initialTab="profile" onLogin={() => navigate("sign-in")} />
      <div className="mc-grid">
        <HoursCard center={center} />
        <section className="panel mc-card mc-team">
          <ManageStaff center={center} card />
        </section>
      </div>
      <RecentChanges center={center} navigate={navigate} />
    </div>
  );
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function clock(value) {
  const [h, m] = String(value || "").split(":").map(Number);
  if (Number.isNaN(h)) return "";
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(Date.UTC(2000, 0, 1, h, m || 0)));
}

// "Mon–Fri 8:00 AM – 5:00 PM", "Sat–Sun Closed"
export function hoursSummary(rows) {
  const sorted = (Array.isArray(rows) ? [...rows] : []).sort((a, b) => a.weekday - b.weekday);
  const label = (row) => (row.closed ? "Closed" : `${clock(row.opens)} – ${clock(row.closes)}`);
  const groups = [];
  for (const row of sorted) {
    const last = groups[groups.length - 1];
    if (last && last.label === label(row) && last.end === row.weekday - 1) last.end = row.weekday;
    else groups.push({ start: row.weekday, end: row.weekday, label: label(row) });
  }
  return groups.map((g) => ({ days: g.start === g.end ? DAYS[g.start] : `${DAYS[g.start]}–${DAYS[g.end]}`, hours: g.label }));
}

function HoursCard({ center }) {
  const [editing, setEditing] = useState(false),
    [version, setVersion] = useState(0);
  const { data, loading, error } = useResource(`/centers/${center.id}/hours`, version);
  const summary = hoursSummary(data);
  return (
    <section className="panel mc-card mc-hours">
      <div className="mc-card-head">
        <h2>Working hours</h2>
        <button type="button" onClick={() => { setEditing((v) => !v); setVersion((v) => v + 1); }}>
          {editing ? "Done" : "Edit"}
        </button>
      </div>
      {editing ? (
        <Scheduling center={center} route="working-hours" />
      ) : loading ? (
        <p role="status">Loading hours…</p>
      ) : error ? (
        <Alert error>{error}</Alert>
      ) : !summary.length ? (
        <p className="muted">No hours set yet. Patients see your hours when you add them.</p>
      ) : (
        <dl className="mc-hours-list">
          {summary.map((row) => (
            <div key={row.days}>
              <dt>{row.days}</dt>
              <dd>{row.hours}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

function RecentChanges({ center, navigate }) {
  const { data } = useResource(`/centers/${center.id}/audit?page=1&page_size=5`);
  return (
    <details className="panel mc-card mc-recent">
      <summary>
        <h2>Recent changes{typeof data?.count === "number" ? ` (${data.count})` : ""}</h2>
      </summary>
      {!data?.results?.length ? (
        <p className="muted">No changes yet.</p>
      ) : (
        <ul>
          {data.results.map((row) => (
            <li key={row.id}>
              <strong>{activityLabel(row.action)}</strong>
              <span>{[activityActor(row), dateTime(row.created_at, center.timezone)].filter(Boolean).join(" · ")}</span>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="text-button" onClick={() => navigate("audit")}>
        View full activity log
      </button>
    </details>
  );
}
