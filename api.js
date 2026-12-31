const mem={};
function store(k,v){
 if(v!==undefined)mem[k]=v;
 try{if(v===undefined)return localStorage.getItem(k)??mem[k]??null;localStorage.setItem(k,v)}catch(e){return mem[k]??null}
}
const now=()=>Date.now();
// время там, где живёт Чара: часовой пояс приходит с сервера
let TZ=store('tz')||undefined;
const wall=ms=>{
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(ms).map(x=>[x.type,x.value]));
 return{day:`${p.year}-${p.month}-${p.day}`,min:p.hour*60+ +p.minute};
};
// внутри Telegram: подписанные данные о том, кто открыл
const TGDATA=new URLSearchParams(location.hash.slice(1)).get('tgWebAppData')||'';
const api=(()=>{
 const KEY='chara-local';
 function local(a,p){
  if(a==='score'){const s=JSON.parse(store('chara-scores')||'{}'),g=s[p.game]||(s[p.game]={}),old=g[p.userName];
   g[p.userName]=old===undefined?p.value:p.game==='pairs'?Math.min(old,p.value):Math.max(old,p.value);store('chara-scores',JSON.stringify(s));return{success:true,scores:s}}
  const list=JSON.parse(store(KEY)||'[]');
  if(a==='create'&&!list.some(e=>e.requestId===p.requestId)){
   const c=p.type==='feeding'&&!p.confirmed&&feedConflict(list,Date.parse(p.eventTime),wall);
   if(c)return{success:false,code:'confirmation_required',...c};
   list.push({...p,id:p.requestId,createdAt:new Date(now()).toISOString(),status:'active'});
  }
  if(a==='cancel')list.forEach(e=>{if(e.id===p.id&&e.userId===p.userId)e.status='cancelled'});
  store(KEY,JSON.stringify(list));return{success:true,events:list};
 }
 return async(action,payload={})=>{
  if(!CONFIG.apiUrl)return local(action,payload);
  const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);
  try{
   const r=await fetch(CONFIG.apiUrl,{method:'POST',body:JSON.stringify({action,payload,code:store('code')||'',...(TGDATA?{tg:TGDATA}:{}),tz:Intl.DateTimeFormat().resolvedOptions().timeZone}),signal:c.signal});
   return await r.json();
  }catch(e){return{success:false,code:'network'}}finally{clearTimeout(t)}
 };
})();
