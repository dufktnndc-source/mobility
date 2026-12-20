const CACHE='mobility-v21';
const FILES=['./','index.html','manifest.json','assets/brand/app-icon/apple-touch-icon.png','assets/brand/app-icon/icon-192.png','assets/brand/app-icon/icon-512.png','assets/brand/app-icon/icon-maskable-512.png','assets/brand/app-icon/favicon-32.png','js/player.js','js/figure.js','js/exercises.js','js/routines.js','js/sound.js','js/music.js','js/library.js','figure/thumbs/hip-flexor.png','figure/thumbs/hip-switch.png','figure/thumbs/hamstring-band.png','figure/thumbs/squat-hold.png','figure/thumbs/roll-quad.png','figure/thumbs/roll-calf.png','figure/thumbs/kneeling-sit.png','figure/thumbs/lunge-reach.png','figure/thumbs/child-pose.png','figure/thumbs/cat-cow.png','figure/thumbs/cross-body.png','figure/thumbs/doorway-chest.png','figure/thumbs/wrist-flexor.png','figure/thumbs/neck-side.png','figure/thumbs/down-dog.png','figure/thumbs/worlds-greatest.png','figure/thumbs/quad-stand.png','figure/thumbs/figure-four.png','vendor/three.module.min.js','figure/figure.json','figure/hero.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)));
});
