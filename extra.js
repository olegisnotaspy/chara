// ---- Чара: позы, силы и реакции ----
// объёмная Чара (dog3d.js). Если телефон её не тянет, остаются рисунки
let pet3d=null;
const poseUrl=n=>window.POSE_DATA?.[n]||`assets/pose-${n.replace(/[a-z]+$/,k=>LIKE[k]||k)}.webp?v=53168930`;
// дома она на пуфике или перед ним и меньше ростом: свои картинки
const here=n=>D.place==='home'&&!/bed$/.test(n)?'home-'+n:n;
// где у позы лапы, в долях ширины рисунка: под ними тень
const FOOT={ok:[0.35,0.73],wait:[0.35,0.73],yawn:[0.35,0.73],sadsit:[0.35,0.73],sad:[0.17,0.67],walk:[0.27,0.73],play:[0.1,0.56],eat:[0.11,0.59],joy:[0.1,0.95],sleep:[0.12,1.03],sleepbed:[0.05,0.95],sadbed:[0.05,0.95],suslik:[.35,.73],beg:[.35,.73],paw:[.3,.73],bring:[.35,.73],sniff:[.2,.73],dig:[.1,.56],stretch:[.1,.56],pounce:[.1,.56],pick:[.1,.56],drop:[.1,.56]};
// для рисунков без 3D: новые позы берём из похожих
const LIKE={paw:'wait',sniff:'eat',dig:'pounce',stretch:'pounce',pick:'play',drop:'play'};LIKE.sniff='wait';
const D=document.body.dataset,pick=a=>a[Math.random()*a.length|0];
let temp=null,tempT,energy=100,lastAct='',poked=0,stroke=0,napUntil=0;
const ICON={
 heart:'<svg viewBox="0 0 24 24"><path d="M12 21C3 14 2 9 4 6c2-3 6-2 8 1 2-3 6-4 8-1 2 3 1 8-8 15z" fill="#ff9db0" stroke="#4a2f22" stroke-width="1.500"/></svg>',
 note:'<svg viewBox="0 0 24 24"><path d="M9 18V5l10-2v13" fill="none" stroke="#4a2f22" stroke-width="2"/><ellipse cx="6.500" cy="18" rx="3" ry="2.300" fill="#ffb43d" stroke="#4a2f22"/><ellipse cx="16.500" cy="16" rx="3" ry="2.300" fill="#ffb43d" stroke="#4a2f22"/></svg>',
 star:'<svg viewBox="0 0 24 24"><path d="M12 2l3 7 7 .6-5.400 4.600L18.300 21 12 17.200 5.700 21l1.700-6.800L2 9.600 9 9z" fill="#ffd257" stroke="#4a2f22" stroke-width="1.300"/></svg>',
 drop:'<svg viewBox="0 0 24 24"><path d="M12 3q8 10 6 14a6.500 6.500 0 0 1-12 0q-2-4 6-14z" fill="#8fd0f5" stroke="#4a2f22" stroke-width="1.300"/></svg>',
 ball:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#d6e84a" stroke="#4a2f22" stroke-width="1.500"/><path d="M5 5q6 7 0 14M19 5q-6 7 0 14" stroke="#fff" stroke-width="1.800" fill="none"/></svg>',
 bone:'<svg viewBox="0 0 24 24"><path d="M7 14L14 7a3 3 0 1 1 4-1 3 3 0 1 1-1 4l-7 7a3 3 0 1 1-4 1 3 3 0 1 1 1-4z" fill="#fff6e4" stroke="#4a2f22" stroke-width="1.300"/></svg>'};
const asleepBed=()=>D.night&&D.phase!=='late';
function rest(){ // поза, когда никто не трогает
 if(D.phase==='late')return D.place==='home'?'sadbed':'sadsit';
 if(asleepBed())return'sleepbed';
 if(D.phase==='due')return'wait';
 return D.walk&&D.place==='yard'?'walk':'ok';
}
function showPose(){
 const n=temp||rest(),p=$('#pose'),src=here(n);if(p.dataset.src!==src){p.dataset.src=src;p.src=poseUrl(src)}
 if(p.dataset.n!==n){
  p.dataset.n=n;D.pose=n;
  const[a,b]=FOOT[n],s=$('#dogSh').style;s.left=`calc(${28+334*a-10}*var(--u))`;s.width=`calc(${334*(b-a)+20}*var(--u))`;
  if(!pet3d&&!$('#act').className)anim('swap');
 }
 if(pet3d){pet3d.tint({place:D.place,time:D.time,season:D.season,night:D.night});pet3d.pose(n)}
}
const wiggle=on=>{if(pet3d)on?pet3d.act('wig'):pet3d.calm();else $('#act').className=on?'a-wig':''};
const turn=l=>{$('#flip').classList.toggle('l',l);pet3d?.face(l)};
function anim(k){if(pet3d)return pet3d.act(k);const a=$('#act');a.className='';void a.offsetWidth;a.className='a-'+k}
$('#act').addEventListener('animationend',e=>{if(e.target===$('#act'))e.target.className=''});
function hold(n,ms,k){temp=n;clearTimeout(tempT);if(k)anim(k);showPose();tempT=setTimeout(()=>{temp=null;showPose()},ms)}
// частицы: x,y в координатах сцены 390x844
function fx(kind,x,y,o={}){
 if($('#fx').childElementCount>40)return;
 const i=document.createElement('i');if(kind==='puff')i.className='puff';else if(ICON[kind])i.innerHTML=ICON[kind];else {i.textContent=kind;i.className='txt'}
 i.style.cssText=`left:calc(${x}*var(--u));top:calc(${y}*var(--u));--x:${o.x??(Math.random()*50-25)};--y:${o.y??-70};--a:${Math.random()*50-25}deg;--s:${o.s||36};--t:${o.t||1.3}s`;
 if(o.cls)i.className+=' '+o.cls;
 $('#fx').append(i);setTimeout(()=>i.remove(),(o.t||1.5)*1000+50);
}
// по бокам от морды, чтобы не закрывать глаза
const many=(k,n,x,y,o)=>{for(let i=0;i<n;i++)setTimeout(()=>{const l=i%2?1:-1;fx(k,x-18+l*(78+Math.random()*34),y-10+Math.random()*40,{x:l*(14+Math.random()*26),...o})},i*140)};
// снег или трава разлетаются из-под лап
function puff(n=9){if(D.place!=='yard')return;const[a,b]=FOOT[$('#pose').dataset.n];for(let i=0;i<n;i++){const t=i/(n-1);fx('puff',28+334*(a+(b-a)*t),552,{x:(t-.5)*90,y:-14-Math.random()*26,s:6+Math.random()*9,t:.7})}}
const land=(ms=420)=>setTimeout(puff,ms);

// на что способна Чара: need - сколько сил надо
const ACTS={
 tilt:{need:0,cost:4,run(){hold('wait',1900,'tilt');fx('?',250,300,{y:-40})}},
 hop:{need:30,cost:8,run(){hold('ok',1900,'hop');land();many('heart',3,190,330)}},
 dance:{need:55,cost:14,run(){hold('ok',2200,'hop2');land(300);land(720);land(1140);many('note',4,190,320)}},
 spin:{need:55,cost:14,run(){hold('ok',1900,'spin');land(500);many('star',4,190,330)}},
 roll:{need:25,cost:8,run(){hold('joy',2800,'flop');land(250);many('heart',4,190,400)}},
 ball:{need:45,cost:14,run(){turn(false);hold('wait',2000,'tilt');D.ball='1';if(pet3d)pet3d.toss();else fx('ball',318,506,{cls:'toss',s:46,t:.92});clearTimeout(tempT);tempT=setTimeout(()=>{delete D.ball;land();anim('hop');chain(['play',1000],['pick',950],['bring',3200],['drop',950],['play',1300])},980)}},
 ask:{need:30,cost:10,run(){ACTS.ball.run()}},
 suslik:{need:10,cost:5,run(){hold('suslik',3400)}},
 beg:{need:0,cost:4,run(){hold('beg',3600)}},
 paw:{need:0,cost:3,run(){hold('paw',2800)}},
 sniff:{need:10,cost:3,run(){hold('sniff',3600)}},
 dig:{need:40,cost:10,run(){hold('dig',2600);for(let i=0;i<7;i++)setTimeout(()=>{if(temp==='dig')puff(5)},350+i*300)}},
 stretch:{need:0,cost:3,run(){hold('stretch',2400)}},
 sneeze:{need:0,cost:2,run(){hold('ok',1500,'sneeze')}},
 peek:{need:0,cost:1,run(){hold('ok',2300,'peek')}},
 zoom:{need:70,cost:22,run(){hold('walk',2400,'run');puff();setTimeout(puff,350);setTimeout(puff,1700)}},
 shake:{need:20,cost:8,run(){hold('wait',1500,'shake');if(D.place==='yard'&&D.season==='winter')many('puff',10,190,370,{s:7,y:-30,t:.8})}},
 bow:{need:35,cost:8,run(){hold('pounce',1900,'wig');setTimeout(()=>wiggle(false),900)}},
 bone:{need:25,cost:6,run(){hold('wait',2200,'tilt');fx('bone',250,300,{y:-30,x:10,s:30,t:2})}},
 yawn:{need:0,cost:4,run(){hold('yawn',2000,'sink')}},
 lie:{need:0,cost:4,run(){hold('sad',2800,'sink');land(200);fx('drop',D.place==='home'?146:142,D.place==='home'?392:490,{y:24,x:0,s:22,t:2})}}
};
// по очереди: увидела мяч, наклонилась и взяла, села и просит, положила обратно
function chain(a,...rest){hold(a[0],a[1]);if(rest.length){clearTimeout(tempT);tempT=setTimeout(()=>chain(...rest),a[1])}}
function nap(){napUntil=Date.now()+14000;hold('sleep',14000,'sink');land(250);poked=0;for(let i=0;i<9;i++)setTimeout(()=>{if(temp==='sleep')fx('z',105+i%3*8,470,{x:-20-i%3*10,y:-80,t:2.2})},900+i*1400);setTimeout(()=>{energy=Math.max(energy,85)},14000)}
function act(name){lastAct=name;energy=Math.max(0,energy-ACTS[name].cost);ACTS[name].run();D.tired=energy<40?'1':''}
function tap(y){
 if(temp==='sleep'){ // дремлет: сначала дёрнет ухом, потом проснётся
  if(++poked<3){anim('twitch');fx('z',110,460,{x:-20,y:-60});return}
  energy=45;poked=0;napUntil=0;return act('yawn');
 }
 if(temp==='eat'){anim('twitch');return}
 if(asleepBed()){
  poked++;clearTimeout(tap.t);tap.t=setTimeout(()=>poked=0,9000);
  if(poked%4===1){anim('twitch');fx('z',150,440,{x:-20,y:-60,t:2});return}
  if(poked%4===2)return hold('yawn',2200,'sink');
  if(poked%4===3){hold('wait',2600,'tilt');fx('?',250,300,{y:-40});return}
  return hold('sadbed',3000,'sink');
 }
 if(energy<14)return nap();
 let can=Object.keys(ACTS).filter(k=>ACTS[k].need<=energy&&k!==lastAct);
 if(D.place!=='yard')can=can.filter(k=>k!=='dig');
 can=can.filter(k=>energy<40?['yawn','lie','tilt','roll','shake','stretch','paw','peek'].includes(k):!['yawn','lie'].includes(k));
 // голова, живот и лапы отвечают по-разному
 const zone=y<.42?['tilt','hop','bone','dance','shake','suslik','peek','sneeze']:y<.75?['roll','spin','bow','hop','beg','suslik','stretch']:['ball','zoom','bow','dance','paw','dig','ask','sniff'];
 const z=can.filter(k=>zone.includes(k));act(pick(z.length&&energy>=40?z:can));
}
// нажатие или поглаживание
{const c=$('#chara');let px,py,dist=0,down=false,pet=false,y0=0;
 c.onpointerdown=e=>{const r=c.getBoundingClientRect();down=true;pet=false;dist=0;px=e.clientX;py=e.clientY;y0=(py-r.top)/r.height;try{c.setPointerCapture(e.pointerId)}catch(_){}};
 c.onpointermove=e=>{if(!down)return;const d=Math.hypot(e.clientX-px,e.clientY-py);px=e.clientX;py=e.clientY;dist+=d;stroke+=d;
  if(dist>40&&temp!=='eat'){
   if(!pet){pet=true;stroke=0;if(!asleepBed()&&temp!=='sleep'){hold(energy<40?'wait':'ok',6e4);wiggle(true)}}
   if(stroke>55){stroke=0;const r=$('.stage').getBoundingClientRect(),k=390/r.width;fx('heart',(px-r.left)*k-18,(py-r.top)*k-44,{y:-60,s:28});energy=Math.min(100,energy+1)}
   if(dist>900&&(temp==='ok'||temp==='wait')){hold('joy',6e4,'flop');land(250)}
  }};
 const up=()=>{if(!down)return;down=false;if(pet){wiggle(false);if(!asleepBed()&&temp!=='sleep'&&temp!=='eat')hold(temp||'ok',1200)}else tap(y0)};
 c.onpointerup=up;c.onpointercancel=()=>{if(pet)up();down=false};
 c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tap(.3)}};
}
setInterval(()=>{if(!document.hidden){energy=Math.min(100,energy+1);D.tired=energy<40?'1':''}},1500);
// сама по себе: оглядывается, наклоняет голову, зовёт играть
(function idle(){setTimeout(()=>{
 if(!document.hidden&&!temp&&!$('#home').hidden){
  if(asleepBed()){fx('z',150,440,{x:-24,y:-80,t:2.6});if(Math.random()<.3)anim('twitch')}
  else if(D.phase==='late'||D.phase==='due'){const k=Math.random();if(k<.5)ACTS.beg.run();else if(k<.65)ACTS.paw.run();else if(k<.75)ACTS.suslik.run();else if(D.phase==='late')anim('sink');else hold('wait',2200,'tilt')} // голодная: просит «пожалуйста»
  else if(D.walk&&Math.random()<.4)ACTS.beg.run();
  else{const k=Math.random();if(k<.16)turn(!$('#flip').classList.contains('l'));else if(k<.28)anim('peek');else if(k<.38)hold('wait',2200,'tilt');else if(k<.47)hold('yawn',1800,'sink');else if(k<.56)anim('hop');else{const L=['suslik','beg','paw','sniff','stretch','ask','sneeze',...(D.place==='yard'?['dig']:[])].filter(x=>x!==lastAct);ACTS[lastAct=pick(L)].run()}}
 }idle()},6000+Math.random()*6000)})();

window.react=type=>{
 napUntil=0;
 if(type==='feeding'){turn(false);hold('eat',4600,'sink');energy=Math.min(100,energy+40);setTimeout(()=>{hold('ok',2200,'hop');land();many('heart',5,190,330)},4600)}
 if(type==='walking'){hold('walk',2400,'run');puff();setTimeout(puff,1700);setTimeout(()=>{hold('joy',2600,'flop');land(250);many('heart',4,190,400)},2450)}
 if(type==='playing')ACTS.ball.run();
};
window.showPose=showPose;showPose();
function dogOff(){pet3d?.stop();pet3d=null;$('#dog3d')?.remove();document.body.classList.remove('d3','d3on');showPose()}
let tries=0;
function dogOn(){
 if(pet3d||tries>5)return;tries++;
 try{
  const d=window.Dog3D.create($('.stage'),$('#chara'));pet3d=window.pet3d=d;d.tint({place:D.place,time:D.time,season:D.season,night:D.night});d.pose(temp||rest());d.onslow=()=>{tries=9;dogOff()};d.start();document.body.classList.add('d3');const shown=()=>{if(pet3d===d)document.body.classList.add('d3on')};d.canvas.addEventListener('animationend',shown,{once:true});requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!d.canvas.getAnimations().length)shown()}));setTimeout(shown,4000);
  // iPhone забирает видеопамять у свёрнутого приложения: пока её нет, видна картинка, потом собираем Чару заново
  d.canvas.addEventListener('webglcontextlost',()=>{if(pet3d!==d)return;dogOff();again()});
 }catch(_){dogOff()}
}
const again=()=>setTimeout(()=>{if(!document.hidden)dogOn()},600);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!pet3d&&window.Dog3D)again()});
// ждём только саму Чару, а не всю страницу: скрипт Telegram бывает медленным. 450 мс на анимацию входа
setTimeout(function wait(n=0){if(window.Dog3D)dogOn();else if(n<300)setTimeout(wait,200,n+1)},450);
// Чара следит за пальцем
{const st=$('.stage'),see=e=>{if(!pet3d)return;const r=st.getBoundingClientRect(),k=390/r.width;pet3d.look(((e.clientX-r.left)*k-150)/170,((e.clientY-r.top)*k-370)/190)};st.addEventListener('pointerdown',see,true);st.addEventListener('pointermove',see,true)}
for(const n in FOOT)if(!/suslik|beg|bring|pounce/.test(n)&&!LIKE[n])new Image().src=poseUrl(here(n)); // чтобы позы менялись без мигания

// игра «Мячик»: в семейную историю не пишется
let run=0,x=.5;const field=$('#field'),dog=$('#catcher');
function stop(){cancelAnimationFrame(run);run=0;field.querySelectorAll('.drop').forEach(b=>b.remove());$('#start').hidden=false}
$('#quit').onclick=()=>$('#game').close();$('#game').onclose=stop;
field.onpointerdown=field.onpointermove=e=>{const r=field.getBoundingClientRect();x=Math.min(.86,Math.max(.14,(e.clientX-r.left)/r.width));dog.style.left=x*100+'%'};
$('#start').onclick=()=>{
 const k=$('#game').className;$('#start').hidden=true;
 if(k==='shell')return shell(1,++round);
 if(k==='pairs')return pairs();
 let score=0,balls=[],last=0,time=30,spawn=0;$('#score').textContent='Поймано: 0';
 const step=t=>{const dt=Math.min((t-(last||t))/1000,.05);last=t;time-=dt;spawn-=dt;
  if(spawn<0){const n=el('i',null,'drop');n.innerHTML=ART.ball(40);field.append(n);balls.push({n,x:.1+Math.random()*.8,y:0});spawn=.55+time/80}
  balls=balls.filter(b=>{b.y+=dt*(.45+(30-time)/70);b.n.style.left=b.x*100+'%';b.n.style.top=b.y*100+'%';
   if(b.y>.72&&b.y<.86&&Math.abs(b.x-x)<.17){$('#score').textContent='Поймано: '+ ++score;b.n.remove();return false}
   if(b.y>1){b.n.remove();return false}return true});
  $('#left').textContent=Math.max(0,Math.ceil(time))+' с';
  if(time>0)run=requestAnimationFrame(step);else{stop();$('#score').textContent=`Поймано: ${score}`;if(score)sendScore('ball',score);$('#start').textContent='Ещё раз'}};
 run=requestAnimationFrame(step)};

// напоминания на экран блокировки (iPhone: только из приложения на экране «Домой»)
const canPush=()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
async function pushOn(){
 if(!FAMILY)return say('Напоминания заработают после подключения сервера');
 if(!canPush())return say('Сначала добавьте Чару на экран «Домой» и откройте оттуда');
 try{
  if(await Notification.requestPermission()!=='granted')return say('Уведомления запрещены. Включите их: Настройки iPhone, Чара, Уведомления');
  if(!vapid)return say('Нет связи с сервером, попробуйте ещё раз');
  const reg=await navigator.serviceWorker.ready,key=Uint8Array.from(atob(vapid.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
  const r=await api('subscribe',{endpoint:sub.endpoint,userId:user.id});
  if(!r.success)throw r;
  store('push','1');say('Напоминания включены');
 }catch(e){say('Не получилось включить напоминания, попробуйте ещё раз')}
 bell();
}
async function pushOff(){
 try{const s=await(await navigator.serviceWorker.ready).pushManager.getSubscription();
  if(s){const r=await api('unsubscribe',{endpoint:s.endpoint});if(!r.success)throw r;await s.unsubscribe()}
  store('push','');say('Напоминания выключены')}catch(e){say('Не получилось, попробуйте ещё раз')}
 bell();
}
const pushed=()=>store('push')==='1'&&(!('Notification'in window)||Notification.permission==='granted');
function bell(){const on=pushed();$('#bell').hidden=on;$('#push b').textContent=on?'Включены':'Включить'}
$('#bell').onclick=pushOn;$('#push').onclick=()=>pushed()?pushOff():pushOn();bell();

// код виджета сразу с именем, словом и адресом
let widget='';
window.prepSettings=async()=>{if(widget||!FAMILY)return;try{widget=await(await fetch('chara-widget.js?v=53168930')).text()}catch(e){}};
$('#copyW').onclick=async()=>{
 if(FAMILY&&!store('code')){if(await askWord())say('Слово подошло. Нажмите «Скопировать» ещё раз');return}
 if(!FAMILY)return say('Виджет заработает после подключения сервера');
 if(!widget)return say('Нет связи, попробуйте ещё раз');
 if(!store('code'))return say('Код для виджета берите в приложении с иконки: там есть семейное слово');
 const v={API:new URL(CONFIG.apiUrl,location.href).href,CODE:store('code')||'',NAME:user.name,SITE:new URL('./',location.href).href};
 const text=widget.replace(/^const (API|CODE|NAME|SITE)='.*?';/gm,(_,k)=>`const ${k}=${JSON.stringify(v[k])};`);
 try{await navigator.clipboard.writeText(text);say('Код скопирован. Вставьте его в Scriptable')}catch(e){say('Не удалось скопировать')}
};

if('serviceWorker'in navigator&&location.protocol==='https:'&&!/tgWebApp/.test(location.hash))navigator.serviceWorker.register('sw.js').catch(()=>{});
// Telegram: tg.js
