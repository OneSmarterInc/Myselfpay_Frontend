import {displayCenterName} from "./center-name.js";
import "./previous-scans.css";
import {useEffect,useState} from 'react';
import {useResource} from './useResource.js';
import {Alert,Pagination} from './components.jsx';
const years=[2026,2025,2024,2023,2022];
const count=value=>value===null||value===undefined?'Not available':Number(value).toLocaleString('en-US');

// Scans by ZIP code (walkthrough P12): the center's own ZIP totals, then the names of the
// imaging centers in that ZIP. The totals belong to the ZIP code, so no number sits beside a name.
// Only web addresses become links; anything else stays plain text (F1).
export function centerWebsite(value){try{const url=new URL(String(value||''));return ['https:','http:'].includes(url.protocol)?url.href:''}catch{return ''}}
export default function PreviousScans({center}){
 const [page,setPage]=useState(1),[retry,setRetry]=useState(0);
 const totals=useResource(center.role==='owner'?`/centers/${center.id}/previous-scans?${new URLSearchParams({page:'1',page_size:'5'})}`:null,retry);
 const zip=totals.data?.center_zip||'';
 const names=useResource(center.role==='owner'&&zip?`/centers/${center.id}/previous-scans?${new URLSearchParams({search:zip,page:String(page),page_size:'20'})}`:null,retry);
 useEffect(()=>{setPage(1)},[zip]);
 if(center.role!=='owner')return <Alert error>Scans by ZIP code is available to center owners only.</Alert>;
 if(totals.loading)return <p className="table-state" role="status">Loading scan counts…</p>;
 if(totals.error)return <div className="table-state"><Alert error>{totals.error}</Alert><button onClick={()=>setRetry(n=>n+1)}>Try again</button></div>;
 if(!zip)return <section className="panel saved-zip-history"><div className="saved-zip-intro"><h2>Scans by ZIP code</h2><p>Add your ZIP code under My center to see scan counts for your area.</p><p><a href="/data-sources">How we build these numbers</a></p></div></section>;
 const history=totals.data.center_zip_history;
 const centers=(names.data?.results||[]).filter(row=>row.zip_code===zip);
 return <>
  <section className="panel saved-zip-history" aria-label="Medicare scans in your ZIP code">
   <div className="saved-zip-intro"><h2>Medicare scans in ZIP {zip}</h2><p>All providers and scan types</p><p><a href="/data-sources">How we build these numbers</a></p></div>
   {history?<dl>{years.map(year=><div key={year}><dt>{year} · {year>=2025?'Estimate':'Actual'}</dt><dd>{count(history[`scans_${year}`])}</dd></div>)}</dl>:<p>No scan counts are available for ZIP {zip} yet.</p>}
  </section>
  <section className="panel data-panel previous-scans-panel" aria-labelledby="zip-centers-heading">
   <div className="panel-heading"><h2 id="zip-centers-heading">Imaging centers in ZIP {zip}</h2></div>
   {names.loading?<p className="table-state" role="status">Loading centers…</p>:names.error?<div className="table-state"><Alert error>{names.error}</Alert><button onClick={()=>setRetry(n=>n+1)}>Try again</button></div>:!centers.length?<p className="table-state">No other imaging centers are listed in ZIP {zip}.</p>:<ul className="zip-center-list">{centers.map(row=><li key={row.id}>{centerWebsite(row.website)?<a className="scan-center-name" href={centerWebsite(row.website)} target="_blank" rel="noopener noreferrer">{displayCenterName(row.center_name)}</a>:<span className="scan-center-name">{displayCenterName(row.center_name)}</span>}{row.current&&<span className="cell-note">Your center</span>}</li>)}</ul>}
   {names.data&&names.data.count>20&&<Pagination count={names.data.count} page={page} size={20} onPage={setPage}/>}
  </section>
 </>;
}
