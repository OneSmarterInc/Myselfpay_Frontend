import {useState} from "react";
import {api} from "./api.js";

export default function DeleteAccount({onDeleted}) {
 const [open,setOpen]=useState(false),[challenge,setChallenge]=useState(null),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const cancel=()=>{setOpen(false);setChallenge(null);setCode('');setError('');};
 async function send(){setBusy(true);setError('');try{setChallenge(await api('/account/forget',{}));}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function remove(event){event.preventDefault();setBusy(true);setError('');try{const result=await api('/account/forget',{verification_id:challenge.verification_id,code});if(!result.deleted)throw new Error('Account deletion could not be confirmed.');onDeleted();}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <section className="profile-delete-account"><h2>Delete account</h2><p>Permanently delete your account and associated personal data. Your appointment requests will be cancelled. This cannot be undone.</p>
 {!open?<button type="button" className="profile-delete-button" onClick={()=>setOpen(true)}>Delete my account</button>:<div>
 {!challenge?<><p>We will send a verification code to the mobile number on your account.</p><div className="actions"><button type="button" disabled={busy} onClick={cancel}>Cancel</button><button type="button" disabled={busy} onClick={send}>{busy?'Sending…':'Send verification code'}</button></div></>:<form onSubmit={remove}><label htmlFor="deleteAccountCode">Verification code</label><input id="deleteAccountCode" autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))} disabled={busy}/><div className="actions"><button type="button" disabled={busy} onClick={cancel}>Cancel</button><button type="submit" className="profile-delete-button" disabled={busy||code.length!==6}>{busy?'Deleting…':'Permanently delete account'}</button></div></form>}
 {error&&<p role="alert" className="flow-error">{error}</p>}</div>}</section>;
}
