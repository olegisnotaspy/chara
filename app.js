const $=s=>document.querySelector(s),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8).padEnd(6,'0');
const el=(tag,text,cls)=>Object.assign(document.createElement(tag),{textContent:text||'',className:cls||''});
const FAMILY=!!CONFIG.apiUrl;
let user=JSON.parse(store('user')||'null'),events=[],busy=false,seq=0,pending={},vapid='',loaded=!FAMILY,noNet=false;
const NOUN={feeding:'Еда',walking:'Прогулка',playing:'Игра'};
const ERR={network:'Нет связи. Отметка не записана, нажмите ещё раз.',permission_denied:'Семейное слово не подошло. Проверьте его в настройках.',not_owner:'Отменить может только тот, кто отметил.'};
const hm=d=>clock(wall(+new Date(d)).min);
const dayName=d=>{const x=wall(+new Date(d)).day;return x===wall(now()).day?'Сегодня':x===wall(now()-864e5).day?'Вчера':new Date(d).toLocaleDateString('ru',{day:'numeric',month:'long',timeZone:TZ})};
const agoText=ms=>{const m=Math.max(0,Math.round((now()-ms)/6e4));return m<1?'только что':m<60?m+' мин назад':m<1440?Math.floor(m/60)+' ч назад':Math.floor(m/1440)+' дн. назад'};
const active=()=>events.filter(e=>e.status==='active');
const newest=l=>[...l].sort((a,b)=>Date.parse(b.eventTime)-Date.parse(a.eventTime)||b.createdAt.localeCompare(a.createdAt));

function ask(title,text,yes,no='Не надо'){return new Promise(done=>{const d=$('#ask');d.returnValue='';$('#askT').textContent=title;$('#askP').textContent=text;$('#askY').textContent=yes;$('#askN').textContent=no;d.onclose=()=>done(d.returnValue==='yes');d.showModal()})}
// имена и табличку в открытой версии сайта присылает сервер, после семейного слова
let names=CONFIG.names;try{names=JSON.parse(store('names'))||names}catch(e){}
function plate(s){const t=$('.plate text');if(!t||!s)return;t.textContent=s;t.setAttribute('textLength',Math.min(66,s.length*6.2))}
function homeData(r){if(Array.isArray(r.names)&&r.names.length){names=r.names;store('names',JSON.stringify(names))}if(r.sign){store('sign',r.sign);plate(r.sign)}}
plate(store('sign'));
function apply(r,quiet){
 if(r.success){
  homeData(r);if(r.scores){window.SCORES=r.scores;if(window.setScores)setScores(r.scores)}
  if(r.me){user=r.me;store('user',JSON.stringify(user));$('#me').textContent=user.name}
  events=r.events;loaded=true;noNet=false;
  for(const k in pending)if(events.some(e=>e.requestId===pending[k].requestId))delete pending[k]; // дошло со второго раза
  if(r.tz&&r.tz!==TZ){TZ=r.tz;store('tz',TZ)}
  if(r.vapid)vapid=r.vapid;
  if(r.hellos)window.setHellos?.(r.hellos);
  if(FAMILY)store('cache',JSON.stringify(events));
  $('#net').textContent=FAMILY?'Обновлено в '+hm(new Date(now())):'Только на этом телефоне';
  $('#off').hidden=true;render();
 }else if(r.code!=='confirmation_required'){
  if(!loaded&&!noNet){noNet=true;render()}
  const m=ERR[r.code]||'Не получилось, попробуйте ещё раз.';$('#net').textContent=r.code==='network'?'Нет связи':m;
  if(quiet){$('#off').textContent=r.code==='network'?'Нет связи, данные могут быть старыми':m;$('#off').hidden=false}else say(m);
 }
 return r;
}
async function sync(){if(!user||busy)return;const n=++seq,r=await api('state');if(n===seq&&!busy)apply(r,true)}

async function mark(type,time){
 if(!user)return hello();
 if(busy)return;
 busy=true;seq++;document.body.classList.add('busy');
 // после сбоя сети повтор идёт с тем же requestId, чтобы не было дубля; через 10 минут это уже новая отметка
 let p=pending[type];
 if(!p||time||now()-Date.parse(p.eventTime)>6e5)p={requestId:uid(),type,userId:user.id,userName:user.name,eventTime:new Date(time||now()).toISOString(),isBackdated:!!time};
 pending[type]=p;
 try{
  const local=type==='feeding'&&feedConflict(events,Date.parse(p.eventTime),wall); // знаем и без сервера: спросим сразу
  let r=local?{code:'confirmation_required',...local}:apply(await api('create',p));
  if(r.code==='confirmation_required'){
   const w=`${hm(r.last.eventTime)}, ${r.last.userName}`;
   const ok=r.reason==='early'?await ask('Ещё рано',`Утром Чара ела (${w}). Вечерняя еда с ${clock(SLOTS.pm.from)}.`,'Всё равно отметить')
    :await ask('Чара уже поела',`Отметка есть: ${w}. Второй раз кормить не нужно.`,'Это второе кормление');
   if(!ok){delete pending[type];sync0();return}
   r=apply(await api('create',Object.assign(p,{confirmed:true})));
  }
  if(r.success){delete pending[type];window.react?.(type);toast(r.events.find(e=>e.requestId===p.requestId))}
 }finally{busy=false;document.body.classList.remove('busy')}
}
const sync0=()=>setTimeout(sync,0);
async function cancel(id){seq++;apply(await api('cancel',{id,userId:user.id}))}

function headline(s){
 const slot=SLOTS[s.slot],part=s.slot==='am'?'Утренняя еда':'Вечерняя еда';
 if(!loaded&&!events.length)return['Чара',noNet?'Нет связи':'Загружаю отметки'];
 if(s.phase==='due')return['Надо покормить Чару!',`${part} до ${clock(slot.to)}`];
 if(s.phase==='late')return['Чару покормили?',`Отметки нет, время было до ${clock(slot.to)}`];
 if(s.night)return['Чара спит',`Завтрак с ${clock(SLOTS.am.from)}`];
 if(s.needWalk)return['Чара хочет гулять','Последняя прогулка '+agoText(s.walk)];
 if(s.phase==='wait')return['Кормить рано',`Утренняя еда с ${clock(slot.from)}`];
 return['Чара сыта',s.phase==='fed'?`Вечерняя еда с ${clock(slot.from)}`:'На сегодня еды хватит'];
}
function render(){
 const s=status(events,now(),wall),[h,sub]=headline(s),ds=document.body.dataset;
 $('#title').textContent=h;$('#sub').textContent=sub;
 ds.phase=loaded||events.length?s.phase:'wait';ds.night=s.night?'1':'';
 ds.walk=s.needWalk?'1':'';
 const hr=s.min/60;ds.time=hr>=17?'evening':hr<11?'morning':'day';ds.place=hr>=21||hr<7?'home':'yard';
 ds.season=['winter','winter','spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter'][+wall(now()).day.slice(5,7)-1];
 history();window.showPose?.();window.drawRows?.();
}
function history(){
 let day='';const list=newest(events);
 $('#all').replaceChildren(...list.flatMap(e=>{
  const out=[],li=el('li',null,e.status+' '+e.type),i=el('div'),pic=el('i',null,'art');pic.innerHTML={feeding:ART.bowl(true),walking:ART.leash(30),playing:ART.ball(26)}[e.type];
  i.append(el('b',NOUN[e.type]),el('small',e.userName+(e.isBackdated?', отмечено позже':'')+(e.status==='cancelled'?', отменено':'')));
  li.append(pic,i,el('time',hm(e.eventTime)));
  if(dayName(e.eventTime)!==day){day=dayName(e.eventTime);out.push(el('li',day,'day'))}
  if(e.status==='active'&&e.userId===user?.id){const b=el('button','Отменить','link');b.onclick=async()=>{if(await ask('Отменить отметку?',`${NOUN[e.type]} в ${hm(e.eventTime)}. В истории она останется зачёркнутой.`,'Отменить отметку','Оставить'))cancel(e.id)};li.append(b)}
  return[...out,li];
 }));
 if(!list.length)$('#all').append(el('li','Здесь появятся отметки о еде, прогулках и играх.','none'));
}

// имя
const idFor=n=>'u'+[...n.toLowerCase()].reduce((h,c)=>Math.imul(h^c.codePointAt(0),16777619)>>>0,2166136261).toString(36).padStart(8,'0');
function hello(){
 const d=$('#hello');let pick=user?.name||'';
 const draw=()=>$('#names').replaceChildren(...names.filter(Boolean).map(n=>{const b=el('button',n,'chip');b.type='button';b.setAttribute('aria-pressed',n===pick);b.onclick=()=>{pick=n;$('#name').value='';draw()};return b}));
 draw();$('#name').value=names.includes(pick)?'':pick;$('#name').oninput=()=>{pick='';draw()};
 // имён ещё нет: сначала спрашиваем только слово
 const first=FAMILY&&!names.length;d.querySelector('h2').textContent=first?'Семейное слово':'Кто вы?';$('#names').hidden=$('#name').hidden=first;$('#save').textContent=first?'Дальше':'Готово';
 $('#code').hidden=!FAMILY;$('#code').value=store('code')||'';$('#helloErr').textContent='';
 $('#save').onclick=async()=>{
  const n=($('#name').value.trim()||pick).slice(0,30);
  if(!n&&!first){$('#helloErr').textContent='Выберите имя или впишите своё';return}
  if(FAMILY){
   const old=store('code')||'';store('code',$('#code').value.trim());$('#save').disabled=true;$('#save').textContent='Проверяю';
   seq++;const r=await api('state');$('#save').disabled=false;$('#save').textContent=first?'Дальше':'Готово';
   if(!r.success){store('code',old);$('#helloErr').textContent=ERR[r.code]?.replace(' Отметка не записана, нажмите ещё раз.',' Попробуйте ещё раз.').replace(' Проверьте его в настройках.','')||'Не получилось';return}
   if(first){homeData(r);if(!names.length)names=[''];hello();$('#code').hidden=true;return}
   user={id:idFor(n),name:n};apply(r);
  }else user={id:idFor(n),name:n};
  store('user',JSON.stringify(user));pending={};d.close();$('#me').textContent=user.name;render();
 };
 if(!d.open)d.showModal();
}
$('#hello').oncancel=e=>{if(!user)e.preventDefault()};
$('#who').onclick=()=>user?.id.startsWith('tg')?say('Имя меняется в боте: напишите ему /name и новое имя'):hello();

// отметка задним числом
const W={type:'feeding',min:0};
function openWhen(type='feeding'){W.type=type;W.min=30;drawWhen();$('#when').showModal()}
function whenMs(){return now()-W.min*6e4}
function drawWhen(){
 document.querySelectorAll('[data-type]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.type===W.type));
 document.querySelectorAll('[data-ago]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.ago===W.min));
 const m=wall(whenMs()).min;$('#exact').value=clock(m).padStart(5,'0');
 $('#whenOk').textContent='Отметить: '+dayName(whenMs()).toLowerCase()+' в '+clock(m);
}
document.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>{W.type=b.dataset.type;drawWhen()});
document.querySelectorAll('[data-ago]').forEach(b=>b.onclick=()=>{W.min=+b.dataset.ago;drawWhen()});
$('#exact').onchange=e=>{const[h,m]=e.target.value.split(':').map(Number);if(isNaN(m))return;W.min=(wall(now()).min-h*60-m+1440)%1440;drawWhen()};
$('#whenOk').onclick=()=>{const t=whenMs();$('#when').close();mark(W.type,t)};

// экраны
function go(id){
 document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!==id);$('#back').hidden=id==='home';
 window.Telegram?.WebApp?.BackButton?.[id==='home'?'hide':'show']();scrollTo(0,0);if(id==='settings')window.prepSettings?.();
}
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));$('#back').onclick=()=>go('home');
for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{const r=d.getBoundingClientRect();if(e.target===d&&(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)&&!(d.id==='hello'&&!user))d.close()});

let toastT;
function show(text,act){const t=$('#toast');t.firstChild.textContent=text;t.lastChild.hidden=!act;t.lastChild.onclick=()=>{t.hidden=true;act()};t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,8000)}
const say=m=>show(m);
function toast(e){if(e)show(`${NOUN[e.type]} в ${hm(e.eventTime)}: отмечено`,()=>cancel(e.id))}

$('#hours').textContent=Object.values(SLOTS).map(s=>clock(s.from)+'-'+clock(s.to)).join(', ');
if(FAMILY){events=JSON.parse(store('cache')||'[]')}
if(user){if(!TGDATA)user.id=idFor(user.name);$('#me').textContent=user.name}
else if(TGDATA&&FAMILY)api('state').then(r=>{if(r.me)apply(r);else hello()}); // из бота входим без слова
else hello();
render();sync();
setInterval(()=>{if(!document.hidden)sync()},CONFIG.syncMs);
setInterval(()=>{if(!document.hidden&&!busy)render()},30000); // часы идут и без сети
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();sync()}});
