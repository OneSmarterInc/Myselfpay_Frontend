import { useState } from "react";
import CenterWorkspace from "../CenterWorkspace.jsx";
import ManageStaff from "./ManageStaff.jsx";
import { Scheduling } from "./CompletePages.jsx";
import { useResource } from "./useResource.js";
import { api } from "./api.js";
import { Alert, dateTime } from "./components.jsx";
import { activityActor, activityLabel, activityWhen } from "./activity.js";
import { AreaMap } from "./Market.jsx";
import { areaSentence } from "./market.js";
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
        <LocationCard center={center} navigate={navigate} />
        <HoursCard center={center} />
        <section className="panel mc-card mc-team">
          <YourName center={center} />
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
        <>
          <HoursStrip rows={data} />
          <dl className="mc-hours-list">
            {summary.map((row) => (
              <div key={row.days}>
                <dt>{row.days}</dt>
                <dd>{row.hours}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}

// Walkthrough V5: where the center is, from the same area data as Your market.
function LocationCard({ center, navigate }) {
  const { data, loading } = useResource(`/centers/${center.id}/market`);
  const own = data?.zips?.find((row) => row.center);
  return (
    <section className="panel mc-card mc-location" aria-labelledby="mc-location-title">
      <div className="mc-card-head">
        <h2 id="mc-location-title">Your location</h2>
        <button type="button" onClick={() => navigate("market")}>Your market</button>
      </div>
      {loading ? <p role="status">Loading map…</p> : !data?.center_zip ? (
        <p className="muted">Add your ZIP code to your listing to see your area.</p>
      ) : (
        <>
          <p className="mc-location-zip"><strong>{data.center_zip}</strong>{own?.town ? ` · ${own.town}` : ""}</p>
          {data.map ? <AreaMap map={data.map} /> : null}
          <p className="muted mc-location-note">{areaSentence(data)} Check that this matches your address above; Your market and the hospital comparison use this ZIP.</p>
        </>
      )}
    </section>
  );
}

// Walkthrough V5: the week at a glance, 6 AM to 10 PM, open hours shaded.
export function HoursStrip({ rows }) {
  const byDay = Object.fromEntries((Array.isArray(rows) ? rows : []).map((row) => [row.weekday, row]));
  const minutes = (value) => { const [h, m] = String(value || "").split(":").map(Number); return Number.isNaN(h) ? null : h * 60 + (m || 0); };
  const start = 6 * 60, span = 16 * 60;
  const pct = (value) => `${Math.max(0, Math.min(100, ((value - start) / span) * 100))}%`;
  return (
    <div className="mc-hours-strip" role="list" aria-label="Opening hours this week">
      {DAYS.map((day, index) => {
        const row = byDay[index];
        const open = row && !row.closed ? minutes(row.opens) : null, close = row && !row.closed ? minutes(row.closes) : null;
        const text = open != null && close != null ? `${clock(row.opens)} – ${clock(row.closes)}` : "Closed";
        return (
          <div role="listitem" key={day} className="mc-hours-day" aria-label={`${day}: ${text}`}>
            <span>{day}</span>
            <span className="mc-hours-track">{open != null && close != null && close > open ? <i style={{ left: pct(open), width: `calc(${pct(close)} - ${pct(open)})` }} /> : <em>Closed</em>}</span>
          </div>
        );
      })}
      <div className="mc-hours-scale" aria-hidden="true"><span /><span className="mc-hours-ticks">{[["6 AM", 0], ["noon", 37.5], ["6 PM", 75], ["10 PM", 100]].map(([text, left]) => <small key={text} style={{ left: `${left}%` }}>{text}</small>)}</span></div>
    </div>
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
              <span>{[activityActor(row), activityWhen(row.created_at, center.timezone)].filter(Boolean).join(" · ")}</span>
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

// Walkthrough AL7: the Activity log shows names; owners signed in by email set theirs here.
function YourName({ center }) {
  const { data } = useResource(`/centers/${center.id}/my-name`);
  const [value, setValue] = useState(null), [busy, setBusy] = useState(false), [note, setNote] = useState(""), [error, setError] = useState("");
  const name = value ?? data?.name ?? "";
  async function save(e) {
    e.preventDefault();
    setBusy(true); setError(""); setNote("");
    try { const result = await api(`/centers/${center.id}/my-name`, { method: "POST", body: { name } }); setValue(result.name); setNote("Saved. The Activity log now shows your name."); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return (
    <form className="mc-your-name" onSubmit={save}>
      <label className="field">Your name
        <input value={name} maxLength={120} autoComplete="name" placeholder="First and last name" onChange={(e) => setValue(e.target.value)} />
      </label>
      <button type="submit" disabled={busy || name.trim().length < 2}>{busy ? "Saving…" : "Save"}</button>
      {note && <p className="muted mc-your-name-note" role="status">{note}</p>}
      {error && <p className="mc-your-name-note" role="alert">{error}</p>}
    </form>
  );
}
