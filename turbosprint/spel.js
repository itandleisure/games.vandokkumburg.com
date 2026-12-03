/* Turbosprint 3D: eigen endless runner voor de Grote spelers.
   Alles staat lokaal (three.js in deze map, geen plaatjes of geluidsbestanden van buiten),
   zodat het spel ook zonder internet werkt. Vormen, geluid en muziek worden in de code gemaakt. */
import * as THREE from './three.module.min.js';
import { maakJoystick } from '../vliegen/joystick.js';

const SPEL_ID = 'turbosprint';
const LANES = [-2.2, 0, 2.2];
const G = 30;                 // zwaartekracht
const SPRONG = 10.2, SUPERSPRONG = 14.5;
const SPAWN_VER = 125;        // hoe ver vooruit obstakels verschijnen
const SEG = 40, NSEG = 6;     // straatstukken met huizen

/* Poppetjes: allemaal zelf ontworpen, vrij te spelen met munten */
const SKINS = [
  { id: 'sprinter', naam: 'Sprinter', prijs: 0, shirt: '#ff7a1a', broek: '#24324f', pet: '#1c86ff', schoen: '#ffffff', huid: '#f2c29b', accent: '#ffd23f' },
  { id: 'ninja', naam: 'Ninja', prijs: 300, shirt: '#22252e', broek: '#22252e', pet: '#22252e', schoen: '#3a3f4c', huid: '#f2c29b', accent: '#e63946', extra: 'band' },
  { id: 'astronaut', naam: 'Astronaut', prijs: 700, shirt: '#f4f6fb', broek: '#dfe4ee', pet: '#f4f6fb', schoen: '#8a93a8', huid: '#f2c29b', accent: '#ff7a1a', extra: 'helm' },
  { id: 'robot', naam: 'Robot', prijs: 1200, shirt: '#9aa7bd', broek: '#6c7890', pet: '#9aa7bd', schoen: '#3c4456', huid: '#b9c4d6', accent: '#29e0ff', extra: 'antenne' },
  { id: 'draak', naam: 'Draak', prijs: 2000, shirt: '#3fbf5f', broek: '#2c8d45', pet: '#3fbf5f', schoen: '#1f6b33', huid: '#58d27a', accent: '#ffcf33', extra: 'draak' },
  { id: 'goud', naam: 'Gouden Kampioen', prijs: 4000, shirt: '#ffc928', broek: '#e0a800', pet: '#ffd95a', schoen: '#fff1b0', huid: '#f2c29b', accent: '#ffffff', extra: 'kroon', glans: true },
];
const POWERS = {
  magneet: { naam: 'Magneet', kleur: '#ff4d6d', icoon: '🧲' },
  veren: { naam: 'Veerschoenen', kleur: '#38d96b', icoon: '👟' },
  schild: { naam: 'Schild', kleur: '#3aa0ff', icoon: '🛡️' },
  dubbel: { naam: 'Dubbele munten', kleur: '#ffcf33', icoon: '✖️2' },
};
const UPG_PRIJS = [250, 600, 1200];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ================= Geluid: alles gesynthetiseerd ================= */
function maakGeluid(aan) {
  let ctx = null, master, muziekG, sfxG, ruis, timer = null, stap = 0, volgende = 0, muziekAan = false;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = .9; master.connect(ctx.destination);
      muziekG = ctx.createGain(); muziekG.gain.value = .0; muziekG.connect(master);
      sfxG = ctx.createGain(); sfxG.gain.value = .55; sfxG.connect(master);
      ruis = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = ruis.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
  }
  function toon(f, dur, type = 'square', vol = .2, t = 0, naar = 0, dest = sfxG) {
    if (!ctx || !aan()) return;
    const w = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, w); if (naar) o.frequency.exponentialRampToValueAtTime(naar, w + dur);
    g.gain.setValueAtTime(vol, w); g.gain.exponentialRampToValueAtTime(.0008, w + dur);
    o.connect(g).connect(dest); o.start(w); o.stop(w + dur + .02);
  }
  function sis(dur, vol = .2, t = 0, filt = 'highpass', fr = 6000, dest = sfxG, abs = false) {
    if (!ctx || !aan()) return;
    const w = abs ? t : ctx.currentTime + t, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruis; f.type = filt; f.frequency.value = fr;
    g.gain.setValueAtTime(vol, w); g.gain.exponentialRampToValueAtTime(.0008, w + dur);
    s.connect(f).connect(g).connect(dest); s.start(w, Math.random() * .5); s.stop(w + dur + .02);
  }
  function noot(f, dur, type, vol, w, dest) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, w); g.gain.linearRampToValueAtTime(vol, w + .01); g.gain.exponentialRampToValueAtTime(.0008, w + dur);
    o.connect(g).connect(dest); o.start(w); o.stop(w + dur + .02);
  }
  function kick(w) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, w); o.frequency.exponentialRampToValueAtTime(42, w + .16);
    g.gain.setValueAtTime(.9, w); g.gain.exponentialRampToValueAtTime(.001, w + .22);
    o.connect(g).connect(muziekG); o.start(w); o.stop(w + .25);
  }
  /* Vrolijk eigen deuntje: C - Am - F - G, 124 bpm */
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const AKK = [[48, 52, 55, 60], [45, 48, 52, 57], [41, 45, 48, 53], [43, 47, 50, 55]];
  const MELO = [72, -1, 76, 79, -1, 76, 74, -1, 72, -1, 69, 72, -1, -1, 67, -1, 69, -1, 72, 76, -1, 72, 69, -1, 65, -1, 69, 72, -1, 74, 72, -1,
    65, -1, 69, 72, -1, 77, 76, -1, 72, -1, 74, -1, 76, -1, 74, -1, 67, -1, 71, 74, -1, 79, 77, -1, 76, -1, 74, -1, 71, -1, 74, -1];
  function plan() {
    const sp = 60 / 124 / 4;
    while (volgende < ctx.currentTime + .15) {
      const w = volgende, s = stap % 64, akk = AKK[(s / 16) | 0], tel = s % 16;
      if (muziekAan && aan()) {
        if (tel % 4 === 0) kick(w);
        if (tel === 4 || tel === 12) sis(.14, .35, w, 'bandpass', 1800, muziekG, true);
        if (tel % 2 === 1) sis(.04, .12, w, 'highpass', 8000, muziekG, true);
        if (tel % 2 === 0) noot(hz(akk[0] - 12 + (tel % 8 === 6 ? 12 : 0)), sp * 1.8, 'triangle', .5, w, muziekG);
        noot(hz(akk[tel % 4] + 12), sp * .9, 'square', .045, w, muziekG);
        const m = MELO[s]; if (m > 0) noot(hz(m), sp * 2.6, 'triangle', .16, w, muziekG);
      }
      volgende += sp; stap++;
    }
  }
  return {
    init,
    muziek(aanzetten) {
      init(); if (!ctx) return;
      muziekAan = aanzetten;
      muziekG.gain.cancelScheduledValues(ctx.currentTime);
      muziekG.gain.linearRampToValueAtTime(aanzetten ? .16 : 0, ctx.currentTime + .4);
      if (aanzetten && !timer) { volgende = ctx.currentTime + .05; timer = setInterval(plan, 30); }
    },
    munt(n) { const f = 988 * Math.pow(1.03, Math.min(n, 12)); toon(f, .07, 'square', .12); toon(f * 1.335, .16, 'square', .1, .06); },
    spring() { toon(320, .22, 'sine', .3, 0, 760); },
    super() { toon(260, .35, 'sine', .3, 0, 1100); toon(520, .3, 'triangle', .12, .05, 1600); },
    rol() { sis(.3, .25, 0, 'bandpass', 900); },
    land() { toon(120, .1, 'sine', .35, 0, 60); },
    stoot() { toon(180, .16, 'square', .2, 0, 90); sis(.12, .2, 0, 'lowpass', 800); },
    botsing() { sis(.6, .6, 0, 'lowpass', 1500); toon(220, .5, 'sawtooth', .25, 0, 40); },
    kracht() { [523, 659, 784, 1047].forEach((f, i) => toon(f, .14, 'square', .12, i * .06)); },
    schild() { sis(.4, .4, 0, 'bandpass', 2500); toon(880, .3, 'triangle', .2, 0, 220); },
    koop() { [784, 988, 1175, 1568].forEach((f, i) => toon(f, .18, 'triangle', .2, i * .08)); },
    record() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => toon(f, .22, 'square', .12, i * .11)); },
    klik() { toon(660, .05, 'triangle', .15); },
    pauze() { if (ctx && ctx.state === 'running') ctx.suspend(); },
    verder() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
    stop() { clearInterval(timer); timer = null; try { ctx && ctx.close().catch(() => { }); } catch (e) { } ctx = null; },
  };
}

/* ================= Texturen (getekend op canvas) ================= */
function canvasTex(w, h, teken, herhaal) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; teken(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (herhaal) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 4; return t;
}
const texWeg = () => canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#4a4f5e'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${Math.random() * .07})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  // rijstrookstrepen op x = -1.1 en 1.1 van 7.2 breed
  x.fillStyle = '#f4f1e8';
  for (const lx of [-1.1, 1.1]) { const px = (lx + 3.6) / 7.2 * w; x.fillRect(px - 3, 0, 6, h * .55); }
  x.fillStyle = '#ffd23f'; x.fillRect(0, 0, 5, h); x.fillRect(w - 5, 0, 5, h);
}, true);
const texStoep = () => canvasTex(128, 128, (x, w, h) => {
  x.fillStyle = '#d9cfc1'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b8ab99'; x.lineWidth = 3;
  for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.stroke(); }
}, true);
const texRamen = () => canvasTex(256, 256, (x, w, h) => {
  x.clearRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const px = k * 64 + 14, py = r * 64 + 12, licht = Math.random() < .25;
    x.fillStyle = 'rgba(255,255,255,.95)'; x.fillRect(px - 4, py - 4, 44, 48);
    x.fillStyle = licht ? '#ffe08a' : (Math.random() < .5 ? '#5a8fc9' : '#6fa4dc'); x.fillRect(px, py, 36, 40);
    x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(px + 3, py + 3, 8, 34);
    x.fillStyle = 'rgba(255,255,255,.95)'; x.fillRect(px + 16, py, 4, 40);
  }
}, true);
const texStreep = (a, b) => canvasTex(128, 32, (x, w, h) => {
  x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b;
  for (let i = -2; i < 8; i++) { x.beginPath(); x.moveTo(i * 24, h); x.lineTo(i * 24 + 12, h); x.lineTo(i * 24 + 12 + h, 0); x.lineTo(i * 24 + h, 0); x.fill(); }
});
const texBord = () => canvasTex(256, 128, (x, w, h) => {
  x.fillStyle = '#ffcf33'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b1f2b';
  for (let i = -2; i < 12; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 16, 0); x.lineTo(i * 32 + 16 + 20, 22); x.lineTo(i * 32 + 20, 22); x.fill(); }
  x.fillRect(0, h - 10, w, 10);
  x.fillStyle = '#1b1f2b'; x.font = 'bold 70px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⬇', w / 2, h / 2 + 12);
});
const texLucht = () => canvasTex(16, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2f6fe0'); g.addColorStop(.45, '#7fb8ff'); g.addColorStop(.72, '#ffd7a8'); g.addColorStop(1, '#ffc58f');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
const texStip = () => canvasTex(64, 64, (x, w) => {
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, w);
});
const texBusRamen = () => canvasTex(256, 64, (x, w, h) => {
  x.clearRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) { x.fillStyle = '#1d2a44'; x.fillRect(i * 51 + 6, 8, 40, 34); x.fillStyle = 'rgba(160,210,255,.35)'; x.fillRect(i * 51 + 9, 11, 10, 28); }
}, false);

/* ================= Het poppetje ================= */
function maakPop(skin, mats) {
  const M = (c, extra) => mats(c, extra);
  const pop = new THREE.Group();
  const heup = new THREE.Group(); heup.position.y = .78; pop.add(heup);
  const romp = new THREE.Group(); heup.add(romp);
  const lijf = new THREE.Mesh(new THREE.CapsuleGeometry(.27, .36, 4, 12), M(skin.shirt, skin.glans)); lijf.position.y = .36; lijf.castShadow = true; romp.add(lijf);
  const streep = new THREE.Mesh(new THREE.TorusGeometry(.275, .035, 6, 20), M(skin.accent)); streep.rotation.x = Math.PI / 2; streep.position.y = .32; romp.add(streep);
  const tas = new THREE.Mesh(new THREE.BoxGeometry(.38, .42, .18), M(skin.accent)); tas.position.set(0, .42, .27); tas.castShadow = true; romp.add(tas);
  const kop = new THREE.Group(); kop.position.y = .93; romp.add(kop);
  const hoofd = new THREE.Mesh(new THREE.SphereGeometry(.25, 20, 14), M(skin.huid)); hoofd.castShadow = true; kop.add(hoofd);
  const ogen = new THREE.MeshBasicMaterial({ color: skin.extra === 'antenne' ? '#29e0ff' : '#1b1f2b' });
  for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), ogen); o.position.set(s * .09, .03, -.235); kop.add(o); }
  const mond = new THREE.Mesh(new THREE.TorusGeometry(.06, .012, 4, 10, Math.PI), ogen); mond.position.set(0, -.07, -.235); mond.rotation.z = Math.PI; kop.add(mond);
  if (skin.extra !== 'helm') {
    const pet = new THREE.Mesh(new THREE.SphereGeometry(.265, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(skin.pet, skin.glans)); pet.position.y = .02; kop.add(pet);
    if (!skin.extra || skin.extra === 'kroon') { const klep = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .03, 16, 1, false, Math.PI * .5, Math.PI), M(skin.pet)); klep.position.set(0, .03, -.15); kop.add(klep); }
  }
  if (skin.extra === 'band') { const b = new THREE.Mesh(new THREE.TorusGeometry(.262, .04, 6, 20), M(skin.accent)); b.rotation.x = Math.PI / 2; b.position.y = .06; kop.add(b);
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.05, .26, .03), M(skin.accent)); l.position.set(s * .06, -.04, .28); l.rotation.z = s * .4; kop.add(l); } }
  if (skin.extra === 'helm') { const h = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 14), new THREE.MeshPhongMaterial({ color: '#cfe8ff', transparent: true, opacity: .35, shininess: 120 })); kop.add(h);
    const r = new THREE.Mesh(new THREE.TorusGeometry(.3, .045, 8, 20), M('#dfe4ee')); r.rotation.x = Math.PI / 2; r.position.y = -.2; kop.add(r); }
  if (skin.extra === 'antenne') { const a = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .25), M('#3c4456')); a.position.y = .36; kop.add(a);
    const bol = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff4d6d' })); bol.position.y = .5; kop.add(bol); }
  if (skin.extra === 'draak') {
    for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.ConeGeometry(.07, .18, 4), M(skin.accent)); p.position.set(0, .7 - i * .18, .3); p.rotation.x = .6; romp.add(p); }
    const st = new THREE.Mesh(new THREE.ConeGeometry(.1, .55, 6), M(skin.shirt)); st.position.set(0, -.05, .32); st.rotation.x = 1.9; heup.add(st);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(.05, .16, 6), M(skin.accent)); h.position.set(s * .12, .26, 0); h.rotation.z = -s * .3; kop.add(h); }
  }
  if (skin.extra === 'kroon') { for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.ConeGeometry(.05, .14, 4), M('#ffe066', true)); const a = i / 5 * Math.PI * 2; p.position.set(Math.cos(a) * .16, .32, Math.sin(a) * .16); kop.add(p); } }
  const armen = [], benen = [];
  for (const s of [-1, 1]) {
    const as = new THREE.Group(); as.position.set(s * .36, .6, 0); romp.add(as);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.075, .3, 4, 8), M(skin.shirt, skin.glans)); arm.position.y = -.2; arm.castShadow = true; as.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.085, 10, 8), M(skin.huid)); hand.position.y = -.42; as.add(hand);
    armen.push(as);
    const bs = new THREE.Group(); bs.position.set(s * .13, 0, 0); heup.add(bs);
    const been = new THREE.Mesh(new THREE.CapsuleGeometry(.095, .36, 4, 8), M(skin.broek, skin.glans)); been.position.y = -.3; been.castShadow = true; bs.add(been);
    const schoen = new THREE.Mesh(new THREE.BoxGeometry(.19, .13, .32), M(skin.schoen)); schoen.position.set(0, -.66, -.05); schoen.castShadow = true; bs.add(schoen);
    benen.push(bs);
  }
  // schild-bel
  const bel = new THREE.Mesh(new THREE.SphereGeometry(1.05, 24, 16), new THREE.MeshBasicMaterial({ color: '#5ab4ff', transparent: true, opacity: .22, depthWrite: false }));
  bel.position.y = .85; bel.visible = false; pop.add(bel);
  const p = { pop, heup, romp, kop, armen, benen, bel, a: { lb: 0, rb: 0, la: 0, ra: 0, romp: 0, heupY: .78, kopX: 0 } };
  return p;
}
function animeerPop(p, t, mode, dt) {
  const a = p.a, d = Math.min(1, dt * 16);
  let lb, rb, la, ra, romp, heupY;
  if (mode === 'ren') {
    const s = Math.sin(t), c = Math.abs(Math.cos(t));
    lb = s * 1.05; rb = -s * 1.05; la = -s * .9; ra = s * .9; romp = -.2; heupY = .78 + c * .07;
  } else if (mode === 'lucht') {
    lb = .9; rb = -.25; la = -2.4; ra = -2.0; romp = -.05; heupY = .82;
  } else if (mode === 'rol') {
    lb = 1.35; rb = 1.2; la = .6; ra = .6; romp = 1.05; heupY = .34;
  } else if (mode === 'val') {
    lb = .3; rb = -.2; la = -2.8; ra = -2.8; romp = .3; heupY = .5;
  } else { // menu: rustig ademen en zwaaien
    const s = Math.sin(t * 2);
    lb = 0; rb = 0; la = .1 + s * .05; ra = -2.6 + Math.sin(t * 7) * .35; romp = s * .03; heupY = .78 + s * .01;
  }
  a.lb += (lb - a.lb) * d; a.rb += (rb - a.rb) * d; a.la += (la - a.la) * d; a.ra += (ra - a.ra) * d;
  a.romp += (romp - a.romp) * d; a.heupY += (heupY - a.heupY) * d;
  p.benen[0].rotation.x = a.lb; p.benen[1].rotation.x = a.rb;
  p.armen[0].rotation.x = a.la; p.armen[1].rotation.x = a.ra;
  p.armen[1].rotation.z = mode === 'menu' ? -.25 : 0;
  p.romp.rotation.x = a.romp; p.heup.position.y = a.heupY;
}

/* ================= Het spel ================= */
export function start(stage, api) {
  const store = api.store;
  const S = k => SPEL_ID + '_' + k;
  let bank = store.get(S('munten'), 0);
  let eigen = store.get(S('skins'), ['sprinter']);
  let skinId = store.get(S('skin'), 'sprinter');
  let upg = store.get(S('upg'), { magneet: 0, veren: 0, schild: 0, dubbel: 0 });
  let muziekAan = store.get(S('muziek'), true);
  let best = store.get(S('best'), 0);
  const geluid = maakGeluid(() => api.geluid());

  /* ---------- DOM ---------- */
  const wrap = document.createElement('div');
  wrap.className = 'ts';
  wrap.innerHTML = `<style>
.ts{position:absolute;inset:0;overflow:hidden;background:#7fb8ff;font-family:"Chakra Petch","Baloo 2",system-ui,sans-serif;color:#fff}
.ts [hidden]{display:none!important}
.ts canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.ts-hud{position:absolute;top:10px;left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));display:flex;align-items:flex-start;gap:10px;pointer-events:none}
.ts-score{font-size:clamp(26px,5vw,40px);font-weight:700;line-height:1;text-shadow:0 3px 0 rgba(0,0,0,.25),0 0 18px rgba(0,0,0,.25);font-variant-numeric:tabular-nums}
.ts-sub{display:flex;gap:8px;margin-top:6px;flex-wrap:wrap}
.ts-chip{background:rgba(10,14,24,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border-radius:12px;padding:3px 10px;font-weight:700;font-size:clamp(14px,2.6vw,18px);display:flex;align-items:center;gap:6px}
.ts-munt{display:inline-block;width:1em;height:1em;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff6b0,#ffc928 45%,#d99400);box-shadow:inset 0 0 0 2px #b97c00}
.ts-sp{flex:1}
.ts-knop{pointer-events:auto;width:46px;height:46px;border-radius:14px;background:rgba(10,14,24,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);color:#fff;font-size:20px;font-weight:700;display:grid;place-items:center;border:1px solid rgba(255,255,255,.15)}
.ts-pw{position:absolute;left:max(12px,env(safe-area-inset-left));bottom:calc(clamp(120px,30vmin,170px) + 28px);display:flex;flex-direction:column;gap:6px;pointer-events:none}
.ts-pwr{display:flex;align-items:center;gap:8px;background:rgba(10,14,24,.55);border-radius:12px;padding:4px 10px;font-weight:700;font-size:15px}
.ts-bar{width:90px;height:8px;border-radius:4px;background:rgba(255,255,255,.2);overflow:hidden}.ts-bar i{display:block;height:100%;border-radius:4px}
.ts-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));text-align:center;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y}
.ts-menu{flex-direction:row;justify-content:flex-end;align-items:stretch}
.ts-paneel{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;width:min(470px,52%);flex:none}
@media (max-aspect-ratio:1/1){.ts-menu{flex-direction:column;justify-content:flex-end}.ts-paneel{width:100%}.ts-menu .ts-titel{position:absolute;top:14px;left:0;right:0}}
.ts-ov.dim{background:radial-gradient(ellipse at center,rgba(8,12,24,.55),rgba(8,12,24,.85))}
.ts-titel{font-size:clamp(34px,8vw,64px);font-weight:700;letter-spacing:.02em;line-height:1;text-shadow:0 4px 0 #c44f00,0 8px 24px rgba(0,0,0,.35);color:#fff}
.ts-titel b{color:#ffcf33}
.ts-kaart{background:rgba(10,14,24,.6);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:10px 16px;min-width:min(360px,92vw)}
.ts-rij{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}
.ts-go{background:linear-gradient(#ff9a3d,#ff6a00);color:#fff;font-weight:700;font-size:clamp(22px,4vw,30px);border-radius:18px;padding:12px 40px;box-shadow:0 6px 0 #a84300,0 10px 24px rgba(255,106,0,.35);text-shadow:0 2px 0 rgba(0,0,0,.2);border:0}
.ts-go:active{transform:translateY(3px);box-shadow:0 3px 0 #a84300}
.ts-b2{background:rgba(255,255,255,.12);color:#fff;font-weight:700;font-size:17px;border-radius:14px;padding:9px 18px;border:1px solid rgba(255,255,255,.18)}
.ts-b2[disabled]{opacity:.45}
.ts-pijl{width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;font-size:22px;font-weight:700;border:1px solid rgba(255,255,255,.2)}
.ts-naam{min-width:170px;font-size:22px;font-weight:700}
.ts-klein{font-size:14px;opacity:.75}
.ts-top{display:grid;grid-template-columns:auto 1fr auto;gap:2px 12px;text-align:left;font-size:17px}
.ts-top b{font-variant-numeric:tabular-nums;text-align:right}
.ts-upg{display:grid;grid-template-columns:auto 1fr auto;gap:8px 12px;align-items:center;text-align:left}
.ts-dots{display:flex;gap:4px}.ts-dots i{width:14px;height:8px;border-radius:3px;background:rgba(255,255,255,.2)}.ts-dots i.on{background:#ffcf33}
.ts-msg{position:absolute;left:50%;top:28%;transform:translate(-50%,-50%);font-size:clamp(26px,6vw,46px);font-weight:700;text-shadow:0 3px 0 rgba(0,0,0,.3);pointer-events:none;white-space:nowrap;transition:opacity .4s,transform .4s}
.ts-tel{position:absolute;inset:0;display:grid;place-items:center;font-size:clamp(70px,18vw,150px);font-weight:700;text-shadow:0 6px 0 #c44f00;pointer-events:none}
.ts-hint{position:absolute;bottom:max(16px,env(safe-area-inset-bottom));left:0;right:0;text-align:center;font-weight:700;font-size:18px;text-shadow:0 2px 6px rgba(0,0,0,.5);pointer-events:none}
.ts-flits{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .25s}
</style>
<div class="ts-hud" hidden><div><div class="ts-score">0</div><div class="ts-sub"><span class="ts-chip"><i class="ts-munt"></i><span class="ts-mn">0</span></span><span class="ts-chip ts-x" hidden></span></div></div><div class="ts-sp"></div><button class="ts-knop ts-mu" aria-label="Muziek aan of uit">♪</button><button class="ts-knop ts-pz" aria-label="Pauze">❚❚</button></div>
<div class="ts-pw"></div><div class="ts-msg" style="opacity:0"></div><div class="ts-flits"></div>`;
  stage.appendChild(wrap);
  const $ = s => wrap.querySelector(s);
  const hud = $('.ts-hud'), elScore = $('.ts-score'), elMunt = $('.ts-mn'), elX = $('.ts-x'), elPw = $('.ts-pw'), elMsg = $('.ts-msg'), elFlits = $('.ts-flits');
  let ov = null;
  const toonOv = (html, dim = true) => { if (ov) ov.remove(); ov = document.createElement('div'); ov.className = 'ts-ov' + (dim ? ' dim' : ''); ov.innerHTML = html; wrap.appendChild(ov); return ov; };
  const wegOv = () => { if (ov) { ov.remove(); ov = null; } };
  let msgT = 0;
  const bericht = (t, kleur = '#fff') => { elMsg.textContent = t; elMsg.style.color = kleur; elMsg.style.opacity = 1; elMsg.style.transform = 'translate(-50%,-50%) scale(1.1)'; msgT = 1.2; };
  const flits = () => { elFlits.style.transition = 'none'; elFlits.style.opacity = .7; requestAnimationFrame(() => { elFlits.style.transition = 'opacity .35s'; elFlits.style.opacity = 0; }); };

  /* ---------- Renderer ---------- */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: (devicePixelRatio || 1) < 2, powerPreference: 'high-performance' });
  } catch (e) {
    wrap.innerHTML = '<div class="ts-ov dim" style="background:#0b0e14"><div class="ts-titel">Oeps</div><p>Dit apparaat kan geen 3D tonen. Probeer Sven Sprint!</p></div>';
    return () => wrap.remove();
  }
  const telefoon = Math.min(screen.width, screen.height) < 600;
  let pr = Math.min(devicePixelRatio || 1, telefoon ? 2 : 1.75);
  renderer.setPixelRatio(pr);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  wrap.insertBefore(renderer.domElement, wrap.firstChild);

  const scene = new THREE.Scene();
  const lucht = texLucht(); scene.background = lucht;
  scene.fog = new THREE.Fog('#ffd2a1', 45, 135);
  const cam = new THREE.PerspectiveCamera(62, 1, .1, 220);
  const hemi = new THREE.HemisphereLight('#cfe4ff', '#f0c9a0', 1.6); scene.add(hemi);
  const zon = new THREE.DirectionalLight('#fff0d8', 2.4);
  zon.castShadow = true; zon.shadow.mapSize.set(telefoon ? 1024 : 2048, telefoon ? 1024 : 2048);
  Object.assign(zon.shadow.camera, { left: -9, right: 9, top: 16, bottom: -6, near: 1, far: 60 });
  zon.shadow.bias = -.0005; zon.shadow.normalBias = .02;
  scene.add(zon, zon.target);

  // materialen hergebruiken per kleur
  const matCache = new Map();
  const mat = (c, glans) => { const k = c + (glans ? 'g' : ''); if (!matCache.has(k)) matCache.set(k, glans ? new THREE.MeshPhongMaterial({ color: c, shininess: 90, specular: '#fff3c0' }) : new THREE.MeshLambertMaterial({ color: c })); return matCache.get(k); };

  /* ---------- Straat ---------- */
  const weg = texWeg(); weg.repeat.set(1, 60);
  const wegMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 480), new THREE.MeshLambertMaterial({ map: weg }));
  wegMesh.rotation.x = -Math.PI / 2; wegMesh.position.z = -220; wegMesh.receiveShadow = true; scene.add(wegMesh);
  const stoep = texStoep(); stoep.repeat.set(1.2, 240);
  const stoepMat = new THREE.MeshLambertMaterial({ map: stoep });
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 480), stoepMat); m.rotation.x = -Math.PI / 2; m.position.set(s * 5.3, .12, -220); m.receiveShadow = true; scene.add(m);
    const rand = new THREE.Mesh(new THREE.BoxGeometry(.25, .14, 480), mat('#b0a493')); rand.position.set(s * 3.62, .07, -220); scene.add(rand);
    const gras = new THREE.Mesh(new THREE.PlaneGeometry(40, 480), mat('#7cc26a')); gras.rotation.x = -Math.PI / 2; gras.position.set(s * 27, .05, -220); scene.add(gras);
  }
  // wolken en heuvels in de verte (staan stil: geven diepte)
  const wolkMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#fff1e0', emissiveIntensity: .35, fog: false });
  for (let i = 0; i < 9; i++) {
    const w = new THREE.Group();
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(rnd(3, 6), 1), wolkMat); b.position.set(k * 4 - 6, rnd(-1, 1.5), rnd(-1, 1)); b.scale.y = .6; w.add(b); }
    w.position.set(rnd(-90, 90), rnd(28, 48), rnd(-200, -170)); scene.add(w);
  }

  // huizen: segmenten die steeds achteraan worden teruggezet
  const ramenTex = texRamen();
  const HOOGTES = [6, 8, 10, 13];
  const ramenMats = HOOGTES.map(h => { const t = ramenTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9 / 4 / 2.2 * 1.2, (h - 1.5) / 4 / 2.4 * 1.2); return new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: .5 }); });
  const KLEUREN = ['#f4a259', '#f6d365', '#8ecae6', '#e76f51', '#90be6d', '#c9a0ff', '#ffafcc', '#f1e3c8', '#a8dadc', '#ffb86b', '#7fd1b9', '#ff8fa3'];
  const DAK = ['#a0443a', '#3d5a80', '#5b4b8a', '#2a6f62', '#7a4b2a'];
  const box = new THREE.BoxGeometry(1, 1, 1), vlak = new THREE.PlaneGeometry(1, 1);
  const prisma = new THREE.CylinderGeometry(1, 1, 1, 3); prisma.rotateZ(Math.PI / 2);
  const stamGeo = new THREE.CylinderGeometry(.14, .2, 1.6, 6), kruinGeo = new THREE.IcosahedronGeometry(1.1, 0);
  const paalGeo = new THREE.CylinderGeometry(.07, .09, 4.2, 6), lampGeo = new THREE.BoxGeometry(.5, .18, .3);
  const segs = [];
  function vulSeg(seg) {
    for (const h of seg.huizen) {
      const hi = Math.random() * HOOGTES.length | 0, hoog = HOOGTES[hi];
      h.romp.material = mat(pick(KLEUREN)); h.romp.scale.set(8, hoog, 9); h.romp.position.y = hoog / 2;
      h.gevel.material = ramenMats[hi]; h.gevel.scale.set(8.6, hoog - 1.6, 1); h.gevel.position.y = (hoog - 1.6) / 2 + 1.2;
      h.deur.material = mat(pick(['#7a4b2a', '#2f4858', '#c44536', '#33658a']));
      const plat = Math.random() < .45;
      h.dak.visible = !plat; h.rand.visible = plat;
      if (!plat) { h.dak.material = mat(pick(DAK)); h.dak.scale.set(8.4, 2.2, 5.4); h.dak.position.y = hoog + 1.05; }
      else { h.rand.position.y = hoog + .15; }
    }
    for (const b of seg.bomen) { const s = rnd(.8, 1.25); b.scale.setScalar(s); b.rotation.y = rnd(0, 6); b.children[1].material = mat(pick(['#5fb05a', '#4c9a4a', '#7cc26a', '#3f8f5a'])); }
  }
  for (let i = 0; i < NSEG; i++) {
    const seg = new THREE.Group(); seg.huizen = []; seg.bomen = [];
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      const hg = new THREE.Group(); hg.position.set(s * 11.2, 0, -k * 10 - 5);
      const romp = new THREE.Mesh(box, mat('#fff')); romp.receiveShadow = true; hg.add(romp);
      const gevel = new THREE.Mesh(vlak, ramenMats[0]); gevel.rotation.y = -s * Math.PI / 2; gevel.position.x = -s * 4.52; hg.add(gevel);
      const deur = new THREE.Mesh(box, mat('#7a4b2a')); deur.scale.set(.2, 2.1, 1.3); deur.position.set(-s * 4.52, 1.05, rnd(-2.5, 2.5)); hg.add(deur);
      const dak = new THREE.Mesh(prisma, mat('#a0443a')); hg.add(dak);
      const rand = new THREE.Mesh(box, mat('#e9e2d6')); rand.scale.set(8.4, .3, 9.4); hg.add(rand);
      seg.add(hg); seg.huizen.push({ romp, gevel, deur, dak, rand });
    }
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
      const z = -k * 20 - (s > 0 ? 5 : 15);
      const boom = new THREE.Group(); boom.position.set(s * 5.4, 0, z);
      const stam = new THREE.Mesh(stamGeo, mat('#8a5a3b')); stam.position.y = .8; boom.add(stam);
      const kruin = new THREE.Mesh(kruinGeo, mat('#5fb05a')); kruin.position.y = 2.3; kruin.castShadow = true; boom.add(kruin);
      seg.add(boom); seg.bomen.push(boom);
      const lamp = new THREE.Group(); lamp.position.set(s * 4.1, 0, z - 10);
      const paal = new THREE.Mesh(paalGeo, mat('#3a4255')); paal.position.y = 2.1; lamp.add(paal);
      const kap = new THREE.Mesh(lampGeo, mat('#3a4255')); kap.position.set(-s * .25, 4.2, 0); lamp.add(kap);
      const licht = new THREE.Mesh(new THREE.BoxGeometry(.36, .05, .2), new THREE.MeshBasicMaterial({ color: '#fff3b0' })); licht.position.set(-s * .25, 4.1, 0); lamp.add(licht);
      seg.add(lamp);
    }
    seg.position.z = 20 - i * SEG; vulSeg(seg); scene.add(seg); segs.push(seg);
  }

  /* ---------- Obstakels ---------- */
  const streepTex = texStreep('#ffffff', '#e63946'), bordTex = texBord(), busRamenTex = texBusRamen();
  const streepMat = new THREE.MeshLambertMaterial({ map: streepTex }), bordMat = new THREE.MeshLambertMaterial({ map: bordTex });
  const busRaamMat = new THREE.MeshLambertMaterial({ map: busRamenTex, transparent: true, alphaTest: .5 });
  const glasMat = mat('#1d2a44');
  const wielGeo = new THREE.CylinderGeometry(.48, .48, .3, 14); wielGeo.rotateZ(Math.PI / 2);
  const poolObs = { hek: [], balk: [], bus: [], oprit: [] };
  function maakHek() {
    const g = new THREE.Group();
    for (const s of [-1, 1]) { const p = new THREE.Mesh(box, mat('#3a4255')); p.scale.set(.12, 1.05, .12); p.position.set(s * .85, .52, 0); p.castShadow = true; g.add(p);
      const v = new THREE.Mesh(box, mat('#3a4255')); v.scale.set(.18, .06, .7); v.position.set(s * .85, .03, 0); g.add(v); }
    for (const y of [.5, .88]) { const b = new THREE.Mesh(box, streepMat); b.scale.set(1.85, .24, .1); b.position.y = y; b.castShadow = true; g.add(b); }
    const l = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff8a00' })); l.position.set(-.85, 1.12, 0); g.add(l);
    return g;
  }
  function maakBalk() {
    const g = new THREE.Group();
    for (const s of [-1, 1]) { const p = new THREE.Mesh(box, mat('#3a4255')); p.scale.set(.14, 2.6, .14); p.position.set(s * .95, 1.3, 0); p.castShadow = true; g.add(p); }
    const b = new THREE.Mesh(box, [mat('#1b1f2b'), mat('#1b1f2b'), mat('#1b1f2b'), mat('#1b1f2b'), bordMat, bordMat]); b.scale.set(2.0, 1.15, .16); b.position.y = 1.85; b.castShadow = true; g.add(b);
    return g;
  }
  const BUSKLEUR = ['#ffcf33', '#2ec4b6', '#ff6b6b', '#7b8cff', '#ff9f1c'];
  function maakBus(len) {
    const g = new THREE.Group();
    const romp = new THREE.Mesh(box, mat('#ffcf33')); romp.scale.set(1.95, 2.25, len); romp.position.set(0, 1.42, -len / 2); romp.castShadow = true; romp.receiveShadow = true; g.add(romp);
    const dak = new THREE.Mesh(box, mat('#f4f1e8')); dak.scale.set(1.8, .12, len - .3); dak.position.set(0, 2.6, -len / 2); dak.receiveShadow = true; g.add(dak);
    const voor = new THREE.Mesh(box, glasMat); voor.scale.set(1.7, .95, .05); voor.position.set(0, 1.9, .01); g.add(voor);
    const bumper = new THREE.Mesh(box, mat('#3a4255')); bumper.scale.set(2, .3, .12); bumper.position.set(0, .45, .03); g.add(bumper);
    const kopl = [];
    for (const s of [-1, 1]) {
      const kl = new THREE.Mesh(new THREE.BoxGeometry(.32, .2, .05), new THREE.MeshBasicMaterial({ color: '#fff6c8' })); kl.position.set(s * .7, .85, .03); g.add(kl); kopl.push(kl);
      const raam = new THREE.Mesh(new THREE.PlaneGeometry(len - 1, .9), busRaamMat); raam.rotation.y = s * Math.PI / 2; raam.position.set(s * .99, 1.9, -len / 2); g.add(raam);
      for (const z of [-1.6, -len + 1.6]) { const w = new THREE.Mesh(wielGeo, mat('#22252e')); w.position.set(s * .88, .48, z); g.add(w); }
    }
    g.userData = { romp, kopl, len };
    return g;
  }
  function maakOprit(len, top) {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(len, top); sh.lineTo(len, 0); sh.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.9, bevelEnabled: false }); geo.rotateY(Math.PI / 2); geo.translate(-.95, 0, 0);
    const g = new THREE.Group();
    const m = new THREE.Mesh(geo, mat('#8d99ae')); m.castShadow = true; m.receiveShadow = true; g.add(m);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.1, .1, Math.hypot(len, top)), mat('#ffcf33')); r.position.set(s * .9, top / 2 + .05, -len / 2); r.rotation.x = Math.atan2(top, len); g.add(r); }
    return g;
  }
  const obs = [];
  function nieuwObs(type, lane, z, extra = {}) {
    const pool = poolObs[type]; let mesh = pool.find(m => !m.visible && (type !== 'bus' || m.userData.len === extra.L));
    if (!mesh) { mesh = type === 'hek' ? maakHek() : type === 'balk' ? maakBalk() : type === 'bus' ? maakBus(extra.L) : maakOprit(extra.L, 2.6); pool.push(mesh); scene.add(mesh); }
    mesh.visible = true; mesh.position.set(LANES[lane], 0, z); mesh.rotation.set(0, 0, 0);
    const o = { type, lane, x: LANES[lane], z, mesh, v: 0, hw: .95, L: .3, y0: 0, y1: .82, top: 0, hit: false, vlieg: null, ...extra };
    if (type === 'balk') { o.y0 = 1.25; o.y1 = 3; o.L = .3; }
    if (type === 'bus') { o.top = 2.62; o.y1 = 2.62; mesh.userData.romp.material = mat(extra.kleur || pick(BUSKLEUR)); mesh.userData.kopl.forEach(k => k.material.color.set(o.v ? '#ffffff' : '#fff6c8')); }
    if (type === 'oprit') { o.top = 2.62; }
    obs.push(o); return o;
  }

  /* ---------- Munten (instanced) ---------- */
  const MAXM = 260;
  const muntGeo = new THREE.CylinderGeometry(.36, .36, .09, 22); muntGeo.rotateX(Math.PI / 2);
  const muntMat = new THREE.MeshPhongMaterial({ color: '#ffc928', emissive: '#7a4f00', specular: '#fff6c0', shininess: 80 });
  const muntMesh = new THREE.InstancedMesh(muntGeo, muntMat, MAXM); muntMesh.castShadow = true; muntMesh.frustumCulled = false; scene.add(muntMesh);
  const munten = []; const dummy = new THREE.Object3D();
  const munt = (lane, z, y = .75) => { if (munten.length < MAXM) munten.push({ x: LANES[lane], z, y, lane, trek: false }); };
  const muntLijn = (lane, z, n, y = .75, gap = 2.2) => { for (let i = 0; i < n; i++) munt(lane, z - i * gap, typeof y === 'function' ? y(i) : y); };

  /* ---------- Krachten ---------- */
  const krachtObjs = [];
  const ringGeo = new THREE.TorusGeometry(.55, .08, 8, 28);
  function maakKrachtIcoon(soort) {
    const g = new THREE.Group(), k = POWERS[soort].kleur;
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: k })); g.add(ring);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(.5, 24), new THREE.MeshBasicMaterial({ color: k, transparent: true, opacity: .35, side: THREE.DoubleSide })); g.add(glow);
    let ic;
    if (soort === 'magneet') { ic = new THREE.Mesh(new THREE.TorusGeometry(.22, .08, 8, 16, Math.PI), mat('#ff4d6d')); ic.rotation.z = Math.PI; }
    else if (soort === 'veren') { ic = new THREE.Mesh(new THREE.TorusKnotGeometry(.16, .05, 40, 6, 1, 4), mat('#38d96b')); }
    else if (soort === 'schild') { ic = new THREE.Mesh(new THREE.SphereGeometry(.26, 16, 12), mat('#3aa0ff', true)); }
    else { ic = new THREE.Mesh(new THREE.OctahedronGeometry(.3), mat('#ffcf33', true)); }
    g.add(ic); g.userData.ic = ic; return g;
  }
  function nieuweKracht(soort, lane, z, y = 1.1) {
    const mesh = maakKrachtIcoon(soort); mesh.position.set(LANES[lane], y, z); scene.add(mesh);
    krachtObjs.push({ soort, lane, x: LANES[lane], z, y, mesh });
  }

  /* ---------- Deeltjes ---------- */
  const NP = 500, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pLeef = new Float32Array(NP), pKleur = new Float32Array(NP * 3), pZw = new Float32Array(NP);
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const pMat = new THREE.PointsMaterial({ size: .32, map: texStip(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const deeltjes = new THREE.Points(pGeo, pMat); deeltjes.frustumCulled = false; scene.add(deeltjes);
  for (let i = 0; i < NP; i++) pPos[i * 3 + 1] = -100;
  let pI = 0; const tmpC = new THREE.Color();
  function spuit(x, y, z, n, kleur, sterkte = 4, zw = 1, omhoog = 2) {
    tmpC.set(kleur);
    for (let k = 0; k < n; k++) {
      const i = pI = (pI + 1) % NP;
      pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
      pVel[i * 3] = rnd(-1, 1) * sterkte; pVel[i * 3 + 1] = rnd(0, 1) * sterkte + omhoog; pVel[i * 3 + 2] = rnd(-1, 1) * sterkte;
      pLeef[i] = rnd(.5, 1); pZw[i] = zw;
      const v = rnd(.7, 1.1); pKleur[i * 3] = tmpC.r * v; pKleur[i * 3 + 1] = tmpC.g * v; pKleur[i * 3 + 2] = tmpC.b * v;
    }
  }
  function updateDeeltjes(dt, dz) {
    for (let i = 0; i < NP; i++) {
      if (pLeef[i] <= 0) continue;
      pLeef[i] -= dt * 1.3;
      if (pLeef[i] <= 0) { pPos[i * 3 + 1] = -100; continue; }
      pVel[i * 3 + 1] -= 12 * pZw[i] * dt;
      pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt + dz;
      const f = Math.min(1, pLeef[i] * 1.6);
      pCol[i * 3] = pKleur[i * 3] * f; pCol[i * 3 + 1] = pKleur[i * 3 + 1] * f; pCol[i * 3 + 2] = pKleur[i * 3 + 2] * f;
    }
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
  }
  // snelheidsstrepen
  const lijnGeo = new THREE.BufferGeometry(), NL = 40, lPos = new Float32Array(NL * 6);
  lijnGeo.setAttribute('position', new THREE.BufferAttribute(lPos, 3));
  const lijnMat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
  const lijnen = new THREE.LineSegments(lijnGeo, lijnMat); lijnen.frustumCulled = false; scene.add(lijnen);
  const lijnData = []; for (let i = 0; i < NL; i++) lijnData.push({ x: rnd(-7, 7), y: rnd(.3, 6), z: rnd(-60, 5) });

  /* ---------- Speler ---------- */
  let pop = null;
  function zetSkin(id) {
    const skin = SKINS.find(s => s.id === id) || SKINS[0];
    if (pop) { scene.remove(pop.pop); pop.pop.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    pop = maakPop(skin, mat); scene.add(pop.pop);
  }
  zetSkin(skinId);
  const schaduw = new THREE.Mesh(new THREE.CircleGeometry(.45, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .25, depthWrite: false }));
  schaduw.rotation.x = -Math.PI / 2; schaduw.position.y = .02; scene.add(schaduw);

  /* ---------- Spelstatus ---------- */
  let st = null, mode = 'menu', tijd = 0;
  function nieuweRun() {
    for (const o of obs) o.mesh.visible = false; obs.length = 0;
    for (const k of krachtObjs) { scene.remove(k.mesh); } krachtObjs.length = 0;
    munten.length = 0;
    st = { lane: 1, vorige: 1, x: 0, y: 0, vy: 0, grond: 0, rol: 0, rolNa: false, buffer: 0, struikel: 0, onkw: 0, speed: 14, dist: 0, t: 0, munten: 0, reeks: 0, reeksT: 0,
      kracht: { magneet: 0, veren: 0, schild: 0, dubbel: 0 }, volgende: -38, laatsteKracht: 0, schud: 0, dood: false, doodT: 0, lucht: false, record: false };
  }
  nieuweRun();
  const duur = s => 8 + (upg[s] || 0) * 3;

  /* ---------- Levelgenerator ---------- */
  function maakRij(z) {
    const d = clamp(st.t / 140, 0, 1), lanes = shuffle([0, 1, 2]);
    const r = Math.random();
    let len = 3;
    const krachtKans = st.t - st.laatsteKracht > 14 && Math.random() < .35;
    if (st.t < 5) { // rustige start
      nieuwObs(pick(['hek', 'hek', 'balk']), lanes[0], z); muntLijn(lanes[1], z + 4, 6);
      return 3;
    }
    if (r < .28) { // losse hekken en balken
      const n = Math.random() < .35 + d * .4 ? 2 : 1;
      for (let i = 0; i < n; i++) nieuwObs(Math.random() < .55 ? 'hek' : 'balk', lanes[i], z);
      const vrij = lanes[2];
      if (krachtKans) { nieuweKracht(pick(Object.keys(POWERS)), vrij, z - 2); st.laatsteKracht = st.t; }
      else muntLijn(vrij, z + 6, 7);
      if (n === 1 && Math.random() < .5) { const l = lanes[1]; muntLijn(l, z + 3, 5, i => .9 + Math.sin(i / 4 * Math.PI) * 1.4, 1.6); }
    } else if (r < .55) { // bussen met oprit
      const L = Math.random() < .5 ? 10 : 20, k = Math.random() < .4 + d * .3 ? 2 : 1;
      const opritLane = lanes[0];
      for (let i = 0; i < k; i++) nieuwObs('bus', lanes[i], z - (i === 0 ? 5 : rnd(0, 6)), { L });
      nieuwObs('oprit', opritLane, z, { L: 5 });
      muntLijn(opritLane, z - 1, 2, i => 1.6 + i * 1.1, 2.2);
      muntLijn(opritLane, z - 6, Math.floor(L / 2.2), 3.4, 2.2);
      const vrij = lanes[2];
      if (k === 1) { if (Math.random() < .5) nieuwObs(Math.random() < .5 ? 'hek' : 'balk', vrij, z - 4); else muntLijn(vrij, z, 6); }
      if (krachtKans) { nieuweKracht(pick(['veren', 'magneet', 'dubbel', 'schild']), opritLane, z - 5 - L * .6, 3.9); st.laatsteKracht = st.t; }
      len = 5 + L + 6;
    } else if (r < .7 && d > .12) { // rijdende bus
      const lane = lanes[0], L = 10, v = 6 + d * 6;
      const reis = SPAWN_VER * v / (st.speed + v) + L + 6;
      const bezet = obs.some(o => o.lane === lane && o.z > z && o.z - o.L < z + reis);
      if (!bezet) { nieuwObs('bus', lane, z, { L, v, kleur: '#ff4d4d' }); }
      else { nieuwObs('hek', lane, z); }
      const l2 = lanes[1];
      if (Math.random() < .5) nieuwObs(pick(['hek', 'balk']), l2, z - 2);
      muntLijn(lanes[2], z, 6);
      len = 12;
    } else if (r < .82 && d > .08) { // muur: alle banen springen of rollen
      const soort = Math.random() < .5 ? 'hek' : 'balk';
      for (const l of [0, 1, 2]) nieuwObs(soort, l, z);
      const l = lanes[0];
      if (soort === 'hek') muntLijn(l, z + 3, 5, i => .9 + Math.sin(i / 4 * Math.PI) * 1.4, 1.6);
      else muntLijn(l, z + 4, 5, .5, 1.6);
    } else { // muntenslinger tussen de banen
      let l = lanes[0];
      for (let i = 0; i < 12; i++) { if (i % 4 === 3) l = clamp(l + (Math.random() < .5 ? -1 : 1), 0, 2); munt(l, z - i * 2); }
      if (krachtKans) { nieuweKracht(pick(Object.keys(POWERS)), lanes[1], z - 10); st.laatsteKracht = st.t; }
      if (Math.random() < .6) nieuwObs(pick(['hek', 'balk']), lanes[2], z - 8);
      len = 24;
    }
    return len;
  }

  /* ---------- Besturing ---------- */
  function actie(a) {
    if (mode !== 'spel' || st.dood) return;
    if (a === 'links' || a === 'rechts') {
      const n = clamp(st.lane + (a === 'links' ? -1 : 1), 0, 2);
      if (n !== st.lane) { st.vorige = st.lane; st.lane = n; geluid.klik(); }
      else { st.schud = .15; geluid.stoot(); }
    } else if (a === 'op') { st.buffer = .18; }
    else if (a === 'neer') {
      if (st.y > st.grond + .05) { st.vy = -22; st.rolNa = true; }
      else { st.rol = .72; geluid.rol(); }
    }
  }
  const toetsen = e => {
    const k = e.key;
    if (k === 'Escape' || k === 'p' || k === 'P') { if (mode === 'spel') pauze(); else if (mode === 'pauze') verder(); return; }
    const m = { ArrowLeft: 'links', a: 'links', A: 'links', ArrowRight: 'rechts', d: 'rechts', D: 'rechts', ArrowUp: 'op', w: 'op', W: 'op', ' ': 'op', ArrowDown: 'neer', s: 'neer', S: 'neer' }[k];
    if (m && mode === 'spel') { e.preventDefault(); actie(m); }
  };
  addEventListener('keydown', toetsen);
  const joy = maakJoystick(wrap, { onDir: d => actie({ l: 'links', r: 'rechts', u: 'op', d: 'neer' }[d]), zichtbaar: () => (mode === 'spel' || mode === 'tel') && !hud.hidden });
  let veeg = null;
  const cv = renderer.domElement;
  const pd = e => { if (mode !== 'spel') return; veeg = { x: e.clientX, y: e.clientY, id: e.pointerId, klaar: false }; };
  const pm = e => {
    if (!veeg || veeg.klaar || e.pointerId !== veeg.id) return;
    const dx = e.clientX - veeg.x, dy = e.clientY - veeg.y, drempel = 22;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < drempel) return;
    veeg.klaar = true;
    if (Math.abs(dx) > Math.abs(dy)) actie(dx < 0 ? 'links' : 'rechts'); else actie(dy < 0 ? 'op' : 'neer');
  };
  const pu = e => { if (veeg && !veeg.klaar && e.pointerId === veeg.id && mode === 'spel') { /* tik = springen */ actie('op'); } veeg = null; };
  cv.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu);

  $('.ts-pz').onclick = () => { if (mode === 'spel') pauze(); };
  const tekenMu = () => { $('.ts-mu').style.opacity = muziekAan ? 1 : .45; };
  tekenMu();
  $('.ts-mu').onclick = () => { muziekAan = !muziekAan; store.set(S('muziek'), muziekAan); tekenMu(); geluid.muziek(muziekAan && mode === 'spel'); };

  /* ---------- Schermen ---------- */
  const muntHtml = n => `<span class="ts-rij" style="gap:6px;display:inline-flex"><i class="ts-munt"></i><b>${n}</b></span>`;
  function topLijst() {
    const l = api.top4 ? api.top4(SPEL_ID) : [];
    if (!l.length) return '';
    return `<div class="ts-kaart"><div class="ts-klein" style="margin-bottom:4px">Records</div><div class="ts-top">${l.map((e, i) => `<span>${['🥇', '🥈', '🥉', '4.'][i]}</span><span>${esc(e.n)}</span><b>${e.s == null ? '–' : e.s}</b>`).join('')}</div></div>`;
  }
  let menuIdx = Math.max(0, SKINS.findIndex(s => s.id === skinId));
  function menu() {
    mode = 'menu'; hud.hidden = true; elPw.innerHTML = ''; geluid.muziek(false);
    const sk = SKINS[menuIdx], heb = eigen.includes(sk.id), gekozen = sk.id === skinId;
    const o = toonOv(`<div class="ts-paneel">
      <div class="ts-titel">Turbo<b>sprint</b></div>
      <div class="ts-rij">${muntHtml(bank)}<span class="ts-klein">· Record ${best}</span></div>
      <div class="ts-rij"><button class="ts-pijl" data-a="vorige" aria-label="Vorige">◀</button><div class="ts-naam">${esc(sk.naam)}<div class="ts-klein">${heb ? (gekozen ? 'Gekozen' : 'Van jou') : 'Kost ' + sk.prijs + ' munten'}</div></div><button class="ts-pijl" data-a="volgende" aria-label="Volgende">▶</button></div>
      <div class="ts-rij">${heb ? (gekozen ? '' : `<button class="ts-b2" data-a="kies">Kies ${esc(sk.naam)}</button>`) : `<button class="ts-b2" data-a="koop" ${bank < sk.prijs ? 'disabled' : ''}>Koop voor ${sk.prijs} munten</button>`}</div>
      <div class="ts-rij"><button class="ts-go" data-a="start">Start!</button><button class="ts-b2" data-a="upg">Upgrades</button></div>
      <div class="ts-klein">Veeg links, rechts, omhoog (springen) of omlaag (rollen). Op de computer: pijltjes.</div>
      ${topLijst()}</div>`, false);
    o.classList.add('ts-menu');
    o.onclick = e => {
      const a = e.target.closest('[data-a]'); if (!a) return; const w = a.dataset.a;
      geluid.init();
      if (w === 'vorige' || w === 'volgende') { menuIdx = (menuIdx + (w === 'vorige' ? -1 : 1) + SKINS.length) % SKINS.length; zetSkin(SKINS[menuIdx].id); geluid.klik(); menu(); }
      else if (w === 'kies') { skinId = sk.id; store.set(S('skin'), skinId); geluid.koop(); menu(); }
      else if (w === 'koop' && bank >= sk.prijs) { bank -= sk.prijs; eigen.push(sk.id); skinId = sk.id; store.set(S('munten'), bank); store.set(S('skins'), eigen); store.set(S('skin'), skinId); geluid.koop(); spuit(0, 1.5, 0, 60, '#ffcf33', 5); menu(); }
      else if (w === 'upg') { geluid.klik(); upgrades(); }
      else if (w === 'start') { if (SKINS[menuIdx].id !== skinId) { menuIdx = SKINS.findIndex(s => s.id === skinId); zetSkin(skinId); } aftellen(); }
    };
  }
  function upgrades() {
    const o = toonOv(`<div class="ts-titel" style="font-size:clamp(28px,6vw,44px)">Upgrades</div><div class="ts-rij">${muntHtml(bank)}</div>
      <div class="ts-kaart"><div class="ts-upg">${Object.entries(POWERS).map(([k, p]) => { const lv = upg[k] || 0, prijs = UPG_PRIJS[lv];
        return `<span style="font-size:24px">${p.icoon}</span><span><b>${p.naam}</b><div class="ts-klein">${duur(k)} seconden</div><div class="ts-dots">${[0, 1, 2].map(i => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></span>${prijs ? `<button class="ts-b2" data-k="${k}" ${bank < prijs ? 'disabled' : ''}>${prijs} 🪙</button>` : '<span class="ts-klein">Max!</span>'}`; }).join('')}</div></div>
      <button class="ts-go" data-a="terug">Terug</button>`);
    o.onclick = e => {
      const b = e.target.closest('[data-k],[data-a]'); if (!b) return;
      if (b.dataset.a) { geluid.klik(); menu(); return; }
      const k = b.dataset.k, prijs = UPG_PRIJS[upg[k] || 0];
      if (prijs && bank >= prijs) { bank -= prijs; upg[k] = (upg[k] || 0) + 1; store.set(S('munten'), bank); store.set(S('upg'), upg); geluid.koop(); upgrades(); }
    };
  }
  let telT = 0, camMix = 0, runStart = 0;
  function aftellen() {
    nieuweRun(); mode = 'tel'; telT = 3; hud.hidden = false; hudScore = hudMunt = -1; tekenHud();
    toonOv('<div class="ts-tel">3</div>', false);
    geluid.init(); geluid.klik(); geluid.muziek(muziekAan);
    runStart = performance.now();
  }
  let pauzeVan = 'spel';
  function pauze() {
    if (mode !== 'spel' && mode !== 'tel') return;
    pauzeVan = mode; mode = 'pauze'; geluid.pauze();
    const o = toonOv(`<div class="ts-titel">Pauze</div><div class="ts-rij"><button class="ts-go" data-a="verder">Verder</button><button class="ts-b2" data-a="stop">Stoppen</button></div>`);
    o.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'verder') verder(); else { geluid.verder(); afgelopen(true); } };
  }
  function verder() {
    wegOv(); mode = pauzeVan; geluid.verder(); vorigeT = performance.now();
    if (mode === 'tel') toonOv('<div class="ts-tel">' + Math.max(1, Math.ceil(telT)) + '</div>', false);
  }
  const onVis = () => { if (document.hidden && (mode === 'spel' || mode === 'tel')) pauze(); };
  document.addEventListener('visibilitychange', onVis);

  const score = () => Math.floor(st.dist) + st.munten * 10;
  let hudScore = -1, hudMunt = -1, hudPw = '';
  function tekenHud() {
    const s = score(); if (s !== hudScore) { hudScore = s; elScore.textContent = s; }
    if (st.munten !== hudMunt) { hudMunt = st.munten; elMunt.textContent = st.munten; }
    let html = '';
    for (const [k, p] of Object.entries(POWERS)) {
      const t = st.kracht[k]; if (t <= 0) continue;
      const pct = Math.round(t / duur(k) * 50) * 2;
      html += `<div class="ts-pwr"><span>${p.icoon}</span><div class="ts-bar"><i style="width:${pct}%;background:${p.kleur}"></i></div></div>`;
    }
    if (html !== hudPw) { hudPw = html; elPw.innerHTML = html; }
  }
  function speeltijdBijhouden() {
    if (!runStart) return;
    const sec = Math.round((performance.now() - runStart) / 1000); runStart = 0;
    store.set(S('speeltijd'), store.get(S('speeltijd'), 0) + sec);
    try { api.speeltijd && api.speeltijd(sec); } catch (e) { }
  }
  function afgelopen(gestopt) {
    mode = 'over'; geluid.muziek(false); hud.hidden = true; elPw.innerHTML = ''; hudPw = '';
    speeltijdBijhouden();
    const sc = score(), verdiend = st.munten;
    bank += verdiend; store.set(S('munten'), bank);
    if (sc > 0) { try { api.addScore(SPEL_ID, sc); } catch (e) { } }
    let nieuw = false;
    if (sc > best) { nieuw = best > 0 || sc >= 300; best = sc; store.set(S('best'), best); }
    try { api.record && api.record(best); } catch (e) { }
    if (nieuw) { geluid.record(); for (let i = 0; i < 4; i++) spuit(st.x + rnd(-2, 2), 2.5, -1, 40, pick(['#ffcf33', '#ff4d6d', '#38d96b', '#3aa0ff', '#c9a0ff']), 5, 1, 4); }
    const o = toonOv(`<div class="ts-titel">${nieuw ? 'Nieuw <b>record!</b>' : gestopt ? 'Gestopt' : 'Botsing!'}</div>
      <div class="ts-kaart"><div class="ts-rij" style="gap:28px"><div><div class="ts-klein">Score</div><div style="font-size:38px;font-weight:700">${sc}</div></div><div><div class="ts-klein">Munten</div><div style="font-size:38px;font-weight:700">+${verdiend}</div></div></div>
      <div class="ts-klein">Record ${best} · Spaarpot ${bank} munten</div></div>
      <div class="ts-rij"><button class="ts-go" data-a="opnieuw">Nog een keer</button><button class="ts-b2" data-a="menu">Menu</button></div>${topLijst()}`);
    o.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; geluid.klik(); if (a.dataset.a === 'opnieuw') aftellen(); else { nieuweRun(); menu(); } };
  }

  /* ---------- Botsen ---------- */
  function raak(o, voor) {
    if (st.onkw > 0 || st.dood) return;
    if (!voor && st.lane !== st.vorige) {
      if (st.struikel > 0) return;
      st.lane = st.vorige; st.struikel = .45; st.schud = .35; geluid.stoot();
      spuit(st.x + (o.x - st.x) * .4, st.y + 1, 0, 14, '#ffffff', 2.5, .8, 1);
      return;
    }
    if (st.kracht.schild > 0) {
      st.kracht.schild = 0; st.onkw = 1.2; geluid.schild(); flits(); st.schud = .4;
      o.vlieg = { vy: 9, vx: rnd(-4, 4), r: rnd(-6, 6) };
      spuit(o.x, 1.2, o.z - o.L / 2, 60, '#5ab4ff', 6, 1, 3); bericht('Schild!', '#7cc4ff');
      return;
    }
    st.dood = true; st.doodT = 1.3; st.schud = .7; st.vy = 7; st.lucht = true;
    geluid.botsing(); geluid.muziek(false); flits();
    spuit(st.x, st.y + 1.1, -.4, 70, '#ffcf33', 6, 1, 3); spuit(st.x, st.y + 1.1, -.4, 40, '#ffffff', 5, 1, 2);
  }

  /* ---------- Spelstap ---------- */
  const ZWAAR = { magneet: 1, veren: 1, schild: 1, dubbel: 1 };
  function stap(dt) {
    if (st.dood) { st.doodT -= dt; st.speed *= Math.pow(.001, dt); if (st.doodT <= 0) { afgelopen(false); return; } }
    else { st.t += dt; st.speed = Math.min(34, 14 + st.t * .17); }
    const dz = st.speed * dt, d = clamp(st.t / 140, 0, 1);
    if (!st.dood) st.dist += dz * .5;
    st.weg = (st.weg || 0) + dz;
    weg.offset.y = (st.weg / 8) % 1; stoep.offset.y = (st.weg / 2) % 1;
    for (const seg of segs) { seg.position.z += dz; if (seg.position.z - SEG > 25) { seg.position.z -= SEG * NSEG; vulSeg(seg); } }

    // nieuwe rijen
    st.volgende += dz;
    while (st.volgende > -SPAWN_VER) { const len = maakRij(st.volgende); st.volgende -= len + Math.max(15, st.speed * (1.25 - d * .55)) + rnd(0, 4); }

    // obstakels bewegen
    for (let i = obs.length - 1; i >= 0; i--) {
      const o = obs[i], oud = o.z;
      o.z += dz + (st.dood ? 0 : o.v * dt); o.dz = o.z - oud; o.mesh.position.z = o.z;
      if (o.vlieg) { o.vlieg.vy -= 25 * dt; o.mesh.position.y += o.vlieg.vy * dt; o.mesh.position.x += o.vlieg.vx * dt; o.mesh.rotation.x += o.vlieg.r * dt; o.mesh.rotation.z += o.vlieg.r * .5 * dt; }
      if (o.z - o.L > 12 || o.mesh.position.y < -8) { o.mesh.visible = false; obs.splice(i, 1); }
    }

    if (!st.dood) {
      const tx = LANES[st.lane]; st.x += (tx - st.x) * Math.min(1, dt * 13);
      st.struikel -= dt; st.onkw -= dt; st.rol -= dt; st.buffer -= dt; st.reeksT -= dt; if (st.reeksT <= 0) st.reeks = 0;
      for (const k in st.kracht) if (st.kracht[k] > 0) { st.kracht[k] -= dt; if (st.kracht[k] <= 0 && ZWAAR[k]) { st.kracht[k] = 0; } }
      const h = st.rol > 0 ? .8 : 1.65;
      let grond = 0;
      for (const o of obs) {
        if (o.vlieg || Math.abs(st.x - o.x) > o.hw + .3) continue;
        const zf = o.z, zb = o.z - o.L, voor = (zf - (o.dz || 0)) <= -.4;
        if (!(zf > -.4 && zb < .4)) continue;
        if (o.type === 'oprit') { grond = Math.max(grond, o.top * clamp(zf + .3, 0, o.L) / o.L); continue; }
        if (o.type === 'bus') { if (st.y >= o.top - .55) { grond = Math.max(grond, o.top); continue; } raak(o, voor); continue; }
        if (st.y < o.y1 && st.y + h > o.y0) raak(o, voor);
      }
      st.grond = grond;
      if (!st.dood) {
        if (st.buffer > 0 && st.y <= grond + .08) {
          const sup = st.kracht.veren > 0; st.vy = sup ? SUPERSPRONG : SPRONG; st.rol = 0; st.buffer = 0;
          sup ? geluid.super() : geluid.spring(); spuit(st.x, st.y + .1, .2, 10, '#8f8f8f', 1.6, 1, .8);
        }
        if (st.y > grond + .02 || st.vy > 0) {
          st.vy -= G * dt * (st.vy < 0 ? 1.3 : 1); st.y += st.vy * dt;
          if (st.y <= grond) {
            const hard = st.vy < -7; st.y = grond; st.vy = 0;
            if (hard) { geluid.land(); spuit(st.x, grond + .05, .2, 12, '#8a7f70', 2.2, 1, .5); }
            if (st.rolNa) { st.rolNa = false; st.rol = .72; geluid.rol(); }
          }
        } else { st.y = grond; st.vy = 0; }
        if (Math.random() < dt * 7 && st.y <= grond + .02 && st.rol <= 0) spuit(st.x + rnd(-.15, .15), grond + .05, .1, 1, '#5e564a', .5, .4, .4);
      }
      // mijlpalen
      const mijl = Math.floor(st.dist / 500);
      if (mijl > (st.mijl || 0)) { st.mijl = mijl; bericht(mijl * 500 + ' meter!', '#ffcf33'); geluid.kracht(); }
    } else {
      st.vy -= G * dt; st.y = Math.max(st.grond || 0, st.y + st.vy * dt);
    }

    // munten
    const magneet = st.kracht.magneet > 0, py = st.y + .85;
    for (let i = munten.length - 1; i >= 0; i--) {
      const m = munten[i]; m.z += dz;
      if (st.dood) { if (m.z > 6) munten.splice(i, 1); continue; }
      if (magneet && m.z > -16 && m.z < 1.5) m.trek = true;
      if (m.trek) { const k = Math.min(1, dt * 11); m.x += (st.x - m.x) * k; m.y += (py - m.y) * k; m.z += (0 - m.z) * k; }
      if (Math.abs(m.z) < .75 && Math.abs(m.x - st.x) < .8 && Math.abs(m.y - py) < 1.15) {
        st.munten += st.kracht.dubbel > 0 ? 2 : 1; st.reeks++; st.reeksT = .7;
        geluid.munt(st.reeks); spuit(m.x, m.y, m.z, 7, '#ffd84a', 2, .3, .6);
        munten.splice(i, 1); continue;
      }
      if (m.z > 6) munten.splice(i, 1);
    }
    // krachten oppakken
    for (let i = krachtObjs.length - 1; i >= 0; i--) {
      const k = krachtObjs[i]; k.z += dz;
      k.mesh.position.set(k.x, k.y + Math.sin(tijd * 3 + i) * .15, k.z); k.mesh.userData.ic.rotation.y += dt * 3;
      if (!st.dood && Math.abs(k.z) < .9 && Math.abs(k.x - st.x) < .95 && Math.abs(k.y - py) < 1.5) {
        st.kracht[k.soort] = duur(k.soort); const p = POWERS[k.soort];
        bericht(p.naam + '!', p.kleur); geluid.kracht(); spuit(k.x, k.y, k.z, 40, p.kleur, 4, .5, 2);
        scene.remove(k.mesh); krachtObjs.splice(i, 1); continue;
      }
      if (k.z > 6) { scene.remove(k.mesh); krachtObjs.splice(i, 1); }
    }
    updateDeeltjes(dt, dz);
    tekenHud();
  }

  /* ---------- Hoofdlus ---------- */
  let vorigeT = performance.now(), raf = 0, fpsT = 0, fpsN = 0;
  const kijk = new THREE.Vector3(), menuPos = new THREE.Vector3(), spelPos = new THREE.Vector3(), menuKijk = new THREE.Vector3(), spelKijk = new THREE.Vector3();
  let fase = 0;
  function lus(nu) {
    raf = requestAnimationFrame(lus);
    const dt = Math.min(.05, Math.max(0, (nu - vorigeT) / 1000)); vorigeT = nu;
    if (mode === 'pauze') return;
    tijd += dt;
    // automatisch iets lager beeld als het apparaat het niet bijhoudt
    fpsT += dt; fpsN++;
    if (fpsT > 2.5) { if (fpsT / fpsN > 1 / 42 && pr > 1) { pr = Math.max(1, pr - .25); renderer.setPixelRatio(pr); maat(); } fpsT = 0; fpsN = 0; }

    if (mode === 'tel') {
      telT -= dt; const n = Math.ceil(telT), el = ov && ov.querySelector('.ts-tel');
      if (el && n > 0 && el.textContent !== String(n)) { el.textContent = n; geluid.klik(); }
      if (telT <= 0) { wegOv(); mode = 'spel'; bericht('GO!', '#ffcf33'); geluid.kracht(); }
    }
    if (mode === 'spel') stap(dt);
    else updateDeeltjes(dt, 0);

    // poppetje
    const inSpel = mode === 'spel' || mode === 'tel' || mode === 'over';
    camMix += ((inSpel ? 1 : 0) - camMix) * Math.min(1, dt * 2.8);
    if (mode === 'spel' || mode === 'over') fase += dt * (st.dood ? 0 : 7 + st.speed * .32);
    const pm_ = mode === 'menu' ? 'menu' : st.dood || mode === 'over' ? 'val' : mode === 'tel' ? 'menu' : st.rol > 0 ? 'rol' : (st.y > st.grond + .15 ? 'lucht' : 'ren');
    animeerPop(pop, mode === 'menu' || mode === 'tel' ? tijd : fase, pm_, dt);
    pop.pop.position.set(st.x, st.y, st.dood ? Math.min(1.5, (1.3 - st.doodT) * 2) : 0);
    const tx = LANES[st.lane];
    if (mode === 'menu') pop.pop.rotation.set(0, Math.sin(tijd * .7) * .35, 0);
    else pop.pop.rotation.set(0, (st.x - tx) * .25, (st.x - tx) * .12);
    pop.bel.visible = st.kracht.schild > 0 && (st.kracht.schild > 2 || Math.sin(tijd * 20) > 0);
    if (pop.bel.visible) pop.bel.rotation.y += dt;
    pop.pop.visible = !(st.onkw > 0 && Math.sin(tijd * 30) > .3 && !st.dood);
    schaduw.position.set(st.x, (st.grond || 0) + .03, 0);
    const boven = Math.max(0, st.y - (st.grond || 0)); schaduw.scale.setScalar(Math.max(.4, 1 - boven * .2)); schaduw.material.opacity = .22 * Math.max(.3, 1 - boven * .25);

    // munten tekenen
    for (let i = 0; i < munten.length; i++) {
      const m = munten[i]; dummy.position.set(m.x, m.y + Math.sin(tijd * 4 + m.z * .3) * .06, m.z); dummy.rotation.set(0, tijd * 3.2 + m.z * .2, 0); dummy.updateMatrix(); muntMesh.setMatrixAt(i, dummy.matrix);
    }
    muntMesh.count = munten.length; muntMesh.instanceMatrix.needsUpdate = true;

    // snelheidsstrepen
    const sterk = mode === 'spel' && !st.dood ? clamp((st.speed - 22) / 12, 0, 1) * .5 + (st.kracht.veren > 0 && st.y > 2 ? .35 : 0) : 0;
    lijnMat.opacity += (sterk - lijnMat.opacity) * Math.min(1, dt * 4);
    if (lijnMat.opacity > .01) {
      const dzl = (st.speed || 14) * dt * 1.6;
      for (let i = 0; i < NL; i++) {
        const l = lijnData[i]; l.z += dzl; if (l.z > 6) { l.z = rnd(-60, -30); l.x = pick([-1, 1]) * rnd(1.5, 7); l.y = rnd(.3, 6); }
        lPos.set([l.x, l.y, l.z, l.x, l.y, l.z - 2.5 - st.speed * .08], i * 6);
      }
      lijnGeo.attributes.position.needsUpdate = true;
    }

    // camera
    const asp = cam.aspect, staand = asp < 1;
    menuPos.set(0, 1.45, staand ? -5.6 : -4.2); menuKijk.set(staand ? 0 : -1.5, staand ? .55 : 1.1, 0);
    spelPos.set(st.x * .55, 3.2 + st.y * .55 + (staand ? 1.2 : 0), staand ? 7.4 : 6.3); spelKijk.set(st.x * .75, 1.3 + st.y * .45, -7);
    const e = camMix * camMix * (3 - 2 * camMix);
    const doelPos = menuPos.clone().lerp(spelPos, e); kijk.copy(menuKijk).lerp(spelKijk, e);
    if (e > .98) { cam.position.x += (doelPos.x - cam.position.x) * Math.min(1, dt * 7); cam.position.y += (doelPos.y - cam.position.y) * Math.min(1, dt * 5); cam.position.z = doelPos.z; }
    else cam.position.copy(doelPos);
    if (st.schud > 0 && mode !== 'menu') { st.schud -= dt; const s = st.schud * .5; cam.position.x += rnd(-s, s); cam.position.y += rnd(-s, s); }
    cam.lookAt(kijk);
    const fovDoel = (staand ? 72 : 60) + (mode === 'spel' ? (st.speed - 14) * .45 + (st.kracht.veren > 0 && st.y > 1.5 ? 5 : 0) : 0);
    if (Math.abs(cam.fov - fovDoel) > .05) { cam.fov += (fovDoel - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
    zon.position.set(st.x - 7, 15, 7); zon.target.position.set(st.x, 0, -4);

    if (msgT > 0) { msgT -= dt; if (msgT <= .4) { elMsg.style.opacity = 0; elMsg.style.transform = 'translate(-50%,-50%) scale(.9)'; } }
    renderer.render(scene, cam);
  }

  function maat() {
    const r = stage.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(maat); ro.observe(stage); maat();
  try { api.record && api.record(best); } catch (e) { }
  if (api.debug) api.debug({ get st() { return st; }, obs, munten, actie, get mode() { return mode; } });
  menu();
  raf = requestAnimationFrame(lus);

  return () => {
    cancelAnimationFrame(raf); ro.disconnect();
    joy.weg(); removeEventListener('keydown', toetsen); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); removeEventListener('pointercancel', pu);
    document.removeEventListener('visibilitychange', onVis);
    if ((mode === 'spel' || mode === 'pauze') && st && st.munten) { bank += st.munten; store.set(S('munten'), bank); }
    speeltijdBijhouden();
    geluid.stop();
    const tex = new Set();
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { if (m.map) tex.add(m.map); m.dispose(); });
    });
    tex.forEach(t => t.dispose()); lucht.dispose();
    renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { }
    wrap.remove();
  };
}
