// One place for the words a patient sees about a request.
const base = {
  requested: "Waiting for the center to call",
  voicemail: "The center tried to reach you",
  scheduled: "Time confirmed",
  unable: "This center couldn’t schedule. Try another center",
  expired: "Request expired",
  cancelled: "Request closed",
};
const reasons = {
  patient_cancelled: "You cancelled this request",
  scheduled_elsewhere: "Closed because you booked this exam at another center",
  no_openings: "This center has no openings right now. Try another center",
  not_offered: "This center doesn’t offer this exam. Try another center",
  other: "This center couldn’t schedule. Try another center",
};
export const OPEN_STATUSES = ["requested", "voicemail", "scheduled"];
export function statusLabel(item) {
  if (["cancelled", "unable"].includes(item.status) && reasons[item.closed_reason])
    return reasons[item.closed_reason];
  return base[item.status] || item.status;
}
export const canCancel = (item) => OPEN_STATUSES.includes(item.status);
