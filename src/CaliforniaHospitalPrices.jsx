import {availableHospitalPricesFirst,hospitalPriceReviewNote} from './hospital-price-review.js';
import {useEffect,useState} from 'react';
import {RangeChart} from './HospitalComparison.jsx';
import {californiaRanges,californiaPriceRange,californiaReference,californiaRangeLabel} from './california-ranges.js';
export default function CaliforniaHospitalPrices({comparisonAPI,comparisonPath,mri,ct,threshold,stateCode="CA",compact=false}){
 const stateName=stateCode==="FL"?"Florida":stateCode==="TX"?"Texas":stateCode==="NC"?"North Carolina":stateCode==="UT"?"Utah":stateCode==="MO"?"Missouri":stateCode==="WV"?"West Virginia":stateCode==="KS"?"Kansas":stateCode==="MD"?"Maryland":stateCode==="WY"?"Wyoming":stateCode==="VI"?"US Virgin Islands":stateCode==="GU"?"Guam":stateCode==="NV"?"Nevada":stateCode==="MN"?"Minnesota":stateCode==="MA"?"Massachusetts":stateCode==="MS"?"Mississippi":stateCode==="AZ"?"Arizona":stateCode==="ME"?"Maine":stateCode==="OR"?"Oregon":stateCode==="NY"?"New York":stateCode==="WA"?"Washington":stateCode==="NH"?"New Hampshire":stateCode==="VA"?"Virginia":stateCode==="PR"?"Puerto Rico":stateCode==="SC"?"South Carolina":stateCode==="NJ"?"New Jersey":stateCode==="ID"?"Idaho":stateCode==="NE"?"Nebraska":stateCode==="CT"?"Connecticut":stateCode==="AS"?"American Samoa":stateCode==="GA"?"Georgia":stateCode==="WI"?"Wisconsin":stateCode==="IA"?"Iowa":stateCode==="MT"?"Montana":stateCode==="OK"?"Oklahoma":stateCode==="SD"?"South Dakota":stateCode==="DC"?"District of Columbia":stateCode==="TN"?"Tennessee":stateCode==="RI"?"Rhode Island":stateCode==="ND"?"North Dakota":stateCode==="KY"?"Kentucky":stateCode==="AL"?"Alabama":stateCode==="IN"?"Indiana":stateCode==="IL"?"Illinois":stateCode==="NM"?"New Mexico":stateCode==="AR"?"Arkansas":stateCode==="CO"?"Colorado":stateCode==="HI"?"Hawaii":stateCode==="MI"?"Michigan":stateCode==="LA"?"Louisiana":stateCode==="PA"?"Pennsylvania":stateCode==="AK"?"Alaska":stateCode==="VT"?"Vermont":stateCode==="DE"?"Delaware":"California";
 const [state,setState]=useState({loading:true,data:null,error:''}),[retry,setRetry]=useState(0),[expanded,setExpanded]=useState(false),[page,setPage]=useState(0);

 const [phone,setPhone]=useState(()=>matchMedia('(max-width:600px)').matches);
 useEffect(()=>{const media=matchMedia('(max-width:600px)');const change=()=>setPhone(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[]);
 useEffect(()=>{let active=true;setState({loading:true,data:null,error:''});setExpanded(false);setPage(0);
  comparisonAPI(comparisonPath+'?'+new URLSearchParams({state:stateCode,view:'hospitals',mri:mri||'',ct:ct||'',threshold:threshold||''})).then(data=>{if(!Array.isArray(data.hospitals)||!Number.isFinite(data.source_records))throw new Error('Hospital price ranges are temporarily unavailable. Please try again shortly.');if(active)setState({loading:false,data,error:''})}).catch(error=>{if(active)setState({loading:false,data:null,error:error.message})});
  return()=>{active=false};
 },[comparisonAPI,comparisonPath,retry,stateCode,mri,ct,threshold]);
 const rows=availableHospitalPricesFirst(state.data?.hospitals||[]),ranges=californiaRanges(rows),initialCount=compact?(phone?3:4):phone?4:6;
 const pages=Math.max(1,Math.ceil(rows.length/initialCount)),currentPage=Math.min(page,pages-1);
 const displayed=compact?rows.slice(currentPage*initialCount,(currentPage+1)*initialCount):rows.slice(0,expanded?rows.length:initialCount);
 const reference=californiaReference(threshold)??(Math.max(californiaReference(mri)||0,californiaReference(ct)||0)||100);
 const basis=californiaReference(threshold)!==null?'Facility':californiaReference(mri)!==null||californiaReference(ct)!==null?'Facility':'Default';
 return <section className={"chr-screen"+(compact?" chr-screen-compact":"")}><section className="hospital-comparison" aria-labelledby="ca-hospital-heading">
  <div className="hc-heading"><div><h2 id="ca-hospital-heading">{stateName} hospital prices</h2><p>{state.data?state.data.hospital_count?`${state.data.hospital_count} hospitals in ${stateName} have ${state.data.source_records.toLocaleString('en-US')} source price records.`:'No matching source prices were returned.':`Loading ${stateName} hospital prices.`} Statewide comparison: city searches use the state’s hospital data. Some hospitals publish only cash or gross prices.</p></div></div>
  {state.loading&&<div className="hc-loading" role="status"><span className="hc-spinner" aria-hidden="true"/>Checking hospital prices...</div>}
  {state.error&&<div role="alert"><p className="hc-error">{state.error}</p><button className="hc-button" onClick={()=>setRetry(value=>value+1)}>Retry</button></div>}
  {!state.loading&&state.data&&<>
   
   {rows.length?<><RangeChart ranges={ranges} facilityPrice={reference} markerLabel={basis==='Default'?'Threshold':'This center'} formatRange={californiaRangeLabel}/><p className="hc-caveat">{hospitalPriceReviewNote} Hospital figures may not include the radiologist’s reading. Ranges compare posted hospital prices, not personal quotes. They describe what hospitals publish, and your own cost depends on your plan.</p>
    <div className="hc-list-heading"><h3>Hospital by hospital</h3>{!compact&&expanded&&rows.length>initialCount&&<button type="button" className="hc-text-button" onClick={()=>setExpanded(false)}>Show fewer</button>}</div>
    <table className="hc-hospital-table chr-hospital-table"><thead><tr><th>Hospital</th><th>Cash price</th><th>Gross charge</th><th>Insurer rates</th></tr></thead><tbody>{displayed.map(row=><tr key={row.hospital_name}><th scope="row"><strong>{row.hospital_name}</strong></th><td data-label="Cash">{californiaPriceRange(row.cash_min,row.cash_max)}</td><td data-label="Gross">{californiaPriceRange(row.gross_min,row.gross_max)}</td><td data-label="Insurer">{californiaPriceRange(row.insured_min,row.insured_max)}</td></tr>)}</tbody></table>
    {compact&&rows.length>initialCount&&<nav className="hc-compact-pages" aria-label="Hospital results pages"><span role="status">{currentPage*initialCount+1}–{Math.min((currentPage+1)*initialCount,rows.length)} of {rows.length} hospitals</span><div><button type="button" className="hc-button" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous</button><button type="button" className="hc-button" disabled={currentPage===pages-1} onClick={()=>setPage(currentPage+1)}>Next</button></div></nav>}
    {!compact&&rows.length>initialCount&&!expanded&&<button type="button" className="hc-button hc-show-all" onClick={()=>setExpanded(true)}>Show all {rows.length} hospitals</button>}
   </>:<div className="hc-empty"><h3>No matching {stateName} hospital prices available</h3><p>No hospital records were returned for this comparison. This does not mean there are no hospitals in {stateName}.</p></div>}
   
  </>}
 </section></section>;
}
