// Приветы издалека: кто живёт далеко, машет Чаре, а кто рядом, передаёт.
// Сервер ещё не умеет приветы (не прислал hellos): на экране ничего не появляется.
let hellos=null,heyPick='wave',heyReq='';
const HEY={
 wave:{chip:'Помахать',say:'машет Чаре',btn:'Передать',did:'помахали',act(){hold('paw',3000);bark(1)}},
 pat:{chip:'Погладить',say:'гладит Чару',btn:'Погладить',did:'погладили',act(){hold('joy',3200)}},
 hug:{chip:'Обнять',say:'обнимает Чару',btn:'Обнять',did:'обняли',act(){hold('beg',3200)}},
 play:{chip:'Поиграть за меня',say:'просит поиграть за него с Чарой',btn:'Поиграли',did:'попросили поиграть',act(){ACTS.ball.run()}}
};
window.hasHey=()=>hellos!==null;
const heyKind=h=>HEY[h.kind]||HEY.wave,heyMine=h=>h.userId===user?.id;
const heyFresh=h=>now()-Date.parse(h.createdAt)<864e5; // через сутки привет сам уходит с экрана
window.setHellos=l=>{
 if(!Array.isArray(l))return;
 hellos=[...l].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));drawHey();drawRows();
 // мой привет передали: один раз говорю об этом
 const h=hellos.find(x=>heyMine(x)&&x.doneAt&&heyFresh(x));
 if(h&&store('hey-seen')!==h.id){store('hey-seen',h.id);say(`${h.doneBy}: ваш привет передан Чаре`);heyKind(h).act()}
};
function drawHey(){
 const wait=(hellos||[]).filter(h=>!h.doneAt&&!heyMine(h)&&heyFresh(h)),h=wait[wait.length-1],box=$('#hey');
 box.hidden=!h;if(!h)return;
 const k=heyKind(h);
 box.querySelector('b').textContent=`${h.userName} ${k===HEY.play?'просит поиграть с Чарой':k.say}`;
 box.querySelector('span').textContent=h.text||'';box.querySelector('span').hidden=!h.text;
 box.querySelector('small').textContent=wait.length>1?`И ещё ${wait.length-1}`:'';
 const d=box.querySelector('div');if(d.dataset.id!==h.id){d.dataset.id=h.id;d.className=''}d.onclick=()=>d.classList.toggle('all'); // длинный текст раскрывается по нажатию
 const b=box.querySelector('button');b.textContent=k.btn;b.disabled=false;
 b.onclick=async()=>{
  b.disabled=true;seq++;const r=await api('hello_done',{id:h.id,userId:user.id,userName:user.name});
  if(!r.success){b.disabled=false;return say('Нет связи, нажмите ещё раз.')}
  k.act();apply(r,true);
 };
}
function openHey(){heyPick='wave';$('#heyText').value='';heyReq=uid();drawHeyForm();$('#hi').showModal()}
function drawHeyForm(){
 $('#heyKinds').replaceChildren(...Object.entries(HEY).map(([id,k])=>{const b=el('button',k.chip,'chip');b.type='button';b.setAttribute('aria-pressed',id===heyPick);b.onclick=()=>{heyPick=id;drawHeyForm()};return b}));
 const mine=(hellos||[]).filter(heyMine).slice(0,2);
 $('#heyLast').replaceChildren(...mine.map(h=>el('li',`${dayName(h.createdAt)} в ${hm(h.createdAt)} вы ${heyKind(h).did}. ${h.doneAt?'Передано: '+h.doneBy:'Ещё не передали'}`)));
}
$('#heySend').onclick=async()=>{
 const b=$('#heySend');b.disabled=true;seq++;
 const r=await api('hello',{requestId:heyReq,kind:heyPick,text:$('#heyText').value.trim().slice(0,80),userId:user.id,userName:user.name});
 b.disabled=false;
 if(!r.success){$('#heyErr').textContent='Привет не ушёл. Проверьте связь и нажмите ещё раз.';return}
 $('#heyErr').textContent='';$('#hi').close();apply(r,true);HEY[heyPick].act();say('Привет отправлен. Его увидят те, кто рядом с Чарой.');
};
