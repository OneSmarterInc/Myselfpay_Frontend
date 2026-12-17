const labels = {
  "center.email.deleted": "Center email removed",
  "center.email.default_changed": "Default center email changed",
  "center.email.verified": "Center email verified",
  "access.directory_owner": "Default owner access granted",
  "profile.submitted": "Profile change submitted",
  "profile.approved": "Profile change approved",
  "profile.rejected": "Profile change rejected",
  "price.submitted": "Price submitted for review",
  "price.approved": "Price approved",
  "price.rejected": "Price rejected",
  "contact.updated": "Contact information updated",
  "appointment.confirmed": "Appointment confirmed",
  "appointment.preference_confirmed": "Patient's preferred time confirmed",
  "appointment.alternative_time": "Different time agreed",
  "offer.price_changed": "Offer price updated",
  "schedule.hours_updated": "Working hours updated",
  "schedule.slot_added": "Available slot added",
  "schedule.slot_blocked": "Slot blocked",
  "schedule.slot_unblocked": "Slot reopened",
  "patient.link_created": "Self-pay link sent",
  "estimate.drafted": "Estimate draft created",
  "access.assigned": "Center access assigned",
  "access.revoked": "Center access revoked",
  "outreach.visited": "Outreach visit recorded",
  "outreach.follow_up": "Outreach follow-up recorded",
  "outreach.rate_sheet_shared": "Rate sheet share recorded",
};
export function activityLabel(action) {
  const label = labels[action] || action.replaceAll(".", " ").replaceAll("_", " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}
export function activityCategory(action) {
  return ({appointment: "Appointments", schedule: "Working hours", patient: "Patient links", estimate: "Estimates", access: "Access", offer: "Pricing", outreach: "Outreach", profile: "Center profile", price: "Pricing", contact: "Contact details", center: "Center profile"})[action.split(".")[0]] || "Activity";
}

// Who made a change, in words a center understands (P7b, P17a).
export function activityActor(event) {
  if (event.is_you) return "You";
  const name = event.performed_by || "";
  return ({Administrator: "MySelfPay", System: "MySelfPay", "Center team": "Your center"})[name] || name;
}

export function activityDetails(event) {
  if (event.action?.startsWith('appointment.') && event.reference) return [`Request ${event.reference}`];
  if (!event.field) return [];
  const field=({zip:'ZIP code',address:'Address',website:'Website',phone:'Phone',email:'Email'})[event.field] || event.field;
  if(event.action.startsWith('price.')) return [`${field}: ${new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(event.new_value)/100)}`];
  const lines=[];
  if(event.old_value) lines.push(`Previous ${field.toLowerCase()}: ${event.old_value}`);
  const applied=event.action.endsWith('.approved')||event.action==='contact.updated'||event.action.startsWith('access.')||event.action.startsWith('center.email.');
  if(event.new_value) lines.push(`${applied?'Updated':'Requested'} ${field.toLowerCase()}: ${event.new_value}`);
  return lines;
}

// Walkthrough RA4: no year for dates in the current year.
export function activityWhen(value, zone) {
  const date = new Date(value);
  const tz = zone || "UTC";
  const year = (d) => d.toLocaleDateString("en-US", { year: "numeric", timeZone: tz });
  const sameYear = year(date) === year(new Date());
  return date.toLocaleString("en-US", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }), hour: "numeric", minute: "2-digit", timeZone: tz });
}

// Walkthrough RA3: one row when the same request changed twice in the same minute.
export function mergeSameMoment(rows) {
  const out = [];
  for (const row of rows) {
    const last = out[out.length - 1];
    const minute = (r) => String(r.created_at || "").slice(0, 16);
    if (last && row.reference && last.reference === row.reference && String(row.action).startsWith("appointment.") && String(last.action).startsWith("appointment.") && minute(last) === minute(row)) {
      const actions = new Set([...(last.mergedActions || [last.action]), row.action]);
      last.mergedActions = [...actions];
      last.mergedLabel = actions.has("appointment.alternative_time") ? "Appointment confirmed at a new time" : actions.has("appointment.preference_confirmed") ? "Patient's preferred time confirmed" : last.mergedLabel;
      continue;
    }
    out.push({ ...row });
  }
  return out;
}
