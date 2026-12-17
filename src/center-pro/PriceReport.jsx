// Walkthrough IN7: the center compares its self-pay prices with other centers in an area it picks,
// then prints the report or saves it as a PDF from the browser's print window.
import { useState } from "react";
import { api } from "./api.js";
import { Alert } from "./components.jsx";
import { usePricePosition } from "./usePricePosition.js";
import { reportLine, reportQuery } from "./price-report.js";
import { wholeDollars } from "./price-position.js";
import "./price-report.css";

export default function PriceReport({ center, state }) {
  const [scope, setScope] = useState("area");
  const [zips, setZips] = useState("");
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const position = usePricePosition(center.id);
  const hospital = Object.fromEntries((position.data?.rows || []).filter(row => row.median).map(row => [row.scan, row]));

  async function generate(event) {
    event.preventDefault();
    setBusy(true); setError("");
    try { setReport({ ...(await api(`/centers/${center.id}/price-report?${reportQuery(scope, zips)}`)), at: new Date() }); }
    catch (failure) { setError(failure.message || "The report could not be made."); setReport(null); }
    finally { setBusy(false); }
  }

  const choices = [["area", "Your area"], ["zips", "ZIP codes"], ["state", state ? `${state} (your state)` : "Your state"], ["national", "Nationwide"]];
  return <section className="panel price-report" aria-labelledby="price-report-title">
    <h2 id="price-report-title">Compare your prices with other centers</h2>
    <p className="muted">Pick an area. The report shows, for each scan you price, how many centers we compared, their median and where your price ranks. Other centers are never named.</p>
    <form className="price-report-form" onSubmit={generate}>
      <fieldset><legend>Area</legend>
        {choices.map(([value, label]) => <label key={value}><input type="radio" name="report-area" value={value} checked={scope === value} onChange={() => setScope(value)} /> {label}</label>)}
      </fieldset>
      {scope === "zips" && <label className="price-report-zips">ZIP codes (up to 25)<input value={zips} onChange={event => setZips(event.target.value)} placeholder="44122, 44118, 44120" inputMode="numeric" required /></label>}
      <button className="primary" disabled={busy}>{busy ? "Making report…" : "Make report"}</button>
    </form>
    {error && <Alert error>{error}</Alert>}
    {report && <div className="price-report-print">
      <div className="price-report-head">
        <div><strong>{center.name}</strong><span>Self-pay price comparison · {report.label}</span><span>{report.at.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} · {report.centers_in_area.toLocaleString("en-US")} other centers listed in this area</span></div>
        <button type="button" className="price-report-pdf" onClick={() => window.print()}>Download PDF</button>
      </div>
      {!report.rows.length ? <p>Add your self-pay prices under Prices to compare them.</p> : <table>
        <thead><tr><th scope="col">Scan</th><th scope="col">Your price</th><th scope="col">Centers compared</th><th scope="col">Median</th><th scope="col">Your rank</th><th scope="col">Most centers</th><th scope="col">Hospital cash median<small>Ohio, within 50 miles of you</small></th></tr></thead>
        <tbody>{report.rows.map(row => <tr key={row.scan}>
          <th scope="row">{row.scan}</th>
          <td>{wholeDollars(row.your_price)}</td>
          <td>{row.compared.toLocaleString("en-US")}<small>{row.center_confirmed.toLocaleString("en-US")} confirmed by the center · {row.public.toLocaleString("en-US")} from public pages</small></td>
          <td>{row.median != null ? wholeDollars(row.median) : "—"}</td>
          <td>{reportLine(row)}</td>
          <td>{row.p25 != null ? `${wholeDollars(row.p25)} to ${wholeDollars(row.p75)}` : "—"}<small>{row.p25 != null ? "Middle half of prices" : ""}</small></td>
          <td>{hospital[row.scan] ? <>{wholeDollars(hospital[row.scan].median)}<small>Ohio hospitals within 50 miles</small></> : "—"}</td>
        </tr>)}</tbody>
      </table>}
      <p className="price-report-note">Prices come from MySelfPay listings: prices centers sent us, and otherwise the "starts at" prices on their public pages. We leave out prices below a minimum for each scan (MRI $150, CT $100, X-ray $25) and above $15,000. Medians need at least {report.min_for_median} centers; "Most centers" is the middle half of prices and needs at least {report.min_for_range}. Hospital cash median: Ohio hospitals within 50 miles of your center, whatever area you pick, for MRI and CT only; the middle of the lowest cash price each hospital publishes under the federal price transparency rule.</p>
    </div>}
  </section>;
}
