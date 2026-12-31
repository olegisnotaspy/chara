// игры не пишутся в семейную историю; рекорды общие для семьи
const G={ball:{name:'Мячик',unit:'мячей',better:(a,b)=>a>b},shell:{name:'Следи за Чарой',unit:'уровень',better:(a,b)=>a>b},pairs:{name:'Пары',unit:'ходов',better:(a,b)=>a<b}};
let scores={},round=0;
$('[data-art=ball]').innerHTML=ART.ball(44);
const mine=()=>JSON.parse(store('mine:'+user?.name)||'{}');
async function sendScore(game,value){
 const m=mine();if(value!==undefined&&(!m[game]||G[game].better(value,m[game]))){m[game]=value;store('mine:'+user.name,JSON.stringify(m))}
 // не дошло без сети: отправится при следующем открытии игр
 for(const k in m){const r=await api('score',{game:k,value:m[k],userName:user.name});if(r.success)scores=r.scores;else break}
 records();
}
function records(){$('#records').replaceChildren(...Object.entries(G).map(([k,g])=>{
 const top=Object.entries(scores[k]||{}).sort((a,b)=>g.better(a[1],b[1])?-1:1).slice(0,3);
 return el('li',`${g.name}: `+(top.length?top.map(([n,v])=>`${n} ${v}`).join(', '):'рекордов пока нет'));
}))}
function board(cls){const b=el('div',null,cls);$('#field').querySelector('.grid,.cups')?.remove();$('#field').append(b);return b}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
$('#gameBtn').onclick=()=>{if(!user)return hello();records();$('#games').showModal();sendScore()};
$('#game').addEventListener('close',()=>round++);
document.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>{
 $('#games').close();const id=b.dataset.game;$('#game').className=id;$('#field').querySelector('.grid,.cups')?.remove();round++;
 $('#score').textContent=G[id].name;$('#left').textContent='';$('#start').textContent='Начать';$('#start').hidden=false;$('#game').showModal();
 if(id==='shell'){$('#start').hidden=true;shell(1,round)}if(id==='pairs'){$('#start').hidden=true;pairs()}});
// напёрстки: показали, перевернули, перемешали. С уровнем больше карт и перестановок, быстрее
async function shell(level,my){
 const n=level<4?3:level<7?4:5,swaps=2+level,speed=Math.max(190,620-level*50),live=()=>my===round;
 const box=board('cups'),pos=[...Array(n).keys()],dogAt=Math.random()*n|0;let ready=false;
 $('#score').textContent='Уровень '+level;$('#left').textContent='Запоминайте';
 const cards=pos.map(i=>{const c=el('button','🐾');c.style.width=92/n+'%';box.append(c);return c});
 const place=()=>cards.forEach((c,i)=>c.style.left=4+pos[i]*92/n+'%');place();
 const show=i=>{const img=el('img');img.src=poseUrl('ok');img.alt='Чара';cards[i].replaceChildren(img)};
 show(dogAt);await wait(1500);if(!live())return;cards[dogAt].textContent='🐾';
 box.style.setProperty('--t',speed+'ms');await wait(350);$('#left').textContent='Следите';
 for(let s=0;s<swaps;s++){if(!live())return;const a=Math.random()*n|0;const b=(a+1+(Math.random()*(n-1)|0))%n;[pos[a],pos[b]]=[pos[b],pos[a]];place();await wait(speed+60)}
 if(!live())return;$('#left').textContent='Где Чара?';ready=true;
 cards.forEach((c,i)=>c.onclick=async()=>{if(!ready)return;ready=false;show(dogAt);
  if(i===dogAt){$('#left').textContent='Верно!';sendScore('shell',level);await wait(900);if(live())shell(level+1,my)}
  else{$('#left').textContent='Мимо. Пройдено уровней: '+(level-1);$('#start').textContent='Сначала';$('#start').hidden=false}});
}
function pairs(){
 const g=board('grid'),icons=['🦴','🎾','🐾','🥣','🏠','🧸'],deck=[...icons,...icons];
 for(let i=deck.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[deck[i],deck[j]]=[deck[j],deck[i]]}
 let first=null,lock=false,moves=0,found=0;$('#score').textContent='Ходы: 0';$('#left').textContent='';
 for(const v of deck){const c=el('button','?');g.append(c);c.onclick=()=>{if(lock||c.textContent!=='?')return;c.textContent=v;
  if(!first){first=c;return}$('#score').textContent='Ходы: '+ ++moves;
  if(first.textContent===v){first=null;if(++found===6){$('#left').textContent='Все пары найдены!';sendScore('pairs',moves);$('#start').textContent='Ещё раз';$('#start').hidden=false}}
  else{lock=true;const a=first;first=null;setTimeout(()=>{a.textContent=c.textContent='?';lock=false},700)}}}
}
