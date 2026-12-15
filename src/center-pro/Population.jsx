import {useEffect,useState} from 'react';
import {useResource} from './useResource.js';
import {Alert,Pagination} from './components.jsx';
import './population.css';
export const populationCount=value=>value===null||value===undefined?'Not available':Number(value).toLocaleString('en-US');
export default function Population({center}){
 const [search,setSearch]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(1),[retry,setRetry]=useState(0);
 useEffect(()=>{if(search===query)return;const timer=setTimeout(()=>{setQuery(search);setPage(1)},250);return()=>clearTimeout(timer)},[search,query]);
 const resource=useResource(center.role==='owner'?`/centers/${center.id}/population?${new URLSearchParams({search:query,page:String(page)})}`:null,retry);
 if(center.role!=='owner')return <Alert error>Population insights are available to center owners only.</Alert>;
 const data=resource.data,zip=data?.center_zip,current=data?.center_population;
 return <>
  <div className="page-heading"><h1>Population by ZIP code</h1><p>Population figures from the supplied {data?.year||2024} dataset.</p></div>
  {resource.error?<div className="table-state"><Alert error>{resource.error}</Alert><button onClick={()=>setRetry(n=>n+1)}>Try again</button></div>:<>
   <section className="panel population-summary" aria-label="Your center ZIP population"><div><h2>{zip?`Your center ZIP: ${zip}`:'Your center ZIP'}</h2><p>{resource.loading?'Loading population…':!zip?'Add a ZIP code under My center to see population insights.':!data?.year?'Population data has not been imported yet.':!current?`No population record is supplied for ZIP ${zip}.`:`Population · ${current.year}`}</p></div><strong className="population-total">{resource.loading?'—':populationCount(current?.population)}</strong></section>
   {zip&&<section className="panel data-panel population-panel" aria-label="ZIP population directory"><div className="filters"><label>Search ZIP code<input type="search" inputMode="numeric" maxLength={5} placeholder="e.g. 44122" value={search} onChange={e=>setSearch(e.target.value.replace(/\D/g,''))}/></label><span className="muted">10 rows per page</span></div>
    {resource.loading?<p className="table-state" role="status">Loading ZIP populations…</p>:!data?.results?.length?<div className="table-state"><h2>No matching ZIP populations</h2><p>{query?'Try another ZIP code.':'No population data is available yet.'}</p></div>:<table><thead><tr><th>ZIP code</th><th>Population</th><th>Year</th></tr></thead><tbody>{data.results.map(row=><tr key={row.zip_code}><th scope="row">{row.zip_code}{row.zip_code===zip&&<span className="cell-note">Your center ZIP</span>}</th><td data-label="Population">{populationCount(row.population)}</td><td data-label="Year">{row.year}</td></tr>)}</tbody></table>}
    {data&&<Pagination count={data.count} page={page} size={10} onPage={setPage}/>}
   </section>}
  </>}
  <p className="muted population-note">Source: supplied ZIP population CSV. Figures are reproduced as provided; the original source and methodology were not supplied. ZIPs start at your center ZIP, then alternate higher and lower ZIP numbers. This order does not indicate geographic distance.</p>
 </>;
}
