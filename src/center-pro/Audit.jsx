import {useState} from 'react';
import {useResource} from './useResource.js';
import {Alert,Pagination,dateTime} from './components.jsx';
import {activityLabel,activityCategory,activityDetails} from './activity.js';
import Icon from './Icon.jsx';

const subjectName=row=>row.subject_name==='Staff identity not recorded in this older log'?'Name not recorded':row.subject_name;

export default function Audit({center}) {
 const [page,setPage]=useState(1),[refresh,setRefresh]=useState(0),[size,setSize]=useState(10);
 const [from,setFrom]=useState(''),[to,setTo]=useState(''),[dates,setDates]=useState({from:'',to:''});
 const params=new URLSearchParams({page:String(page),page_size:String(size),...(dates.from?{date_from:dates.from}:{}),...(dates.to?{date_to:dates.to}:{})});
 const {data,error,loading}=useResource(`/centers/${center.id}/audit?${params}`,refresh);
 function apply(event){event.preventDefault();setPage(1);setDates({from,to})}
 function clear(){setFrom('');setTo('');setDates({from:'',to:''});setPage(1)}
 return <>
  <div className="page-heading audit-heading"><div><h1>Activity log</h1></div><button disabled={loading} onClick={()=>setRefresh(n=>n+1)}><Icon name="refresh"/> Refresh activity</button></div>
  <section className="panel data-panel audit-panel">
   <form className="filters audit-filters" onSubmit={apply}>
    <label>From date<input type="date" value={from} max={to||undefined} onChange={event=>setFrom(event.target.value)}/></label>
    <label>To date<input type="date" value={to} min={from||undefined} onChange={event=>setTo(event.target.value)}/></label>
    <div className="actions"><button type="submit" disabled={loading}>Apply dates</button><button type="button" onClick={clear} disabled={loading||(!from&&!to&&!dates.from&&!dates.to)}>Clear</button></div>
    <label>Rows per page<select value={size} onChange={event=>{setSize(Number(event.target.value));setPage(1)}}><option value={10}>10</option><option value={20}>20</option></select></label>
   </form>
   {loading?<div className="table-state" role="status">Loading activity…</div>:error?<Alert error>{error}</Alert>:data&&!data.count?<div className="table-state">{dates.from||dates.to?'No activity in this date range.':'No activity yet.'}</div>:data&&<>
    <table><thead><tr><th>Time</th><th>Person / reference</th><th>Performed by</th><th>Activity and details</th></tr></thead><tbody>{data.results.map(row=><tr key={row.id}>
     <td data-label="Time">{dateTime(row.created_at,center.timezone)}</td>
     <td data-label="Person / reference">{row.subject_name||row.subject_email?<><strong>{subjectName(row)||row.subject_email}</strong>{row.subject_name&&row.subject_email&&<span className="cell-note">{row.subject_email}</span>}</>:<span className="audit-reference">{row.reference}</span>}</td>
     <td data-label="Performed by"><span>{row.performed_by||'Not recorded'}</span>{row.actor_email&&row.actor_email!==row.performed_by&&<span className="cell-note">{row.actor_email}</span>}</td>
     <td data-label="Activity and details"><strong className="audit-event">{activityLabel(row.action)}</strong><span className="cell-note">{activityCategory(row.action)}</span>{activityDetails(row).map((line,index)=><span className="audit-change" key={index}>{line}</span>)}{row.reason&&<span className="audit-change">Reason: {row.reason}</span>}</td>
    </tr>)}</tbody></table><Pagination count={data.count} page={page} size={size} onPage={setPage}/>
   </>}
  </section>
 </>;
}
