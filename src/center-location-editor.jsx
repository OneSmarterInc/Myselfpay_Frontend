import {useEffect,useState} from 'react';
import {api} from './api.js';
import {centerAPI} from './center-api.js';
import {centerStates} from './center-state-options.js';

export const lookupZipState=zip=>api('/zip-state?zip='+encodeURIComponent(zip),undefined,'GET');

const stateCode=value=>centerStates.find(s=>s.code===value)?.code || String(value||'').match(/\b[A-Z]{2}\b/)?.[0] || '';
export default function CenterLocationEditor({center,field,current,pending,onDone}){
 const currentZip=String(center.zip||center.zip_code||'');
 const currentState=stateCode(center.states||center.state);
 const [editing,setEditing]=useState(false),[zip,setZip]=useState(currentZip),[state,setState]=useState(currentState),[pinned,setPinned]=useState(false);
 const [resolved,setResolved]=useState(null),[loading,setLoading]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{
  if(!editing)return;
  setResolved(null);
  if(!/^[0-9]{5}$/.test(zip)){setLoading(false);return;}
  const controller=new AbortController();setLoading(true);setError('');
  lookupZipState(zip).then(data=>{
   if(controller.signal.aborted)return;
   setResolved(data);
   if(pinned&&state&&data.state!==state)setError(`ZIP ${zip} belongs to ${centerStates.find(s=>s.code===data.state)?.name||data.state}. Enter a ZIP in the selected state or change the state.`);
   else if(!pinned)setState(data.state);
  }).catch(e=>{if(!controller.signal.aborted)setError(e.message||'ZIP lookup failed. Try again.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false)});
  return()=>controller.abort();
 },[editing,zip,pinned,state]);
 function begin(){setZip(pending?.field==='zip'?pending.value:currentZip);setState(currentState);setPinned(false);setError('');setEditing(true)}
 async function save(e){
  e.preventDefault();if(!resolved||resolved.state!==state||resolved.zip_code!==zip)return;
  setBusy(true);setError('');
  try{const result=await centerAPI('profile',{id:center.id,field:'zip',value:zip,state});setEditing(false);onDone?.(result)}catch(e){setError(e.message)}finally{setBusy(false)}
 }
 const label=field==='state'?'state':'ZIP code';
 if(!editing)return <span className="cw-contact-view"><span>{field==='state'?(centerStates.find(s=>s.code===stateCode(current))?.name||current||'Not listed'):(current||'Not listed')}</span><button type="button" className="cw-edit-button" aria-label={field==='state'?'Change state':`${current?'Edit':'Add'} ZIP code`} onClick={begin}>{field==='state'?'Change state':`${current?'Edit':'Add'} ZIP code`}</button>{pending&&<span className="cw-pending-note">Waiting for review: {pending.value}</span>}</span>;
 const valid=resolved?.zip_code===zip&&resolved.state===state&&!error;
 const changed=zip!==currentZip||state!==currentState;
 return <form className="cw-contact-form" onSubmit={save} aria-label={`Edit ${label} and matching location`}>
  <label>ZIP code<input aria-label="ZIP code" required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} autoComplete="postal-code" value={zip} disabled={busy} onChange={e=>{setZip(e.target.value.replace(/\D/g,''));setError('')}} placeholder="e.g. 44122"/></label>
  <label>State<select aria-label="State" required value={state} disabled={busy} onChange={e=>{const next=e.target.value;setState(next);setPinned(true);setError('');if(resolved&&resolved.state!==next){setZip('');setResolved(null)}}}><option value="">Select state or territory</option>{centerStates.map(s=><option key={s.code} value={s.code}>{s.name}</option>)}</select></label>
  <p>{loading?'Checking ZIP code…':valid?`ZIP ${zip} selects ${centerStates.find(s=>s.code===state)?.name||state}. Both fields are sent for review together.`:'Enter a ZIP to select its state automatically, or choose a state first and enter a ZIP in that state.'}</p>
  {error&&<p className="center-error" role="alert">{error}</p>}
  <span className="cw-contact-actions"><button className="primary" disabled={busy||loading||!valid||!changed}>{busy?'Please wait…':'Send for review'}</button><button type="button" disabled={busy} onClick={()=>setEditing(false)}>Cancel</button></span>
 </form>;
}
