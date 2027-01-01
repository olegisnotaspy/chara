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
 if(!r.events)return{title:r.code==='permission_denied'?'Нет доступа':'Нет связи',pose:'ok',s:null};
 const s=status(r.events,Date.now(),wall),to=clock(SLOTS[s.slot].to),last=s.pm||s.am;
 if(s.phase==='due')return{s,title:'Покормить до '+to,pose:'wait'};
 if(s.phase==='late')return{s,title:'Чару покормили?',pose:'sad'};
 if(s.night)return{s,title:'Чара спит',pose:'sleep'};
 if(s.needWalk)return{s,title:'Чара хочет гулять',pose:'walk'};
 if(s.phase==='wait')return{s,title:'Завтрак с '+clock(SLOTS.am.from),pose:'ok'};
 return{s,title:last?'Чара поела в '+hm(last.eventTime):'Чара сыта',pose:'ok'};
}
// картинки нарисованы из самого приложения; один раз скачали и храним на телефоне
async function picture(n){
 const f=file('v5-'+n);
 try{if(fm.fileExists(f))return fm.readImage(f);const i=await new Request(SITE+'assets/v/'+n).loadImage();if(!i||!i.size.width)return null;fm.writeImage(f,i);return i}catch(e){return null}
}
const run=act=>{const u=URLScheme.forRunningScript();return u+(u.includes('?')?'&':'?')+'act='+act};
// размеры виджетов по высоте экрана iPhone: малый, ширина среднего, высота большого
const SIZES={956:[170,364,382],932:[170,364,382],926:[170,364,382],896:[169,360,379],852:[158,338,354],844:[158,338,354],812:[155,329,345],780:[155,329,345],736:[159,348,357],667:[148,321,324],568:[141,292,311]};
const PINE={winter:'#1f4e87',spring:'#9c3a68',summer:'#0d6476',autumn:'#8a4519'};
// фон [масштаб, x, y сцены в левом верхнем углу], Чара [масштаб, где стоят лапы x, y]
const VIEW={
 small:{yard:[.6,18,262],room:[.5,0,262],dog:[.37,108,113],bed:[.43,79,119]},
 medium:{yard:[.868,0,302],room:[.868,0,344],dog:[.45,62,150],bed:[.56,64,152]},
 large:{yard:[.868,0,322],room:[.868,0,330],dog:[.475,205,155],bed:[.6,178,164]}
};

async function build(r,fam){
 const w=new ListWidget(),v=words(r),s=v.s,white=Color.white(),ink=new Color('#17302d'),gray=new Color('#5b706c'),orange=new Color('#ffb43d');
 const B=n=>Font.boldRoundedSystemFont(n),M=n=>Font.mediumRoundedSystemFont(n);
 const need=!!s&&(s.phase==='due'||s.phase==='late'),fed=!!s&&(s.phase==='fed'||s.phase==='done');
 const put=(to,text,font,color)=>{const x=to.addText(text);x.font=font;if(color)x.textColor=color;x.lineLimit=1;x.minimumScaleFactor=.65;return x};
 w.url=run('menu');
 // обновиться к ближайшей смене часов, но не реже чем раз в 15 минут (точный момент выбирает iOS)
 let wait=15;if(s)for(const x of[420,480,595,660,1020,1050,1255,1260,1320,1380]){const d=x-s.min;if(d>0&&d<wait)wait=d}
 w.refreshAfterDate=new Date(Date.now()+wait*6e4);
 // завтрак и ужин: время отметки, а если её нет, то когда кормить
 const meal=k=>{const e=s&&s[k],t=SLOTS[k];return e?{ok:true,big:hm(e.eventTime),who:e.userName}:!s?{big:'...',who:v.title}:s.min<t.from?{big:'с '+clock(t.from),who:'Ещё рано'}:{big:'до '+clock(t.to),who:s.min>=t.to?'Отметки нет':'Ещё не ела'}};

 // ---- экран блокировки ----
 if(fam==='accessoryInline'){w.addText(v.title);return w}
 if(fam==='accessoryCircular'){
  w.addAccessoryWidgetBackground=true;const row=f=>{const q=w.addStack();q.addSpacer();f(q);q.addSpacer()},last=s&&(s.pm||s.am);w.addSpacer();
  row(q=>{const i=q.addImage(SFSymbol.named(need?'fork.knife':'pawprint.fill').image);i.imageSize=new Size(22,22);i.tintColor=white});w.addSpacer(2);
  row(q=>put(q,need?'до '+clock(SLOTS[s.slot].to):fed&&last?hm(last.eventTime):s?meal(s.slot).big:'...',B(12),white));w.addSpacer();return w;
 }
 if(fam==='accessoryRectangular'){
  const line=(a,b,bold)=>{const q=w.addStack();put(q,a,bold?B(15):M(15),white);q.addSpacer();put(q,b,B(15),white)},x=meal('am'),y=meal('pm');
  w.addSpacer();if(need||!s)put(w,v.title,B(16),white);
  if(s){if(!(need&&s.slot==='am'))line('Завтрак',(x.ok?'✓ ':'')+x.big);if(!(need&&s.slot==='pm'))line('Ужин',(y.ok?'✓ ':'')+y.big);line('Гуляли',s.walk?(wall(s.walk).day===wall(Date.now()).day?clock(wall(s.walk).min):'не сегодня'):'нет')}
  w.addSpacer();return w;
 }

 // ---- экран «Домой» ----
 if(!VIEW[fam])fam='large';
 const now=wall(Date.now()),d=Device.screenSize(),z=SIZES[Math.round(Math.max(d.width,d.height))]||SIZES[852];
 const W=fam==='small'?z[0]:z[1],H=fam==='large'?z[2]:z[0],k=Math.min(W/(fam==='small'?158:338),H/(fam==='large'?354:158)),p=n=>n*k;
 const room=now.min>=1260||now.min<420,time=s&&s.night?'night':room?'home':now.min>=1020?'evening':'day';
 const season=['winter','winter','spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter'][+now.day.slice(5,7)-1],pine=new Color(PINE[season]);
 const pose=time==='night'?(v.pose==='sad'?'sadbed':'sleepbed'):v.pose==='sad'?(room?'sadbed':'sadsit'):room&&v.pose!=='wait'?'ok':v.pose;
 w.backgroundColor=new Color(room?'#2f4a5c':'#9ed8f8');
 const pic=async n=>SITE?await picture(n):null,bg=await pic('bg-'+season+'-'+time+'.jpg'),dog=await pic('c-'+time+'-'+pose+'.png');
 if(bg){
  const c=new DrawContext(),L=VIEW[fam],[q,x,y]=room?L.room:L.yard,[g,fx,fy]=room?L.bed:L.dog,e=Math.max(W/(fam==='small'?158:338),H/(fam==='large'?354:158));
  c.size=new Size(W,H);c.respectScreenScale=true;c.opaque=true;
  c.drawImageInRect(bg,new Rect(-x*q*e,(80-y)*q*e,390*q*e,700*q*e)); // картинка начинается с 80-й точки сцены
  if(fam==='large'&&!room){const a=await pic('plate-'+time+'.png');if(a)c.drawImageInRect(a,new Rect((79-x)*q*e,(392-y)*q*e,77*q*e,19*q*e))} // табличка видна целиком только здесь
  // лапы Чары: (205, 400) на её картинке, низ лежанки: (195, 377)
  if(dog)c.drawImageInRect(dog,new Rect((fx-(room?195:205)*g)*k,(fy-(room?377:400)*g)*k,390*g*k,450*g*k));
  w.backgroundImage=c.getImage();
 }
 const box=(to,a,b,radius,color,url)=>{const q=to.addStack();q.size=new Size(p(a),p(b));q.cornerRadius=p(radius);if(color)q.backgroundColor=color;if(url)q.url=run(url);q.centerAlignContent();return q};
 const button=(to,a,b,radius,size)=>{ // главная кнопка, как в приложении
  const q=box(to,a,b,radius,need?orange:new Color('#ffffff',.18),fed?'menu':'feeding');q.addSpacer();
  put(q,!s?'Обновить':fed?'✓ Чара поела':need?'Покормить':'Ещё рано',B(p(size)),need?ink:white);q.addSpacer();if(!need&&!fed)q.url=run('menu');
 };
 const card=(to,a,b,o)=>{ // синяя карточка: завтрак, ужин и кнопка
  const c=box(to,a,b,o.r,pine);c.layoutVertically();c.setPadding(p(o.pad),p(o.pad),p(o.pad),p(o.pad));
  const m=c.addStack(),cw=(a-o.pad*2)/2;
  for(const[key,name]of[['am','Завтрак'],['pm','Ужин']]){const x=meal(key),q=m.addStack();q.layoutVertically();q.size=new Size(p(cw),p(o.mh));q.setPadding(0,p(7),0,p(3));
   put(q,name+(x.ok?' ✓':''),M(p(o.f1)),new Color('#ffffff',.8));put(q,x.big,B(p(o.f2)),white);if(o.f3)put(q,x.who,M(p(o.f3)),white);q.addSpacer()}
  c.addSpacer();button(c,a-o.pad*2,o.bh,o.r-o.pad,o.fb);
 };
 const last=t=>s&&r.events.filter(e=>e.type===t&&e.status==='active'&&wall(Date.parse(e.eventTime)).day===now.day).sort((a,b)=>Date.parse(b.eventTime)-Date.parse(a.eventTime))[0];
 const tile=async(to,type,name,icon,a,b,o)=>{
  const e=last(type),hot=type==='walking'&&s&&s.needWalk,q=box(to,a,b,o.r,hot?orange:new Color(room?'#fff3e2':'#ffffff'),s?type:'menu');q.setPadding(0,p(o.pad),0,p(4));
  const i=await pic('i-'+icon+'.png');if(i){q.addImage(i).imageSize=new Size(p(o.i),p(o.i));q.addSpacer(p(o.gap))}
  const c=q.addStack();c.layoutVertically();put(c,name,B(p(o.f1)),ink);put(c,e?'в '+hm(e.eventTime)+(o.who?', '+e.userName:''):s?'Пока нет':'...',M(p(o.f2)),hot?ink:gray);q.addSpacer();
 };
 const lost=to=>{if(!r.old&&s)return;const q=to.addStack();q.backgroundColor=new Color('#17302d',.85);q.cornerRadius=p(9);q.setPadding(p(3),p(8),p(3),p(8));put(q,r.code==='permission_denied'?'Нет доступа':'Нет связи',M(p(11)),white)};

 if(fam==='small'){ // одно нажатие на весь виджет: пора кормить, значит отмечает еду
  w.setPadding(p(8),p(8),p(8),p(8));if(need)w.url=run('feeding');lost(w);w.addSpacer();
  const x=s&&meal(s.pm?'pm':s.phase==='fed'?'am':s.slot),q=box(w,142,38,15,need?orange:pine);q.addSpacer();
  put(q,need?'Покормить':!s?'Обновить':x.ok?(s.pm?'Ужин ':'Завтрак ')+'✓ '+x.big:'Завтрак '+x.big,B(p(need?17:15)),need?ink:white);q.addSpacer();return w;
 }
 if(fam==='medium'){
  w.setPadding(p(10),p(10),p(10),p(10));const a=w.addStack(),l=a.addStack();l.layoutVertically();l.size=new Size(p(116),p(138));lost(l);l.addSpacer();a.addSpacer();
  const c=a.addStack();c.layoutVertically();card(c,200,88,{r:20,pad:6,mh:38,f1:11.5,f2:18,bh:34,fb:15.5});c.addSpacer(p(6));
  const q=c.addStack(),o={r:15,pad:7,i:23,gap:5,f1:12,f2:11};await tile(q,'walking','Погулять','leash',97,44,o);q.addSpacer(p(6));await tile(q,'playing','Поиграть','ball',97,44,o);return w;
 }
 const side=(W-p(314))/2;w.setPadding(p(12),side,p(12),side);lost(w);w.addSpacer();
 card(w,314,126,{r:25,pad:8,mh:60,f1:13,f2:23,f3:12.5,bh:44,fb:18});w.addSpacer(p(8));
 const q=w.addStack(),o={r:20,pad:10,i:32,gap:8,f1:15,f2:12,who:true};await tile(q,'walking','Погулять','leash',153,56,o);q.addSpacer(p(8));await tile(q,'playing','Поиграть','ball',153,56,o);return w;
}

// За час до конца завтрака и ужина телефон сам показывает уведомление, если отметки нет.
// Планируем заранее на сегодня и завтра. Появилась отметка: снимаем и ожидающее, и уже показанное.
async function remind(r){
 if(!r.events||r.old)return false;
 try{
  const t0=Date.now(),{min}=dayMin(t0,wall),s=feedDay(r.events,t0,wall),off=fm.fileExists(file('bez-napominaniy'));
  const start=t0-t0%6e4-min*6e4,keep=[],drop=[];
  for(const i of[0,1])for(const[k,name]of[['am','Завтрак'],['pm','Ужин']]){
   const id='chara-'+wall(t0-144e5+i*864e5).day+'-'+k,at=start+(i*1440+SLOTS[k].to-60)*6e4;
   if(off||!i&&s[k]){drop.push(id);continue}
   if(at<=t0)continue;
   const n=new Notification();n.identifier=id;n.threadIdentifier='chara';n.title='Пора кормить Чару!';n.body=name+' до '+clock(SLOTS[k].to)+', отметки пока нет';n.sound='default';
   n.openURL=run('menu');n.addAction('Покормили',run('feeding'),false);n.setTriggerDate(new Date(at));await n.schedule();keep.push(id);
  }
  const extra=(await Notification.allPending()).map(n=>n.identifier).filter(x=>x.startsWith('chara-')&&!keep.includes(x));
  if(extra.length)await Notification.removePending(extra);
  if(drop.length)await Notification.removeDelivered(drop);
  return true;
 }catch(e){return false} // уведомления не разрешили: виджет работает как обычно
}

const leave=()=>{try{App.close()}catch(e){}}; // назад на экран

async function main(){
 if(config.runsInWidget){const r=await load();await remind(r);Script.setWidget(await build(r,config.widgetFamily));return}
 const again=async()=>{const r=await load();await remind(r);Script.setWidget(await build(r,'medium'))};
 if(!API||!NAME){await info('Не хватает настроек','Скопируйте код в приложении: Настройки, Виджет на iPhone');return}
 const KINDS=['feeding','walking','playing'];let act=(args.queryParameters||{}).act;
 if(!KINDS.includes(act)){
  // нажали на саму Чару или на экран блокировки: отметить, отменить или открыть приложение
  const r=await load(),m=mine(r),a=new Alert(),todo=[],quiet=file('bez-napominaniy'),off=fm.fileExists(quiet);await remind(r); // первый запуск: здесь iPhone спросит разрешение
  a.title=words(r).title;
  const add=(t,f,red)=>{red?a.addDestructiveAction(t):a.addAction(t);todo.push(f)};
  if(r.events){add('Отметить еду',()=>mark('feeding'));add('Отметить прогулку',()=>mark('walking'));add('Отметить игру',()=>mark('playing'))}
  if(m)add('Отменить '+NAMES[m.type]+' в '+hm(m.eventTime),()=>undo(m),true);
  if(r.events)add(off?'Включить напоминания':'Выключить напоминания',async()=>{off?fm.remove(quiet):fm.writeString(quiet,'1');const ok=await remind(r);await info(!off?'Напоминания выключены':ok?'Напоминания включены':'Не включились',off?(ok?'Если не приходят, разрешите':'Разрешите')+': Настройки iPhone, Scriptable, Уведомления':'')});
  if(SITE)add('Открыть приложение',()=>{Safari.open(SITE)});
  a.addCancelAction('Закрыть');const pick=await a.presentSheet(),ok=pick>=0&&todo[pick]&&await todo[pick]();
  await again();if(ok)leave();return;
 }
 // отметили и сразу назад на экран, без лишних окон
 const ok=await mark(act);
 await again();
 if(ok)leave();
}
// Раз в 3 часа сверяем свой код с сайтом. Появился новый: записываем его вместо старого, имя и настройки остаются.
// Файл битый, не тот или нет связи: ничего не трогаем.
async function renew(){
 try{
  if(!/^https:/.test(SITE))return;
  const f=file('proverka'),t=Date.now();if(fm.fileExists(f)&&t-fm.readString(f)<108e5)return;
  const q=new Request(SITE+'chara-widget.js?t='+t);q.timeoutInterval=15;const raw=await q.loadString();
  const mine={API,CODE,NAME,SITE},keys=Object.keys(mine);
  if(raw.length<5000||!/Script\.complete\(\)\}\s*$/.test(raw)||keys.some(k=>!raw.includes('const '+k+"='';")))return;
  const code=keys.reduce((s,k)=>s.replace('const '+k+"='';",()=>'const '+k+'='+JSON.stringify(mine[k])+';'),raw);
  try{new(Object.getPrototypeOf(async()=>{}).constructor)(code)}catch(e){if(e instanceof SyntaxError)return}
  const path=module.filename,d=path.includes('Mobile Documents')?FileManager.iCloud():FileManager.local(),now=d.readString(path);
  const top=(now.match(/^(?:\/\/ (?:Variables used by Scriptable|These must be at|icon-color).*\n)+/)||[''])[0]; // значок скрипта
  if(now.slice(top.length).trim()!==code.trim())d.writeString(path,top+code);
  fm.writeString(f,String(t));
 }catch(e){}
}

try{await main()}finally{await renew();Script.complete()}
