// Offline-cache van de spellen. Eerst internet (dan krijg je altijd de nieuwste versie), anders de bewaarde versie,
// zodat de app ook in vliegtuigmodus opstart. Verhoog VERSIE na elke update: dan worden alle bestanden opnieuw klaargezet.
const VERSIE='spellen-v93';
const BESTANDEN=['./','index.html','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','turbosprint/spel.js','turbosprint/three.module.min.js','vliegen/spel.js','vliegen/joystick.js','vliegen/bovenaf.js','werpen/spel.js','werpen/planck.mjs','parachute/spel.js','feest/spel.js','kronkel/spel.js','landjepik/spel.js','schaken/spel.js','dammen/spel.js','kleurcode/spel.js','dag/streak.js','dag/kader.js','dag/sudoku.js','dag/vlakken.js','dag/binair.js','dag/tulpen.js','dag/smelt.js','puzzels/foto1.jpg','puzzels/foto2.jpg','puzzels/foto3.jpg','puzzels/foto4.jpg','puzzels/foto5.jpg','puzzels/foto6.jpg','puzzels/samen-bouwen.jpg','img/voetbal.webp','img/mollen.webp','img/doolhof.webp','img/doolhof-klein.webp','img/autootje.webp','img/sorteren.webp','img/race.webp','img/zeeslag.webp','img/taart.webp','img/xylofoon.webp','img/nietbij.webp','img/patroon.webp','img/schaduw.webp','img/rijmen.webp','img/rijmen-klein.webp','img/mollen-klein.webp'];
// Gedeelde bestanden van de familiepagina (inlog, speeltijd, updates): ook klaarzetten, maar een fout hier blokkeert niets
const GEDEELD=['../sessie.js','../speeltijd.js','../updates.js','https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm'];
// Vaste versies van bibliotheken en lettertypes: eerst uit de cache (sneller, en ze veranderen niet)
const VAST=/^https:\/\/(cdn\.jsdelivr\.net|fonts\.gstatic\.com)\//;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(VERSIE).then(c=>Promise.all([
  c.addAll(BESTANDEN.map(u=>new Request(u,{cache:'no-cache'}))),
  ...GEDEELD.map(u=>c.add(new Request(u,{cache:'no-cache'})).catch(()=>{}))])))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('spellen-')&&n!==VERSIE).map(n=>caches.delete(n)))));self.clients.claim()});
// ?v=… (van updates.js) hoort niet bij de naam in de cache, anders een extra kopie van index.html bij elke updatecontrole
const sleutel=url=>{const u=new URL(url);if(u.origin===self.location.origin){u.searchParams.delete('v');u.hash=''}return u.href};
const bewaar=(k,r)=>{if(r&&(r.ok||r.type==='opaque')){const kopie=r.clone();caches.open(VERSIE).then(c=>c.put(k,kopie)).catch(()=>{})}return r};
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||r.url.includes('supabase.co')||r.url.startsWith('https://esm.sh/'))return; // gegevens en online spelen: altijd live
  if(r.cache==='no-store')return; // updatecontrole: altijd vers; zonder internet mislukt die gewoon
  const k=sleutel(r.url),nav=r.mode==='navigate';
  const uitCache=()=>caches.match(k).then(c=>c||(nav?caches.match(new URL('index.html',self.location).href):undefined));
  if(VAST.test(r.url)){e.respondWith(caches.match(k).then(c=>c||fetch(r).then(x=>bewaar(k,x))));return}
  const net=fetch(r,{cache:'no-cache'}).then(x=>bewaar(k,x));
  e.respondWith(new Promise(klaar=>{
    let af=false;const geef=x=>{if(!af&&x){af=true;klaar(x)}};
    if(nav)setTimeout(()=>uitCache().then(geef),4000); // trage verbinding bij openen: na 4 s de bewaarde versie
    net.then(geef,()=>uitCache().then(c=>{if(c)geef(c);else if(!af){af=true;klaar(Response.error())}}));
  }));
});
