// Чара внутри Telegram: весь экран, значок на телефоне, кнопка «Назад» от Telegram.
// Скрипт Telegram грузим, только если открыли оттуда: в браузере он не нужен.
if(/tgWebApp/.test(location.hash)){
 document.body.classList.add('tg');
 window.TelegramWebviewProxy?.postEvent('web_app_ready','{}'); // заставка Telegram уходит сразу, не ждём его скрипт
 const s=el('script');s.src='https://telegram.org/js/telegram-web-app.js';s.onload=()=>{
  const tg=window.Telegram?.WebApp;if(!tg?.initData)return;
  const can=v=>tg.isVersionAtLeast(v),phone=/^(ios|android)/.test(tg.platform),root=document.documentElement.style;
  tg.ready();tg.expand();
  if(can('6.1')){tg.setHeaderColor('#7cc4ef');tg.setBackgroundColor('#7cc4ef')}
  if(can('7.7'))tg.disableVerticalSwipes(); // иначе поглаживание Чары сворачивает окно
  if(can('6.1'))tg.BackButton.onClick(()=>go('home'));
  // отступы от чёлки и кнопок Telegram
  const inset=()=>{const a=tg.safeAreaInset||{},b=tg.contentSafeAreaInset||{};root.setProperty('--st',(a.top||0)+(b.top||0)+'px');root.setProperty('--sb',(a.bottom||0)+(b.bottom||0)+'px');place()};
  if(can('8.0')){
   ['safeAreaChanged','contentSafeAreaChanged','fullscreenChanged'].forEach(n=>tg.onEvent(n,inset));inset();
   if(phone){try{tg.requestFullscreen()}catch(e){}}
   // значок Чары на экран телефона
   tg.checkHomeScreenStatus(st=>{if(st==='unsupported')return;const b=$('#homeIcon');b.parentNode.hidden=false;if(st==='added')b.lastChild.textContent='Добавлен';b.onclick=()=>tg.addToHomeScreen()});
   tg.onEvent('homeScreenAdded',()=>{$('#homeIcon b').textContent='Добавлен'});
  }
  // напоминает бот, а не браузер
  $('#push small').textContent='Приходят сообщением от бота';$('#push b').textContent='В боте';$('#push').onclick=()=>say('Напоминания присылает бот, включать ничего не нужно');
  if(can('6.1'))document.addEventListener('click',e=>{if(e.target.closest('[data-mark],#whenOk'))tg.HapticFeedback.impactOccurred('medium')},true);
 };
 document.head.append(s);
}
// виджету нужно семейное слово, а из Telegram входят без него: спрашиваем один раз
function askWord(){return new Promise(done=>{
 const d=el('dialog'),i=el('input'),b=el('button','Дальше','big'),m=el('p');i.placeholder='Семейное слово';i.autocapitalize='off';
 d.append(el('h2','Семейное слово для виджета'),i,m,b);document.body.append(d);let ok=false;
 b.onclick=async()=>{const w=i.value.trim();if(!w)return;b.disabled=true;
  let r;try{r=await(await fetch(CONFIG.apiUrl,{method:'POST',body:JSON.stringify({action:'state',payload:{},code:w})})).json()}catch(e){r={code:'network'}}
  b.disabled=false;if(!r.success){m.textContent=r.code==='network'?'Нет связи, попробуйте ещё раз':'Семейное слово не подошло';return}
  store('code',w);ok=true;m.textContent='';d.close()};
 d.onclose=()=>{d.remove();done(ok)};d.showModal()})}
