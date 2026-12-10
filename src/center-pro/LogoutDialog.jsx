import {useEffect,useId,useRef} from 'react';
import Icon from './Icon.jsx';

export default function LogoutDialog({open,busy,error,onCancel,onConfirm}) {
 const ref=useRef(null),title=useId(),description=useId();
 useEffect(()=>{
  const dialog=ref.current;
  if(open&&!dialog.open){dialog.showModal();dialog.querySelector('[data-cancel]').focus()}
  else if(!open&&dialog.open)dialog.close();
 },[open]);
 return <dialog ref={ref} className="workspace-logout-dialog" aria-labelledby={title} aria-describedby={description} onCancel={event=>{event.preventDefault();if(!busy)onCancel()}}>
  <span className="logout-dialog-icon"><Icon name="signout"/></span>
  <h2 id={title}>Log out?</h2>
  <p id={description}>You’ll need to sign in again to access your center workspace.</p>
  {error&&<p className="logout-dialog-error" role="alert">{error}</p>}
  <div className="logout-dialog-actions"><button type="button" data-cancel disabled={busy} onClick={onCancel}>Cancel</button><button type="button" className="logout-dialog-confirm" disabled={busy} onClick={onConfirm}>{busy?'Logging out…':'Log out'}</button></div>
 </dialog>;
}
