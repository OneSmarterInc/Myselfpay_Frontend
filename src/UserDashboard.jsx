import DeleteAccount from "./DeleteAccount.jsx";
import { Fragment, useEffect, useState } from "react";
import { api } from "./api.js";
import { approvedSlotLabel } from "./approved-slot.js";
import { canCancel, statusLabel } from "./request-status.js";
import { formatPhone } from "./center-phone.js";
import { groupCode } from "./request-code.js";
import "./approval-slots.css";
import "./patient-requests.css";

const tabs = [
  ["all", "Requests"],
  ["profile", "My profile"],
];
const contrastWords = { without: "without contrast", with: "with contrast", both: "without and with contrast" };
const examLine = (item) => {
  const service = item.service && !/^please contact me$/i.test(item.service) ? item.service : "";
  return [[service && item.exam && item.exam.toLowerCase().startsWith(service.toLowerCase()) ? "" : service, item.exam].filter(Boolean).join(" "), contrastWords[item.contrast] || ""].filter(Boolean).join(" ") || "Exam not listed";
};
const slotText = (slot) =>
  new Date(slot.date + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) +
  " " + slot.period;
const timeOf = (value) => new Date(value * 1000).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
const ago = (value) => {
  const days = Math.floor((Date.now() / 1000 - value) / 86400);
  if (days >= 1) return days === 1 ? "1 day ago" : `${days} days ago`;
  const hours = Math.floor((Date.now() / 1000 - value) / 3600);
  return hours >= 1 ? (hours === 1 ? "1 hour ago" : `${hours} hours ago`) : "just now";
};
const zones = {
  "America/New_York": "Eastern",
  "America/Chicago": "Central",
  "America/Denver": "Mountain",
  "America/Phoenix": "Arizona",
  "America/Los_Angeles": "Pacific",
  "America/Anchorage": "Alaska",
  "Pacific/Honolulu": "Hawaii",
};
const dateLabel = (value) =>
  new Date(value + "T12:00:00").toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
const stamp = (value) =>
  new Date(value * 1000).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
function CalendarIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7 3v4m10-4v4M3 11h18" />
    </svg>
  );
}
function RequestCard({ item, onChanged }) {
  const [asking, setAsking] = useState(false),
    [busy, setBusy] = useState(false),
    [problem, setProblem] = useState("");
  async function cancel() {
    setBusy(true);
    setProblem("");
    try {
      await api("/booking/cancel", { id: item.id });
      setAsking(false);
      onChanged();
    } catch (e) {
      setProblem(e.message || "We could not cancel this request. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const phone = String(item.clinic_phone || "").replace(/[^+0-9]/g, "");
  return (
    <article className="dashboard-request reference-dashboard-request">
      <div className="reference-dashboard-title">
        <h3>{item.clinic_name}</h3>
        <span className="request-code">
          <span className="request-id">{groupCode(item.id)}</span>
          <button type="button" className="link-button request-copy" aria-label={`Copy reference code ${item.id}`} onClick={() => navigator.clipboard?.writeText(item.id)}>
            Copy
          </button>
        </span>
      </div>
      <p className="reference-dashboard-exam">{examLine(item)}</p>
      {item.price_text && <p className="reference-dashboard-price">{item.price_text}</p>}
      <p className="reference-dashboard-slots">
        {item.slots.map(slotText).join(" · ")}
      </p>
      <span className={`request-status status-${item.status}`}>
        <span aria-hidden="true" className="status-dot" />
        {statusLabel(item)}
      </span>
      <p className="reference-dashboard-sent">
        Sent {stamp(item.created)} ({ago(item.created)})
        {["requested", "voicemail"].includes(item.status) && Date.now() / 1000 - item.created > 4 * 86400 && (
          <> · No answer yet. <a href="#search">Find another facility</a></>
        )}
      </p>
      {item.status === "scheduled" && (
        <div className="approved-appointment">
          <strong>Time confirmed</strong>
          <p>{approvedSlotLabel(item.approved_slot)}</p>
          {item.approved_slot?.source === "custom" && (
            <p>
              The facility chose a different time than your preferred windows.
              Call the facility if it does not work for you.
            </p>
          )}
        </div>
      )}
      <details className="dashboard-request-details">
        <summary>Full request details</summary>
        <div className="request-slot-heading">
          <CalendarIcon />
          <span>Preferred times</span>
          <small>
            {zones[item.timezone] ? zones[item.timezone] + " time" : ""}
          </small>
        </div>
        <div className="request-slot-list">
          {item.slots.map((slot) => (
            <div className="request-slot-chip" key={slot.date + slot.period}>
              <strong>{dateLabel(slot.date)}</strong>
              <span>
                {slot.period === "morning"
                  ? "Morning · 8 am–12 pm"
                  : "Afternoon · 12–5 pm"}
              </span>
            </div>
          ))}
        </div>
        <dl>
          <dt>Location</dt>
          <dd>{item.location || "Confirm with the facility"}</dd>
          <dt>Patient</dt>
          <dd>{item.contact_name || "—"}</dd>
          <dt>Mobile</dt>
          <dd>{item.contact_phone ? formatPhone(item.contact_phone) : "Not provided"}</dd>
          <dt>Contrast</dt>
          <dd>
            {{
              unknown: "Not specified",
              without: "Without contrast",
              with: "With contrast",
              both: "Without and with contrast",
            }[item.contrast] || "Not specified"}
          </dd>
          <dt>Price</dt>
          <dd>{item.price_text}</dd>
          <dt>Submitted</dt>
          <dd>{stamp(item.created)}</dd>
          <dt>Sent to the facility</dt>
          <dd>{item.delivery || "Pending"}</dd>
          {item.approved_at && (
            <>
              <dt>Confirmed</dt>
              <dd>{stamp(item.approved_at)}</dd>
            </>
          )}
        </dl>
      </details>
      <div className="request-card-footer">
        <a
          className="flow-dark request-open"
          onClick={() => {
            try {
              sessionStorage.setItem("msp-back", "requests");
            } catch {
              /* storage can be unavailable; the link then says Back to results */
            }
          }}
          href={`#request/${encodeURIComponent(item.id)}/${encodeURIComponent(item.tracking_token)}`}
        >
          Open request
        </a>
        {phone.length >= 8 && (
          <a className="flow-outline" href={`tel:${phone}`}>
            Call the facility
          </a>
        )}
        {canCancel(item) && !asking && (
          <button type="button" className="link-button request-cancel-link" onClick={() => setAsking(true)}>
            Cancel request
          </button>
        )}
      </div>
      {canCancel(item) && (asking || problem) && (
        <div className="request-cancel">
          {asking && (
            <>
              <p>Cancel this request? {item.clinic_name} is told it is closed.</p>
              <div className="request-cancel-actions">
                <button type="button" className="flow-dark" disabled={busy} onClick={cancel}>
                  Yes, cancel request
                </button>
                <button type="button" className="flow-outline" disabled={busy} onClick={() => setAsking(false)}>
                  Keep it
                </button>
              </div>
            </>
          )}
          {problem && <p role="alert" className="flow-error">{problem}</p>}
        </div>
      )}
    </article>
  );
}
function RequestTable({ requests, onChanged }) {
  const [query,setQuery]=useState(''),[sort,setSort]=useState('newest'),[expanded,setExpanded]=useState(null);
  const rows=requests.filter(item=>`${item.clinic_name} ${item.id} ${examLine(item)}`.toLowerCase().includes(query.trim().toLowerCase())).slice().sort((a,b)=>sort==='oldest'?a.created-b.created:b.created-a.created);
  return <>
    <div className="patient-request-toolbar">
      <label className="patient-request-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input type="search" aria-label="Search requests on this page" placeholder="Search facility, exam or reference" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <label className="patient-request-sort"><span className="patient-sr-only">Sort requests on this page</span><select value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
    </div>
    {!rows.length?<p className="patient-table-empty" role="status">No requests match your search on this page.</p>:<table className="patient-request-table"><caption className="patient-sr-only">Your appointment requests</caption><thead><tr><th>Facility</th><th>Exam and times</th><th>Sent</th><th>Status</th><th><span className="patient-sr-only">Action</span></th></tr></thead><tbody>{rows.map(item=><Fragment key={item.id}>
      <tr>
        <td data-label="Facility"><strong className="patient-facility-name">{item.clinic_name}</strong><span className="patient-reference">{groupCode(item.id)}</span></td>
        <td data-label="Exam and times"><div className="patient-exam"><CalendarIcon/><div><strong>{examLine(item)}</strong>{item.status==='scheduled'?<span>{approvedSlotLabel(item.approved_slot)}</span>:(item.slots||[]).map(slot=><span key={slot.date+slot.period}>{slotText(slot)}</span>)}</div></div></td>
        <td data-label="Sent"><span>{new Date(item.created*1000).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}</span><span className="patient-cell-note">{ago(item.created)}</span></td>
        <td data-label="Status"><span className={`request-status status-${item.status}`}><span aria-hidden="true" className="status-dot"/>{statusLabel(item)}</span></td>
        <td className="patient-request-action"><button type="button" aria-expanded={expanded===item.id} aria-controls={`patient-details-${item.id}`} onClick={()=>setExpanded(expanded===item.id?null:item.id)}>{expanded===item.id?'Close details':'View request'} <span aria-hidden="true">{expanded===item.id?'−':'→'}</span></button></td>
      </tr>
      {expanded===item.id&&<tr className="patient-details-row" id={`patient-details-${item.id}`}><td colSpan={5}><RequestCard item={item} onChanged={onChanged}/></td></tr>}
    </Fragment>)}</tbody></table>}
  </>;
}
function ProfileEdit({ profile, onSaved }) {
  const [editing,setEditing]=useState(false),[name,setName]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function save(event){event.preventDefault();setBusy(true);setError('');try{const done=await api('/account/profile',{name:name.trim()});onSaved(done);setEditing(false)}catch(error){setError(error.message)}finally{setBusy(false)}}
  return <section className="profile-setting"><div><h3>Name</h3><p>{profile.name||'Not provided'}</p></div>{!editing?<button type="button" className="flow-outline" onClick={()=>{setName(profile.name||'');setError('');setEditing(true)}}>Change name</button>:<form className="profile-setting-form" onSubmit={save}><label htmlFor="accountName">New name</label><input id="accountName" value={name} required maxLength={100} autoComplete="name" onChange={e=>setName(e.target.value)} disabled={busy}/>{error&&<p role="alert" className="flow-error">{error}</p>}<div className="profile-setting-actions"><button type="submit" className="flow-dark" disabled={busy||!name.trim()}>{busy?'Saving…':'Save name'}</button><button type="button" className="flow-outline" disabled={busy} onClick={()=>setEditing(false)}>Cancel</button></div></form>}</section>;
}
function ProfileZip({ profile, onSaved, prompt }) {
  const [editing,setEditing]=useState(!!prompt),[zip,setZip]=useState(profile.zip_code||''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function save(event) {
    event.preventDefault();
    if (!/^[0-9]{5}$/.test(zip)) { setError('Enter a five-digit ZIP code.'); return; }
    setBusy(true);setError('');
    try { const done=await api('/account/profile',{zip_code:zip});onSaved(done);setEditing(false); }
    catch(error) { setError(error.message); }
    finally { setBusy(false); }
  }
  return <section className="profile-setting"><div><h3>ZIP code</h3><p>{profile.zip_code||'Not provided'}</p></div>{!editing?<button type="button" className="flow-outline" onClick={()=>{setZip(profile.zip_code||'');setError('');setEditing(true)}}>{profile.zip_code?'Change ZIP code':'Add ZIP code'}</button>:<form className="profile-setting-form" onSubmit={save}>
    <p role="status" className="profile-setting-note" hidden={!prompt}>{prompt}</p>
    <label htmlFor="profileZipCode">Your ZIP code</label><input id="profileZipCode" autoFocus={!!prompt} type="text" inputMode="numeric" autoComplete="postal-code" maxLength={5} pattern="[0-9]{5}" required value={zip} disabled={busy} onChange={e=>setZip(e.target.value)} aria-invalid={error?true:undefined} aria-describedby={error?'profileZipError':undefined}/>
    {error&&<p id="profileZipError" role="alert" className="flow-error">{error}</p>}
    <div className="profile-setting-actions"><button type="submit" className="flow-dark" disabled={busy||!/^[0-9]{5}$/.test(zip)}>{busy?'Saving…':'Save ZIP code'}</button><button type="button" className="flow-outline" disabled={busy} onClick={()=>setEditing(false)}>Cancel</button></div>
  </form>}</section>;
}
function ProfileMobile({ profile, onSaved }) {
  const [step,setStep]=useState('idle'),[phone,setPhone]=useState(''),[ident,setIdent]=useState(''),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function send(event){event.preventDefault();setBusy(true);setError('');try{const sent=await api('/account/mobile/code',{phone:phone.trim()});setIdent(sent.verification_id);setCode('');setStep('code')}catch(error){setError(error.message)}finally{setBusy(false)}}
  async function verify(event){event.preventDefault();setBusy(true);setError('');try{const done=await api('/account/mobile/verify',{phone:phone.trim(),verification_id:ident,code});onSaved(done.member);setStep('idle');setCode('');setIdent('')}catch(error){setError(error.message)}finally{setBusy(false)}}
  return <section className="profile-setting"><div><h3>Mobile number</h3><p>{profile.phone?formatPhone(profile.phone):'Not provided'}</p></div>{step==='idle'?<button type="button" className="flow-outline" onClick={()=>{setPhone('');setError('');setStep('phone')}}>Change mobile number</button>:<form className="profile-setting-form" onSubmit={step==='code'?verify:send}>
    {step==='phone'?<><label htmlFor="newAccountPhone">New mobile number</label><input id="newAccountPhone" type="tel" autoComplete="tel" placeholder="+1 555 123 4567" value={phone} maxLength={30} required disabled={busy} onChange={e=>setPhone(e.target.value)}/><p className="profile-setting-note">Include the country code. We’ll text a verification code to this number.</p></>:<><p className="profile-setting-note">Enter the code sent to {phone}. Your current number stays active until verification succeeds.</p><label htmlFor="accountPhoneCode">6-digit code</label><input id="accountPhoneCode" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required value={code} disabled={busy} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/></>}
    {error&&<p role="alert" className="flow-error">{error}</p>}<div className="profile-setting-actions"><button type="submit" className="flow-dark" disabled={busy||(step==='code'?code.length!==6:!phone.trim())}>{busy?'Please wait…':step==='code'?'Verify and replace number':'Send code'}</button>{step==='code'&&<button type="button" className="flow-outline" disabled={busy} onClick={()=>{setStep('phone');setCode('');setError('')}}>Change number</button>}<button type="button" className="flow-outline" disabled={busy} onClick={()=>{setStep('idle');setCode('');setError('')}}>Cancel</button></div>
  </form>}</section>;
}
function takeRequestedTab() {
  try {
    const wanted = sessionStorage.getItem("msp-dashboard-tab");
    sessionStorage.removeItem("msp-dashboard-tab");
    return ["profile", "open", "approved", "closed"].includes(wanted) ? wanted : "all";
  } catch {
    return "all";
  }
}
export default function UserDashboard({ account, onAccountChanged, onDeleted, zipPrompt="" }) {
  const [tab, setTab] = useState(() => takeRequestedTab()),
    [page, setPage] = useState(1),
    [value, setValue] = useState(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [refresh, setRefresh] = useState(0),
    [updated, setUpdated] = useState(null);
  useEffect(() => {
    const pick = () => setTab(takeRequestedTab());
    window.addEventListener("msp-dashboard-tab", pick);
    return () => window.removeEventListener("msp-dashboard-tab", pick);
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("msp-dashboard-current", { detail: { tab } }));
  }, [tab]);
  const signedIn = account && account.tenant !== "guest";
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    const load = async () => {
      try {
        const next = await api(
          `/dashboard?page=${page}&filter=${["open", "approved", "closed"].includes(tab) ? tab : "all"}`,
        );
        if (active) {
          setValue(next);
          setError("");
          setUpdated(new Date());
        }
      } catch (e) {
        if (active) setError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    setLoading(true);
    void load();
    const timer = setInterval(load, 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [signedIn, account?.id, tab, page, refresh]);
  if (!signedIn)
    return (
      <section className="panel account-page">
        <h1>Your dashboard</h1>
        <p>Log in to view your profile and appointment requests.</p>
        <a className="button" href="#login">
          Log in
        </a>
      </section>
    );
  const select = (next) => {
    setTab(next);
    setPage(1);
  };
  const stats = value?.stats || {},
    open = (stats.requested || 0) + (stats.voicemail || 0),
    total = Object.values(stats).reduce((a, b) => a + b, 0);
  const phoneIdentity = value?.profile.phone || account.phone;
  const firstName = String(value?.profile.name || account.name || "").trim().split(/\s+/)[0] || "";
  const name = firstName || (phoneIdentity ? formatPhone(phoneIdentity) : "Your account");
  const initials = /^[A-Za-z]/.test(firstName) ? firstName[0].toUpperCase() : "A";
  return (
    <section className={"user-dashboard"+(tab!=="profile"?" patient-inbox":" patient-profile")} aria-busy={loading}>
      <div className="dashboard-content">
          <div className="dashboard-column">
          {tab !== "profile" && <div className="dashboard-heading dashboard-welcome">
            <div>
              <p className="eyebrow">MYSELFPAY ACCOUNT</p>
              <h1>{tab === "profile" ? "My profile" : "My requests"}</h1>
              {tab === "profile" && <p className="muted">Your saved account information</p>}
            </div>
            <a className="dashboard-search" href="#search">
              Find facilities <span aria-hidden="true">→</span>
            </a>
          </div>}

          {error && (
            <div className="dashboard-error" role="alert">
              {error}
              <button type="button" onClick={() => setRefresh((n) => n + 1)}>
                Try again
              </button>
            </div>
          )}
          {loading && !value && (
            <p role="status" className="dashboard-loading">
              Loading your dashboard…
            </p>
          )}
          {value && (
            <>
              {tab === "profile" ? (
                <section className="dashboard-profile">
                  <ProfileEdit profile={value.profile} onSaved={done=>{setValue(old=>({...old,profile:{...old.profile,...done}}));onAccountChanged?.(done)}}/>
                  <ProfileMobile profile={value.profile} onSaved={done=>{setValue(old=>({...old,profile:{...old.profile,...done}}));onAccountChanged?.(done)}}/>
                  <ProfileZip profile={value.profile} prompt={zipPrompt} onSaved={done=>{setValue(old=>({...old,profile:{...old.profile,...done}}));onAccountChanged?.(done)}}/>
                  <dl>
                    {[["Joined",new Date(value.profile.created*1000).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})]].map(([label,text])=><div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}
                  </dl>
                  <DeleteAccount onDeleted={onDeleted}/>
                </section>
              ) : (
                <section className="dashboard-requests">
                  <div className="patient-request-tabs" role="group" aria-label="Request status">
                    {[["open","New",open],["approved","Time confirmed",stats.scheduled||0],["closed","Closed",total-open-(stats.scheduled||0)],["all","Total",total]].map(([key,label,count])=><button type="button" key={key} aria-pressed={tab===key} disabled={loading} onClick={()=>select(key)}>{label}<strong>{count}</strong></button>)}
                  </div>
                  <div className="patient-request-panel">
                  <div className="patient-panel-heading"><div><h2>{{open:'New requests',approved:'Time confirmed',closed:'Closed requests',all:'All requests'}[tab]}</h2><p>{value.requests.length} {value.requests.length===1?'request':'requests'}{value.pages>1?' on this page':''}</p></div><div className="patient-sync"><span role="status">{updated?`Updated ${updated.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}`:''}</span></div></div>
                  {!value.requests.length && (
                    <div className="dashboard-empty">
                      <span className="dashboard-empty-icon" aria-hidden="true">
                        <CalendarIcon />
                      </span>
                      <h3>
                        {tab === "open"
                          ? "No open requests"
                          : tab === "approved"
                            ? "No confirmed requests"
                            : tab === "closed"
                              ? "No closed requests"
                              : "No requests yet"}
                      </h3>
                      <p>
                        Your appointment requests and updates will appear here.
                      </p>
                      <a className="dashboard-search" href="#search">
                        Browse facilities
                      </a>
                    </div>
                  )}
                  {!!value.requests.length&&<RequestTable key={`${tab}:${value.page}`} requests={value.requests} onChanged={()=>setRefresh(n=>n+1)}/>}
                  {value.pages > 1 && (
                    <div className="dashboard-pagination">
                      <button
                        type="button"
                        disabled={loading || value.page <= 1}
                        onClick={() => setPage(value.page - 1)}
                      >
                        Previous
                      </button>
                      <span>
                        Page {value.page} of {value.pages}
                      </span>
                      <button
                        type="button"
                        disabled={loading || value.page >= value.pages}
                        onClick={() => setPage(value.page + 1)}
                      >
                        Next
                      </button>
                    </div>
                  )}
                  </div>
                  <p className="dashboard-refresh-note">
                    The facility confirms your time when it calls.
                  </p>
                </section>
              )}
            </>
          )}
          </div>
      </div>
    </section>
  );
}
