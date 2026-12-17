// Walkthrough F27: how members find and contact the center, from anonymous usage counts.
import { useState } from "react";
import { useResource } from "./useResource.js";
import { Alert } from "./components.jsx";
import "./listing.css";

const PERIODS = [[7, "Last 7 days"], [30, "Last 30 days"], [90, "Last 90 days"]];
const STEPS = [
  ["facility_opened", "Listing views", "Members opened your center's details"],
  ["tap_call", "Calls", "Members tapped your phone number"],
  ["tap_website", "Website visits", "Members opened your website"],
  ["tap_directions", "Directions", "Members asked for directions"],
  ["request_sent", "Requests sent", "Members sent you a scan request"],
  ["request_confirmed", "Confirmed", "Requests you confirmed"],
];

export default function Listing({ center, navigate }) {
  const [days, setDays] = useState(30);
  const stats = useResource(`/centers/${center.id}/listing-stats?days=${days}`);
  const counts = stats.data?.counts || {};
  const byScan = stats.data?.views_by_scan || [];
  if (center.role !== "owner") return <Alert error>This page is available to center owners.</Alert>;
  return <div className="listing-page">
    <div className="page-heading listing-heading">
      <div><h1>Your listing</h1><p>How MySelfPay members find and contact {center.name}.</p></div>
      <div className="listing-periods" role="group" aria-label="Period">
        {PERIODS.map(([value, label]) => <button key={value} aria-pressed={days === value} className={days === value ? "active" : undefined} onClick={() => setDays(value)}>{label}</button>)}
      </div>
    </div>
    {stats.error && <Alert error>{stats.error}</Alert>}
    <section className="panel listing-top" aria-label="Listing activity">
      <Funnel counts={counts} loading={stats.loading && !stats.data} />
      <WeekLines weeks={stats.data?.weeks || []} />
    </section>
    <section className="panel listing-steps" aria-label="Listing details">
      {STEPS.map(([key, label, help]) => <div className="listing-step" key={key}>
        <span>{label}</span><strong>{stats.loading && !stats.data ? "…" : (counts[key] || 0).toLocaleString()}</strong><small>{help}</small>
      </div>)}
    </section>
    <section className="panel listing-scans">
      <h2>Views by scan</h2>
      {!byScan.length ? <p className="muted">{stats.loading ? "Loading…" : "Members did not choose a scan before opening your listing in this period."}</p>
        : <ul>{byScan.map(row => <li key={row.scan}><span>{row.scan}</span><span className="listing-bar" aria-hidden="true"><i style={{ width: `${Math.max(4, row.count / byScan[0].count * 100)}%` }} /></span><strong>{row.count.toLocaleString()}</strong></li>)}</ul>}
    </section>
    <p className="muted listing-note">Counts are anonymous. MySelfPay stores no names, phone numbers or addresses for these taps. Requests and confirmations come from your own requests. <button className="link-button" onClick={() => navigate("requests")}>View requests</button></p>
  </div>;
}

// Walkthrough V2: from listing views to confirmed scans, each bar against the first.
function Funnel({ counts, loading }) {
  const steps = [
    ["Listing views", counts.facility_opened || 0],
    ["Calls, website visits and directions", (counts.tap_call || 0) + (counts.tap_website || 0) + (counts.tap_directions || 0)],
    ["Requests sent", counts.request_sent || 0],
    ["Confirmed", counts.request_confirmed || 0],
  ];
  const top = Math.max(1, ...steps.map(([, value]) => value));
  return <div className="listing-funnel">
    <h2>From views to confirmed scans</h2>
    <ol>{steps.map(([label, value], index) => {
      const before = index ? steps[index - 1][1] : 0;
      const share = index && before && value <= before ? Math.round((value / before) * 100) : null;
      return <li key={label}>
        <span className="listing-funnel-label">{label}</span>
        <span className="listing-funnel-bar"><i style={{ width: `${Math.max(value ? 3 : 0, (value / top) * 100)}%` }} /></span>
        <strong>{loading ? "…" : value.toLocaleString("en-US")}</strong>
        <small>{share != null ? `${share}% of the step above` : ""}</small>
      </li>;
    })}</ol>
  </div>;
}

// Walkthrough V2: the last 12 weeks as three lines.
function WeekLines({ weeks }) {
  const series = [["views", "Views", "#9ec1e6"], ["contacts", "Contacts", "#2f6db5"], ["requests", "Requests", "#b5172b"]];
  const width = 360, height = 150, pad = 18;
  const top = Math.max(1, ...weeks.flatMap(w => series.map(([key]) => w[key] || 0)));
  const x = i => pad + (i * (width - pad * 2)) / Math.max(1, weeks.length - 1);
  const y = v => height - pad - (v / top) * (height - pad * 2);
  const label = w => new Date(w.week_start + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return <figure className="listing-weeks">
    <h2>Last 12 weeks</h2>
    {!weeks.length ? <p className="muted">No weeks yet.</p> : <>
      <div className="listing-weeks-plot">
        <span className="listing-weeks-top">{top.toLocaleString("en-US")}</span>
        {/* Live check Dec 17: the plot keeps a fixed height on wide screens; labels are plain text, not scaled. */}
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={`Views, contacts and requests per week since ${label(weeks[0])}`}>
          <line x1={pad} x2={width - pad} y1={height - pad} y2={height - pad} className="listing-axis" vectorEffect="non-scaling-stroke" />
          {series.map(([key, , color]) => <polyline key={key} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" points={weeks.map((w, i) => `${x(i).toFixed(1)},${y(w[key] || 0).toFixed(1)}`).join(" ")} />)}
        </svg>
      </div>
      <div className="listing-weeks-ticks"><span>{label(weeks[0])}</span><span>{label(weeks[Math.floor(weeks.length / 2)])}</span><span>{label(weeks.at(-1))}</span></div>
    </>}
    <figcaption>{series.map(([key, name, color]) => <span key={key}><i style={{ background: color }} /> {name}</span>)}</figcaption>
  </figure>;
}
