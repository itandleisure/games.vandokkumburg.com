/* Torenknaller: eigen werpspel. Mik met de katapult (hoge of lage boog) en schiet de torens van de
   slijmers omver. Natuurkunde met planck.js (MIT, lokaal in deze map). Alles getekend in de code. */
import * as pl from './planck.mjs';
const { World, Vec2, Box, Circle, Edge } = pl;

const SPEL_ID = 'torenknaller';
const G = -10, WERELD_H = 15;
let WERELD_B = 36;
const LANCEER = { x: 4.2, y: 3.1 }, MAXV = 27;
const MAT = {
  hout: { kleur: '#c98b4a', rand: '#8a5a2b', dichtheid: 1, hp: 14, punten: 50 },
  steen: { kleur: '#9aa0a6', rand: '#6b7078', dichtheid: 2.4, hp: 38, punten: 100 },
  glas: { kleur: 'rgba(170,225,255,.65)', rand: '#5fb6e8', dichtheid: .7, hp: 5, punten: 30 },
};
const KOGELS = {
  steen: { naam: 'Kei', icoon: '🪨', r: .42, d: 3.2 },
  bom: { naam: 'Knalbal', icoon: '💣', r: .42, d: 2.4 },
  drie: { naam: 'Drieling', icoon: '🔵', r: .32, d: 3 },
  zwaar: { naam: 'Rotsblok', icoon: '⚫', r: .62, d: 4 },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ---------- levels ---------- */
// helpers geven lijsten met onderdelen terug; y = onderkant
function hut(x, y, b, verd, mat = 'hout', slijm = true, dak = true) { const o = []; let h = y;
  for (let i = 0; i < verd; i++) { o.push(['blok', x - b / 2 + .2, h + 1, .4, 2, mat], ['blok', x + b / 2 - .2, h + 1, .4, 2, mat]); if (slijm) o.push(['slijm', x, h + .5]);
    h += 2; o.push(['blok', x, h + .2, b + .4, .4, mat]); h += .4; }
  if (dak) o.push(['slijm', x, h + .55]); return o; }
function muur(x, y, n, mat) { const o = []; for (let i = 0; i < n; i++) o.push(['blok', x, y + .5 + i, .8, 1, mat]); return o; }
function piramide(x, y, n, mat) { const o = []; for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) o.push(['blok', x + (i - (n - r - 1) / 2) * 1.02, y + .5 + r * 1.0, 1, 1, mat]); return o; }
const LEVELS = [
  { n: 'Eerste schot', kogels: ['steen', 'steen', 'steen'], d: () => [...hut(24, 0, 3, 1)] },
  { n: 'Twee hutjes', kogels: ['steen', 'steen', 'steen'], d: () => [...hut(22, 0, 3, 1), ...hut(29, 0, 3, 1)] },
  { n: 'Glazen huis', kogels: ['steen', 'steen', 'drie'], d: () => [...hut(25, 0, 4, 2, 'glas')] },
  { n: 'Hoge toren', kogels: ['steen', 'drie', 'steen', 'steen'], d: () => [...hut(26, 0, 3, 3, 'hout')] },
  { n: 'Op de heuvel', heuvel: [[27, 4, 8]], kogels: ['steen', 'bom', 'steen'], d: () => [...hut(27, 4, 3, 2, 'hout')] },
  { n: 'Stenen fort', kogels: ['zwaar', 'bom', 'steen', 'steen'], d: () => [...muur(20.5, 0, 3, 'steen'), ...hut(25, 0, 4, 2, 'steen'), ...muur(29.5, 0, 3, 'steen')] },
  { n: 'Piramide', kogels: ['bom', 'drie', 'zwaar', 'steen'], d: () => [...piramide(26, 0, 5, 'hout'), ['slijm', 26, 5.6], ['slijm', 23, .5], ['slijm', 29, .5]] },
  { n: 'Drie torens', kogels: ['steen', 'drie', 'bom', 'zwaar'], d: () => [...hut(20, 0, 2.6, 2, 'glas'), ...hut(25.5, 0, 2.6, 3, 'hout'), ...hut(31, 0, 2.6, 2, 'steen')] },
  { n: 'Achter de muur', kogels: ['steen', 'bom', 'bom', 'drie'], d: () => [...muur(19, 0, 5, 'steen'), ...muur(19.9, 0, 5, 'steen'), ...hut(26, 0, 3.4, 2, 'hout'), ...hut(31.5, 0, 3, 1, 'glas')] },
  { n: 'Het kasteel', heuvel: [[31, 3, 6]], kogels: ['zwaar', 'bom', 'drie', 'bom', 'steen'], d: () => [...hut(22, 0, 3, 2, 'steen'), ...hut(31, 3, 4, 2, 'hout'), ...piramide(26.5, 0, 3, 'glas'), ['slijm', 26.5, 3.6]] },
];

export function start(stage, api) {
  const store = api.store, S = k => SPEL_ID + '_' + k;
  let sterren = store.get(S('sterren'), {});
  const wrap = document.createElement('div'); wrap.className = 'tk';
  wrap.innerHTML = `<style>
.tk{position:absolute;inset:0;overflow:hidden;background:#9bd6ff;font-family:"Chakra Petch","Baloo 2",system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none}
.tk [hidden]{display:none!important}
.tk canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.tk-hud{position:absolute;top:8px;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));display:flex;align-items:center;gap:8px;pointer-events:none;flex-wrap:wrap}
.tk-chip{background:rgba(10,14,24,.55);border-radius:12px;padding:3px 10px;font-weight:700;font-size:clamp(14px,2.6vw,19px)}
.tk-sp{flex:1}
.tk-knop{pointer-events:auto;height:44px;min-width:44px;padding:0 10px;border-radius:14px;background:rgba(10,14,24,.55);color:#fff;font-size:18px;font-weight:700;display:grid;place-items:center;border:1px solid rgba(255,255,255,.15)}
.tk-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;text-align:center;background:radial-gradient(ellipse at center,rgba(8,20,50,.4),rgba(8,20,50,.78));overflow:auto}
.tk-titel{font-size:clamp(30px,8vw,56px);font-weight:700;line-height:1;text-shadow:0 4px 0 #8a5a2b,0 8px 24px rgba(0,0,0,.35)}.tk-titel b{color:#ffcf33}
.tk-tekst{max-width:560px;font-size:clamp(15px,2.4vw,19px);line-height:1.35;background:rgba(10,14,24,.5);border-radius:14px;padding:8px 14px}
.tk-go{background:linear-gradient(#3fd36a,#22a94a);color:#fff;font-weight:700;font-size:clamp(20px,4vw,28px);border-radius:18px;padding:10px 34px;box-shadow:0 6px 0 #157a33;border:0}
.tk-b2{background:rgba(255,255,255,.14);color:#fff;font-weight:700;font-size:17px;border-radius:14px;padding:9px 18px;border:1px solid rgba(255,255,255,.2)}
.tk-lv{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;max-width:520px;width:100%}
.tk-lv button{background:#fff;color:#22223a;border-radius:14px;padding:6px 2px;font-weight:800;font-size:20px;box-shadow:0 4px 0 rgba(0,0,0,.25);border:0;line-height:1.1}
.tk-lv button small{display:block;font-size:12px;color:#c98b00}
.tk-lv button[disabled]{opacity:.4}
.tk-hint{position:absolute;left:0;right:0;bottom:12px;text-align:center;font-weight:700;font-size:clamp(14px,2.4vw,18px);text-shadow:0 2px 3px rgba(0,0,0,.5);pointer-events:none}
@media (max-height:460px){.tk-ov{gap:7px;padding:8px}.tk-titel{font-size:30px}.tk-tekst{font-size:14px;padding:6px 10px}.tk-lv{grid-template-columns:repeat(10,minmax(0,1fr));max-width:720px}.tk-lv button{font-size:16px}}
</style><canvas></canvas>
<div class="tk-hud" hidden><span class="tk-chip tk-lvl"></span><span class="tk-chip tk-pt"></span><span class="tk-chip tk-kg"></span><span class="tk-sp"></span><button class="tk-knop tk-opn" aria-label="Opnieuw">↻</button><button class="tk-knop tk-men" aria-label="Levels">☰</button></div>
<div class="tk-hint" hidden></div><div class="tk-ov"></div>`;
  stage.appendChild(wrap);
  const $ = s => wrap.querySelector(s);
  const cv = $('canvas'), x = cv.getContext('2d'), hud = $('.tk-hud'), ov = $('.tk-ov'), hint = $('.tk-hint');
  let W = 0, H = 0, sc = 20, ox = 0, oy = 0, dpr = 1;
  function maat() { dpr = Math.min(2, devicePixelRatio || 1); W = stage.clientWidth; H = stage.clientHeight; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bovenruimte = 52; sc = Math.min(W / WERELD_B, (H - bovenruimte - 10) / WERELD_H); ox = (W - WERELD_B * sc) / 2; oy = H - Math.max(14, (H - bovenruimte - WERELD_H * sc) * .25); }
  const SX = wx => ox + wx * sc, SY = wy => oy - wy * sc, WX = sx => (sx - ox) / sc, WY = sy => (oy - sy) / sc;

  /* ---------- geluid ---------- */
  let actx = null; const geluidAan = () => api.geluid();
  function toon(f, d, t = 'triangle', v = .12, naar = 0) { if (!geluidAan()) return; try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
    const n = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(); o.type = t; o.frequency.setValueAtTime(f, n); if (naar) o.frequency.exponentialRampToValueAtTime(naar, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(g); g.connect(actx.destination); o.start(n); o.stop(n + d + .02); } catch (e) { } }
  const sndSchiet = () => toon(300, .25, 'sawtooth', .08, 900), sndKraak = () => toon(160 + Math.random() * 80, .12, 'square', .06, 80), sndPlop = () => { toon(500, .1, 'sine', .15, 1200); }, sndBoem = () => { toon(90, .5, 'sawtooth', .2, 30); toon(60, .6, 'square', .12, 25); };

  /* ---------- wereld ---------- */
  let world, lijst = [], kogel = null, extra = [], wacht = 0, staat = 'menu', lvl = 0, kogels = [], punten = 0, deeltjes = [], weg = [], mik = null, splitsKlaar = false, rust = 0, schotT = 0, teksten = [], heuvels = [];
  function bouw(i) {
    lvl = i; const L = LEVELS[i]; const delen = L.d(); WERELD_B = Math.max(30, Math.max(...delen.map(d => d[1] + (d[0] === 'blok' ? d[3] / 2 : .5)), ...(L.heuvel || []).map(h => h[0] + h[2] / 2)) + 3); maat(); world = new World({ gravity: Vec2(0, G) }); lijst = []; extra = []; kogel = null; deeltjes = []; weg = []; teksten = []; punten = 0; kogels = L.kogels.slice(); splitsKlaar = false; heuvels = L.heuvel || [];
    const grond = world.createBody(); grond.createFixture(Edge(Vec2(-20, 0), Vec2(70, 0)), { friction: .9 });
    for (const [hx, hh, hb] of heuvels) { const b = world.createBody({ position: Vec2(hx, hh / 2) }); b.createFixture(Box(hb / 2, hh / 2), { friction: .9 }); }
    for (const d of delen) {
      if (d[0] === 'blok') { const [, bx, by, bw, bh, m] = d, M = MAT[m]; const b = world.createDynamicBody({ position: Vec2(bx, by) }); b.createFixture(Box(bw / 2, bh / 2), { density: M.dichtheid, friction: .7, restitution: .02 });
        b.setUserData({ soort: 'blok', w: bw, h: bh, mat: m, hp: M.hp * (bw * bh) ** .3 }); lijst.push(b); }
      else if (d[0] === 'slijm') { const b = world.createDynamicBody({ position: Vec2(d[1], d[2]) }); b.createFixture(Circle(.5), { density: .8, friction: .8, restitution: .15 });
        b.setUserData({ soort: 'slijm', hp: 3.2, kleur: ['#45c24a', '#7ad13b', '#2fb38f'][lijst.length % 3], knip: rnd(0, 4) }); lijst.push(b); }
    }
    world.on('post-solve', (c, imp) => {
      const n = imp.normalImpulses[0] + (imp.normalImpulses[1] || 0); if (n < 1.3) return;
      for (const f of [c.getFixtureA(), c.getFixtureB()]) { const b = f.getBody(), u = b.getUserData(); if (!u) continue;
        if (u.soort === 'kogel' && u.type === 'bom' && !u.ontploft && schotT > .15) u.boem = 1;
        if (u.soort === 'blok' || u.soort === 'slijm') { u.hp -= (n - 1.3) * (u.soort === 'slijm' ? 1 : .9); if (u.hp <= 0 && !u.weg) { u.weg = 1; weg.push(b); } else if (n > 4 && u.soort === 'blok') u.kraak = .12; } }
    });
    // laat de toren eerst even zakken zonder schade
    for (let k = 0; k < 90; k++) { world.step(1 / 60); for (const b of lijst) { const u = b.getUserData(); if (u.hp !== undefined) u.hp = Math.max(u.hp, u.soort === 'slijm' ? 3.2 : MAT[u.mat].hp * (u.w * u.h) ** .3); } }
    weg = []; for (const b of lijst) { const u = b.getUserData(); u.weg = 0; }
    staat = 'mikken'; tekenHud(); toonHint('Trek naar achteren en laat los. Ver trekken = hard, omhoog richten = hoge boog.');
  }
  function toonHint(t) { hint.textContent = t; hint.hidden = !t; }
  function tekenHud() { $('.tk-lvl').textContent = 'Level ' + (lvl + 1); $('.tk-pt').textContent = '⭐ ' + punten; $('.tk-kg').textContent = kogels.length ? kogels.map(k => KOGELS[k].icoon).join('') : '–'; }
  function slijmers() { return lijst.filter(b => b.getUserData().soort === 'slijm' && !b.getUserData().weg); }
  function maakKogel(type, px, py, vx, vy) { const K = KOGELS[type]; const b = world.createDynamicBody({ position: Vec2(px, py), bullet: true }); b.createFixture(Circle(K.r), { density: K.d, friction: .6, restitution: .2 });
    b.setLinearVelocity(Vec2(vx, vy)); b.setAngularVelocity(-4); b.setUserData({ soort: 'kogel', type, r: K.r, spoor: [] }); return b; }
  function schiet(vx, vy) { const type = kogels.shift(); kogel = maakKogel(type, LANCEER.x, LANCEER.y, vx, vy); extra = []; splitsKlaar = false; schotT = 0; rust = 0; staat = 'vliegen'; sndSchiet(); tekenHud();
    toonHint(type === 'drie' ? 'Tik op het scherm om de Drieling te splitsen!' : type === 'bom' ? 'De Knalbal ontploft als hij iets raakt.' : ''); }
  function ontploffing(p) { sndBoem(); for (let i = 0; i < 40; i++) { const a = rnd(0, 7), v = rnd(2, 9); deeltjes.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rnd(.4, .9), k: i % 2 ? '#ffb020' : '#ff5a2a', r: rnd(.08, .2) }); }
    for (const b of lijst) { const q = b.getPosition(), dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d > 3.8) continue; const s = (1 - d / 3.8), u = b.getUserData();
      b.applyLinearImpulse(Vec2(dx / (d || 1) * s * 16 * b.getMass() ** .5, (dy / (d || 1) + .4) * s * 16 * b.getMass() ** .5), q, true); u.hp -= s * 14; if (u.hp <= 0 && !u.weg) { u.weg = 1; weg.push(b); } } }
  function splits() { if (!kogel || splitsKlaar) return; const u = kogel.getUserData(); if (u.type !== 'drie') return; splitsKlaar = true; const p = kogel.getPosition(), v = kogel.getLinearVelocity();
    for (const a of [-.22, .22]) { const c = Math.cos(a), s = Math.sin(a); extra.push(maakKogel('drie', p.x, p.y, v.x * c - v.y * s, v.x * s + v.y * c)); } toon(880, .1, 'triangle', .12); toonHint(''); }
  function verwijder(b) { const u = b.getUserData(), p = b.getPosition();
    if (u.soort === 'slijm') { punten += 500; sndPlop(); teksten.push({ x: p.x, y: p.y + .6, t: '+500', l: 1 }); for (let i = 0; i < 16; i++) { const a = rnd(0, 7), v = rnd(1, 5); deeltjes.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2, t: rnd(.4, .8), k: u.kleur, r: rnd(.08, .18) }); } }
    else if (u.soort === 'blok') { const M = MAT[u.mat]; punten += M.punten; sndKraak(); for (let i = 0; i < 10; i++) deeltjes.push({ x: p.x + rnd(-u.w / 2, u.w / 2), y: p.y + rnd(-u.h / 2, u.h / 2), vx: rnd(-3, 3), vy: rnd(0, 4), t: rnd(.4, .8), k: M.kleur, r: rnd(.06, .16) }); }
    world.destroyBody(b); lijst = lijst.filter(q => q !== b); tekenHud(); }

  /* ---------- mikken ---------- */
  function richting(e) { const r = cv.getBoundingClientRect(), wx = WX(e.clientX - r.left), wy = WY(e.clientY - r.top); let dx = mik.sx - wx, dy = mik.sy - wy; const L = Math.hypot(dx, dy), max = 4.2; if (L > max) { dx *= max / L; dy *= max / L; }
    const k = Math.hypot(dx, dy) / max, v = 6 + k * (MAXV - 6), a = Math.atan2(dy, dx); mik.vx = Math.cos(a) * v; mik.vy = Math.sin(a) * v; mik.k = k; mik.dx = dx; mik.dy = dy; }
  cv.addEventListener('pointerdown', e => { if (staat === 'vliegen') { splits(); return; } if (staat !== 'mikken' || !kogels.length) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    const r = cv.getBoundingClientRect(); mik = { sx: WX(e.clientX - r.left), sy: WY(e.clientY - r.top), vx: 0, vy: 0, k: 0, id: e.pointerId }; richting(e); toonHint(''); });
  cv.addEventListener('pointermove', e => { if (mik && e.pointerId === mik.id) richting(e); });
  const los = e => { if (!mik || e.pointerId !== mik.id) return; const m = mik; mik = null; if (m.k < .12) { toonHint('Trek verder naar achteren om te schieten.'); return; } schiet(m.vx, m.vy); };
  cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', () => mik = null);

  /* ---------- schermen ---------- */
  function menu() { staat = 'menu'; hud.hidden = true; toonHint(''); ov.hidden = false;
    const open = i => i === 0 || sterren[i - 1] > 0;
    ov.innerHTML = `<div class="tk-titel">Toren<b>knaller</b></div><div class="tk-tekst">De slijmers hebben torens gebouwd! Trek de katapult naar achteren en laat los: ver trekken schiet hard, schuin omhoog geeft een hoge boog, plat geeft een lage boog. Schiet alle slijmers eraf.${W < H ? '<br><b>Tip:</b> houd je telefoon dwars, dan zie je alles groter.' : ''}</div>
      <div class="tk-lv">${LEVELS.map((L, i) => `<button data-l="${i}" ${open(i) ? '' : 'disabled'}>${i + 1}<small>${'★'.repeat(sterren[i] || 0) || (open(i) ? '·' : '🔒')}</small></button>`).join('')}</div>`;
    ov.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { ov.hidden = true; hud.hidden = false; bouw(+b.dataset.l); }); }
  function klaar(gewonnen) { staat = 'klaar'; toonHint('');
    if (gewonnen) { punten += kogels.length * 1000; const st = kogels.length >= 2 ? 3 : kogels.length === 1 ? 2 : 1; if ((sterren[lvl] || 0) < st) { sterren[lvl] = st; store.set(S('sterren'), sterren); }
      const tot = Object.values(sterren).reduce((a, b) => a + b, 0); if (api.addScore) api.addScore(SPEL_ID, tot);
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => toon(f, .2, 'triangle', .14), i * 110));
      setTimeout(() => { ov.hidden = false; ov.innerHTML = `<div class="tk-titel">Alle slijmers <b>weg!</b></div><div style="font-size:44px;color:#ffcf33;text-shadow:0 3px 0 #8a5a2b">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</div><div class="tk-tekst">${punten} punten${kogels.length ? ` (${kogels.length} kogel${kogels.length > 1 ? 's' : ''} over: +${kogels.length * 1000})` : ''}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">${lvl < LEVELS.length - 1 ? '<button class="tk-go" data-k="v">Volgend level</button>' : '<button class="tk-go" data-k="m">Alle levels gehaald!</button>'}<button class="tk-b2" data-k="o">Nog een keer</button><button class="tk-b2" data-k="m">Levels</button></div>`;
        ov.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; ov.hidden = true; if (k === 'v') bouw(lvl + 1); else if (k === 'o') bouw(lvl); else menu(); }); }, 700); }
    else setTimeout(() => { ov.hidden = false; ov.innerHTML = `<div class="tk-titel">Op!</div><div class="tk-tekst">Je kogels zijn op, maar er zitten nog ${slijmers().length} slijmer${slijmers().length > 1 ? 's' : ''}. Probeer het nog een keer!</div><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="tk-go" data-k="o">Opnieuw</button><button class="tk-b2" data-k="m">Levels</button></div>`;
      ov.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { ov.hidden = true; if (b.dataset.k === 'o') bouw(lvl); else menu(); }); }, 500); }
  $('.tk-opn').onclick = () => { if (staat !== 'menu') { ov.hidden = true; bouw(lvl); } };
  $('.tk-men').onclick = () => menu();

  /* ---------- lus ---------- */
  function stap(dt) {
    if (!world) return;
    if (staat === 'vliegen' || staat === 'mikken' || staat === 'klaar') {
      world.step(1 / 60, 8, 3); if (dt > 1 / 40) world.step(1 / 60, 8, 3);
      schotT += dt;
      for (const k of [kogel, ...extra]) { if (!k) continue; const u = k.getUserData(); if (u.boem && !u.ontploft) { u.ontploft = 1; ontploffing(k.getPosition()); world.destroyBody(k); if (k === kogel) kogel = null; else extra = extra.filter(q => q !== k); } }
      for (const b of weg.splice(0)) if (lijst.includes(b)) verwijder(b);
      for (const b of lijst.slice()) { const p = b.getPosition(); if (p.y < -3 || p.x < -6 || p.x > WERELD_B + 8) { const u = b.getUserData(); if (!u.weg) { u.weg = 1; verwijder(b); } } }
      for (const k of [kogel, ...extra]) if (k) { const u = k.getUserData(), p = k.getPosition(); u.spoor.push([p.x, p.y]); if (u.spoor.length > 60) u.spoor.shift(); }
      if (staat === 'vliegen') {
        if (!slijmers().length) { klaar(true); }
        else { const kogelsSnel = [kogel, ...extra].some(k => k && k.getLinearVelocity().length() > .6 && k.getPosition().x < WERELD_B + 6 && k.getPosition().y > -2);
          const bewegend = lijst.some(b => b.isAwake() && b.getLinearVelocity().length() > .25);
          if (!kogelsSnel && !bewegend && schotT > 1) rust += dt; else rust = 0;
          if (rust > .5 || schotT > 9) { for (const k of [kogel, ...extra]) if (k) world.destroyBody(k); kogel = null; extra = [];
            if (!kogels.length) klaar(false); else { staat = 'mikken'; toonHint(''); } } }
      }
    }
    for (const d of deeltjes) { d.t -= dt; d.vy += G * dt * .6; d.x += d.vx * dt; d.y += d.vy * dt; } deeltjes = deeltjes.filter(d => d.t > 0);
    for (const t of teksten) { t.l -= dt; t.y += dt * .8; } teksten = teksten.filter(t => t.l > 0);
  }
  function rrect(px, py, w, h, r) { x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); }
  function teken(t) {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5ab8ff'); g.addColorStop(.7, '#bfe6ff'); g.addColorStop(1, '#e6f6ff'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // zon met stralen
    { const zx = W * .86, zy = Math.min(H * .16, 90), zr = Math.max(18, Math.min(W, H) * .055); x.save(); x.translate(zx, zy); x.rotate(t / 9000); x.fillStyle = 'rgba(255,236,140,.35)'; for (let k = 0; k < 12; k++) { x.rotate(Math.PI / 6); x.beginPath(); x.moveTo(zr * 1.2, -zr * .14); x.lineTo(zr * 2.1, 0); x.lineTo(zr * 1.2, zr * .14); x.fill(); } x.restore();
      const zg = x.createRadialGradient(zx - zr * .3, zy - zr * .3, zr * .1, zx, zy, zr); zg.addColorStop(0, '#fffbd0'); zg.addColorStop(1, '#ffcf3a'); x.fillStyle = zg; x.beginPath(); x.arc(zx, zy, zr, 0, 7); x.fill(); }
    // bergen (twee lagen) en wolken
    x.fillStyle = '#a9cfe6'; x.beginPath(); x.moveTo(0, SY(0)); for (let i = 0; i <= 10; i++) x.lineTo(i * W / 10, SY(6 + Math.sin(i * 2.3) * 2.5)); x.lineTo(W, SY(0)); x.fill();
    x.fillStyle = '#9ed08a'; x.beginPath(); x.moveTo(0, SY(0)); for (let i = 0; i <= 8; i++) x.lineTo(i * W / 8, SY(3 + Math.sin(i * 1.7) * 2)); x.lineTo(W, SY(0)); x.fill();
    for (let i = 0; i < 9; i++) { const bx = (i * 0.123 + .05) * W * 1.05, by = SY(.2), br = Math.max(6, .45 * sc) * (1 + (i % 3) * .25); x.fillStyle = '#7a5232'; x.fillRect(bx - br * .12, by - br * 1.1, br * .24, br * 1.1); x.fillStyle = i % 2 ? '#3f9b45' : '#4fb055'; x.beginPath(); x.arc(bx, by - br * 1.3, br * .7, 0, 7); x.arc(bx - br * .4, by - br * 1, br * .5, 0, 7); x.arc(bx + br * .4, by - br * 1, br * .5, 0, 7); x.fill(); }
    for (const [cx, cy, r] of [[6, 17, 1.4], [18, 18.5, 1.8], [31, 16.5, 1.5]]) { const ox = Math.sin(t / 4000 + cx) * .5; x.fillStyle = 'rgba(150,190,220,.35)'; x.beginPath(); x.ellipse(SX(cx + ox), SY(cy - r * .6), r * 1.9 * sc, r * .35 * sc, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.95)'; for (const [a, b, k] of [[0, 0, 1], [1.2, .2, .8], [-1.2, .25, .75], [.5, .6, .7]]) { x.beginPath(); x.arc(SX(cx + a + ox), SY(cy + b), r * k * sc, 0, 7); x.fill(); } }
    // grond met gras en aarde
    { const gy = SY(0), dg = x.createLinearGradient(0, gy, 0, H); dg.addColorStop(0, '#6cc85a'); dg.addColorStop(.12, '#4fae3f'); dg.addColorStop(.13, '#8a5a34'); dg.addColorStop(1, '#5e3a1e'); x.fillStyle = dg; x.fillRect(0, gy, W, H - gy);
      x.fillStyle = '#7ad866'; x.fillRect(0, gy, W, 4); x.fillStyle = '#5cb84a'; for (let gx = 0; gx < W; gx += 9) { x.beginPath(); x.moveTo(gx, gy + 1); x.lineTo(gx + 3, gy - 5 - (gx * 7 % 4)); x.lineTo(gx + 6, gy + 1); x.fill(); }
      x.fillStyle = 'rgba(0,0,0,.12)'; for (let k = 0; k < W / 40; k++) { x.beginPath(); x.ellipse((k * 97) % W, gy + (H - gy) * (.35 + (k * 13 % 5) * .12), 5, 3, 0, 0, 7); x.fill(); } }
    for (const [hx, hh, hb] of heuvels) { const hg = x.createLinearGradient(0, SY(hh), 0, SY(0)); hg.addColorStop(0, '#8a6440'); hg.addColorStop(1, '#5e3e22'); x.fillStyle = hg; rrect(SX(hx - hb / 2), SY(hh), hb * sc, hh * sc + 2, 6); x.fill(); x.fillStyle = '#5cb84a'; x.fillRect(SX(hx - hb / 2), SY(hh), hb * sc, 6); x.fillStyle = '#7ad866'; x.fillRect(SX(hx - hb / 2), SY(hh), hb * sc, 2); }
    // katapult (hout met band)
    const kx = SX(LANCEER.x), ky = SY(LANCEER.y), pw = Math.max(4, .28 * sc);
    x.lineCap = 'round'; x.strokeStyle = '#4a2a12'; x.lineWidth = pw + 3; x.beginPath(); x.moveTo(kx, SY(0)); x.lineTo(kx, SY(1.8)); x.lineTo(kx - .7 * sc, ky - .2 * sc); x.moveTo(kx, SY(1.8)); x.lineTo(kx + .7 * sc, ky - .2 * sc); x.stroke();
    x.strokeStyle = '#a0682f'; x.lineWidth = pw; x.stroke(); x.strokeStyle = 'rgba(255,220,170,.45)'; x.lineWidth = Math.max(1, pw * .3); x.stroke();
    x.fillStyle = '#c0392b'; x.fillRect(kx - pw * .7, SY(1.5), pw * 1.4, pw * .8);
    if (!world) return;
    // mik-lijn
    if (staat === 'mikken' && kogels.length) {
      const K = KOGELS[kogels[0]]; let bx = LANCEER.x, by = LANCEER.y;
      if (mik) { bx -= mik.dx * .35; by -= mik.dy * .35;
        x.fillStyle = 'rgba(255,255,255,.9)'; let px = LANCEER.x, py = LANCEER.y, vx = mik.vx, vy = mik.vy; for (let i = 0; i < 26; i++) { const s = .06; px += vx * s; py += vy * s; vy += G * s; if (py < 0) break; if (i % 2 === 0) { x.beginPath(); x.arc(SX(px), SY(py), Math.max(2, .1 * sc * (1 - i / 34)), 0, 7); x.fill(); } }
        const hoek = Math.round(Math.atan2(mik.vy, mik.vx) * 180 / Math.PI); x.fillStyle = '#fff'; x.font = `700 ${Math.max(13, .55 * sc)}px system-ui`; x.textAlign = 'left'; x.fillText(`${hoek}° · ${Math.round(mik.k * 100)}%`, kx + 1.2 * sc, ky - 1.8 * sc); }
      x.strokeStyle = '#3a2a1a'; x.lineWidth = Math.max(2, .1 * sc); x.beginPath(); x.moveTo(kx - .7 * sc, ky - .2 * sc); x.lineTo(SX(bx), SY(by)); x.lineTo(kx + .7 * sc, ky - .2 * sc); x.stroke();
      tekenKogel(kogels[0], bx, by, 0, K.r);
    } else { x.strokeStyle = '#3a2a1a'; x.lineWidth = Math.max(2, .1 * sc); x.beginPath(); x.moveTo(kx - .7 * sc, ky - .2 * sc); x.lineTo(kx, ky + .1 * sc); x.lineTo(kx + .7 * sc, ky - .2 * sc); x.stroke(); }
    // lichamen
    for (const b of lijst) { const u = b.getUserData(), p = b.getPosition(), a = b.getAngle();
      x.save(); x.translate(SX(p.x), SY(p.y)); x.rotate(-a);
      if (u.soort === 'blok') { const M = MAT[u.mat], w = u.w * sc, h = u.h * sc; { const bg = x.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); bg.addColorStop(0, 'rgba(255,255,255,.35)'); bg.addColorStop(.5, 'rgba(255,255,255,0)'); bg.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = M.kleur; rrect(-w / 2, -h / 2, w, h, Math.min(4, .1 * sc)); x.fill(); x.fillStyle = bg; }  x.strokeStyle = M.rand; x.lineWidth = Math.max(1.5, .06 * sc); rrect(-w / 2, -h / 2, w, h, Math.min(4, .1 * sc)); x.fill(); x.stroke();
        if (u.mat === 'hout') { x.strokeStyle = 'rgba(90,50,20,.35)'; x.lineWidth = 1; for (let i = 1; i < 3; i++) { x.beginPath(); if (w > h) { x.moveTo(-w / 2 + 3, -h / 2 + h * i / 3); x.lineTo(w / 2 - 3, -h / 2 + h * i / 3); } else { x.moveTo(-w / 2 + w * i / 3, -h / 2 + 3); x.lineTo(-w / 2 + w * i / 3, h / 2 - 3); } x.stroke(); } }
        if (u.mat === 'steen') { x.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc((i - 1) * w / 4, (i % 2 - .5) * h / 3, Math.max(1.5, .06 * sc), 0, 7); x.fill(); } }
        if (u.mat === 'glas') { x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-w / 2 + 3, h / 2 - 4); x.lineTo(-w / 2 + Math.min(w, h) * .5, -h / 2 + 3); x.stroke(); }
        const max = MAT[u.mat].hp * (u.w * u.h) ** .3; if (u.hp < max * .5) { x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-w * .3, -h * .3); x.lineTo(0, 0); x.lineTo(w * .25, -h * .1); x.lineTo(w * .1, h * .3); x.stroke(); } }
      else { const r = .5 * sc; x.rotate(a * .8); x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(r * .1, r * .9, r * .9, r * .18, 0, 0, 7); x.fill(); { const sg = x.createRadialGradient(-r * .35, -r * .35, r * .1, 0, 0, r * 1.1); sg.addColorStop(0, 'rgba(255,255,255,.55)'); sg.addColorStop(.5, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = u.kleur; x.beginPath(); x.ellipse(0, r * .1, r * 1.05, r * .92, 0, 0, 7); x.fill(); x.fillStyle = sg; } x.beginPath(); x.ellipse(0, r * .1, r * 1.05, r * .92, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(-r * .4, -r * .35, r * .25, r * .15, -.5, 0, 7); x.fill();
        const knip = (t / 1000 + u.knip) % 4 < .12; x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * r * .35, -r * .05, r * .22, knip ? r * .04 : r * .26, 0, 0, 7); x.fill(); }
        if (!knip) { x.fillStyle = '#1a1a24'; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * r * .35 - r * .05, -r * .02, r * .1, 0, 7); x.fill(); } }
        x.strokeStyle = '#1a1a24'; x.lineWidth = Math.max(1.5, .05 * sc); x.beginPath(); x.arc(0, r * .3, r * .25, .2, Math.PI - .2); x.stroke(); }
      x.restore(); }
    for (const k of [kogel, ...extra]) if (k) { const u = k.getUserData(); x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < u.spoor.length; i += 4) { const [a, b] = u.spoor[i]; x.beginPath(); x.arc(SX(a), SY(b), Math.max(1.5, .07 * sc), 0, 7); x.fill(); }
      const p = k.getPosition(); tekenKogel(u.type, p.x, p.y, k.getAngle(), u.r);
      if (SY(p.y) < 0) { const mx = SX(p.x); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(mx, 6); x.lineTo(mx - 9, 20); x.lineTo(mx + 9, 20); x.closePath(); x.fill(); } }
    for (const d of deeltjes) { x.globalAlpha = clamp(d.t * 2, 0, 1); x.fillStyle = d.k; x.fillRect(SX(d.x) - d.r * sc, SY(d.y) - d.r * sc, d.r * 2 * sc, d.r * 2 * sc); } x.globalAlpha = 1;
    x.textAlign = 'center'; for (const tx of teksten) { x.globalAlpha = clamp(tx.l * 2, 0, 1); x.fillStyle = '#fff'; x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 3; x.font = `800 ${Math.max(16, .8 * sc)}px system-ui`; x.strokeText(tx.t, SX(tx.x), SY(tx.y)); x.fillText(tx.t, SX(tx.x), SY(tx.y)); } x.globalAlpha = 1;
  }
  function tekenKogel(type, px, py, a, r) { x.save(); x.translate(SX(px), SY(py)); x.rotate(-a); const R = r * sc;
    if (type === 'bom') { x.fillStyle = '#2b2b33'; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); x.fillStyle = '#ff5a2a'; x.fillRect(-R * .2, -R * 1.3, R * .4, R * .45); x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.arc(-R * .35, -R * .35, R * .25, 0, 7); x.fill(); }
    else if (type === 'drie') { x.fillStyle = '#2f7cf6'; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.arc(-R * .3, -R * .3, R * .3, 0, 7); x.fill(); }
    else { x.fillStyle = type === 'zwaar' ? '#4a4d55' : '#8d8f99'; x.beginPath(); for (let i = 0; i < 9; i++) { const q = i / 9 * Math.PI * 2, rr = R * (i % 2 ? .92 : 1); i ? x.lineTo(Math.cos(q) * rr, Math.sin(q) * rr) : x.moveTo(Math.cos(q) * rr, Math.sin(q) * rr); } x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.arc(-R * .3, -R * .3, R * .3, 0, 7); x.fill(); }
    x.restore(); }
  let vorige = performance.now(), raf = 0, dood = false;
  function lus(t) { if (dood) return; const dt = Math.min(.05, (t - vorige) / 1000); vorige = t; try { stap(dt); } catch (e) { console.error(e); } teken(t); raf = requestAnimationFrame(lus); }
  const ro = new ResizeObserver(maat); ro.observe(stage); maat();
  menu(); raf = requestAnimationFrame(lus);
  stage._tk = { get staat() { return staat; }, get slijmers() { return slijmers().length; }, get kogels() { return kogels.length; }, get doelen() { return slijmers().map(b => { const p = b.getPosition(); return [p.x, p.y]; }); }, lanceer: LANCEER, schiet: (vx, vy) => schiet(vx, vy), splits, bouw: i => { ov.hidden = true; hud.hidden = false; bouw(i); } };
  return () => { dood = true; cancelAnimationFrame(raf); ro.disconnect(); try { actx && actx.close().catch(() => { }); } catch (e) { } wrap.remove(); delete stage._tk; };
}
