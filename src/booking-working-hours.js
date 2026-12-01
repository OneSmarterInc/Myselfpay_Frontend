const minutes=value=>{const[h,m]=value.split(':').map(Number);return h*60+m};
export function workingWindow(day,period,hours){
  const weekday=(new Date(`${day}T12:00:00Z`).getUTCDay()+6)%7;
  if(!Array.isArray(hours)){const base=period==='morning'?[480,720]:[720,1020];return weekday<5?{start:base[0],end:base[1]}:null;}
  const base=period==='morning'?[0,720]:[720,1440];
  const row=hours.find(item=>item.weekday===weekday);
  if(!row||row.closed)return null;
  const start=Math.max(base[0],minutes(row.opens)),end=Math.min(base[1],minutes(row.closes));
  return start<end?{start,end}:null;
}
function clock(value){if(value===720)return 'noon';const h=Math.floor(value/60),m=value%60;return `${h%12||12}${m?':'+String(m).padStart(2,'0'):''} ${h<12?'am':'pm'}`}
export const workingWindowLabel=window=>`${clock(window.start)} to ${clock(window.end)}`;
