// Правила Чары: два кормления в день. Эта же часть вставлена в backend/Code.gs и chara-widget.js.
// Меняете часы здесь: поменяйте и там.
const SLOTS={am:{name:'Утро',from:480,to:660},pm:{name:'Вечер',from:1050,to:1320}}; // минуты от полуночи
const WALK_HOURS=8;
const clock=m=>Math.floor(m/60)+':'+String(m%60).padStart(2,'0');
// день Чары начинается в 4:00, поэтому еда в 0:30 относится к прошлому вечеру
const dayMin=(ms,wall)=>{const w=wall(ms);return{day:wall(ms-144e5).day,min:w.min<240?w.min+1440:w.min}};
const slotOf=(min,am)=>min<840?'am':min<1020?(am?'pm':'am'):'pm';
function feedDay(events,ms,wall){
 const day=dayMin(ms,wall).day,r={am:null,pm:null};
 events.filter(e=>e.status==='active'&&e.type==='feeding').map(e=>({e,d:dayMin(Date.parse(e.eventTime),wall)}))
  .filter(x=>x.d.day===day).sort((a,b)=>a.d.min-b.d.min).forEach(({e,d})=>{const s=slotOf(d.min,r.am);if(!r[s])r[s]=e});
 return r;
}
// нужно ли переспросить перед новой отметкой о еде
function feedConflict(events,ms,wall){
 const r=feedDay(events,ms,wall),{min}=dayMin(ms,wall),s=slotOf(min,r.am);
 if(r[s])return{reason:'dup',last:r[s]};
 if(s==='pm'&&min<1020)return{reason:'early',last:r.am};
 return null;
}
function status(events,ms,wall){
 const r=feedDay(events,ms,wall),{min}=dayMin(ms,wall);
 const slot=!r.am&&!r.pm&&min<SLOTS.pm.from?'am':'pm',s=SLOTS[slot];
 const phase=r[slot]?'done':slot==='pm'&&min<s.from?'fed':min<s.from?'wait':min<s.to?'due':'late';
 const walk=events.filter(e=>e.status==='active'&&e.type==='walking').reduce((m,e)=>Math.max(m,Date.parse(e.eventTime)),0);
 return{...r,min,slot,phase,walk,needWalk:!!walk&&min>=480&&min<1380&&ms-walk>WALK_HOURS*36e5,night:min>=1380||min<420};
}
