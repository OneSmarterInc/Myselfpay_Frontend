import {useState} from 'react';
import {useResource} from './useResource.js';
import {Alert,Pagination} from './components.jsx';
import {activityLabel,activityCategory,activityDetails,activityActor,activityWhen,mergeSameMoment} from './activity.js';

// Walkthrough Dec 17 (AL1 to AL6): a titled page, quick date picks, filter chips, names, compact rows.
const KINDS=[['','All'],['appointments','Appointments'],['links','Patient links'],['scheduling','Working hours'],['pricing','Pricing'],['profile','Center profile'],['access','Access']];
const STAFF_KINDS=new Set(['','appointments','links','scheduling']);

function isoDay(date){return date.toISOString().slice(0,10)}
function rangeFor(pick){
 const now=new Date(),y=now.getFullYear(),m=now.getMonth();
 if(pick==='7d'){const from=new Date(now);from.setDate(now.getDate()-6);return {from:isoDay(from),to:isoDay(now)}}
 if(pick==='month')return {from:isoDay(new Date(Date.UTC(y,m,1))),to:isoDay(now)}
 if(pick==='last')return {from:isoDay(new Date(Date.UTC(y,m-1,1))),to:isoDay(new Date(Date.UTC(y,m,0)))}
 return {from:'',to:''};
}

export default function Audit({center}) {
 const owner=center.role==='owner';
 const [page,setPage]=useState(1),[size,setSize]=useState(10),[kind,setKind]=useState('');
 const [pick,setPick]=useState('all'),[from,setFrom]=useState(''),[to,setTo]=useState(''),[dates,setDates]=useState({from:'',to:''});
 const params=new URLSearchParams({page:String(page),page_size:String(size),...(kind?{kind}:{}),...(dates.from?{date_from:dates.from}:{}),...(dates.to?{date_to:dates.to}:{})});
 const {data,error,loading}=useResource(`/centers/${center.id}/audit?${params}`);
 function choose(next){setPick(next);setPage(1);if(next!=='custom')setDates(rangeFor(next))}
 function apply(event){event.preventDefault();setPage(1);setDates({from,to})}
 const rows=mergeSameMoment(data?.results||[]);
 return <>
  <div className="page-heading audit-heading"><div><h1>Activity log</h1><p>Every change at your center, newest first.</p></div></div>
  <section className="panel audit-compact">
   <div className="audit-controls">
    <div className="chip-row" role="group" aria-label="Dates">
     {[['all','All dates'],['7d','Last 7 days'],['month','This month'],['last','Last month'],['custom','Custom dates']].map(([id,label])=><button type="button" key={id} className={'chip'+(pick===id?' chip-on':'')} aria-pressed={pick===id} onClick={()=>choose(id)}>{label}</button>)}
    </div>
    {pick==='custom'&&<form className="filters audit-filters" onSubmit={apply}>
     <label>From<input type="date" value={from} max={to||undefined} onChange={event=>setFrom(event.target.value)}/></label>
     <label>To<input type="date" value={to} min={from||undefined} onChange={event=>setTo(event.target.value)}/></label>
     <button type="submit" className="primary" disabled={loading}>Apply</button>
    </form>}
    <div className="chip-row" role="group" aria-label="Kind of activity">
     {KINDS.filter(([id])=>owner||STAFF_KINDS.has(id)).map(([id,label])=><button type="button" key={id||'all'} className={'chip'+(kind===id?' chip-on':'')} aria-pressed={kind===id} onClick={()=>{setKind(id);setPage(1)}}>{label}</button>)}
    </div>
   </div>
   {loading?<div className="table-state" role="status">Loading activity…</div>:error?<Alert error>{error}</Alert>:data&&!data.count?<div className="table-state">{dates.from||dates.to||kind?'No activity matches these filters.':'No activity yet.'}</div>:data&&<>
    <ul className="audit-list">{rows.map(row=><li key={row.id}>
     <div className="audit-when"><time dateTime={row.created_at}>{activityWhen(row.created_at,center.timezone)}</time><span>{activityActor(row)||'Not recorded'}</span></div>
     <div className="audit-what"><strong className="audit-event">{row.mergedLabel||activityLabel(row.action)}</strong><span className="audit-category">{activityCategory(row.action)}</span>
      {row.patient&&<span className="audit-change">{[row.patient,row.scan].filter(Boolean).join(' · ')}</span>}
      {activityDetails(row).filter(line=>!(row.patient&&line.startsWith('Request '))).map((line,index)=><span className="audit-change" key={index}>{line}</span>)}{row.reason&&<span className="audit-change">Reason: {row.reason}</span>}</div>
    </li>)}</ul>
    <div className="audit-footer"><Pagination count={data.count} page={page} size={size} onPage={setPage}/>
     <label className="audit-size">Show<select value={size} onChange={event=>{setSize(Number(event.target.value));setPage(1)}}>{[10,25,50].map(n=><option key={n} value={n}>{n}</option>)}</select></label></div>
   </>}
  </section>
 </>;
}
