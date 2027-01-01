// Забавы на главном экране: снежки и лазер.
// ---- снежки: нажатие на снег, появляется лопата, кидает снежок в Чару и пропадает ----
let AC;const sound=f=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();f(AC,AC.currentTime)}catch(_){}};
// iPhone включает звук только в ответ на касание
document.addEventListener('pointerup',()=>sound(()=>{}),{once:true});
const bark=(n=2)=>sound((ac,t0)=>{for(let i=0;i<n;i++){const t=t0+i*.2,o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();
 o.type='sawtooth';o.frequency.setValueAtTime(620,t);o.frequency.exponentialRampToValueAtTime(260,t+.13);
 f.type='bandpass';f.frequency.value=1100;f.Q.value=1.4;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+.16);
 o.connect(f).connect(g).connect(ac.destination);o.start(t);o.stop(t+.18)}});
const happy=()=>{if(temp==='sleep'||temp==='eat')return false;const k=Math.random();
 if(k<.45){hold('pounce',1900,'hop');land()}else if(k<.75){hold('ok',2000,'hop2');land(300);land(720)}else{hold('ok',1800,'spin');land(500)}return true};
{const st=$('.stage'),snowy=()=>D.place==='yard'&&D.season==='winter';let busy=0;
 const SHV='<svg viewBox="0 0 60 150" aria-hidden="true"><path d="M27 8h6v86h-6z" fill="#b97a45" stroke="#4a2f22" stroke-width="2"/><rect x="19" y="2" width="22" height="9" rx="4.5" fill="#e0832f" stroke="#4a2f22" stroke-width="2"/><path d="M14 92h32l4 34q-20 14-40 0z" fill="#d2463a" stroke="#4a2f22" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 112q9-8 18-4 8-6 16 0 6 2 4 6-20 10-38 0z" fill="#fff" stroke="#c9d8e8" stroke-width="1.5"/></svg>';
 const P=(x,y)=>({left:`calc(${x}*var(--u))`,top:`calc(${y}*var(--u))`});
 function throwBall(x0,y0){const x1=170+Math.random()*50,y1=345+Math.random()*60,b=el('i');b.className='sball';$('#fx').append(b);
  b.animate([{...P(x0,y0),transform:'scale(.6)'},{...P((x0+x1)/2,Math.min(y0,y1)-90),transform:'scale(1.1)'},{...P(x1,y1),transform:'scale(1)'}],{duration:520,easing:'cubic-bezier(.3,.2,.6,1)',fill:'forwards'}).onfinish=()=>{b.remove();
   for(let i=0;i<14;i++)fx('puff',x1,y1,{x:Math.random()*150-75,y:20-Math.random()*90,s:10+Math.random()*16,t:.8});
   if(happy()){bark(1+(Math.random()<.6));fx('Гав!',x1>195?235:145,300,{y:-50,t:1.1});navigator.vibrate?.(25)}}}
 st.addEventListener('pointerdown',e=>{if(!snowy()||document.body.classList.contains('laser'))return;
  const r=st.getBoundingClientRect(),k=390/r.width,x=(e.clientX-r.left)*k,y=(e.clientY-r.top)*k;if(y<440)return;
  // рамка Чары шире рисунка: снегом считаем всё, что сбоку от её лап
  if(e.target.closest('#chara')){const[fa,fb]=FOOT[$('#pose').dataset.n]||[.2,.8];if(x>28+334*fa-8&&x<28+334*fb+8)return}
  e.stopPropagation();if(busy>1)return;
  busy++;setTimeout(()=>busy--,800);
  const s=el('i');s.className='shv';s.innerHTML=SHV;s.style.cssText=`left:calc(${x-22}*var(--u));top:calc(${y-118}*var(--u))`;$('#fx').append(s);
  for(let i=0;i<6;i++)fx('puff',x,y,{x:Math.random()*40-20,y:-12-Math.random()*22,s:5+Math.random()*7,t:.6});
  s.animate([{transform:'translateY(30%) rotate(0)',opacity:0},{transform:'translateY(0) rotate(0)',opacity:1,offset:.25},{transform:'rotate(22deg)',offset:.5},{transform:'rotate(-38deg)',offset:.75},{transform:'rotate(-10deg)',opacity:0}],{duration:850,easing:'ease-out'}).onfinish=()=>s.remove();
  setTimeout(()=>throwBall(x+(x<195?20:-20),y-90),560)},true);
}
// ---- лазер: красная точка бегает за пальцем, Чара за ней охотится ----
{const st=$('.stage'),dot=$('#laserDot');
 const zap=()=>sound((ac,t)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(1800,t);o.frequency.exponentialRampToValueAtTime(3200,t+.25);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.35);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.4)});
 let on=false,last=0,lx=0,ly=0,tm;
 const stop=()=>{on=false;document.body.classList.remove('laser');clearTimeout(tm);turn(false);if(temp!=='sleep'){hold('joy',2600,'flop');land(250);many('heart',4,190,400)}};
 const start=()=>{if(on)return;on=true;document.body.classList.add('laser');zap();napUntil=0;temp=null;hold('wait',1500,'tilt');fx('?',250,300,{y:-40});
  const r=st.getBoundingClientRect();move(r.left+r.width*.75,r.top+r.height*.62);tm=setTimeout(stop,45000)};
 $('#laserOff').onclick=stop;$('#tabs').addEventListener('click',()=>{if(on)stop()},true);
 function move(cx,cy){const r=st.getBoundingClientRect(),k=390/r.width,x=(cx-r.left)*k,y=(cy-r.top)*k;
  dot.style.left=`calc(${x}*var(--u))`;dot.style.top=`calc(${y}*var(--u))`;
  if(pet3d){pet3d.face(x>195);pet3d.look((x-150)/170,(y-370)/190)}else turn(x<180);
  const now=Date.now(),sp=Math.hypot(x-lx,y-ly);lx=x;ly=y;
  if(now-last>900&&(sp>25||(x>60&&x<330&&y>300&&y<560))){last=now;
   const near=x>70&&x<320&&y>290&&y<570;
   if(near){hold('pounce',1200,'hop');land();if(Math.random()<.5){bark(1);fx('Гав!',x>195?235:145,300,{y:-50,t:1})}}
   else if(Math.random()<.5)hold('wait',900,'tilt');else{hold('walk',900,'run');puff()}}}
 st.addEventListener('pointerdown',e=>{if(on){e.stopPropagation();e.preventDefault();move(e.clientX,e.clientY)}},true);
 st.addEventListener('pointermove',e=>{if(on&&(e.buttons||e.pointerType==='touch'))move(e.clientX,e.clientY)},true);
 $('#laser').onclick=()=>{$('#games').close();setTimeout(start,150)};
}
