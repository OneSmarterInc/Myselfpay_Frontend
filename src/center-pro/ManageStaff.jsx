import {useEffect,useRef,useState} from 'react';
import {api} from './api.js';
import {useResource} from './useResource.js';
import {Alert,Pagination} from './components.jsx';

export default function ManageStaff({center,card=false}) {
 const [search,setSearch]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(1),[refresh,setRefresh]=useState(0);
 const [adding,setAdding]=useState(false),[name,setName]=useState(''),[email,setEmail]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[removing,setRemoving]=useState(null);
 const removalDialog=useRef(null);
 useEffect(()=>{
  const dialog=removalDialog.current;
  // Staff see a notice instead of the page, so no dialog is rendered.
  if(!dialog)return;
  if(removing&&!dialog.open)dialog.showModal();
  else if(!removing&&dialog.open)dialog.close();
  return()=>{if(dialog.open)dialog.close()};
 },[removing]);
 useEffect(()=>{const timer=setTimeout(()=>{setQuery(search);setPage(1)},250);return()=>clearTimeout(timer)},[search]);
 const resource=useResource(center.role==='owner'?`/centers/${center.id}/staff?${new URLSearchParams({search:query,page:String(page),page_size:'10'})}`:null,refresh);
 if(center.role!=='owner')return <Alert error>Only center owners can manage staff access.</Alert>;
 async function add(event){
  event.preventDefault();if(busy)return;
  setBusy(true);setError('');setMessage('');
  try{
   await api(`/centers/${center.id}/staff`,{method:'POST',body:{name:name.trim(),email:email.trim()}});
   setName('');setEmail('');setSearch('');setQuery('');setPage(1);setRefresh(value=>value+1);setAdding(false);
   setMessage('Staff access added. They can sign in using an email OTP at Center login.');
  }catch(error){setError(error.message)}finally{setBusy(false)}
 }
 async function remove(){
  if(busy||!removing)return;
  setBusy(true);setError('');setMessage('');
  try{
   await api(`/centers/${center.id}/staff/${removing.id}/revoke`,{method:'POST'});
   setRemoving(null);
   setRefresh(value=>value+1);setMessage('Staff access removed from this center.');
  }catch(error){setError(error.message)}finally{setBusy(false)}
 }
 async function grant(member){
  if(busy)return;
  setBusy(true);setError('');setMessage('');
  try{
   await api(`/centers/${center.id}/staff`,{method:'POST',body:{name:member.name,email:member.email}});
   setRefresh(value=>value+1);setMessage('Staff access restored for this center.');
  }catch(error){setError(error.message)}finally{setBusy(false)}
 }
 return <>
  {error&&<Alert error>{error}</Alert>}{message&&<Alert>{message}</Alert>}
  {/* Walkthrough MC4: the form opens from an Add staff button. */}
  <div className="mc-card-head staff-head">{card?<h2>Team</h2>:<h1>Staff</h1>}{!adding&&<button type="button" className="primary" onClick={()=>{setAdding(true);setError('');setMessage('')}}>+ Add staff</button>}</div>
  {adding&&<section className="panel staff-add-panel"><h2>Add staff</h2><form onSubmit={add}>
   <div className="form-grid"><label className="field">Staff name<input required maxLength={120} autoComplete="name" value={name} onChange={event=>setName(event.target.value)} disabled={busy}/></label><label className="field">Work email<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} disabled={busy}/></label></div>
   <div className="actions"><button className="primary" disabled={busy}>{busy?'Saving...':'Add staff access'}</button><button type="button" disabled={busy} onClick={()=>setAdding(false)}>Cancel</button></div>
  </form><p className="source-note">We email them a link to sign in with this work email. Staff can see requests and confirm times, and only owners can change prices, the profile or staff.</p></section>}
  <dialog ref={removalDialog} className="staff-remove-dialog" aria-labelledby="remove-staff-title" aria-describedby="remove-staff-description" onCancel={event=>{event.preventDefault();if(!busy)setRemoving(null)}}>
   <h2 id="remove-staff-title">Remove staff access?</h2><p id="remove-staff-description"><strong>{removing?.name}</strong> ({removing?.email}) will lose access to {center.name}.</p>
   {error&&removing&&<Alert error>{error}</Alert>}
   <div className="actions"><button className="primary" onClick={remove} disabled={busy}>{busy?'Removing...':'Confirm removal'}</button><button autoFocus onClick={()=>setRemoving(null)} disabled={busy}>Cancel</button></div>
  </dialog>
  <section className="panel data-panel staff-access-panel" aria-label="Staff access">{(query||resource.data?.count>10)&&<div className="filters"><label>Search staff<input type="search" placeholder="Name or email" value={search} onChange={event=>setSearch(event.target.value)}/></label></div>}
  {resource.loading?<p className="table-state" role="status">Loading staff...</p>:resource.error?<div className="table-state"><Alert error>{resource.error}</Alert><button onClick={()=>setRefresh(value=>value+1)}>Retry</button></div>:!resource.data?.count?<p className="table-state">{query?'No staff match your search.':'No staff yet. Use Add staff to give someone access to requests.'}</p>:<table><thead><tr><th>Name</th><th>Work email</th><th>Account</th><th>Access</th></tr></thead><tbody>{resource.data.results.map(member=><tr key={member.id}><td data-label="Name"><strong>{member.name}</strong><span className="cell-note">Staff</span></td><td data-label="Work email">{member.email}</td><td data-label="Account">{member.active?'Active':'Inactive'}</td><td data-label="Access">{member.access_granted===false?<><span className="cell-note">Access removed</span><button disabled={busy||!member.active} aria-label={`Grant access for ${member.name}`} onClick={()=>grant(member)}>Grant access</button></>:<button disabled={busy} aria-label={`Remove access for ${member.name}`} onClick={()=>{setRemoving(member);setError('');setMessage('')}}>Remove access</button>}</td></tr>)}</tbody></table>}
  {/* Walkthrough E5: paging only when there is more than one page. */}
  {resource.data?.count>10&&<Pagination count={resource.data.count} page={page} size={10} onPage={setPage}/>}</section>
 </>;
}
