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
  const views = counts.facility_opened || 0;
  const contacts = (counts.tap_call || 0) + (counts.tap_website || 0) + (counts.tap_directions || 0) + (counts.request_sent || 0);
  if (center.role !== "owner") return <Alert error>This page is available to center owners.</Alert>;
  return <div className="listing-page">
    <div className="page-heading listing-heading">
      <div><h1>Your listing</h1><p>How MySelfPay members find and contact {center.name}.</p></div>
      <div className="listing-periods" role="group" aria-label="Period">
        {PERIODS.map(([value, label]) => <button key={value} aria-pressed={days === value} className={days === value ? "active" : undefined} onClick={() => setDays(value)}>{label}</button>)}
      </div>
    </div>
    {stats.error && <Alert error>{stats.error}</Alert>}
    <section className="panel listing-steps" aria-label="Listing activity">
      {STEPS.map(([key, label, help]) => <div className="listing-step" key={key}>
        <span>{label}</span><strong>{stats.loading && !stats.data ? "…" : (counts[key] || 0).toLocaleString()}</strong><small>{help}</small>
      </div>)}
    </section>
    {stats.data && <p className="listing-summary">{views > 0
      ? `${views.toLocaleString()} listing view${views === 1 ? "" : "s"} and ${contacts.toLocaleString()} contact${contacts === 1 ? "" : "s"} (calls, website visits, directions and requests) in this period.`
      : "No listing views in this period yet. Views appear here as members open your listing."}</p>}
    <section className="panel listing-scans">
      <h2>Views by scan</h2>
      {!byScan.length ? <p className="muted">{stats.loading ? "Loading…" : "Members did not choose a scan before opening your listing in this period."}</p>
        : <ul>{byScan.map(row => <li key={row.scan}><span>{row.scan}</span><span className="listing-bar" aria-hidden="true"><i style={{ width: `${Math.max(4, row.count / byScan[0].count * 100)}%` }} /></span><strong>{row.count.toLocaleString()}</strong></li>)}</ul>}
    </section>
    <p className="muted listing-note">Counts are anonymous. MySelfPay stores no names, phone numbers or addresses for these taps. Requests and confirmations come from your own requests. <button className="link-button" onClick={() => navigate("requests")}>View requests</button></p>
  </div>;
}
