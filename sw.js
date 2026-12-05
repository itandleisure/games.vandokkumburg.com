// Offline-cache: verhoog VERSIE na elke update zodat de tablet de nieuwe versie ophaalt.
const VERSIE='spellen-v90';
const BESTANDEN=['./','index.html','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','turbosprint/spel.js','turbosprint/three.module.min.js','vliegen/spel.js','vliegen/joystick.js','vliegen/bovenaf.js','werpen/spel.js','werpen/planck.mjs','parachute/spel.js','feest/spel.js','kronkel/spel.js','landjepik/spel.js','schaken/spel.js','dammen/spel.js','kleurcode/spel.js','dag/streak.js','dag/kader.js','dag/sudoku.js','dag/vlakken.js','dag/binair.js','dag/tulpen.js','dag/smelt.js','puzzels/foto1.jpg','puzzels/foto2.jpg','puzzels/foto3.jpg','puzzels/foto4.jpg','puzzels/foto5.jpg','puzzels/foto6.jpg','puzzels/samen-bouwen.jpg','img/voetbal.webp','img/mollen.webp','img/doolhof.webp','img/doolhof-klein.webp','img/autootje.webp','img/sorteren.webp','img/race.webp','img/zeeslag.webp','img/taart.webp','img/xylofoon.webp','img/nietbij.webp','img/patroon.webp','img/schaduw.webp','img/rijmen.webp','img/rijmen-klein.webp','img/mollen-klein.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSIE).then(c=>c.addAll(BESTANDEN)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('spellen-')&&n!==VERSIE).map(n=>caches.delete(n)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const kopie=r.clone();caches.open(VERSIE).then(c=>c.put(e.request,kopie)).catch(()=>{});return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
});
