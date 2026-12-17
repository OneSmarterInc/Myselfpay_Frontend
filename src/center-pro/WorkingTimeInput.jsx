// Walkthrough SC1, SC2: one dropdown per time, 30-minute steps from 6:00 AM to 10:00 PM.
// A saved time outside those steps stays in the list so nothing changes by accident.
export const clockLabel = (value) => {
  const [h, m] = String(value || "").slice(0, 5).split(":").map(Number);
  if (Number.isNaN(h)) return "";
  return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
const STEPS = Array.from({ length: 33 }, (_, i) => {
  const total = 6 * 60 + i * 30;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
});
export default function WorkingTimeInput({ value, onChange, disabled, label }) {
  const current = String(value || "").slice(0, 5);
  const options = current && !STEPS.includes(current) ? [...STEPS, current].sort() : STEPS;
  return (
    <select className="working-time-select" aria-label={label} disabled={disabled} value={current} onChange={(e) => onChange(e.target.value)}>
      {options.map((step) => <option key={step} value={step}>{clockLabel(step)}</option>)}
    </select>
  );
}
