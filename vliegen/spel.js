/* Wolkenjager 3D: eigen vliegspel voor de Grote spelers.
   Je vliegt naar voren, ontwijkt rotsen, torens en luchtballonnen en schiet drones en ballonnen kapot.
   Alles wordt in de code gemaakt (vormen, geluid), three.js staat lokaal in ../turbosprint. */
import * as THREE from '../turbosprint/three.module.min.js';
import { maakJoystick } from './joystick.js';

const SPEL_ID = 'wolkenjager';
const XMAX = 7, YMIN = 1.6, YMAX = 10;
const VER = 170;               // hoe ver vooruit dingen verschijnen
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];

function maakGeluid(aan) {
  let ctx = null, sfx, ruis;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      sfx = ctx.createGain(); sfx.gain.value = .45; sfx.connect(ctx.destination);
      ruis = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = ruis.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
  }
  function toon(f, dur, type = 'square', vol = .15, naar = 0) {
    if (!ctx || !aan()) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (naar) o.frequency.exponentialRampToValueAtTime(naar, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(sfx); o.start(t); o.stop(t + dur + .02);
  }
  function knal(dur = .35, vol = .5) {
    if (!ctx || !aan()) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = ruis; f.type = 'lowpass'; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(120, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfx); s.start(t); s.stop(t + dur + .02);
  }
  return {
    init,
    schiet: () => toon(880, .07, 'square', .06, 440),
    boem: () => { knal(.45, .55); toon(120, .3, 'sawtooth', .12, 40); },
    raak: () => { knal(.6, .7); toon(200, .5, 'sawtooth', .15, 50); },
    ster: () => { toon(988, .08, 'triangle', .12); setTimeout(() => toon(1319, .12, 'triangle', .12), 70); },
    ring: () => { toon(660, .1, 'triangle', .12); setTimeout(() => toon(880, .1, 'triangle', .12), 80); setTimeout(() => toon(1175, .16, 'triangle', .12), 160); },
    hart: () => { toon(523, .1, 'triangle', .12); setTimeout(() => toon(784, .18, 'triangle', .12), 100); },
  };
}

const M = (c, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));

function maakVliegtuig(kleur) {
  const g = new THREE.Group();
  const romp = new THREE.Mesh(new THREE.CylinderGeometry(.42, .3, 3.2, 12), M(kleur)); romp.rotation.x = Math.PI / 2; g.add(romp);
  const neus = new THREE.Mesh(new THREE.ConeGeometry(.42, .7, 12), M('#ffffff')); neus.rotation.x = -Math.PI / 2; neus.position.z = -1.95; g.add(neus);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M('#7fd3ff', { transparent: true, opacity: .85 })); cockpit.position.set(0, .3, -.4); cockpit.scale.set(1, .9, 1.6); g.add(cockpit);
  const vleugel = new THREE.Mesh(new THREE.BoxGeometry(4.6, .1, .95), M('#ffffff')); vleugel.position.set(0, -.05, -.2); g.add(vleugel);
  for (const s of [-1, 1]) { const tip = new THREE.Mesh(new THREE.BoxGeometry(.5, .12, .95), M(kleur)); tip.position.set(s * 2.3, -.05, -.2); g.add(tip); }
  const staart = new THREE.Mesh(new THREE.BoxGeometry(1.7, .08, .5), M('#ffffff')); staart.position.set(0, .05, 1.4); g.add(staart);
  const vin = new THREE.Mesh(new THREE.BoxGeometry(.08, .75, .6), M(kleur)); vin.position.set(0, .4, 1.4); g.add(vin);
  const prop = new THREE.Group(); prop.position.z = -2.32;
  for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.12, 1.5, .05), M('#2b2b33')); b.rotation.z = i * Math.PI / 2; prop.add(b); }
  g.add(prop); g.userData.prop = prop;
  return g;
}

export function start(stage, api) {
  const store = api.store, S = k => SPEL_ID + '_' + k;
  let best = store.get(S('best'), 0);
  const geluid = maakGeluid(() => api.geluid());

  const wrap = document.createElement('div');
  wrap.className = 'wj';
  wrap.innerHTML = `<style>
.wj{position:absolute;inset:0;overflow:hidden;background:#8fd0ff;font-family:"Chakra Petch","Baloo 2",system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none}
.wj [hidden]{display:none!important}
.wj canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.wj-hud{position:absolute;top:8px;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));display:flex;align-items:center;gap:8px;pointer-events:none}
.wj-chip{background:rgba(10,14,24,.55);border-radius:12px;padding:3px 10px;font-weight:700;font-size:clamp(15px,2.8vw,20px);font-variant-numeric:tabular-nums}
.wj-sp{flex:1}
.wj-knop{pointer-events:auto;width:44px;height:44px;border-radius:14px;background:rgba(10,14,24,.55);color:#fff;font-size:18px;font-weight:700;display:grid;place-items:center;border:1px solid rgba(255,255,255,.15)}
.wj-pad{position:absolute;left:max(10px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(3,var(--k));grid-template-rows:repeat(3,var(--k));gap:6px;--k:clamp(52px,9vmin,78px)}
.wj-pad button,.wj-vuur{background:rgba(255,255,255,.28);border:2px solid rgba(255,255,255,.65);color:#fff;font-size:calc(var(--k)*.42);font-weight:900;border-radius:18px;display:grid;place-items:center;touch-action:none;-webkit-tap-highlight-color:transparent;box-shadow:0 4px 0 rgba(0,0,0,.18)}
.wj-pad button.aan,.wj-vuur.aan{background:rgba(255,255,255,.6);transform:translateY(2px)}
.wj-vuur{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));--k:clamp(52px,9vmin,78px);width:calc(var(--k)*1.75);height:calc(var(--k)*1.75);border-radius:50%;background:rgba(255,80,60,.55);border-color:#ffd0c8;font-size:calc(var(--k)*.38);line-height:1.05;text-align:center}
.wj-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;text-align:center;background:radial-gradient(ellipse at center,rgba(8,20,50,.35),rgba(8,20,50,.75));overflow:auto}
.wj-titel{font-size:clamp(32px,8vw,60px);font-weight:700;line-height:1;text-shadow:0 4px 0 #1a4fb8,0 8px 24px rgba(0,0,0,.35)}
.wj-titel b{color:#ffcf33}
.wj-tekst{max-width:560px;font-size:clamp(15px,2.4vw,19px);line-height:1.35;background:rgba(10,14,24,.5);border-radius:14px;padding:8px 14px}
.wj-go{background:linear-gradient(#3fd36a,#22a94a);color:#fff;font-weight:700;font-size:clamp(22px,4vw,30px);border-radius:18px;padding:12px 40px;box-shadow:0 6px 0 #157a33;border:0}
.wj-go:active{transform:translateY(3px);box-shadow:0 3px 0 #157a33}
.wj-top{display:grid;grid-template-columns:auto auto;gap:2px 14px;font-weight:700;font-size:16px;background:rgba(10,14,24,.5);border-radius:14px;padding:8px 16px}
.wj-flits{position:absolute;inset:0;background:#ff3b30;opacity:0;pointer-events:none;transition:opacity .35s}
@media (max-height:460px){.wj-tekst{font-size:14px;padding:6px 10px}.wj-titel{font-size:34px}.wj-ov{gap:8px;padding:8px}.wj-top{font-size:14px;padding:4px 12px}}
</style>
<div class="wj-hud" hidden><span class="wj-chip wj-hart">❤️❤️❤️</span><span class="wj-chip wj-pt">0</span><span class="wj-sp"></span><button class="wj-knop wj-pz" aria-label="Pauze">❚❚</button></div>
<button class="wj-vuur" hidden aria-label="Schieten">💥<br>VUUR</button>
<div class="wj-flits"></div>
<div class="wj-ov"></div>`;
  stage.appendChild(wrap);
  const $ = s => wrap.querySelector(s);
  const hud = $('.wj-hud'), joy = maakJoystick(wrap, { opStart: () => geluid.init() }), pad = { set hidden(v) { joy.toon(!v); } }, vuur = $('.wj-vuur'), ov = $('.wj-ov'), flits = $('.wj-flits');

  /* ---------- 3D ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
  wrap.insertBefore(renderer.domElement, wrap.firstChild);
  const scene = new THREE.Scene();
  const LUCHT = new THREE.Color('#8fd0ff');
  scene.background = LUCHT; scene.fog = new THREE.Fog(LUCHT, 70, VER - 10);
  const camera = new THREE.PerspectiveCamera(62, 1, .1, 400);
  scene.add(new THREE.HemisphereLight('#ffffff', '#5b8f3a', 1.1));
  const zon = new THREE.DirectionalLight('#ffffff', 1.1); zon.position.set(-20, 40, 10); scene.add(zon);

  // grond: velden met een scrollende textuur
  const tc = document.createElement('canvas'); tc.width = tc.height = 256; const tx = tc.getContext('2d');
  const VELD = ['#6cc04a', '#7dcc55', '#5fb043', '#a6d65a', '#e2cf6a', '#79c24f'];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { tx.fillStyle = pick(VELD); tx.fillRect(x * 64, y * 64, 64, 64); }
  tx.strokeStyle = 'rgba(0,0,0,.08)'; tx.lineWidth = 2; for (let i = 0; i <= 4; i++) { tx.beginPath(); tx.moveTo(i * 64, 0); tx.lineTo(i * 64, 256); tx.stroke(); tx.beginPath(); tx.moveTo(0, i * 64); tx.lineTo(256, i * 64); tx.stroke(); }
  const gtex = new THREE.CanvasTexture(tc); gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping; gtex.repeat.set(8, 16); gtex.magFilter = THREE.NearestFilter;
  const grond = new THREE.Mesh(new THREE.PlaneGeometry(240, 480), new THREE.MeshLambertMaterial({ map: gtex }));
  grond.rotation.x = -Math.PI / 2; grond.position.set(0, 0, -200); scene.add(grond);
  // rivier
  const rivier = new THREE.Mesh(new THREE.PlaneGeometry(9, 480), M('#3aa0ff')); rivier.rotation.x = -Math.PI / 2; rivier.position.set(-16, .02, -200); scene.add(rivier);

  // decor: bomen en wolken die meeschuiven
  const decor = [];
  const boomGeo = new THREE.ConeGeometry(1.4, 3.6, 8), stamGeo = new THREE.CylinderGeometry(.25, .3, 1, 6);
  function maakBoom() { const g = new THREE.Group(); const k = new THREE.Mesh(boomGeo, M(pick(['#2e8b3a', '#3aa64a', '#24763a']))); k.position.y = 2.6; g.add(k); const s = new THREE.Mesh(stamGeo, M('#7a4a22')); s.position.y = .5; g.add(s); return g; }
  function maakWolk() { const g = new THREE.Group(), m = M('#ffffff', { transparent: true, opacity: .92 }); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(rnd(1.4, 2.4), 10, 8), m); b.position.set(i * 1.9 - 3, rnd(-.4, .5), rnd(-.8, .8)); g.add(b); } return g; }
  for (let i = 0; i < 70; i++) { const b = maakBoom(); const kant = Math.random() < .5 ? -1 : 1; b.position.set(kant * rnd(14, 60), 0, -rnd(0, VER)); b.scale.setScalar(rnd(.8, 1.5)); scene.add(b); decor.push({ o: b, x: () => (Math.random() < .5 ? -1 : 1) * rnd(14, 60), y: 0 }); }
  for (let i = 0; i < 14; i++) { const w = maakWolk(); w.position.set(rnd(-40, 40), rnd(16, 26), -rnd(0, VER)); scene.add(w); decor.push({ o: w, x: () => rnd(-40, 40), y: rnd(16, 26), traag: .6 }); }

  const speler = maakVliegtuig('#ff4b3e'); scene.add(speler);

  /* ---------- dingen in de lucht ---------- */
  const dingen = [], kogels = [], deeltjes = [];
  const kogelGeo = new THREE.SphereGeometry(.18, 8, 6), kogelMat = new THREE.MeshBasicMaterial({ color: '#fff36b' });
  function rots(x) { const h = rnd(6, 13), g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(rnd(.8, 1.3), rnd(1.8, 2.6), h, 7), M(pick(['#8d8f99', '#7c7f8a', '#9a8f80']))); m.position.y = h / 2; g.add(m);
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.6, 7), M('#5fb043')); top.position.y = h + .5; g.add(top); g.position.x = x; return { o: g, soort: 'rots', r: 1.6, h, vast: true }; }
  function toren(x) { const h = rnd(9, 14), g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), M(pick(['#e0c7a0', '#d98f6a', '#c9d4e6']))); m.position.y = h / 2; g.add(m);
    const d = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.2, 4), M('#a8322d')); d.position.y = h + 1.1; d.rotation.y = Math.PI / 4; g.add(d);
    for (let y = 2; y < h - 1; y += 2.2) { const r = new THREE.Mesh(new THREE.BoxGeometry(2.25, .6, .5), M('#3b6fb6')); r.position.set(0, y, -.9); g.add(r); }
    g.position.x = x; return { o: g, soort: 'toren', r: 1.5, h, vast: true }; }
  function luchtballon(x, y) { const g = new THREE.Group(), kl = pick(['#ff4b3e', '#ffc61a', '#9b4dea', '#2f7cf6', '#ff8a1e']);
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.7, 14, 10), M(kl)); b.scale.y = 1.2; g.add(b);
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.55, .18, 6, 16), M('#ffffff')); band.rotation.x = Math.PI / 2; band.position.y = -.4; g.add(band);
    const mand = new THREE.Mesh(new THREE.BoxGeometry(.8, .6, .8), M('#8b5a2b')); mand.position.y = -2.6; g.add(mand);
    g.position.set(x, y, 0); return { o: g, soort: 'luchtballon', r: 1.7, leven: 3, punten: 50, bob: rnd(0, 6) }; }
  function drone(x, y) { const g = new THREE.Group(); const lijf = new THREE.Mesh(new THREE.BoxGeometry(1.4, .5, 1.4), M('#3a3f4c')); g.add(lijf);
    const oog = new THREE.Mesh(new THREE.SphereGeometry(.28, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3b30' })); oog.position.set(0, 0, .72); g.add(oog);
    const rotors = []; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, .9), M('#22252e')); arm.position.set(a * .7, .1, b * .7); arm.rotation.y = a * b * Math.PI / 4; g.add(arm);
      const r = new THREE.Mesh(new THREE.BoxGeometry(1, .04, .14), M('#cfd6e4')); r.position.set(a * 1, .3, b * 1); g.add(r); rotors.push(r); }
    g.position.set(x, y, 0); return { o: g, soort: 'drone', r: 1.2, leven: 1, punten: 30, rotors, dx: rnd(1.5, 3) * (Math.random() < .5 ? -1 : 1) }; }
  function ballon(x, y) { const kl = pick(['#ff4b3e', '#ffc61a', '#2fb34a', '#2f7cf6', '#ff5fa2']); const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(.7, 12, 10), M(kl)); b.scale.y = 1.2; g.add(b);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.4, 4), M('#ffffff')); t.position.y = -1.4; g.add(t);
    g.position.set(x, y, 0); return { o: g, soort: 'ballon', r: .9, leven: 1, punten: 10, bob: rnd(0, 6), zacht: true }; }
  function ster(x, y) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? .35 : .8; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .25, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color: '#ffd23f', emissive: '#7a5a00' })); m.position.set(x, y, 0); return { o: m, soort: 'ster', r: 1.1, pak: true }; }
  function ring(x, y) { const m = new THREE.Mesh(new THREE.TorusGeometry(2.4, .28, 8, 28), new THREE.MeshLambertMaterial({ color: '#3cff8f', emissive: '#0a6a30' })); m.position.set(x, y, 0); return { o: m, soort: 'ring', r: 2.4, ring: true }; }
  function hartje(x, y) { const sh = new THREE.Shape(); sh.moveTo(0, -.8); sh.bezierCurveTo(-1.2, .1, -.6, .9, 0, .4); sh.bezierCurveTo(.6, .9, 1.2, .1, 0, -.8);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color: '#ff3b6b', emissive: '#6a0020' })); m.position.set(x, y, 0); return { o: m, soort: 'hart', r: 1.1, pak: true }; }

  function zet(d, z) { d.o.position.z = z; scene.add(d.o); dingen.push(d); }
  let volgendeZ = -60;
  function vulTot(zVer) {
    while (volgendeZ > zVer) {
      const z = volgendeZ, lvl = Math.min(1, afstand / 3000);
      const r = Math.random();
      if (r < .22) zet(Math.random() < .55 ? rots(rnd(-XMAX, XMAX)) : toren(rnd(-XMAX, XMAX)), z);
      else if (r < .34) zet(luchtballon(rnd(-XMAX + 1, XMAX - 1), rnd(3.5, 8.5)), z);
      else if (r < .5 + lvl * .1) zet(drone(rnd(-XMAX, XMAX), rnd(2.5, 9)), z);
      else if (r < .66) { const x = rnd(-XMAX, XMAX), y = rnd(2.5, 9); for (let i = 0; i < 3; i++) zet(ballon(clamp(x + rnd(-2, 2), -XMAX, XMAX), clamp(y + rnd(-1.5, 1.5), YMIN, YMAX)), z - i * 3); }
      else if (r < .82) { const x = rnd(-XMAX + 1, XMAX - 1), y = rnd(3, 8.5); for (let i = 0; i < 5; i++) zet(ster(x + Math.sin(i) * 1.5, y), z - i * 3.5); }
      else if (r < .94) zet(ring(rnd(-XMAX + 2, XMAX - 2), rnd(3.5, 8)), z);
      else if (levens < 3) zet(hartje(rnd(-XMAX + 1, XMAX - 1), rnd(3, 8)), z); else zet(ster(rnd(-XMAX, XMAX), rnd(3, 8)), z);
      if (Math.random() < .25 + lvl * .25) zet(Math.random() < .5 ? rots(rnd(-XMAX, XMAX)) : drone(rnd(-XMAX, XMAX), rnd(2.5, 9)), z - rnd(6, 12));
      volgendeZ -= rnd(15, 24) - lvl * 6;
    }
  }
  function weg(d) { scene.remove(d.o); d.o.traverse(n => { if (n.geometry && n.geometry !== boomGeo && n.geometry !== stamGeo) n.geometry.dispose(); }); }
  function ontplof(p, kleur, n = 18) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.3, .3, .3), new THREE.MeshBasicMaterial({ color: i % 3 ? kleur : '#ffb020' })); m.position.copy(p);
      scene.add(m); deeltjes.push({ o: m, v: new THREE.Vector3(rnd(-8, 8), rnd(-4, 9), rnd(-6, 6)), t: rnd(.5, .9) }); } }

  /* ---------- besturing ---------- */
  const knop = { links: 0, rechts: 0, op: 0, neer: 0, vuur: 0 };
  function houd(el, k) {
    const aan = e => { e.preventDefault(); geluid.init(); knop[k] = 1; el.classList.add('aan'); try { el.setPointerCapture(e.pointerId); } catch (_) {} };
    const uit = () => { knop[k] = 0; el.classList.remove('aan'); };
    el.addEventListener('pointerdown', aan); el.addEventListener('pointerup', uit); el.addEventListener('pointercancel', uit); el.addEventListener('lostpointercapture', uit);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  houd(vuur, 'vuur');
  const TOETS = { ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', ArrowUp: 'op', KeyW: 'op', ArrowDown: 'neer', KeyS: 'neer', Space: 'vuur', Enter: 'vuur' };
  const kd = e => { const k = TOETS[e.code]; if (k && staat === 'spel') { knop[k] = 1; e.preventDefault(); } if (e.code === 'Escape' || e.code === 'KeyP') { if (staat === 'spel') pauze(); else if (staat === 'pauze') verder(); } };
  const ku = e => { const k = TOETS[e.code]; if (k) knop[k] = 0; };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  $('.wj-pz').onclick = () => { if (staat === 'spel') pauze(); };

  /* ---------- spelstaat ---------- */
  let staat = 'menu', snelheid, afstand, punten, levens, onkw, herlaad, vx, vy, tijd = 0, sterren, raakT;
  const pos = new THREE.Vector3();
  function nieuw() {
    for (const d of dingen) weg(d); dingen.length = 0; for (const k of kogels) scene.remove(k.o); kogels.length = 0;
    snelheid = 22; afstand = 0; punten = 0; levens = 3; onkw = 0; herlaad = 0; vx = 0; vy = 0; sterren = 0; raakT = 0; volgendeZ = -60;
    pos.set(0, 5, 0); vulTot(-VER); tekenHud();
  }
  function tekenHud() { $('.wj-hart').textContent = '❤️'.repeat(Math.max(0, levens)) + '🤍'.repeat(Math.max(0, 3 - levens)); $('.wj-pt').textContent = '⭐ ' + Math.round(punten); }
  function toonSpel(aan) { hud.hidden = pad.hidden = vuur.hidden = !aan; }
  function topLijst() { const l = api.top4 ? api.top4(SPEL_ID) : []; return l.length ? `<div class="wj-top">${l.map((e, i) => `<span>${i + 1}. ${esc(e.n)}</span><span>${e.s == null ? '–' : e.s}</span>`).join('')}</div>` : ''; }
  function menu() {
    staat = 'menu'; toonSpel(false); ov.hidden = false;
    ov.innerHTML = `<div class="wj-titel">Wolken<b>jager</b></div>
      <div class="wj-tekst">Vlieg zo ver als je kunt! Stuur met de joystick links onderin (duim erop en schuiven) en houd 💥 <b>VUUR</b> ingedrukt om te schieten. Ontwijk rotsen en torens, schiet drones en ballonnen kapot, pak sterren en vlieg door de groene ringen. Op de computer: pijltjestoetsen en spatie.</div>
      ${topLijst()}<button class="wj-go">Opstijgen</button>`;
    ov.querySelector('.wj-go').onclick = () => { geluid.init(); nieuw(); ov.hidden = true; toonSpel(true); staat = 'spel'; };
  }
  function pauze() { staat = 'pauze'; for (const k in knop) knop[k] = 0; ov.hidden = false; ov.innerHTML = `<div class="wj-titel">Pauze</div><button class="wj-go">Verder</button><button class="wj-knop" style="width:auto;padding:0 18px">Stoppen</button>`;
    ov.querySelector('.wj-go').onclick = verder; ov.querySelector('.wj-knop').onclick = () => afgelopen(); }
  function verder() { ov.hidden = true; staat = 'spel'; }
  function afgelopen() {
    staat = 'klaar'; toonSpel(false); for (const k in knop) knop[k] = 0;
    const score = Math.round(punten + afstand / 10); const record = score > best; if (record) { best = score; store.set(S('best'), best); }
    if (api.addScore && score > 0) api.addScore(SPEL_ID, score); if (api.record) api.record(best);
    setTimeout(() => {
      ov.hidden = false;
      ov.innerHTML = `<div class="wj-titel">${record ? 'Nieuw <b>record!</b>' : 'Geland!'}</div>
        <div class="wj-tekst">Je vloog <b>${Math.round(afstand)} meter</b> en scoorde <b>${score} punten</b>.<br>${sterren} sterren gepakt.</div>${topLijst()}
        <button class="wj-go">Nog een keer</button>`;
      ov.querySelector('.wj-go').onclick = () => { nieuw(); ov.hidden = true; toonSpel(true); staat = 'spel'; };
    }, 900);
  }
  function aua() {
    if (onkw > 0) return; levens--; onkw = 1.6; raakT = .5; geluid.raak(); flits.style.transition = 'none'; flits.style.opacity = .45; requestAnimationFrame(() => { flits.style.transition = 'opacity .5s'; flits.style.opacity = 0; });
    if (navigator.vibrate) try { navigator.vibrate(120); } catch (_) {}
    tekenHud(); if (levens <= 0) { ontplof(speler.position.clone(), '#ff4b3e', 30); speler.visible = false; afgelopen(); }
  }

  /* ---------- lus ---------- */
  let vorige = performance.now(), raf = 0, dood = false;
  function stap(dt) {
    tijd += dt;
    if (staat === 'spel') {
      snelheid = Math.min(46, 22 + afstand / 140);
      const dz = snelheid * dt; afstand += dz;
      // sturen
      const sx = clamp(knop.rechts - knop.links + joy.x, -1, 1), sy = clamp(knop.op - knop.neer + joy.y, -1, 1);
      const kk = Math.min(1, dt * 6); vx += (sx * 12 - vx) * kk; vy += (sy * 9 - vy) * kk;
      pos.x = clamp(pos.x + vx * dt, -XMAX, XMAX); pos.y = clamp(pos.y + vy * dt, YMIN, YMAX);
      if (pos.x === -XMAX || pos.x === XMAX) vx = 0; if (pos.y === YMIN || pos.y === YMAX) vy = 0;
      // schieten
      herlaad -= dt; if (knop.vuur && herlaad <= 0) { herlaad = .16; geluid.schiet();
        for (const s of [-1, 1]) { const k = new THREE.Mesh(kogelGeo, kogelMat); k.position.set(pos.x + s * 1.2, pos.y - .05, pos.z - 1); scene.add(k); kogels.push({ o: k, t: 1.3 }); } }
      // wereld schuift naar de speler
      for (const d of dingen) {
        d.o.position.z += dz;
        if (d.soort === 'drone') { d.o.position.x += d.dx * dt; if (Math.abs(d.o.position.x) > XMAX) d.dx *= -1; for (const r of d.rotors) r.rotation.y += dt * 30; }
        if (d.bob != null) d.o.position.y += Math.sin(tijd * 2 + d.bob) * dt * .6;
        if (d.pak || d.ring) d.o.rotation.y += dt * (d.ring ? .6 : 2.5);
      }
      for (const dc of decor) { dc.o.position.z += dz * (dc.traag || 1); if (dc.o.position.z > 12) { dc.o.position.z -= VER + 12; dc.o.position.x = dc.x(); } }
      gtex.offset.y += dz / 480 * 16 / 1; rivier.position.z = -200;
      // kogels
      for (let i = kogels.length - 1; i >= 0; i--) { const k = kogels[i]; k.o.position.z -= 90 * dt; k.t -= dt; let raak = false;
        for (let j = dingen.length - 1; j >= 0; j--) { const d = dingen[j]; if (d.pak || d.ring) continue; const p = d.o.position;
          if (d.vast) { if (Math.abs(k.o.position.x - p.x) < d.r && k.o.position.y < d.h + 1 && Math.abs(k.o.position.z - p.z) < 1.6) { raak = true; break; } continue; }
          if (k.o.position.distanceTo(p) < d.r + .3) { raak = true; d.leven--; if (d.leven <= 0) { punten += d.punten; ontplof(p.clone(), d.o.children[0] ? d.o.children[0].material.color.getStyle() : '#fff', d.soort === 'ballon' ? 10 : 22); geluid.boem(); weg(d); dingen.splice(j, 1); tekenHud(); }
            else { d.o.scale.setScalar(.92); setTimeout(() => d.o.scale.setScalar(1), 80); } break; } }
        if (raak || k.t <= 0) { scene.remove(k.o); kogels.splice(i, 1); } }
      // botsen en pakken
      for (let j = dingen.length - 1; j >= 0; j--) { const d = dingen[j], p = d.o.position;
        if (p.z > 3) { weg(d); dingen.splice(j, 1); continue; }
        if (Math.abs(p.z - pos.z) > 2.2) continue;
        if (d.ring) { if (!d.gehad && Math.hypot(p.x - pos.x, p.y - pos.y) < d.r - .2) { d.gehad = 1; punten += 25; geluid.ring(); d.o.material.color.set('#ffffff'); tekenHud(); } continue; }
        if (d.vast) { if (Math.abs(p.x - pos.x) < d.r + .9 && pos.y < d.h + .6) { aua(); } continue; }
        const dist = Math.hypot(p.x - pos.x, (p.y - pos.y) * 1.3);
        if (d.pak) { if (dist < d.r + 1) { if (d.soort === 'hart') { levens = Math.min(3, levens + 1); geluid.hart(); } else { punten += 5; sterren++; geluid.ster(); } weg(d); dingen.splice(j, 1); tekenHud(); } continue; }
        if (dist < d.r + .7) { if (d.zacht) { punten += 2; ontplof(p.clone(), '#ffffff', 8); geluid.boem(); weg(d); dingen.splice(j, 1); tekenHud(); } else { aua(); ontplof(p.clone(), '#888', 14); weg(d); dingen.splice(j, 1); } } }
      vulTot(-VER - 0);
      for (const d of dingen) if (d.o.position.z < -VER - 40) {} // niets
      volgendeZ += dz;
      if (onkw > 0) { onkw -= dt; speler.visible = Math.floor(tijd * 12) % 2 === 0 || onkw <= 0; } else speler.visible = levens > 0;
      $('.wj-pt').textContent = '⭐ ' + Math.round(punten + afstand / 10);
    }
    // vliegtuig en camera
    speler.position.copy(pos);
    speler.rotation.z = -vx * .05; speler.rotation.x = vy * .035; speler.userData.prop.rotation.z += dt * 40;
    if (staat === 'menu') { speler.position.set(Math.sin(tijd * .8) * 2, 5 + Math.sin(tijd * 1.3) * .6, 0); speler.rotation.z = -Math.cos(tijd * .8) * .3; for (const dc of decor) { dc.o.position.z += dt * 12; if (dc.o.position.z > 12) dc.o.position.z -= VER + 12; } gtex.offset.y += dt * 12 / 480 * 16; }
    const port = stage.clientHeight > stage.clientWidth;
    camera.position.set(speler.position.x * .6, speler.position.y + (port ? 4.2 : 3.2), port ? 13 : 10.5);
    camera.lookAt(speler.position.x * .8, speler.position.y + .6, -12);
    if (raakT > 0) { raakT -= dt; camera.position.x += rnd(-.3, .3); camera.position.y += rnd(-.3, .3); }
    for (let i = deeltjes.length - 1; i >= 0; i--) { const q = deeltjes[i]; q.t -= dt; q.v.y -= 14 * dt; q.o.position.addScaledVector(q.v, dt); q.o.rotation.x += dt * 5; if (q.t <= 0) { scene.remove(q.o); q.o.geometry.dispose(); deeltjes.splice(i, 1); } }
  }
  function lus(t) { if (dood) return; const dt = Math.min(.05, (t - vorige) / 1000); vorige = t; stap(dt); renderer.render(scene, camera); raf = requestAnimationFrame(lus); }
  function maat() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = h > w ? 75 : 62; camera.updateProjectionMatrix(); }
  const ro = new ResizeObserver(maat); ro.observe(stage); maat();
  if (api.record) api.record(best);
  nieuw(); menu(); raf = requestAnimationFrame(lus);
  // voor tests
  stage._wj = { joy, get staat() { return staat; }, get afstand() { return afstand; }, get punten() { return punten; }, get levens() { return levens; }, knop };
  return () => { dood = true; cancelAnimationFrame(raf); ro.disconnect(); joy.weg(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); renderer.dispose(); wrap.remove(); delete stage._wj; };
}
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
