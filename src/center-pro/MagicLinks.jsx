import { useState } from "react";
import Icon from "./Icon.jsx";
import { api } from "./api.js";
import { useResource } from "./useResource.js";
import { Alert, money } from "./components.jsx";
import { formatPhone } from "../center-phone.js";

// Walkthrough RQ1 to RQ3, RQ7 (Dec 18): magic links live on Requests, next to the requests they turn into.

const DELIVERY = { sent: "sent", failed: "could not be sent", not_configured: "not set up" };
const LINK_STATUS = { sent: "Waiting for the patient", expired: "Expired", requested: "Requested" };

export function MagicLinkPanel({ center, onClose, onSent }) {
  const resource = useResource(`/centers/${center.id}/rescue/offers`),
    [offer, setOffer] = useState(""),
    [email, setEmail] = useState(""),
    [phone, setPhone] = useState(""),
    [consent, setConsent] = useState(false),
    [result, setResult] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const offers = Array.isArray(resource.data) ? resource.data : [];
  const expiry = new Date(Date.now() + 7 * 864e5).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: center.timezone || "UTC" });
  async function create(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      setResult(await api(`/centers/${center.id}/rescue`, { method: "POST", body: { offer_id: String(offer), consent, email: email.trim(), phone: phone.trim() } }));
      onSent?.();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  function again() {
    setResult(null); setOffer(""); setEmail(""); setPhone(""); setConsent(false);
  }
  const notes = result ? deliveryNotes(result.delivery) : [];
  return (
    <section className="panel magic-link-panel" aria-labelledby="magic-link-title">
      <div className="magic-link-panel-head">
        <h2 id="magic-link-title">Send a magic link</h2>
        <button type="button" className="text-button" onClick={onClose}>Close</button>
      </div>
      {error && <Alert error>{error}</Alert>}
      {result ? (
        <div className="rescue-done">
          <Alert>{result.price ? `Magic link created for ${result.scan} at ${money(result.price)}.` : "Magic link created. The patient chooses the scan."}{notes.length ? " " + notes.join(" ") : ""}</Alert>
          <label className="field">
            Copy link
            <input readOnly value={result.url} onFocus={(e) => e.target.select()} />
          </label>
          <p className="muted">It works for 7 days. Share it only with this patient. When the patient sends a request, it appears under Waiting for a time.</p>
          <div className="actions">
            <button className="primary" onClick={again}>Send another</button>
            <button onClick={onClose}>Done</button>
          </div>
        </div>
      ) : (
        <form className="link-form" onSubmit={create}>
          <p className="muted">The patient gets a secure link to choose {offer ? "their preferred times for this scan" : "the scan and their preferred times"}. It works until {expiry}.</p>
          <label className="field">
            Scan and price
            <select value={offer} onChange={(e) => setOffer(e.target.value)}>
              <option value="">Let the patient choose</option>
              {offers.map((row) => <option key={row.id} value={row.id}>{row.label || row.exam} · {money(row.price)}</option>)}
            </select>
          </label>
          {!resource.loading && !resource.error && !offers.length && <p className="muted">Add a price under Prices first, then send links.</p>}
          <div className="rescue-contact">
            <label className="field">
              <span>Patient email</span>
              <input type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
            </label>
            <label className="field">
              <span>Patient mobile</span>
              <input type="tel" autoComplete="off" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(937) 555-0100" />
            </label>
          </div>
          <p className="muted rescue-hint">Email, mobile or both. Leave both empty to copy the link yourself.</p>
          <label className="check-label">
            <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            The patient agreed to receive this link.
          </label>
          <div className="actions">
            <button className="primary" disabled={busy || !offers.length}>
              <Icon name="link" /> {busy ? "Sending…" : email.trim() || phone.trim() ? "Send magic link" : "Create magic link"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

// Links the patient has not used yet. A used link is a request, listed under Waiting for a time.
export function MagicLinksSent({ center, refresh }) {
  const sent = useResource(`/centers/${center.id}/rescue`, refresh);
  const rows = (Array.isArray(sent.data) ? sent.data : []).filter((row) => row.status !== "requested");
  if (sent.loading || sent.error || !rows.length) return null;
  return (
    <section className="panel data-panel request-section magic-links-sent" aria-label="Magic links not used yet">
      <h2>Magic links not used yet<span className="section-count">{rows.length}</span></h2>
      <table>
        <thead><tr><th>Sent to</th><th>Scan</th><th>Sent</th><th>Status</th></tr></thead>
        <tbody>{rows.map((row) => (
          <tr key={row.id}>
            <td data-label="Sent to"><strong>{sentTo(row.sent_to)}</strong><span className="cell-note">{row.sent_by}</span></td>
            <td data-label="Scan">{row.scan}{row.price && <span className="cell-note">{money(row.price)}</span>}</td>
            <td data-label="Sent">{shortDate(row.created_at, center.timezone)}</td>
            <td data-label="Status"><span className={"link-status link-" + row.status}>{LINK_STATUS[row.status] || row.status}</span>{row.status === "sent" && <span className="cell-note">Until {shortDate(row.expires_at, center.timezone)}</span>}</td>
          </tr>
        ))}</tbody>
      </table>
    </section>
  );
}

function sentTo(value) {
  if (!value) return "Copied link";
  return value.includes("@") ? value : formatPhone(value) || value;
}

function deliveryNotes(delivery) {
  if (!delivery || typeof delivery !== "object") return [];
  const out = [];
  if (delivery.email && delivery.email !== "not_requested") out.push(`Email ${DELIVERY[delivery.email] || delivery.email}.`);
  if (delivery.text && delivery.text !== "not_requested") out.push(delivery.text === "not_configured" ? "Text messages are not set up yet; copy the link below." : `Text ${DELIVERY[delivery.text] || delivery.text}.`);
  return out;
}

function shortDate(value, zone) {
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: zone || "UTC" });
}
