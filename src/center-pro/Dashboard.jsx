import { activityLabel, activityActor } from "./activity.js";
import { useResource } from "./useResource.js";
import { Alert, dateTime } from "./components.jsx";
import { usePricePosition } from "./usePricePosition.js";
import { wholeDollars } from "./price-position.js";
import RangeBar from "./RangeBar.jsx";
import "./home-value.css";

const chevron = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>;

// O7: patient activity first; housekeeping stays in the Activity log.
const patientFirst = rows => [...rows].sort((a, b) => Number(!/^(request|appointment|booking|patient)\./.test(a.action || "")) - Number(!/^(request|appointment|booking|patient)\./.test(b.action || "")));

const count = (value, loading) => value == null ? (loading ? "…" : "—") : Number(value).toLocaleString();

export default function Dashboard({ center, navigate }) {
  const admin = !center;
  const owner = center?.role === "owner";
  const summary = useResource(admin ? "/admin/centers?page=1" : `/centers/${center.id}/overview`);
  const activity = useResource(admin ? "/admin/audit?page=1" : `/centers/${center.id}/audit?page=1`);
  const data = summary.data;
  if (admin) return <AdminHome summary={summary} activity={activity} navigate={navigate} />;

  // O5: what needs doing now, then this month.
  const stats = [
    ["Needs scheduling", data?.pending, "Requests waiting for a time", data?.pending > 0 ? "stat-attention" : ""],
    ["Upcoming appointments", data?.upcoming, "Confirmed and still ahead", data?.upcoming > 0 ? "stat-confirmed" : ""],
    ["Confirmed this month", data?.confirmed_month, "Appointments you confirmed", ""],
    ["Requests this month", data?.requests_month, "From MySelfPay members", ""],
  ];
  // O6: owners get the same link tool as staff.
  const shortcuts = [
    ...(data?.pending > 0 ? [["requests", "Respond to waiting requests", `${data.pending} waiting for a time`]] : []),
    ["rescue", "Self-pay links", "Send a patient a secure link to request a scan"],
    ...(owner ? [["self-pay-prices", "Prices", "Review and update your self-pay prices"]] : []),
    ["working-hours", "Working hours", "Set your weekly opening and closing times"],
  ];
  const recent = patientFirst(activity.data?.results || []).slice(0, 4);

  return <div className="dashboard center-dashboard home-value">
    {summary.error && <Alert error>{summary.error}</Alert>}
    <section className="panel dashboard-stats owner-performance-stats" aria-label="Overview totals">
      {stats.map(([label, value, description, tone]) => <div className={"dashboard-stat " + tone} key={label}>
        <span>{label}</span><strong className={value == null && !summary.loading ? "metric-unavailable" : undefined}>{count(value, summary.loading)}</strong><small>{description}</small>
      </div>)}
    </section>

    <div className="dashboard-grid home-value-grid">
      {owner ? <MonthValue center={center} navigate={navigate} /> : <section className="panel">
        <div className="dashboard-section-heading"><h2>This month</h2></div>
        <p className="dashboard-summary"><strong>{count(data?.requests_month, summary.loading)}</strong> requests received · <strong>{count(data?.confirmed_month, summary.loading)}</strong> confirmed</p>
        <div className="actions"><button className="primary" onClick={() => navigate("requests")}>View requests</button></div>
      </section>}

      <section className="panel dashboard-shortcuts"><h2>Quick actions</h2>
        <div>{shortcuts.map(([path, title, description]) => <button key={path + title} onClick={() => navigate(path)}><span><strong>{title}</strong><small>{description}</small></span>{chevron}</button>)}</div>
      </section>

      {owner && <PriceVsHospitals center={center} navigate={navigate} />}
      {owner && <ListingThisMonth center={center} navigate={navigate} />}

      <section className="panel dashboard-activity">
        <div className="dashboard-section-heading"><div><h2>Recent activity</h2><p className="muted">Patient requests and appointments first.</p></div><button onClick={() => navigate("audit")}>View all activity</button></div>
        {activity.loading ? <p role="status">Loading activity…</p> : activity.error ? <Alert error>{activity.error}</Alert> : !recent.length ? <p className="dashboard-empty">No activity yet.</p> : <ul className="dashboard-list">{recent.map(row => <li key={row.id}>
          <div><strong>{activityLabel(row.action)}</strong><small>{[activityActor(row), row.action?.startsWith("appointment.") ? row.reference : ""].filter(Boolean).join(" · ")}</small></div>
          <time dateTime={row.created_at}>{dateTime(row.created_at, center?.timezone || "UTC")}</time>
        </li>)}</ul>}
      </section>
    </div>
  </div>;
}

// O1: what MySelfPay brought the center this month.
function MonthValue({ center, navigate }) {
  const month = useResource(`/centers/${center.id}/month-summary`);
  const d = month.data;
  const name = d?.month_start ? new Date(d.month_start).toLocaleDateString("en-US", { month: "long", timeZone: center.timezone || "UTC" }) : "this month";
  const unpriced = d ? d.confirmed - d.priced_confirmed : 0;
  return <section className="panel home-month" aria-labelledby="home-month-title">
    <div className="dashboard-section-heading"><h2 id="home-month-title">MySelfPay in {name}</h2></div>
    {month.error ? <Alert error>{month.error}</Alert> : <>
      <div className="home-month-body">
      <WeekBars weeks={d?.weeks || []} loading={month.loading} />
      <dl className="home-month-figures">
        <div><dt>Requests received</dt><dd>{count(d?.requests, month.loading)}</dd></div>
        <div><dt>Scans confirmed</dt><dd>{count(d?.confirmed, month.loading)}</dd></div>
        <div className="home-month-value"><dt>Value of confirmed scans</dt><dd>{d ? (d.value == null ? "—" : wholeDollars(d.value)) : month.loading ? "…" : "—"}</dd></div>
      </dl>
      </div>
      <p className="muted home-fine">At your own prices: the price quoted on each request, or your current price for that scan.{unpriced > 0 ? ` ${unpriced} confirmed scan${unpriced === 1 ? " has" : "s have"} no price yet and ${unpriced === 1 ? "is" : "are"} counted but not valued.` : ""}</p>
    </>}
    <div className="actions"><button className="primary" onClick={() => navigate("requests")}>View requests</button></div>
  </section>;
}

// V1: requests per week, last 12 weeks: received (light) and confirmed (dark).
function WeekBars({ weeks, loading }) {
  if (!weeks.length) return <div className="home-weeks home-weeks-empty">{loading ? "Loading…" : ""}</div>;
  const max = Math.max(1, ...weeks.map(w => Math.max(w.received, w.confirmed)));
  const label = w => new Date(w.week_start + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return <figure className="home-weeks">
    <div className="home-weeks-bars" role="list" aria-label="Requests per week, last 12 weeks">
      {weeks.map((w, i) => <div role="listitem" key={w.week_start} className="home-week" aria-label={`Week of ${label(w)}: ${w.received} received, ${w.confirmed} confirmed`}>
        <span className="home-week-pair"><i className="received" style={{ height: `${(w.received / max) * 100}%` }} /><i className="confirmed" style={{ height: `${(w.confirmed / max) * 100}%` }} /></span>
        <small>{i % 3 === 0 || i === weeks.length - 1 ? label(w) : ""}</small>
      </div>)}
    </div>
    <figcaption><span className="home-legend"><span className="home-key home-key-received" /> Received</span><span className="home-legend"><span className="home-key home-key-confirmed" /> Confirmed</span><span className="home-legend-note">Requests per week, last 12 weeks</span></figcaption>
  </figure>;
}

// O3: the center's strongest selling point, on Home.
function PriceVsHospitals({ center, navigate }) {
  const position = usePricePosition(center.id);
  const rows = (position.data?.rows || []).filter(row => row.compared);
  return <section className="panel home-prices" aria-labelledby="home-prices-title">
    <div className="dashboard-section-heading"><h2 id="home-prices-title">Your price vs Ohio hospitals</h2><button onClick={() => navigate("pricing")}>Hospital comparison</button></div>
    {position.loading ? <p role="status">Checking hospital prices…</p>
      : position.error ? <p className="muted">Hospital prices could not be loaded right now.</p>
      : !position.data?.ohio ? <p className="muted">Hospital comparison covers Ohio centers for now.</p>
      : !rows.length ? <p className="muted">Add an MRI or CT price to compare it with hospitals near you.</p>
      : <ul className="home-price-ranges">{rows.map(row => <li key={row.scan}>
          <div className="home-price-head"><strong>{row.scan}</strong><span>{wholeDollars(row.price)}</span>
            <em className={row.below != null ? "home-below" : undefined}>{row.below != null ? `${row.below}% below the median ${wholeDollars(row.median)}` : row.median ? `Median ${wholeDollars(row.median)}` : "No hospital prices"}</em></div>
          <RangeBar row={row} />
        </li>)}</ul>}
    <p className="muted home-fine"><span className="home-legend"><span className="home-key home-key-band" /> Middle half of hospitals</span><span className="home-legend"><span className="home-key home-key-you" /> Your price</span><span className="home-legend-note">Lowest cash price each hospital within 50 miles publishes; not personal quotes.</span></p>
  </section>;
}

// O4: a short version of the Your listing page (F27).
function ListingThisMonth({ center, navigate }) {
  const stats = useResource(`/centers/${center.id}/listing-stats?days=30`);
  const c = stats.data?.counts;
  const items = [["Listing views", c?.facility_opened], ["Calls", c?.tap_call], ["Website visits", c?.tap_website], ["Directions", c?.tap_directions]];
  return <section className="panel home-listing" aria-labelledby="home-listing-title">
    <div className="dashboard-section-heading"><h2 id="home-listing-title">Your listing, last 30 days</h2><button onClick={() => navigate("listing")}>Your listing</button></div>
    {stats.error ? <Alert error>{stats.error}</Alert> : <dl className="home-listing-figures">{items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{count(value, stats.loading)}</dd></div>)}</dl>}
  </section>;
}

function AdminHome({ summary, activity, navigate }) {
  const data = summary.data;
  const stats = [["Centers", data?.count, "Across your organization"], ["Audit events", activity.data?.count, "Organization activity"]];
  return <div className="dashboard">
    <div className="page-heading dashboard-heading"><div><h1>Organization overview</h1><p>Your centers, access, and recent activity at a glance.</p></div></div>
    {summary.error && <Alert error>{summary.error}</Alert>}
    <section className="panel dashboard-stats" aria-label="Overview totals">
      {stats.map(([label, value, description]) => <div className="dashboard-stat" key={label}><span>{label}</span><strong>{count(value, summary.loading)}</strong><small>{description}</small></div>)}
    </section>
    <div className="dashboard-grid dashboard-admin-grid">
      <section className="panel">
        <div className="dashboard-section-heading"><h2>Center directory</h2><span className="muted">First 5 centers</span></div>
        {data?.results?.length ? <ul className="dashboard-list">{data.results.slice(0, 5).map(row => <li key={row.id}>
          <div><strong>{row.name}</strong><small>{row.owners} owners · {row.staff} staff</small></div>
          <button onClick={() => navigate(`admin-access/${row.id}`)}>Manage access</button>
        </li>)}</ul> : !summary.loading && !summary.error && <p className="muted">No centers are available yet.</p>}
        <div className="actions"><button className="primary" onClick={() => navigate("admin-centers")}>View all centers</button></div>
      </section>
      <section className="panel dashboard-activity">
        <div className="dashboard-section-heading"><div><h2>Recent activity</h2><p className="muted">Recent changes across the organization.</p></div><button onClick={() => navigate("admin-audit")}>View all activity</button></div>
        {activity.loading ? <p role="status">Loading activity…</p> : activity.error ? <Alert error>{activity.error}</Alert> : !activity.data?.results?.length ? <p className="dashboard-empty">No activity yet.</p> : <ul className="dashboard-list">{activity.data.results.slice(0, 4).map(row => <li key={row.id}>
          <div><strong>{activityLabel(row.action)}</strong><small>{[row.center, row.actor].filter(Boolean).join(" · ")}</small></div>
          <time dateTime={row.created_at}>{dateTime(row.created_at, "UTC")} UTC</time>
        </li>)}</ul>}
      </section>
    </div>
  </div>;
}
