import { useEffect, useState } from "react";
import "./requests-polish.css";
import Icon from "./Icon.jsx";
import { useResource } from "./useResource.js";
import { Alert, Pagination, dateTime, money } from "./components.jsx";
import { allPreferencesPassed, appointmentLabel, preferenceLabel, receivedLabel, shortExamLabel, waitingLabel } from "./display.js";
import { MagicLinkPanel, MagicLinksSent } from "./MagicLinks.jsx";

// Walkthrough Dec 16 (R1, I2 to I7): one Requests page, three sections stacked, no tabs or filters.
const SECTIONS = [
  { view: "waiting", title: "Waiting for a time", ordering: "created_at", empty: "No requests are waiting. New patient requests appear here." },
  { view: "upcoming", title: "Upcoming appointments", ordering: "slot__starts_at", empty: "No upcoming appointments." },
  { view: "past", title: "Past and closed", ordering: "-created_at", empty: "No past or closed requests yet.", folded: true, searchable: true },
];

// Walkthrough RQ1 to RQ7 (Dec 18): magic links are sent and tracked here; the Home quick action opens this page with the form open.
export default function Requests({ center, navigate, linkOpen = false }) {
  const [composing, setComposing] = useState(linkOpen),
    [sentRefresh, setSentRefresh] = useState(0);
  const canSend = ["staff", "owner"].includes(center.role);
  useEffect(() => setComposing(linkOpen), [linkOpen]);
  function openLink() {
    setComposing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function closeLink() {
    setComposing(false);
    if (linkOpen) navigate("requests");
  }
  return (
    <div className="center-requests requests-page">
      <div className="page-heading requests-heading">
        <div>
          <h1>Requests</h1>
          <p>Patients who asked for a scan at your center. Call or confirm a time for anyone waiting.</p>
        </div>
        {canSend && !composing && <button className="primary requests-send-link" onClick={openLink}><Icon name="link" /> Send a magic link</button>}
      </div>
      {canSend && composing && <MagicLinkPanel center={center} onClose={closeLink} onSent={() => setSentRefresh((n) => n + 1)} />}
      <RequestStrip center={center} />
      {SECTIONS.map((section) => (
        <div key={section.view} className="request-section-group">
          <RequestSection section={section} center={center} navigate={navigate} onSendLink={canSend && !composing ? openLink : null} />
          {section.view === "waiting" && canSend && <MagicLinksSent center={center} refresh={sentRefresh} />}
        </div>
      ))}
    </div>
  );
}

// Walkthrough V4: what needs doing, in three numbers, before the lists.
export function waitedFor(stamp, now = new Date()) {
  if (!stamp) return "";
  const hours = (now - new Date(stamp)) / 3600000;
  if (hours < 1) return "Oldest waiting under an hour";
  if (hours < 24) return `Oldest waiting ${Math.floor(hours)} hour${Math.floor(hours) === 1 ? "" : "s"}`;
  const days = Math.floor(hours / 24);
  return `Oldest waiting ${days} day${days === 1 ? "" : "s"}`;
}

function RequestStrip({ center }) {
  const { data, loading } = useResource(`/centers/${center.id}/overview`);
  const value = (v) => (v == null ? (loading ? "…" : "—") : Number(v).toLocaleString("en-US"));
  const tiles = [
    ["Waiting for a time", data?.pending, data?.pending ? waitedFor(data.oldest_waiting_at) : "Nothing waiting", data?.pending > 0 ? "attention" : ""],
    ["Appointments this week", data?.upcoming_week, `${value(data?.upcoming)} upcoming in all`, ""],
    ["Confirmed this month", data?.confirmed_month, `${value(data?.requests_month)} requests this month`, ""],
  ];
  return (
    <section className="panel request-strip" aria-label="Requests at a glance">
      {tiles.map(([label, number, note, tone]) => (
        <div key={label} className={"request-strip-tile " + tone}>
          <span>{label}</span>
          <strong>{value(number)}</strong>
          <small>{note}</small>
        </div>
      ))}
    </section>
  );
}

function RequestSection({ section, center, navigate, onSendLink }) {
  const [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(1),
    [retry, setRetry] = useState(0),
    [open, setOpen] = useState(!section.folded);
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  const params = new URLSearchParams({ view: section.view, ordering: section.ordering, page: String(page), page_size: "20", ...(query ? { search: query } : {}) });
  const { data, loading, error } = useResource(`/centers/${center.id}/requests?${params}`, retry);
  const count = data?.count;
  const heading = (
    <>
      {section.title}
      {typeof count === "number" && <span className="section-count">{count}</span>}
    </>
  );
  const body = (
    <>
      {section.searchable && (
        <div className="filters">
          <label>
            Search
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Patient, scan or reference" />
          </label>
        </div>
      )}
      {loading ? (
        <div className="table-state" role="status">Loading requests…</div>
      ) : error ? (
        <div className="table-state">
          <Alert error>{error}</Alert>
          <button onClick={() => setRetry((n) => n + 1)}>Try again</button>
        </div>
      ) : !data?.results.length ? (
        <div className="table-state">
          <p>{query ? "No requests match your search." : section.empty}</p>
          {/* Walkthrough RQ2: the next useful step when nothing is waiting. */}
          {!query && section.view === "waiting" && onSendLink && <button onClick={onSendLink}><Icon name="link" /> Send a patient a magic link</button>}
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Patient</th>
              <th>Scan</th>
              <th>Price</th>
              <th>When</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {data.results.map((row) => (
              <RequestRow key={row.id} row={row} view={section.view} center={center} navigate={navigate} />
            ))}
          </tbody>
        </table>
      )}
      {data && data.count > 20 && <Pagination count={data.count} page={page} size={20} onPage={setPage} />}
    </>
  );
  return section.folded ? (
    <details className="panel data-panel request-section" open={open} onToggle={(e) => setOpen(e.currentTarget.open)} aria-label={section.title}>
      <summary><h2>{heading}</h2></summary>
      {body}
    </details>
  ) : (
    <section className="panel data-panel request-section" aria-label={section.title}>
      <h2>{heading}</h2>
      {body}
    </section>
  );
}

function RequestRow({ row, view, center, navigate }) {
  const waiting = view === "waiting" ? waitingLabel(row.created_at) : "";
  const first = (row.preferred_windows || [])[0];
  const preferred = first ? (typeof first === "object" ? preferenceLabel(first) : Number.isNaN(Date.parse(first)) ? String(first) : dateTime(first, center.timezone)) : "";
  const open = () => navigate("request/" + row.id);
  // Walkthrough RQ4: the whole row opens the request; the button stays for keyboards.
  return (
    <tr className={"request-row" + (waiting ? " is-waiting-long" : "")} onClick={open}>
      <td data-label="Patient">
        <strong>{row.patient_name || "Patient"}</strong>
        <span className="cell-note">{row.reference}</span>
      </td>
      <td data-label="Scan">{shortExamLabel(row.exam)}</td>
      <td data-label="Price">
        {row.price ? money(row.price) : "Not quoted"}
        {row.price && <span className="cell-note">{row.price_basis === "quoted" ? "Quoted to patient" : "Your listed price"}</span>}
      </td>
      <td data-label="When">
        {view === "waiting" ? (
          <>
            <span>Received {receivedLabel(row.created_at)}</span>
            {/* Walkthrough E2: a preferred date already gone means call the patient. */}
            {preferred && <span className="cell-note">Prefers {preferred}{allPreferencesPassed([first], center.timezone) ? " · passed" : ""}</span>}
            {waiting && <span className="badge pending waiting-flag">{waiting}</span>}
          </>
        ) : row.status === "closed" ? (
          <span className="badge neutral">Closed</span>
        ) : row.slot ? (
          appointmentLabel(row.slot, center.timezone)
        ) : (
          "Time not recorded"
        )}
      </td>
      <td data-label="Action">
        <button className={view === "waiting" ? "primary" : ""} onClick={(e) => { e.stopPropagation(); open(); }}>
          {view === "waiting" ? "Schedule" : "Details"}
        </button>
      </td>
    </tr>
  );
}
