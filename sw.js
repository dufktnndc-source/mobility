const CACHE='mobility-v19';
const FILES=['./','index.html','manifest.json','assets/brand/app-icon/apple-touch-icon.png','assets/brand/app-icon/icon-192.png','assets/brand/app-icon/icon-512.png','assets/brand/app-icon/icon-maskable-512.png','assets/brand/app-icon/favicon-32.png','js/player.js','js/figure.js','js/exercises.js','js/routines.js','js/sound.js','js/music.js','vendor/three.module.min.js','figure/figure.json','figure/hero.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)));
});
