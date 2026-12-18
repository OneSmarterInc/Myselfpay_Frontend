import { useEffect, useState } from "react";
import { api } from "./center-pro/api.js";

// Walkthrough SL7: a patient asks the center for a magic link, as another way to request a time.
// Shown only when the center takes magic links; the link goes to the patient's email (or mobile, once texting is on).
export default function MagicLinkRequest({ listing }) {
  const [state, setState] = useState({ available: false, text: false });
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(null);

  useEffect(() => {
    if (!listing) return undefined;
    const control = new AbortController();
    api("/magic-link?listing=" + encodeURIComponent(listing), { signal: control.signal })
      .then(data => setState({ available: !!data.available, text: !!data.text }))
      .catch(() => setState({ available: false, text: false }));
    return () => control.abort();
  }, [listing]);

  if (!state.available) return null;

  async function send(event) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const done = await api("/magic-link", { method: "POST", body: { listing, email: email.trim(), phone: state.text ? phone.trim() : "" } });
      setSent({ center: done.center, email: done.delivery?.email === "sent", text: done.delivery?.text === "sent" });
    } catch (failure) {
      setError(failure.message || "We could not send your link. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    const where = [sent.email && "email", sent.text && "texts"].filter(Boolean).join(" and ");
    return <section className="magic-link-request" aria-live="polite">
      <h3>Check your {where}</h3>
      <p>We sent a magic link from {sent.center}. Open it to choose your scan and preferred times. It works for 7 days.</p>
    </section>;
  }

  return <form className="magic-link-request" onSubmit={send}>
    <h3>Or get a magic link</h3>
    <p>No account needed. We send you a link from this center to choose your scan and preferred times.</p>
    <label>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></label>
    {state.text && <label>Mobile<input type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(555) 555-0100"/></label>}
    {error && <p className="magic-link-error" role="alert">{error}</p>}
    <button type="submit" disabled={busy || !(email.trim() || (state.text && phone.trim()))}>{busy ? "Sending…" : "Send me a magic link"}</button>
  </form>;
}
