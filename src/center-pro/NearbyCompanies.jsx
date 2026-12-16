import {useEffect,useState} from 'react';
import {useResource} from './useResource.js';
import {Alert,Pagination} from './components.jsx';

// Approved by Vikram, Dec 13 (F3). The list was last updated Dec 8, 2026; the page shows no distances, so the note names names, sizes and addresses.
export function employerSourceNote(){return 'Employer names, sizes and addresses come from open and public sources, collected with the help of AI tools, and are correct as of December 8, 2026. Employee counts may cover several locations of the same company.'}
export default function NearbyCompanies({center}){
 const [search,setSearch]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(1),[size]=useState(10),[retry,setRetry]=useState(0);
 useEffect(()=>{const timer=setTimeout(()=>{setQuery(search);setPage(1)},250);return()=>clearTimeout(timer)},[search]);
 const resource=useResource(center.role==='owner'?`/centers/${center.id}/nearby-companies?${new URLSearchParams({search:query,page:String(page),page_size:String(size)})}`:null,retry);
 if(center.role!=='owner')return <Alert error>Employer insights are available to center owners only.</Alert>;
 const zip=resource.data?.center_zip;
 const headers=['ZIP code','State','Company name','Company address','Public email','Business phone','Employee count'];
 const fields=['zip_code','state','company_name','company_address','public_email','business_phone','employee_count'];
 return <><div className="page-heading"><h1>Employers by ZIP code</h1><p>{resource.loading?'Loading your center ZIP code…':zip?`Starting from center ZIP ${zip}, then alternating higher and lower ZIP numbers.`:'Add a ZIP code to your center profile to see matching employers.'}</p></div>
 <section className="panel data-panel nearby-companies-panel"><div className="filters pricing-filters"><label>Search companies<input type="search" placeholder="Company name, ZIP, address, public email or phone" value={search} onChange={e=>setSearch(e.target.value)} /></label><div className="employer-page-size">10 rows per page</div></div>
 {resource.loading?<p className="table-state" role="status">Loading employers…</p>:resource.error?<div className="table-state"><Alert error>{resource.error}</Alert><button onClick={()=>setRetry(n=>n+1)}>Retry</button></div>:!resource.data?.results.length?<div className="table-state"><h2>{zip?'No matching employers':'Center ZIP required'}</h2><p>{query?'Try another company name or ZIP code.':zip?`No employers are listed in this directory yet.`:'Save your center ZIP under My center â†’ Profile.'}</p></div>:<div className="nearby-companies-scroll" tabIndex={0} role="region" aria-label="Company directory, scroll horizontally for all columns"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{resource.data.results.map(row=><tr key={row.id}>{fields.map((field,i)=><td key={field} data-label={headers[i]}>{row[field]||'Not listed'}</td>)}</tr>)}</tbody></table></div>}
 {resource.data&&<Pagination count={resource.data.count} page={page} size={size} onPage={setPage}/>}</section>{resource.data?.results?.length>0&&<p className="muted employer-source-note">{employerSourceNote()}</p>}</>;
}
