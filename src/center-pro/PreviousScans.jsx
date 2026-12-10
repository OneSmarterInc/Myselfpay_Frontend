import {displayCenterName} from "./center-name.js";
import "./previous-scans.css";
import {useEffect,useState} from 'react';
import {useResource} from './useResource.js';
import {Alert,Pagination} from './components.jsx';
const years=[2026,2025,2024,2023,2022];
function ForecastInfo({year}){
 const message=`${year} is forecasted ZIP-level scan demand, not recorded scans or scans performed by this center.`;
 return <span className="forecast-info"><button type="button" className="forecast-eye" aria-label={message}><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></button><span className="forecast-tooltip" role="tooltip">{message}</span></span>;
}
const count=value=>value===null||value===undefined?'Not available':Number(value).toLocaleString('en-US');
export default function PreviousScans({center}){
 const [search,setSearch]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(1),[size,setSize]=useState(10),[retry,setRetry]=useState(0);
 useEffect(()=>{const timer=setTimeout(()=>{setQuery(search);setPage(1)},250);return()=>clearTimeout(timer)},[search]);
 const resource=useResource(center.role==='owner'?`/centers/${center.id}/previous-scans?${new URLSearchParams({search:query,page:String(page),page_size:String(size)})}`:null,retry);
 if(center.role!=='owner')return <Alert error>Radiology count is available to center owners only.</Alert>;
 return <>
 {resource.data?.center_zip && <section className="panel saved-zip-history" aria-label="Your ZIP scan totals"><div className="saved-zip-intro"><h2>Your center ZIP: {resource.data.center_zip}</h2><p>ZIP-level Medicare scan totals</p></div>{resource.data.center_zip_history ? <dl>{years.map(year=><div key={year}><dt>{year}{year>=2025&&<ForecastInfo year={year}/>}</dt><dd>{count(resource.data.center_zip_history[`scans_${year}`])}</dd></div>)}</dl> : <p>No scan totals are available for your saved ZIP.</p>}</section>}
 <section className="panel data-panel previous-scans-panel"><div className="filters pricing-filters"><label>Search centers or ZIP codes<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Center name or ZIP code" /></label><label>Rows per page<select value={size} onChange={e=>{setSize(Number(e.target.value));setPage(1)}}><option>5</option><option>10</option><option>20</option></select></label></div>
 {resource.loading?<p className="table-state" role="status">Loading previous scans...</p>:resource.error?<div className="table-state"><Alert error>{resource.error}</Alert><button onClick={()=>setRetry(n=>n+1)}>Retry</button></div>:!resource.data?.results.length?<p className="table-state">No scan records match this search.</p>:<table><thead><tr><th>Center name</th><th>ZIP code</th>{years.map(year=><th key={year}><span className="scan-year">{year}</span><span className="scan-year-kind">{year>=2025?'Forecast':'Records'}{year>=2025&&<ForecastInfo year={year}/>}</span></th>)}</tr></thead><tbody>{resource.data.results.map(row=><tr key={row.id}><td data-label="Center name"><span className="scan-center-name">{displayCenterName(row.center_name)}</span>{row.current&&<span className="cell-note">Current center</span>}</td><td data-label="ZIP code">{row.zip_code||'Not available'}</td>{years.map(year=><td key={year} data-label={`${year} ${year>=2025?"forecast":"records"}`}>{count(row[`scans_${year}`])}</td>)}</tr>)}</tbody></table>}
 {resource.data&&<Pagination count={resource.data.count} page={page} size={size} onPage={setPage}/>}</section></>;
}
