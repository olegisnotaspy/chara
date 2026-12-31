// Виджет Чары для Scriptable. Проще всего взять этот код в приложении: Настройки > Виджет на iPhone > Скопировать.
const API='';
const CODE='';
const NAME='';
const SITE='';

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

let TZ;
const wall=ms=>{const p={};new Intl.DateTimeFormat('en-GB',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms)).forEach(x=>p[x.type]=x.value);return{day:p.year+'-'+p.month+'-'+p.day,min:p.hour*60+ +p.minute}};
const hm=iso=>clock(wall(Date.parse(iso)).min);
const idFor=n=>'u'+[...n.toLowerCase()].reduce((h,c)=>Math.imul(h^c.codePointAt(0),16777619)>>>0,2166136261).toString(36).padStart(8,'0');
const fm=FileManager.local(),file=n=>fm.joinPath(fm.documentsDirectory(),'chara-'+n);
async function call(action,payload){
 try{const q=new Request(API);q.method='POST';q.timeoutInterval=15;q.body=JSON.stringify({action,payload:payload||{},code:CODE,tz:Intl.DateTimeFormat().resolvedOptions().timeZone});const r=await q.loadJSON();if(r.tz)TZ=r.tz;return r}catch(e){return{success:false,code:'network'}}
}
// без связи показываем последнее, что знали
async function load(){
 let r=await call('state');const f=file('state.json');
 if(r.success){r.at=Date.now();fm.writeString(f,JSON.stringify(r))}
 else if(r.code!=='permission_denied'&&fm.fileExists(f)){r=JSON.parse(fm.readString(f));r.old=true}
 TZ=r.tz;return r;
}
async function info(t,m){const a=new Alert();a.title=t;if(m)a.message=m;a.addCancelAction('Готово');await a.presentAlert()}
async function mark(type){
 const p={type,userId:idFor(NAME),userName:NAME,eventTime:new Date().toISOString(),requestId:(Date.now().toString(36)+Math.random().toString(36).slice(2)+'000000').slice(0,20)};
 let r=await call('create',p);
 if(r.code==='network')r=await call('create',p); // тот же requestId: дубля не будет
 if(r.code==='confirmation_required'){
  const a=new Alert();a.title=r.reason==='early'?'Ещё рано':'Чара уже поела';a.message='Отметка: '+hm(r.last.eventTime)+', '+r.last.userName;
  const own=r.last.id&&r.last.userId===idFor(NAME);
  a.addDestructiveAction('Покормили ещё раз');if(own)a.addAction('Отменить отметку '+hm(r.last.eventTime));a.addCancelAction('Закрыть');
  const pick=await a.presentAlert();if(own&&pick===1)return undo(r.last);if(pick!==0)return;
  r=await call('create',Object.assign(p,{confirmed:true}));
 }
 if(r.success){r.at=Date.now();fm.writeString(file('state.json'),JSON.stringify(r));return true}
 else await info('Не записано',r.code==='permission_denied'?'Семейное слово не подошло':'Нет связи, попробуйте ещё раз');
}
// последняя своя отметка за сегодня: её можно отменить, если нажали случайно
const NAMES={feeding:'еду',walking:'прогулку',playing:'игру'};
function mine(r){return(r.events||[]).filter(e=>e.status==='active'&&e.userId===idFor(NAME)&&Date.now()-Date.parse(e.eventTime)<432e5).reverse().sort((a,b)=>Date.parse(b.createdAt||b.eventTime)-Date.parse(a.createdAt||a.eventTime))[0]}
async function undo(e){
 const r=await call('cancel',{id:e.id,userId:idFor(NAME)});
 if(!r.success){await info('Не отменилось','Нет связи, попробуйте ещё раз');return false}
 r.at=Date.now();fm.writeString(file('state.json'),JSON.stringify(r));return true;
}
function words(r){
 if(!r.events)return{title:r.code==='permission_denied'?'Нет доступа':'Нет связи',sub:'Нажмите, чтобы обновить',tint:'calm',pose:'wait',s:null};
 const s=status(r.events,Date.now(),wall),slot=SLOTS[s.slot],last=s.pm||s.am,who=last?'Ела в '+hm(last.eventTime):'';
 if(s.phase==='due')return{s,title:'Надо покормить Чару!',line:'Покормить Чару до '+clock(slot.to),sub:slot.name+', до '+clock(slot.to),tint:'due',pose:'wait'};
 if(s.phase==='late')return{s,title:'Чару покормили?',line:'Чару покормили?',sub:'Отметки нет, было до '+clock(slot.to),tint:'late',pose:'sadsit'};
 if(s.night)return{s,title:'Чара спит',line:'Чара спит',sub:'Завтрак с '+clock(SLOTS.am.from),tint:'night',pose:'sleepbed'};
 if(s.needWalk)return{s,title:'Чара хочет гулять',line:'Чара хочет гулять',sub:'Гуляла в '+clock(wall(s.walk).min),tint:'calm',pose:'walk'};
 if(s.phase==='wait')return{s,title:'Кормить рано',line:'Чара ест с '+clock(slot.from),sub:'Еда с '+clock(slot.from),tint:'calm',pose:'wait'};
 return{s,title:'Чара сыта',line:'Чара сыта',sub:s.phase==='fed'?who+', дальше с '+clock(slot.from):who,tint:'calm',pose:'ok'};
}
async function picture(n){
 const f=file(n);try{if(fm.fileExists(f))return fm.readImage(f);const i=await new Request(SITE+'assets/w/'+n).loadImage();fm.writeImage(f,i);return i}catch(e){return null}
}
const run=act=>{const u=URLScheme.forRunningScript();return u+(u.includes('?')?'&':'?')+'act='+act};
function put(to,s,font,color,lines){const x=to.addText(s);x.font=font;if(color)x.textColor=color;x.minimumScaleFactor=.6;x.lineLimit=lines||1;return x}

async function build(r,fam){
 const w=new ListWidget(),v=words(r),s=v.s,B=n=>Font.boldSystemFont(n),M=n=>Font.mediumSystemFont(n);
 w.url=run('menu');
 // обновиться к ближайшей смене часов, но не реже чем раз в 15 минут (точный момент выбирает iOS)
 let wait=15;if(s)for(const x of[480,660,1050,1320]){const d=x-s.min;if(d>0&&d<wait)wait=d}
 w.refreshAfterDate=new Date(Date.now()+wait*6e4);
 if(fam==='accessoryInline'){w.addText(v.line||v.title);return w}
 if(fam==='accessoryCircular'){
  w.addAccessoryWidgetBackground=true;const c=w.addStack();c.layoutVertically();c.centerAlignContent();
  const need=s&&(s.phase==='due'||s.phase==='late'),row=(f)=>{const q=c.addStack();q.addSpacer();f(q);q.addSpacer()};
  row(q=>{const i=q.addImage(SFSymbol.named(need?'exclamationmark':'pawprint.fill').image);i.imageSize=new Size(20,20);i.tintColor=Color.white()});
  row(q=>put(q,need?'Еда':s&&(s.pm||s.am)?hm((s.pm||s.am).eventTime):'Чара',B(12),Color.white()));return w;
 }
 if(fam==='accessoryRectangular'){
  const ate=s&&(s.pm||s.am),need=s&&(s.phase==='due'||s.phase==='late');
  put(w,need?'Покормить!':v.title,B(18));put(w,r.old?'Нет связи':need?'до '+clock(SLOTS[s.slot].to):ate&&!s.night&&!s.needWalk?'✓ '+hm(ate.eventTime)+' '+ate.userName:v.sub,M(14));
  return w;
 }
 // ---- экран «Домой»: двор или комната из приложения, Чара и кнопки. Слов почти нет ----
 const now=wall(Date.now()),mon=+now.day.slice(5,7)-1,place=now.min>=1260||now.min<420?'home':now.min>=1020?'evening':'day';
 const season=['winter','winter','spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter'][mon];
 // размер виджета, кусок сцены [x,y,ширина], лапы Чары [x,y] и её рост в точках виджета
 const L={small:[158,158,[62,335,240],[79,112],98],medium:[338,158,[0,352,390],[112,149],138],large:[338,354,[0,205,390],[169,231],202]}[fam]||[338,158,[0,352,390],[112,149],138];
 const[W,H,cut,foot,tall]=L;w.backgroundColor=new Color(place==='home'?'#2f4a5c':'#9ed8f8');
 const pic=async n=>SITE?await picture(n):null,bg=await pic('bg-'+season+'-'+place+'.jpg'),dog=await pic('w-'+v.pose+'.png');
 if(bg){const d=new DrawContext(),k=W/cut[2];d.size=new Size(W,H);d.respectScreenScale=true;d.opaque=true;
  d.drawImageInRect(bg,new Rect(-cut[0]*k,(150-cut[1])*k,390*k,500*k)); // картинка фона начинается со 150-й точки сцены
  if(dog){const z=dog.size,q=Math.min(tall/z.height,(fam==='small'?140:190)/z.width),a=z.width*q,b=z.height*q;d.drawImageInRect(dog,new Rect(foot[0]-a/2,foot[1]-b,a,b))}
  w.backgroundImage=d.getImage()}
 // зелёная кнопка: уже сделано. Оранжевая: пора. Белая: можно отметить
 const fed=s&&(s.phase==='fed'||s.phase==='done'),need=s&&(s.phase==='due'||s.phase==='late');
 const last=t=>s&&r.events.filter(e=>e.type===t&&e.status==='active'&&wall(Date.parse(e.eventTime)).day===now.day).sort((a,b)=>Date.parse(b.eventTime)-Date.parse(a.eventTime))[0];
 const who=fam==='small'?'':' ',done=(e,n=true)=>'✓ '+hm(e.eventTime)+(who&&n?who+e.userName:'');
 const G=['#2f8f4e','#ffffff'],Y=['#ffb43d','#2b1a14'],N=['#ffffff','#2b1a14'],walk=last('walking'),play=last('playing');
 const food=fed?[G,'i-bowl.png',done(s.pm||s.am)]:need?[Y,'i-empty.png','Покормить']:[N,'i-empty.png',s?'с '+clock(SLOTS[s.slot].from):'Еда'];
 const btn=async(to,[c,icon,text],act,sw,sh,ih,fs,row)=>{const b=to.addStack();b.size=new Size(sw,sh);b.cornerRadius=16;b.backgroundColor=new Color(c[0]);if(act)b.url=run(act);b.centerAlignContent();if(!row)b.layoutVertically();
  const img=await pic(icon),line=()=>{if(row)return b;const q=b.addStack();q.addSpacer();return q},end=q=>{if(!row)q.addSpacer()};
  if(row)b.addSpacer();else b.addSpacer();
  if(img){const q=line(),z=img.size;q.addImage(img).imageSize=new Size(z.width/z.height*ih,ih);end(q);b.addSpacer(row?7:3)}
  if(text){const q=line();put(q,text,B(fs),new Color(c[1]));end(q)}b.addSpacer()};
 const wb=s&&s.needWalk?[Y,'i-leash.png','Гулять']:[walk?G:N,'i-leash.png',walk?done(walk,fam==='large'):'Гулять'],pb=[play?G:N,'i-ball.png',play?done(play,fam==='large'):'Играть'];
 const lost=to=>{if(r.old||!s)put(to,r.code==='permission_denied'?'Нет доступа':'Нет связи',B(12),new Color(place==='day'?'#2b1a14':'#ffffff'))};
 if(fam==='small'){w.setPadding(8,8,8,8);lost(w);w.addSpacer();await btn(w,food,'',142,38,24,16,true);return w}
 if(fam==='large'){w.setPadding(12,12,12,12);lost(w);w.addSpacer();await btn(w,food,'feeding',314,54,34,21,true);w.addSpacer(8);
  const q=w.addStack();await btn(q,wb,'walking',153,48,24,walk?14:17,true);q.addSpacer(8);await btn(q,pb,'playing',153,48,24,play?14:17,true);return w}
 w.setPadding(10,10,10,10);const line=w.addStack();line.addSpacer();const col=line.addStack();col.layoutVertically();
 await btn(col,food,'feeding',136,70,32,17);col.addSpacer(6);const q=col.addStack();await btn(q,wb,'walking',65,62,25,13);q.addSpacer(6);await btn(q,pb,'playing',65,62,25,13);lost(col);
 return w;
}

async function main(){
 if(config.runsInWidget){Script.setWidget(await build(await load(),config.widgetFamily));return}
 if(!API||!NAME){await info('Не хватает настроек','Скопируйте код в приложении: Настройки, Виджет на iPhone');return}
 let act=(args.queryParameters||{}).act;
 if(!['feeding','walking','playing'].includes(act)){
  // нажали на саму Чару, на малый виджет или на экран блокировки: три действия и отмена
  const r=await load(),v=words(r),a=new Alert(),m=mine(r);a.title=v.title;a.message=v.sub;
  ['Покормить','Погуляли','Поиграли'].forEach(x=>a.addAction(x));if(m)a.addDestructiveAction('Отменить '+NAMES[m.type]+' в '+hm(m.eventTime));a.addCancelAction('Закрыть');
  const pick=await a.presentSheet();
  if(pick===3&&m){const ok=await undo(m);Script.setWidget(await build(await load(),'medium'));if(ok)App.close();return}
  act=['feeding','walking','playing'][pick];
 }
 // отметили и сразу назад на экран, без лишних окон
 const ok=act&&await mark(act);
 Script.setWidget(await build(await load(),'medium'));
 if(ok)App.close();
}
await main();
Script.complete();
