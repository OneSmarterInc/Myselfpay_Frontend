import "./near-location-choice.css";

export default function NearLocationChoice({zip,onCurrent,onSaved,onCancel}) {
  return <section className="near-location-choice">
    <h2 id="dialogTitle">Find centers near you</h2>
    <p>Choose which location to use.</p>
    <div className="near-location-options">
      <button type="button" onClick={onCurrent}><strong>Use current location</strong><span>Allow location access on your device.</span></button>
      <button type="button" onClick={onSaved}><strong>Use saved ZIP code</strong><span>{zip?`Search near ${zip}.`:'Use the ZIP code saved in My profile.'}</span></button>
    </div>
    <button type="button" className="text-link near-location-cancel" onClick={onCancel}>Cancel</button>
  </section>;
}
