import { formatPhone } from "../center-phone.js";
import Icon from "./Icon.jsx";
import { useEffect, useState } from "react";
import { api } from "./api.js";
import { useResource } from "./useResource.js";
import { Alert, Status, Pagination, money, dateTime } from "./components.jsx";
import { allPreferencesPassed, appointmentLabel, examLabel, preferenceLabel, shortExamLabel, zoneName } from "./display.js";

export default function RequestDetails({ center, id, navigate }) {
  const [refresh, setRefresh] = useState(0),
    [preferencePages, setPreferencePages] = useState([1, 1, 1]),
    [selected, setSelected] = useState(""),
    [review, setReview] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const booking = useResource(`/centers/${center.id}/requests/${id}`, refresh);
  const availability = useResource(
    booking.data?.status === "pending" && ["staff", "owner"].includes(center.role)
      ? `/centers/${center.id}/slots?booking_id=${id}&${preferencePages.map((page,index) => `preference_page_${index}=${page}`).join("&")}`
      : null,
    refresh,
  );
  useEffect(() => {
    setSelected("");
    setReview(false);
    setError("");
    setSaved(false);
  }, [id, center.id]);
  async function confirm() {
    if (busy || !selected) return;
    setBusy(true);
    setError("");
    try {
      const done = await api(`/centers/${center.id}/requests/${id}/confirm`, {
        method: "POST",
        body: slot?.preferred_index!=null ? {preferred_index:slot.preferred_index} : { slot_id: Number(selected) },
      });
      setSaved(confirmedNote(done?.patient_notification));
      setReview(false);
      setRefresh((n) => n + 1);
    } catch (e) {
      setError(e.message);
      if (e.status === 409) {
        setSelected("");
        setReview(false);
        setRefresh((n) => n + 1);
      }
    } finally {
      setBusy(false);
    }
  }
  const preferredGroup=availability.data?.find(group=>group.id===selected&&group.direct_selectable);
  const slot = preferredGroup ? {id:preferredGroup.id,starts_at:preferredGroup.window_starts_at,ends_at:preferredGroup.window_ends_at,preferred_index:preferredGroup.preferred_index,period:preferredGroup.period,resource:'Patient preferred window',selectable:true} : availability.data?.flatMap(s => s.slots || [s]).find((s) => String(s.id) === selected);
  const ready = Boolean(booking.data) && !booking.loading && !booking.error;
  return (
    <div className={`request-details-page${ready ? " is-ready" : ""}`}>
      <div className="request-details-main">
      <button className="text-button" onClick={() => navigate("requests")}>
        <Icon name="back" /> Back to requests
      </button>
      {!ready && <div className="page-heading request-heading">
        <h1>Request details</h1>
        <p>All appointment times use {center.timezone}.</p>
      </div>}
      {saved && (
        <Alert>
          {typeof saved === "string" ? saved : "Appointment confirmed."}
        </Alert>
      )}
      {error && <Alert error>{error}</Alert>}
      {booking.loading ? (
        <p role="status">Loading request…</p>
      ) : booking.error ? (
        <Alert error>{booking.error}</Alert>
      ) : (
        booking.data && (
          <div className="detail-grid request-layout request-summary-layout">
            <section className="panel request-summary">
              {/* Walkthrough D1: the patient and scan are the title; the reference is small. */}
              <div className="request-summary-heading"><div><h2>{booking.data.patient_name || "Patient"} · {shortExamLabel(booking.data.exam)}</h2><span className="cell-note">{booking.data.reference}</span></div><Status value={booking.data.status} /></div>
              {booking.data.status === "pending" && allPreferencesPassed(booking.data.preferred_windows, center.timezone) && (
                <p className="request-times-passed" role="status">
                  All of {booking.data.patient_name || "the patient"}'s preferred times have passed.{" "}
                  {booking.data.patient_phone ? <>Call <a href={`tel:${String(booking.data.patient_phone).replace(/[^+0-9]/g,"")}`}>{formatPhone(booking.data.patient_phone)}</a> or choose a new time below.</> : "Choose a new time below."}
                </p>
              )}
              <dl>
                <dt>Patient</dt>
                <dd>{booking.data.patient_name}</dd>
                <dt>Mobile number</dt>
                <dd>{booking.data.contact_hidden ? "Hidden for closed requests" : booking.data.patient_phone ? <a href={`tel:${String(booking.data.patient_phone).replace(/[^+0-9]/g,"")}`}>{formatPhone(booking.data.patient_phone)}</a> : "Not provided"}</dd>
                {booking.data.patient_email && <><dt>Email</dt><dd><a href={`mailto:${booking.data.patient_email}`}>{booking.data.patient_email}</a></dd></>}
                <dt>Exam</dt>
                <dd>{examLabel(booking.data.exam)}</dd>
                <dt>Listed price</dt>
                <dd>{money(booking.data.price_snapshot)}{booking.data.price_snapshot == null && booking.data.status === "pending" && center.role === "owner" && <> · <button type="button" className="text-button inline-link" onClick={() => navigate("self-pay-prices")}>Add your price so patients see it</button></>}</dd>
                <dt>Preferences</dt>
                <dd>{booking.data.preferred_slot_ids?.length ? `${booking.data.preferred_slot_ids.length} submitted slot choices` : booking.data.preferred_windows.map(value => typeof value === "object" ? preferenceLabel(value) : Number.isNaN(Date.parse(value)) ? value : dateTime(value, center.timezone)).join("; ") || "Specific slots not provided"}</dd>
                {booking.data.slot && booking.data.status === "confirmed" && (
                  <>
                    <dt>Appointment</dt>
                    <dd>
                      {appointmentLabel(booking.data.slot, center.timezone)}
                    </dd>
                  </>
                )}
              </dl>
            </section>

          </div>
        )
      )}
      </div>
      {ready && booking.data.status !== "confirmed" && <section className="panel request-scheduling">
              <h2>
                {booking.data.status === "closed" ? (booking.data.closed_status === "cancelled" ? "Request canceled" : "Request closed") : review
                    ? "Review appointment"
                    : "Confirm a preferred time"}
              </h2>
              {booking.data.status === "closed" ? <ClosedRequest request={booking.data} center={center}/> : !["staff", "owner"].includes(center.role) ? (
                <p>
                  Staff assigned to this center can select a slot and confirm
                  this request.
                </p>
              ) : availability.loading ? (
                <p role="status">Loading patient choices…</p>
              ) : availability.error ? (
                <>
                  <Alert error>{availability.error}</Alert>
                  <button onClick={() => setRefresh((n) => n + 1)}>
                    Retry availability
                  </button>
                </>
              ) : review && slot ? (
                <>
                  <dl>
                    <dt>{slot.preferred_index!=null?'Patient preferred window':'Appointment'}</dt>
                    <dd>{slot.preferred_index!=null ? `${new Intl.DateTimeFormat('en-US',{timeZone:center.timezone,dateStyle:'medium'}).format(new Date(slot.starts_at))} / ${slot.period==='morning'?'Morning':'Afternoon'}` : dateTime(slot.starts_at, center.timezone)}</dd>
                    {slot.preferred_index==null&&<><dt>Resource</dt><dd>{slot.resource}</dd></>}
                    <dt>Price</dt>
                    <dd>{money(booking.data.price_snapshot)}</dd>
                  </dl>
                  {slot.preferred_index==null&&<SlotOverlaps slot={slot} timezone={center.timezone} />}
                  <p>
                    Check the appointment details before confirming.
                  </p>
                  <div className="actions">
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={confirm}
                    >
                      <Icon name="check" /> {busy ? "Confirming…" : "Confirm appointment"}
                    </button>
                    <button disabled={busy} onClick={() => setReview(false)}>
                      Change time
                    </button>
                  </div>
                </>
              ) : allPreferencesPassed(booking.data.preferred_windows, center.timezone) ? (
                // Walkthrough E8: one line instead of a card per passed time.
                <p className="request-times-passed-line">{(booking.data.preferred_windows || []).length > 1 ? "All of the patient's preferred times have passed." : "The patient's preferred time has passed."} Call the patient, then choose a new time below.</p>
              ) : !availability.data?.length ? (
                <p>
                  This request has no specific patient slot choices. Obtain three
                  date and period preferences from the patient before confirming.
                </p>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setReview(true);
                  }}
                >
                  <fieldset className="patient-choices">
                    <legend>Patient's preferred times</legend>
                    {availability.data.map((s, index) => s.slots ? (
                      <PeriodChoice center={center} onCreated={slotId=>{setSelected(String(slotId));setReview(false);setRefresh(n=>n+1)}} key={s.id} group={s} index={index} selected={selected} onSelect={setSelected} timezone={center.timezone} onPage={page => { setSelected(""); setReview(false); setPreferencePages(pages => pages.map((value,i) => i === index ? page : value)); }} />
                    ) : (
                      <div className={"patient-choice choice-card " + (s.conflict ? "has-conflict" : !s.selectable ? "is-unavailable" : "is-available") + (selected === String(s.id) ? " is-selected" : "")} key={s.id}>
                        <div className="choice-topline">
                          <label className="check-label">
                            <input type="radio" name="patient-slot" required value={s.id}
                              checked={selected === String(s.id)} disabled={!s.selectable}
                              onChange={(e) => setSelected(e.target.value)} />
                            <span><strong>Choice {index + 1} / {dateTime(s.starts_at, center.timezone)}</strong>
                              <small>{s.resource} / {slotRange(s, center.timezone)}</small></span>
                          </label>
                          <span className={"badge " + (s.conflict ? "conflict-badge" : !s.selectable ? "pending" : "success")}>
                            {s.conflict ? "Conflict" : !s.selectable ? "Unavailable" : selected === String(s.id) ? "Selected" : "Available"}
                          </span>
                        </div>
                        {!s.selectable && <p className="choice-conflict">{s.conflict ? "This scanner or room is already booked. Choose another slot." : s.unmatched ? "No center slot matches this preferred time. Add availability for this time before confirming." : "This time is blocked or has passed. Choose another slot."}</p>}
                        <SlotOverlaps slot={s} timezone={center.timezone} />
                      </div>
                    ))}
                  </fieldset>
                  <p>Patients pay your center directly. MySelfPay takes no payments.</p>
                  {availability.data.some(group => group.slots ? group.direct_selectable || group.slots.some(item=>item.selectable) : group.selectable) && <button className="primary" type="submit" disabled={!slot?.selectable}>
                    <Icon name="check" /> Review confirmation
                  </button>}
                </form>
              )}
              {booking.data.status === "pending" && ["staff","owner"].includes(center.role) && <AlternativeTime center={center} id={id} open={allPreferencesPassed(booking.data.preferred_windows, center.timezone)} onSaved={(done)=>{setSaved(confirmedNote(done?.patient_notification));setRefresh(n=>n+1)}} />}
            </section>}
      {booking.data?.status === "confirmed" && !booking.loading && !booking.error && <section className="panel request-confirmed-top">
        <h2>Appointment confirmed</h2>
        <ConfirmedAppointment request={booking.data} center={center}/>
        <button onClick={() => navigate("requests")}>Back to requests</button>
      </section>}
    </div>
  );
}

function ClosedRequest({request,center}) {
 const cancelled=request.closed_status==='cancelled';
 const reason=({patient_cancelled:'The patient canceled this request.',scheduled_elsewhere:'The patient booked this exam at another facility.',no_openings:'The facility had no openings.',not_offered:'The facility does not offer this exam.',other:'The facility could not schedule this request.'})[request.closed_reason];
 return <div className="closed-request-summary"><p className="closed-request-notice" role="status">{cancelled?'This request was canceled.':request.closed_status==='expired'?'This request has expired.':request.closed_status==='unable'?'The facility could not schedule this request.':'This request is closed.'} It cannot be confirmed.</p>
 {/* Walkthrough E7: the left panel already shows the request; here only what closed it. */}<dl><dt>{cancelled?'Canceled on':'Closed on'}</dt><dd>{request.closed_at?dateTime(request.closed_at,center.timezone):'Not recorded'}</dd><dt>Reason</dt><dd>{reason||'Not recorded'}</dd><dt>Request received</dt><dd>{dateTime(request.created_at,center.timezone)}</dd></dl></div>;
}

function ConfirmedAppointment({request,center}) {
 const appointment=request.confirmed_appointment || request.slot&&!request.slot.resource?.startsWith('Imported appointment ')&&{...request.slot,timezone:center.timezone,kind:'exact'};
 const zone=appointment?.timezone||center.timezone;
 const date=appointment?new Intl.DateTimeFormat('en-US',{timeZone:zone,weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(new Date(appointment.starts_at)):'';
 const clock=value=>new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit'}).format(new Date(value));
 return <div className="confirmed-appointment-summary">
  {appointment?<div className="confirmed-appointment-time"><strong>{date}</strong><p>{clock(appointment.starts_at)}{appointment.ends_at?` – ${clock(appointment.ends_at)}`:' · End time not recorded'}</p><span>{zoneName(zone)}{appointment.kind==='window'?' · Confirmed time window':''}</span></div>:<p>Confirmed appointment time was not recorded.</p>}
  <dl>{appointment?.resource&&<><dt>Scanner or room</dt><dd>{appointment.resource}</dd></>}<dt>Request received</dt><dd>{dateTime(request.created_at,zone)}</dd><dt>Confirmed on</dt><dd>{request.confirmed_at?dateTime(request.confirmed_at,zone):'Not recorded'}</dd>{request.confirmed_by&&<><dt>Confirmed by</dt><dd>{request.confirmed_by}</dd></>}</dl>
 </div>;
}

function slotRange(slot, timezone) {
  if (!slot.ends_at) return "Duration to be set by the center";
  return new Intl.DateTimeFormat("en-US", { timeZone: timezone, hour: "numeric", minute: "2-digit" }).formatRange(new Date(slot.starts_at), new Date(slot.ends_at));
}
function SlotOverlaps({ slot, timezone }) {
  if (slot.unmatched) return <p className="choice-conflict">Overlap check pending: duration and resource are not assigned. <a href="#center-pro/availability">Manage availability</a></p>;
  if (!slot.overlap_count) return <p className="no-overlap">No overlapping confirmed appointments</p>;
  return <div className={"overlap-summary " + (slot.conflict ? "overlap-conflict" : "overlap-info")}>
    <strong>{slot.overlap_count} overlapping confirmed {slot.overlap_count === 1 ? "appointment" : "appointments"}</strong>
    <p>{slot.conflict ? "Same-resource overlap prevents confirmation." : "Other resources are booked at this time."}</p>
    <ul>{slot.appointments.map(a => <li key={a.reference}>
      <span><strong>{a.reference}</strong><small>{a.resource}</small></span>
      <span>{slotRange(a, timezone)}</span>
    </li>)}</ul>
    {slot.overlap_count > slot.appointments.length && <a href="#center-pro/requests">See upcoming appointments</a>}
  </div>;
}

function PeriodChoice({ center, onCreated, group, index, selected, onSelect, timezone, onPage }) {
  const slot=group.slots.find(s => String(s.id) === selected);
  const date = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(group.date+'T12:00:00Z'));
  return <div className={"patient-choice choice-card period-choice" + (group.detail && !group.direct_selectable ? " is-unavailable" : "")}>
    <div className="choice-topline"><strong>Choice {index + 1} / {date}</strong><span className={"badge " + (group.detail && !group.direct_selectable ? "pending" : "success")}>{group.direct_selectable ? (selected===group.id ? "Selected" : "Available") : group.detail ? (group.can_add_slot ? "Set exact time" : "Unavailable") : "Choose time"}</span></div>
    {group.direct_selectable&&<label className="check-label"><input type="radio" name="patient-slot" value={group.id} checked={selected===group.id} onChange={()=>onSelect(group.id)}/><span>Confirm this patient choice</span></label>}
    <small>{group.period === "morning" ? "Morning" : "Afternoon"}{group.starts_at&&group.ends_at ? ` / ${slotRange({starts_at:group.starts_at,ends_at:group.ends_at},timezone)}` : ""}</small>
    {group.detail ? <p className="preference-unavailable">{group.direct_selectable ? "You can confirm this preferred window directly. Setting an exact time is optional." : group.can_add_slot ? "No exact appointment slots have been added for this window yet." : group.detail}</p> : <>
      <label className="field">Exact appointment time
        <select value={slot ? selected : ""} onChange={e => onSelect(e.target.value)}>
          <option value="">Select a center slot</option>
          {group.slots.map(s => <option key={s.id} value={s.id}>{slotRange(s,timezone)} / {s.resource}{s.conflict ? " / Conflict" : !s.selectable ? " / Blocked" : ""}</option>)}
        </select>
      </label>
      {group.count > group.page_size && <Pagination count={group.count} page={group.page} size={group.page_size} onPage={onPage} />}
      {slot && <><p className={slot.selectable ? "no-overlap" : "choice-conflict"}>{slot.selectable ? "Available for confirmation" : "Unavailable. Select another time."}</p><SlotOverlaps slot={slot} timezone={timezone} /></>}
    </>}
    {['staff','owner'].includes(center.role)&&group.can_add_slot&&<PreferredSlotSetup group={group} center={center} onCreated={onCreated}/>}
  </div>;
}

function localTime(value,zone){const parts=new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value));return `${parts.find(p=>p.type==='hour').value}:${parts.find(p=>p.type==='minute').value}`}
function PreferredSlotSetup({group,center,onCreated}){
 const [open,setOpen]=useState(false),[start,setStart]=useState(''),[end,setEnd]=useState(''),[resource,setResource]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const min=localTime(group.starts_at,center.timezone),max=localTime(group.ends_at,center.timezone);
 async function create(){
  if(!start||!end||!resource.trim()){setError('Enter a start time, end time and scanner or resource.');return}
  if(start<min||end>max||end<=start){setError(`Choose a start and end within this preferred window (${min}–${max}).`);return}
  setBusy(true);setError('');try{
   const saved=await api(`/centers/${center.id}/availability`,{method:'POST',body:{starts_at:`${group.date}T${start}:00`,ends_at:`${group.date}T${end}:00`,resource:resource.trim()}});
   setOpen(false);onCreated(saved.id);
  }catch(error){setError(error.message)}finally{setBusy(false)}
 }
 return <div className="preferred-slot-setup">{!open?<button type="button" onClick={()=>setOpen(true)}>Add exact time in this window</button>:<>
  <div className="preferred-slot-fields"><label>Start time<input type="time" value={start} min={min} max={max} disabled={busy} onChange={e=>setStart(e.target.value)}/></label><label>End time<input type="time" value={end} min={start||min} max={max} disabled={busy} onChange={e=>setEnd(e.target.value)}/></label><label>Scanner / resource<input value={resource} maxLength={80} placeholder="e.g. CT scanner" disabled={busy} onChange={e=>setResource(e.target.value)}/></label></div>
  {error&&<Alert error>{error}</Alert>}<div className="actions"><button type="button" className="primary" disabled={busy} onClick={create}>{busy?'Adding…':'Add and select time'}</button><button type="button" disabled={busy} onClick={()=>setOpen(false)}>Cancel</button></div>
 </>}</div>;
}

function AlternativeTime({center,id,onSaved,open=false}) {
  const [form,setForm]=useState({starts_at:'',ends_at:'',resource:'',reason:'',patient_agreed:false});
  const [review,setReview]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const update=(key,value)=>{setReview(false);setForm(old=>({...old,[key]:value}))};
  async function submit(event){
    event.preventDefault();if(!review){setReview(true);return;}
    setBusy(true);setError('');
    try{const done=await api(`/centers/${center.id}/requests/${id}/alternative-time`,{method:'POST',body:form});onSaved(done)}catch(e){setError(e.message);setReview(false)}finally{setBusy(false)}
  }
  return <details className="alternative-time" open={open||undefined}><summary>Choose a new time</summary><p>Agree a different time with the patient by phone, then enter it here. It can fall outside your working hours.</p><p>Times are in {zoneName(center.timezone)}.</p>{error&&<Alert error>{error}</Alert>}<form onSubmit={submit}>
    <div className="alternative-time-fields">{[['starts_at','Start time','datetime-local'],['ends_at','End time','datetime-local'],['resource','Scanner or room','text'],['reason','Reason for alternative time','text']].map(([key,label,type])=><label className="field" key={key}>{label}<input type={type} required maxLength={key==='resource'?80:500} value={form[key]} onChange={e=>update(key,e.target.value)} /></label>)}</div>
    <label className="check-label"><input type="checkbox" required checked={form.patient_agreed} onChange={e=>update('patient_agreed',e.target.checked)} />The patient agreed to this time and the center can accommodate it.</label>
    {review&&<p role="status">Confirm {form.starts_at.replace('T',' ')} to {form.ends_at.replace('T',' ')} in {form.resource}. Times are in {zoneName(center.timezone)}.</p>}
    <button className="primary" disabled={busy}>{busy?'Confirming...':review?'Confirm alternative appointment':'Review alternative time'}</button>
  </form></details>;
}

// Walkthrough C1: say what the patient was told, so staff know whether to call.
export function confirmedNote(notification) {
  if (!notification) return "Appointment confirmed. Patient notification has not been sent.";
  const told = [notification.email === "sent" && "emailed", notification.text === "sent" && "texted"].filter(Boolean);
  if (told.length) return `Appointment confirmed. We ${told.join(" and ")} the patient.`;
  return "Appointment confirmed. We could not notify the patient. Call them with the time.";
}
