// Walkthrough IN1 to IN9: one Your market page for the center's area (its ZIP and the ZIPs that touch it).
import { useState } from "react";
import { useResource } from "./useResource.js";
import { Alert } from "./components.jsx";
import { ScanCountsNote } from "./DataNotes.jsx";
import PriceReport from "./PriceReport.jsx";
import { displayCenterName } from "./center-name.js";
import { centerWebsite } from "./PreviousScans.jsx";
import { areaSentence, mapPaths, number } from "./market.js";
import "./market.css";

export default function Market({ center, navigate }) {
  const [retry, setRetry] = useState(0);
  const [moreEmployers, setMoreEmployers] = useState(false);
  const resource = useResource(center.role === "owner" ? `/centers/${center.id}/market` : null, retry);
  if (center.role !== "owner") return <Alert error>Your market is available to center owners only.</Alert>;
  if (resource.loading) return <p className="table-state" role="status">Loading your market…</p>;
  if (resource.error) return <div className="table-state"><Alert error>{resource.error}</Alert><button onClick={() => setRetry(n => n + 1)}>Try again</button></div>;
  const data = resource.data || {};
  if (!data.center_zip) return <section className="panel market-empty"><h1>Your market</h1><p>Add your ZIP code under My center to see your market.</p><button className="primary" onClick={() => navigate("my-center")}>Open My center</button></section>;

  const zip = data.center_zip;
  const latest = String(data.scans.years.at(-1));
  const employers = data.employers.top || [];
  const shown = moreEmployers ? employers : employers.slice(0, 10);
  const summary = [
    ["Population", number(data.population.total), data.population.year ? `Census ${data.population.year}` : ""],
    [`Medicare scans ${latest} (est.)`, number(data.scans.trend[latest]), "All providers and scan types"],
    ["Imaging centers listed on MySelfPay", number(data.listed_centers), "Including yours"],
    ["Employers in our list", number(data.employers.count), "With their size"],
  ];

  return <div className="market-page">
    <div className="page-heading"><h1>Your market</h1><p>{areaSentence(data)}</p></div>

    <section className="panel market-top" aria-label="Your area">
      {data.map && <AreaMap map={data.map} />}
      <div className="market-summary">
        <dl>{summary.map(([label, value, note]) => <div key={label}><dt>{label}</dt><dd>{value}</dd><small>{note}</small></div>)}</dl>
        {(data.ratios.scans_per_1000 || data.ratios.scans_per_center) && <p className="market-ratios">
          {data.ratios.scans_per_1000 ? <>About <strong>{number(data.ratios.scans_per_1000)}</strong> Medicare scans per 1,000 residents. </> : null}
          {data.ratios.scans_per_center ? <>About <strong>{number(data.ratios.scans_per_center)}</strong> per listed imaging center.</> : null}
        </p>}
      </div>
    </section>

    <PriceReport center={center} state={data.state} />

    <div className="market-grid">
      <section className="panel market-trend" aria-labelledby="market-trend-title">
        <h2 id="market-trend-title">Medicare scans in your area</h2>
        <Trend scans={data.scans} />
      </section>

      <section className="panel market-zips" aria-labelledby="market-zips-title">
        <h2 id="market-zips-title">Each ZIP in your area</h2>
        <table><thead><tr><th scope="col">ZIP</th><th scope="col">Population</th><th scope="col">Scans {latest} (est.)</th></tr></thead>
          <tbody>{data.zips.map(row => <tr key={row.zip_code} className={row.center ? "market-own" : undefined}>
            <th scope="row">{row.zip_code}<small>{[row.town, row.center ? "Your center" : ""].filter(Boolean).join(" · ")}</small></th>
            <td>{number(row.population)}</td><td>{number(row.scans[latest])}</td>
          </tr>)}</tbody></table>
      </section>
    </div>

    <section className="panel market-employers" aria-labelledby="market-employers-title">
      <h2 id="market-employers-title">Largest employers in your area</h2>
      <p className="muted">Employers often buy imaging directly for their staff.</p>
      {!employers.length ? <p className="muted">No employers in our list for these ZIPs yet.</p> : <>
        <table><thead><tr><th scope="col">Company</th><th scope="col">ZIP</th><th scope="col">Employees</th></tr></thead>
          <tbody>{shown.map(row => <tr key={row.company_name + row.zip_code}><th scope="row">{row.company_name}</th><td>{row.zip_code}</td><td>{number(row.employees)}</td></tr>)}</tbody></table>
        {employers.length > 10 && <button className="market-more" onClick={() => setMoreEmployers(v => !v)}>{moreEmployers ? "Show the 10 largest" : `Show ${employers.length - 10} more`}</button>}
      </>}
    </section>

    <section className="panel market-orgs" aria-labelledby="market-orgs-title">
      <h2 id="market-orgs-title">Organizations billing Medicare scans in your area</h2>
      <p className="muted">From Medicare claims. Some are physician groups or billing companies rather than imaging centers.</p>
      {!data.organizations.length ? <p className="muted">None found for these ZIPs.</p> : <ul className="zip-center-list">{data.organizations.map(row => <li key={row.name + row.zip_code}>
        {centerWebsite(row.website) ? <a className="scan-center-name" href={centerWebsite(row.website)} target="_blank" rel="noopener noreferrer">{displayCenterName(row.name)}</a> : <span className="scan-center-name">{displayCenterName(row.name)}</span>}
        <span className="cell-note">ZIP {row.zip_code}</span>
      </li>)}</ul>}
    </section>

    <ScanCountsNote>
      <p><strong>Your area.</strong> Your ZIP code and the ZIP codes that share a boundary with it, from U.S. Census Bureau 2024 ZIP Code Tabulation Areas (TIGER/Line). ZIP Code Tabulation Areas approximate postal ZIP codes.</p>
      <p><strong>Population.</strong> U.S. Census Bureau (data.census.gov), {data.population.year || 2024}.</p>
      <p><strong>Employers.</strong> Employer names and sizes come from open and public sources, collected with the help of AI tools, and are correct as of December 8, 2026. Employee counts may cover several locations of the same company. We show one row per company and ZIP.</p>
      <p><strong>Imaging centers listed on MySelfPay.</strong> Our own listings with an address in your area. The organizations list shows who billed Medicare for scans there.</p>
    </ScanCountsNote>
  </div>;
}

export function AreaMap({ map }) {
  const state = mapPaths(map, { width: 150 });
  const near = mapPaths(map, { width: 300, focus: true });
  const own = near.zips.find(z => z.center);
  return <figure className="market-map">
    <div className="market-map-views">
      <svg className="market-map-state-view" viewBox={state.viewBox} role="img" aria-label={`Where your area sits in ${map.state}`}>
        <path d={state.outline} className="market-map-state" />
        {state.zips.map(z => <path key={z.zip} d={z.d} className={z.center ? "market-map-own" : "market-map-near"} />)}
        {state.zips.filter(z => z.center).map(z => <circle key="marker" cx={z.label[0]} cy={z.label[1]} r="5" className="market-map-marker" />)}
      </svg>
      <svg className="market-map-area-view" viewBox={near.viewBox} role="img" aria-label={`ZIP ${own?.zip} and the ${near.zips.length - 1} ZIPs that touch it`}>
        {near.zips.map(z => <path key={z.zip} d={z.d} className={z.center ? "market-map-own" : "market-map-near"}><title>{z.zip}</title></path>)}
        {near.zips.map(z => <text key={z.zip} x={z.label[0]} y={z.label[1]} className={z.center ? "market-map-label own" : "market-map-label"}>{z.zip}</text>)}
      </svg>
    </div>
    <figcaption><span className="market-key market-key-own" /> Your ZIP <span className="market-key market-key-near" /> ZIPs that touch it</figcaption>
  </figure>;
}

function Trend({ scans }) {
  const values = scans.years.map(year => scans.trend[String(year)]);
  const max = Math.max(1, ...values.filter(v => v != null));
  return <div className="market-bars" role="list">
    {scans.years.map((year, i) => {
      const value = values[i];
      const estimate = scans.estimate_years.includes(year);
      return <div role="listitem" key={year} className={"market-bar" + (estimate ? " estimate" : "")} aria-label={`${year} ${estimate ? "estimate" : "actual"}: ${value == null ? "not available" : value.toLocaleString("en-US")}`}>
        <span className="market-bar-value">{number(value)}</span>
        <span className="market-bar-track"><i style={{ height: value == null ? 0 : `${Math.max(4, value / max * 100)}%` }} /></span>
        <span className="market-bar-year">{year}<small>{estimate ? "Estimate" : "Actual"}</small></span>
      </div>;
    })}
  </div>;
}
