export function pushNativeSearchScreen(screen) {
  if(location.hash !== '#search')return;
  if(!history.state?.mspSearchScreen)history.replaceState({...history.state,mspSearchScreen:'filters',mspSearchBack:false},'',location.href);
  if(history.state.mspSearchScreen !== screen)history.pushState({...history.state,mspSearchScreen:screen,mspSearchBack:true},'',location.href);
}
const KEY = 'msp-native-search-state-v1';
const fields = ['mod','body','contrast','location','locationExplicit','budget','type','sort','scope','radius','resultsPage'];
export function saveNativeSearch(state, filtersOpen, scroll) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ filters: Object.fromEntries(fields.map(key=>[key,state[key]])), filtersOpen, scroll, searched: !!state.searched, savedAt: Date.now() })); } catch {}
}
export function readNativeSearch() {
  try { const value=JSON.parse(sessionStorage.getItem(KEY)||'null'); return value && Date.now()-value.savedAt<30*86400000 ? value : null; } catch { return null; }
}
export function installNativeBack() {
  // Remove the retired offline cache once; no directory download or cache reads.
  try { localStorage.removeItem(KEY); indexedDB.deleteDatabase('myselfpay-public-directory-v1'); } catch {}

  const trail=[location.hash || '#home'];
  const changed=()=>{ const next=location.hash || '#home'; if(next===trail[trail.length-2]) trail.pop(); else if(next!==trail[trail.length-1]) trail.push(next); };
  const back=()=>{
    if(location.hash==='#search' && history.state?.mspSearchBack){history.back();return true;}
    if(trail.length>1){history.back();return true;}
    if(/^#facility\//.test(location.hash)){location.hash='search';return true;}
    return false;
  };
  window.addEventListener('hashchange',changed);
  window.myselfpayGoBack=back;
  return ()=>{window.removeEventListener('hashchange',changed);if(window.myselfpayGoBack===back)delete window.myselfpayGoBack;};
}
