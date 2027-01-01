const C='chara-53168930',POSES=['ok','wait','sad','sleep','eat','walk','play','yawn','sadbed','sleepbed','sadsit','joy','suslik','beg','bring','pounce'];
const F=['./','index.html','style.css','logic.js','config.js','api.js','app.js','extra.js','games.js','ui.css','art.js','ui.js','play.js','hey.js','dog3d.js','tg.js','manifest.json','icon.png','fonts/rubik-cyrillic-wght-normal.woff2','fonts/rubik-latin-wght-normal.woff2',...POSES.map(p=>`assets/pose-${p}.webp`)];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
// сначала сеть, без неё из кэша; запросы к серверу (POST) не кэшируются
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(location.origin)||e.request.url.includes('v.txt'))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,copy)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
// сервер шлёт пустой сигнал, только если Чару ещё не отметили
self.addEventListener('push',e=>{const am=new Date().getHours()<14;
 e.waitUntil(self.registration.showNotification('Надо покормить Чару!',{body:am?'Утренней отметки ещё нет, время до 11:00':'Вечерней отметки ещё нет, время до 22:00',icon:'icon.png',tag:'chara-food'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();
 e.waitUntil(clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():clients.openWindow('./')))});
