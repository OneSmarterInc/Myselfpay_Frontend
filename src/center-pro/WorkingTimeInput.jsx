export default function WorkingTimeInput({value,onChange,disabled,label}) {
 const [rawHour,minute]=value.slice(0,5).split(':').map(Number);
 const hour=rawHour%12||12,period=rawHour>=12?'PM':'AM';
 function update(nextHour=hour,nextMinute=minute,nextPeriod=period){onChange(`${String(nextHour%12+(nextPeriod==='PM'?12:0)).padStart(2,'0')}:${String(nextMinute).padStart(2,'0')}`)}
 return <div className="working-time-input" role="group" aria-label={label}>
  <select aria-label={`${label} hour`} disabled={disabled} value={hour} onChange={e=>update(Number(e.target.value))}>{Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select>
  <span aria-hidden="true">:</span>
  <select aria-label={`${label} minute`} disabled={disabled} value={minute} onChange={e=>update(hour,Number(e.target.value))}>{Array.from({length:60},(_,i)=><option key={i} value={i}>{String(i).padStart(2,'0')}</option>)}</select>
  <select aria-label={`${label} AM or PM`} disabled={disabled} value={period} onChange={e=>update(hour,minute,e.target.value)}><option>AM</option><option>PM</option></select>
 </div>;
}
