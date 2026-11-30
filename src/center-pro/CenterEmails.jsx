import {useId,useState} from 'react';
import {api} from './api.js';
import {useResource} from './useResource.js';

import Icon from './Icon.jsx';

function EmailAction({label,tooltip,icon,...props}) {
 const id=useId();
 return <span className="cw-email-control"><button type="button" className="cw-email-icon" aria-label={label} aria-describedby={id} {...props}><Icon name={icon}/></button><span id={id} className="cw-email-tooltip" role="tooltip">{tooltip||label}</span></span>;
}

export default function CenterEmails({centerId,onSaved}) {
 const [revision,setRevision]=useState(0),[edit,setEdit]=useState(null),[email,setEmail]=useState(''),[challenge,setChallenge]=useState(null),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const resource=useResource(`/centers/${centerId}/emails`,revision);
 function begin(action,row){setEdit({action,email_id:row?.id});setEmail(row?.email||'');setChallenge(null);setCode('');setError('');setMessage('')}
 function cancel(){setEdit(null);setChallenge(null);setCode('');setError('')}
 async function submit(event){
  event.preventDefault();if(busy)return;setBusy(true);setError('');setMessage('');
  try{
   if(challenge){
    const result=await api(`/centers/${centerId}/emails/verify`,{method:'POST',body:{challenge:challenge.challenge,code}});
    if(result.login_required){setMessage(result.detail);await api('/logout',{method:'POST'});window.location.assign('/center-login#center-pro/sign-in');return}
    cancel();setRevision(n=>n+1);setMessage(result.detail);onSaved?.();
   }else{
    const result=await api(`/centers/${centerId}/emails`,{method:'POST',body:{...edit,...(edit.action==='default'?{}:{email:email.trim()})}});
    setChallenge(result);setCode('');if(result.detail)setMessage(result.detail);
   }
  }catch(error){setError(error.message)}finally{setBusy(false)}
 }
 return <div className="cw-center-emails">
  {resource.loading?<span role="status">Loading emails…</span>:resource.error?<><p role="alert" className="center-error">{resource.error}</p><button type="button" onClick={()=>setRevision(n=>n+1)}>Retry emails</button></>:<ul className="cw-email-list">{resource.data?.emails.map(row=><li key={row.id}><div><span>{row.email}</span><small title={row.is_default?'Center login and appointment requests currently use this email.':undefined}>{row.is_default?'Active default':'Verified · Not active'}</small></div><div className="cw-email-actions"><EmailAction icon="edit" label={`Change email for ${row.email}`} tooltip="Change email" disabled={busy||!!edit} onClick={()=>begin('change',row)}/>{!row.is_default&&<EmailAction icon="star" label={`Set ${row.email} as default`} tooltip="Set as default: center login and appointment requests will use this email." disabled={busy||!!edit} onClick={()=>begin('default',row)}/>}</div></li>)}</ul>}
  {!edit&&resource.data&&<EmailAction icon="plus" label="Add email" onClick={()=>begin('add')}/>}
  {edit&&<form className="cw-contact-form" onSubmit={submit}>
   {challenge?<><label>Verification code<input autoFocus required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} disabled={busy} onChange={event=>setCode(event.target.value.replace(/\D/g,''))}/></label><p>Enter the code sent to {challenge.sent_to}. It expires in 10 minutes.</p></>:edit.action==='default'?<p>Send a verification code to {email} to make it the active default email.</p>:<label>{edit.action==='add'?'New email':'Change email'}<input autoFocus required type="email" autoComplete="email" maxLength={254} value={email} disabled={busy} onChange={event=>setEmail(event.target.value)}/></label>}
   <div className="cw-contact-actions"><button className="primary" disabled={busy||(challenge&&code.length!==6)}>{busy?'Please wait…':challenge?'Verify code':'Send OTP'}</button><button type="button" disabled={busy} onClick={cancel}>Cancel</button></div>
  </form>}
  {error&&<p className="center-error" role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
  <p className="cw-email-note">Only the active default email is used for center owner login and appointment requests. Assigned staff keep their access.</p>
 </div>;
}
