// Главный экран: карточка еды, плитки прогулки и игры. Нижние вкладки лежат в разметке.
let S;
const last=k=>newest(active().filter(e=>e.type===k))[0];
const when=e=>{const d=dayName(e.eventTime);return(d==='Сегодня'?'в '+hm(e.eventTime):d==='Вчера'?'Вчера в '+hm(e.eventTime):d)+', '+e.userName};
const safe=t=>t.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'); // имя вводят руками
const CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PLUS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.500v13M5.500 12h13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
// приём еды: когда и кто, а если ещё не ела, то до какого часа ждём
function meal(k){
 const e=S[k],s=SLOTS[k],soon=S.min<s.from,over=S.min>=s.to,now=S.slot===k&&!e&&!soon&&(loaded||events.length);
 const[big,sub]=!(loaded||events.length)?['...',noNet?'Нет связи':'Загружаю']:e?[hm(e.eventTime),safe(e.userName)]:soon?['с '+clock(s.from),'Ещё рано']:['до '+clock(s.to),over?'Отметки нет':'Ещё не ела'];
 return`<div class="meal ${e?'ate':now?'now':''}" data-id="${e?.id||''}"><small>${k==='am'?'Завтрак':'Ужин'}${e?CHECK:''}</small><b>${big}</b><span>${sub}</span></div>`;
}
function rows(){
 const ate=S.phase==='fed'||S.phase==='done';
 const tile=(type,title,art,st)=>{const e=last(type);return`<button class="tile ${st}" id="row-${type}" data-mark="${type}" data-id="${e?.id||''}"><i class="art">${art}</i><i class="plus">${PLUS}</i><b>${title}</b><span>${e?safe(when(e)):loaded?'Пока нет':noNet?'Нет связи':'Загружаю'}</span></button>`};
 return`<section class="food ${ate?'done':'due'}" id="row-feeding"><div class="meals">${meal('am')}${meal('pm')}</div><button class="cta" data-mark="feeding">${ate?CHECK+'Чара поела':'Покормить'}</button></section>`
  +'<div class="pair">'+tile('walking','Погулять',ART.leash(44),S.needWalk?'due':'')+tile('playing','Поиграть',ART.ball(38),'')+'</div>'
  +(window.hasHey?.()?'<div class="duo"><button id="earlier">Было раньше?</button><button id="hiBtn">Привет Чаре</button></div>':'<button id="earlier">Было раньше? Выбрать время</button>');
}
let drawn='';
window.drawRows=()=>{
 S=status(events,now(),wall);const h=rows();if(h===drawn)return;
 const box=$('#rows'),had=[...box.querySelectorAll('[data-id]')].map(x=>x.dataset.id),first=!drawn;
 box.innerHTML=drawn=h;
 // подпрыгивает только та карточка, где появилась новая отметка
 if(!first)box.querySelectorAll('[data-id]').forEach((x,i)=>{if(x.dataset.id&&x.dataset.id!==had[i])x.classList.add('new')});
};
$('#rows').classList.add('enter');setTimeout(()=>$('#rows').classList.remove('enter'),1300);
$('#rows').onclick=e=>{const b=e.target.closest('button');if(b)b.id==='earlier'?openWhen():b.id==='hiBtn'?openHey():mark(b.dataset.mark)};
// двор поднимаем так, чтобы лапы Чары стояли сразу над строками
function place(){
 const home=$('#home').getBoundingClientRect(),k=$('.stage').offsetWidth/390;if(!k)return; // главный экран закрыт
 const tabs=home.height-$('#tabs').offsetTop+4; // offsetTop: анимация входа двигает меню и сбивала замер
 $('#home').style.setProperty('--tabs',tabs+'px');
 $('#home').style.setProperty('--shift',Math.max(0,$('#rows').offsetHeight+tabs-277*k+14)+'px');
}
drawRows();place();
{const o=new ResizeObserver(place);['#home','#rows','#tabs'].forEach(s=>o.observe($(s)))}
