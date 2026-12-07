import "./near-location-choice.css";

export default function NearLocationChoice({zip,onCurrent,onSaved,onEdit,onCancel}) {
  return <section className="near-location-choice">
    <h2 id="dialogTitle">Find centers near you</h2>
    <p>Choose which location to use.</p>
    <div className="near-location-options">
      <button type="button" onClick={onCurrent}><strong>Use current location</strong><span>Allow location access on your device.</span></button>
      <div className="near-saved-option"><button type="button" onClick={onSaved}><strong>Use saved ZIP code</strong><span>{zip?`Search near ${zip}.`:'Use the ZIP code saved in My profile.'}</span></button>{zip && <button type="button" className="near-edit-zip" aria-label="Edit saved ZIP code" onClick={onEdit}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m16 3 5 5-12 12-6 1 1-6Z"/><path d="m14 5 5 5"/></svg></button>}</div>
    </div>
    <button type="button" className="text-link near-location-cancel" onClick={onCancel}>Cancel</button>
  </section>;
}
