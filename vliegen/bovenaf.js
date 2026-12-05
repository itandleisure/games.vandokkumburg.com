/* Luchtpatrouille: vliegspel van bovenaf. Je vliegt over zee en eilanden, beweegt met de joystick
   en schiet vijandelijke vliegtuigen, drones en helikopters neer. Alles getekend in de code. */

const SPEL_ID = 'luchtpatrouille';
const MAXW = 5; // wapenniveaus: elke ⚡ één omhoog, geraakt één omlaag
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function maakGeluid(aan) {
  let ctx = null, sfx, ruis;
  function init() { if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); sfx = ctx.createGain(); sfx.gain.value = .4; sfx.connect(ctx.destination);
      ruis = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = ruis.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { ctx = null; } }
  function toon(f, dur, type = 'square', vol = .12, naar = 0) { if (!ctx || !aan()) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (naar) o.frequency.exponentialRampToValueAtTime(naar, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(sfx); o.start(t); o.stop(t + dur + .02); }
  function knal(dur = .35, vol = .5) { if (!ctx || !aan()) return; const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = ruis; f.type = 'lowpass'; f.frequency.setValueAtTime(1600, t); f.frequency.exponentialRampToValueAtTime(100, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(g); g.connect(sfx); s.start(t); s.stop(t + dur + .02); }
  return { init, schiet: () => toon(1046, .05, 'square', .04, 520), boem: () => { knal(.4, .45); toon(140, .25, 'sawtooth', .08, 50); }, raak: () => { knal(.6, .6); toon(220, .4, 'sawtooth', .12, 60); },
    power: () => { toon(660, .08, 'triangle', .12); setTimeout(() => toon(990, .14, 'triangle', .12), 80); }, golf: () => { toon(523, .1, 'triangle', .1); setTimeout(() => toon(659, .1, 'triangle', .1), 110); setTimeout(() => toon(784, .2, 'triangle', .1), 220); } };
}

/* ---------- tekenen ---------- */
function vliegtuig(x, c, kleur, w, punt = 1) { // van bovenaf, neus naar boven (punt=1) of beneden (-1)
  x.save(); x.translate(c.x, c.y); x.scale(w / 60, w / 60 * punt);
  x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(10, 14, 30, 10, 0, 0, 7); x.fill(); // schaduw
  x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(-30, 2); x.lineTo(30, 2); x.lineTo(30, 10); x.lineTo(-30, 10); x.closePath(); x.fill(); // vleugel
  x.fillStyle = kleur; x.fillRect(-30, 2, 7, 8); x.fillRect(23, 2, 7, 8);
  x.fillStyle = '#ffffff'; x.fillRect(-12, 24, 24, 5); // staart
  x.fillStyle = kleur; x.beginPath(); x.ellipse(0, 4, 7, 26, 0, 0, 7); x.fill(); // romp
  x.fillStyle = '#7fd3ff'; x.beginPath(); x.ellipse(0, -4, 4, 7, 0, 0, 7); x.fill();
  x.fillStyle = 'rgba(40,40,50,.55)'; x.fillRect(-10, -24, 20, 3); // propeller
  x.restore();
}
function drone(x, d) { x.save(); x.translate(d.x, d.y); const s = d.w / 50; x.scale(s, s);
  x.strokeStyle = '#22252e'; x.lineWidth = 4; x.beginPath(); x.moveTo(-16, -16); x.lineTo(16, 16); x.moveTo(16, -16); x.lineTo(-16, 16); x.stroke();
  x.fillStyle = '#3a3f4c'; x.fillRect(-10, -10, 20, 20); x.fillStyle = '#ff3b30'; x.beginPath(); x.arc(0, 0, 4, 0, 7); x.fill();
  x.fillStyle = 'rgba(210,220,235,.75)'; for (const [a, b] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) { x.beginPath(); x.ellipse(a, b, 9, 3, d.t * 20 + a, 0, 7); x.fill(); }
  x.restore(); }
function heli(x, d) { x.save(); x.translate(d.x, d.y); const s = d.w / 60; x.scale(s, s);
  x.fillStyle = '#4b6b2e'; x.beginPath(); x.ellipse(0, 0, 13, 20, 0, 0, 7); x.fill(); x.fillRect(-3, 14, 6, 26); x.fillRect(-9, 36, 18, 4);
  x.fillStyle = '#9fd8ff'; x.beginPath(); x.ellipse(0, 10, 8, 7, 0, 0, 7); x.fill();
  x.strokeStyle = 'rgba(30,30,30,.6)'; x.lineWidth = 4; x.save(); x.rotate(d.t * 14); x.beginPath(); x.moveTo(-32, 0); x.lineTo(32, 0); x.moveTo(0, -32); x.lineTo(0, 32); x.stroke(); x.restore();
  x.restore(); }
function boot(x, d) { x.save(); x.translate(d.x, d.y); const s = d.w / 50; x.scale(s, s);
  x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.moveTo(-14, 26); x.lineTo(0, 40); x.lineTo(14, 26); x.fill();
  x.fillStyle = '#6b7380'; x.beginPath(); x.moveTo(0, -30); x.quadraticCurveTo(16, -10, 13, 26); x.lineTo(-13, 26); x.quadraticCurveTo(-16, -10, 0, -30); x.fill();
  x.fillStyle = '#9aa3b0'; x.fillRect(-7, -6, 14, 18); x.fillStyle = '#2b2b33'; x.beginPath(); x.arc(0, 2, 5, 0, 7); x.fill(); x.fillRect(-1.5, 2, 3, 14);
  x.restore(); }

export function start(stage, api) {
  const store = api.store, S = k => SPEL_ID + '_' + k;
  let best = store.get(S('best'), 0);
  const geluid = maakGeluid(() => api.geluid());
  const wrap = document.createElement('div'); wrap.className = 'lp';
  wrap.innerHTML = `<style>
.lp{position:absolute;inset:0;overflow:hidden;background:#1f78c8;font-family:"Chakra Petch","Baloo 2",system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none}
.lp [hidden]{display:none!important}
.lp canvas.lp-c{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none}
.lp-hud{position:absolute;top:8px;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));display:flex;align-items:center;gap:8px;pointer-events:none}
.lp-chip{background:rgba(10,14,24,.55);border-radius:12px;padding:3px 10px;font-weight:700;font-size:clamp(15px,2.8vw,20px);font-variant-numeric:tabular-nums}
.lp-sp{flex:1}
.lp-knop{pointer-events:auto;width:44px;height:44px;border-radius:14px;background:rgba(10,14,24,.55);color:#fff;font-size:18px;font-weight:700;display:grid;place-items:center;border:1px solid rgba(255,255,255,.15)}
.lp-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;text-align:center;background:radial-gradient(ellipse at center,rgba(8,20,50,.35),rgba(8,20,50,.75));overflow:auto}
.lp-titel{font-size:clamp(30px,8vw,58px);font-weight:700;line-height:1;text-shadow:0 4px 0 #0d4f8c,0 8px 24px rgba(0,0,0,.35)}.lp-titel b{color:#ffcf33}
.lp-tekst{max-width:560px;font-size:clamp(15px,2.4vw,19px);line-height:1.35;background:rgba(10,14,24,.5);border-radius:14px;padding:8px 14px}
.lp-go{background:linear-gradient(#3fd36a,#22a94a);color:#fff;font-weight:700;font-size:clamp(22px,4vw,30px);border-radius:18px;padding:12px 40px;box-shadow:0 6px 0 #157a33;border:0}
.lp-top{display:grid;grid-template-columns:auto auto;gap:2px 14px;font-weight:700;font-size:16px;background:rgba(10,14,24,.5);border-radius:14px;padding:8px 16px}
.lp-melding{position:absolute;left:0;right:0;top:30%;text-align:center;font-size:clamp(26px,6vw,44px);font-weight:700;text-shadow:0 3px 0 rgba(0,0,0,.35);pointer-events:none;opacity:0;transition:opacity .4s}
@media (max-height:460px){.lp-tekst{font-size:14px;padding:6px 10px}.lp-titel{font-size:32px}.lp-ov{gap:8px;padding:8px}.lp-top{font-size:14px;padding:4px 12px}}
</style><canvas class="lp-c"></canvas>
<div class="lp-hud" hidden><span class="lp-chip lp-hart"></span><span class="lp-chip lp-pt">0</span><span class="lp-chip lp-golf"></span><span class="lp-chip lp-wp"></span><span class="lp-sp"></span><button class="lp-knop lp-pz" aria-label="Pauze">❚❚</button></div>
<div class="lp-melding"></div><div class="lp-ov"></div>`;
  stage.appendChild(wrap);
  const $ = s => wrap.querySelector(s);
  const cv = $('.lp-c'), x = cv.getContext('2d'), hud = $('.lp-hud'), ov = $('.lp-ov'), melding = $('.lp-melding');
  // Zwevende joystick: zet je duim ergens op het scherm neer, daar verschijnt de stick. Schieten gaat vanzelf.
  const joy = { x: 0, y: 0, id: null, ox: 0, oy: 0, kx: 0, ky: 0 };
  const knop = { links: 0, rechts: 0, op: 0, neer: 0, vuur: 0 };
  const stickR = () => clamp(Math.min(W, H) * .12, 46, 70);
  const zetStick = e => { const R = stickR(); let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy);
    if (d > R) { joy.ox += dx * (1 - R / d); joy.oy += dy * (1 - R / d); dx *= R / d; dy *= R / d; } // de stick schuift mee met je duim
    joy.kx = dx; joy.ky = dy; let jx = dx / R, jy = -dy / R; const m = Math.hypot(jx, jy); if (m < .12) { jx = jy = 0; } else { const k = Math.min(1, (m - .12) / .7) / m; jx *= k; jy *= k; } joy.x = jx; joy.y = jy; };
  const lp = e => { const r = cv.getBoundingClientRect(); return { clientX: e.clientX - r.left, clientY: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => { if (staat !== 'spel' || joy.id != null) return; e.preventDefault(); geluid.init(); joy.id = e.pointerId; const p = lp(e); joy.ox = p.clientX; joy.oy = p.clientY; zetStick(p); try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  cv.addEventListener('pointermove', e => { if (e.pointerId === joy.id) { e.preventDefault(); zetStick(lp(e)); } });
  const losStick = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = joy.kx = joy.ky = 0; } };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(t, losStick);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  const TOETS = { ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', ArrowUp: 'op', KeyW: 'op', ArrowDown: 'neer', KeyS: 'neer', Space: 'vuur', Enter: 'vuur' };
  const kd = e => { const k = TOETS[e.code]; if (k && staat === 'spel') { knop[k] = 1; e.preventDefault(); } if (e.code === 'Escape' || e.code === 'KeyP') { if (staat === 'spel') pauze(); else if (staat === 'pauze') verder(); } };
  const ku = e => { const k = TOETS[e.code]; if (k) knop[k] = 0; };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  $('.lp-pz').onclick = () => { if (staat === 'spel') pauze(); };

  let W = 0, H = 0, U = 1, dpr = 1;
  function maat() { dpr = Math.min(2, devicePixelRatio || 1); W = stage.clientWidth; H = stage.clientHeight; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); U = clamp(Math.min(W, H * .75) / 420, .7, 1.6);
    if (speler) { speler.x = clamp(speler.x, 20, W - 20); speler.y = clamp(speler.y, H * .35, H - 40 * U); } }

  /* ---------- achtergrond: zee met eilanden ---------- */
  let eilanden = [], wolken = [], golven = [];
  function nieuwEiland(y) { const r = rnd(50, 130) * U, cx = rnd(-r * .3, W + r * .3), pts = []; const n = 12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push([Math.cos(a) * r * rnd(.7, 1.15), Math.sin(a) * r * rnd(.6, 1.05)]); }
    const bomen = []; for (let i = 0; i < r / 14; i++) bomen.push([rnd(-r * .5, r * .5), rnd(-r * .4, r * .4), rnd(6, 11) * U]);
    return { x: cx, y, r, pts, bomen, huis: Math.random() < .5 ? [rnd(-r * .3, r * .3), rnd(-r * .3, r * .3)] : null }; }
  function vulAchtergrond() { eilanden = []; for (let y = -200; y < H + 200; y += rnd(220, 360) * U) eilanden.push(nieuwEiland(y)); wolken = []; for (let i = 0; i < 5; i++) wolken.push({ x: rnd(0, W), y: rnd(-H, H), r: rnd(30, 60) * U });
    golven = []; for (let i = 0; i < 40; i++) golven.push({ x: rnd(0, W), y: rnd(0, H) }); }
  function tekenEiland(e) { x.save(); x.translate(e.x, e.y);
    const pad = (k) => { x.beginPath(); e.pts.forEach(([a, b], i) => { const px = a * k, py = b * k; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath(); };
    x.fillStyle = 'rgba(255,255,255,.35)'; pad(1.12); x.fill(); x.fillStyle = '#f1d98a'; pad(1); x.fill(); x.fillStyle = '#5cb84a'; pad(.82); x.fill(); x.fillStyle = '#4aa33c'; pad(.5); x.fill();
    if (e.huis) { x.fillStyle = '#e8e2d2'; x.fillRect(e.huis[0] - 9 * U, e.huis[1] - 7 * U, 18 * U, 14 * U); x.fillStyle = '#c0443a'; x.fillRect(e.huis[0] - 10 * U, e.huis[1] - 8 * U, 20 * U, 6 * U); }
    for (const [a, b, r] of e.bomen) { x.fillStyle = 'rgba(0,0,0,.15)'; x.beginPath(); x.arc(a + 3, b + 3, r, 0, 7); x.fill(); x.fillStyle = '#2e8b3a'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.fillStyle = '#3fae4a'; x.beginPath(); x.arc(a - r * .3, b - r * .3, r * .5, 0, 7); x.fill(); }
    x.restore(); }

  /* ---------- spel ---------- */
  let staat = 'menu', speler = null, kogels = [], vijanden = [], vkogels = [], spullen = [], deeltjes = [], punten = 0, levens = 3, golf = 0, golfT = 0, spawnT = 0, herlaad = 0, onkw = 0, dubbel = 0, schild = 0, wapen = 1, tijd = 0, teSpawnen = 0, scroll = 0;
  function nieuw() { speler = { x: W / 2, y: H - 90 * U, vx: 0 }; kogels = []; vijanden = []; vkogels = []; spullen = []; deeltjes = []; punten = 0; levens = 3; golf = 0; herlaad = 0; onkw = 0; dubbel = 0; schild = 0; wapen = 1; volgendeGolf(); tekenHud(); }
  function volgendeGolf() { golf++; teSpawnen = 6 + golf * 3; spawnT = 1.2; meld(golf === 1 ? 'Golf 1: vlieg!' : 'Golf ' + golf); if (golf > 1) geluid.golf(); tekenHud(); }
  function meld(t) { melding.textContent = t; melding.style.opacity = 1; clearTimeout(meld.t); meld.t = setTimeout(() => melding.style.opacity = 0, 1400); }
  function tekenHud() { $('.lp-hart').textContent = '❤️'.repeat(Math.max(0, levens)) + '🤍'.repeat(Math.max(0, 3 - levens)); $('.lp-pt').textContent = '⭐ ' + punten; $('.lp-golf').textContent = 'Golf ' + golf; $('.lp-wp').textContent = '🔫 ' + '▮'.repeat(wapen) + '▯'.repeat(MAXW - wapen); }
  function spawn() {
    const r = Math.random(), sp = 1 + golf * .08;
    if (r < .38) { const w = 46 * U; vijanden.push({ soort: 'vlieg', x: rnd(w, W - w), y: -40, w, vy: rnd(90, 130) * sp * U, vx: 0, leven: 2, punten: 20, kleur: pick(['#3c8a3c', '#2f6b9a', '#7a4ab0']), schiet: golf >= 2 ? rnd(1, 2.5) : 99, zig: Math.random() < .5 ? rnd(1, 2.5) : 0, t: rnd(0, 6) }); }
    else if (r < .68) { const w = 40 * U, n = golf >= 3 ? 4 : 3, x0 = rnd(w * 2, W - w * 2); for (let i = 0; i < n; i++) vijanden.push({ soort: 'drone', x: x0, y: -40 - i * 60 * U, w, vy: 110 * sp * U, leven: 1, punten: 10, golfX: x0, t: i * .6, amp: rnd(40, 90) * U }); }
    else if (r < .86) { const w = 58 * U; vijanden.push({ soort: 'heli', x: rnd(w, W - w), y: -50, w, vy: 60 * sp * U, vx: rnd(-60, 60) * U, leven: 5, punten: 50, schiet: golf >= 2 ? 1.6 : 3, t: 0 }); }
    else { const w = 50 * U; vijanden.push({ soort: 'boot', x: rnd(w, W - w), y: -60, w, vy: 45 * U, leven: 4, punten: 40, schiet: 2.2, t: 0, laag: true }); }
  }
  function ontplof(px, py, kleur, n = 16) { for (let i = 0; i < n; i++) { const a = rnd(0, 7), v = rnd(40, 220) * U; deeltjes.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rnd(.4, .8), k: i % 3 ? kleur : '#ffb020', r: rnd(2, 5) * U }); } }
  function aua() { if (onkw > 0) return; if (schild > 0) { schild = 0; onkw = 1; geluid.power(); return; } levens--; onkw = 1.8; geluid.raak(); if (wapen > 1) { wapen--; meld('🔫 Wapen ' + wapen); } if (navigator.vibrate) try { navigator.vibrate(120); } catch (_) {}
    ontplof(speler.x, speler.y, '#ff4b3e', 12); tekenHud(); if (levens <= 0) { ontplof(speler.x, speler.y, '#ff4b3e', 30); afgelopen(); } }
  function topLijst() { const l = api.top4 ? api.top4(SPEL_ID) : []; return l.length ? `<div class="lp-top">${l.map((e, i) => `<span>${i + 1}. ${esc(e.n)}</span><span>${e.s == null ? '–' : e.s}</span>`).join('')}</div>` : ''; }
  function toonSpel(aan) { hud.hidden = !aan; if (!aan) { joy.id = null; joy.x = joy.y = joy.kx = joy.ky = 0; } }
  function menu() { staat = 'menu'; toonSpel(false); ov.hidden = false;
    ov.innerHTML = `<div class="lp-titel">Lucht<b>patrouille</b></div><div class="lp-tekst">Je ziet je vliegtuig van bovenaf. Zet je duim <b>ergens</b> op het scherm en schuif om te sturen. Schieten gaat vanzelf. Schiet vliegtuigen, drones, helikopters en boten neer en ontwijk hun kogels. Elke ⚡ maakt je wapen sterker (tot 5), maar als je geraakt wordt zakt het één stap. Pak 🛡️ voor een schild en ❤️ voor een extra leven. Op de computer: pijltjestoetsen.</div>${topLijst()}<button class="lp-go">Opstijgen</button>`;
    ov.querySelector('.lp-go').onclick = () => { geluid.init(); nieuw(); ov.hidden = true; toonSpel(true); staat = 'spel'; }; }
  function pauze() { staat = 'pauze'; for (const k in knop) knop[k] = 0; ov.hidden = false; ov.innerHTML = `<div class="lp-titel">Pauze</div><button class="lp-go">Verder</button><button class="lp-knop" style="width:auto;padding:0 18px">Stoppen</button>`;
    ov.querySelector('.lp-go').onclick = verder; ov.querySelector('.lp-knop').onclick = () => afgelopen(); }
  function verder() { ov.hidden = true; staat = 'spel'; }
  function afgelopen() { staat = 'klaar'; toonSpel(false); for (const k in knop) knop[k] = 0; const record = punten > best; if (record) { best = punten; store.set(S('best'), best); }
    if (api.addScore && punten > 0) api.addScore(SPEL_ID, punten); if (api.record) api.record(best);
    setTimeout(() => { ov.hidden = false; ov.innerHTML = `<div class="lp-titel">${record ? 'Nieuw <b>record!</b>' : 'Geland!'}</div><div class="lp-tekst">Je haalde golf <b>${golf}</b> en scoorde <b>${punten} punten</b>.</div>${topLijst()}<button class="lp-go">Nog een keer</button>`;
      ov.querySelector('.lp-go').onclick = () => { nieuw(); ov.hidden = true; toonSpel(true); staat = 'spel'; }; }, 900); }

  function stap(dt) {
    tijd += dt; const vScroll = (staat === 'spel' ? 70 + golf * 4 : 45) * U; scroll += vScroll * dt;
    for (const e of eilanden) e.y += vScroll * dt; eilanden = eilanden.filter(e => e.y - e.r * 1.3 < H + 40);
    let top = Math.min(...eilanden.map(e => e.y), H); while (top > -200) { top -= rnd(220, 360) * U; eilanden.push(nieuwEiland(top)); }
    for (const w of wolken) { w.y += vScroll * 1.6 * dt; if (w.y - w.r * 2 > H) { w.y = -w.r * 2 - rnd(0, H); w.x = rnd(0, W); } }
    for (const g of golven) { g.y += vScroll * dt; if (g.y > H + 10) { g.y = -10; g.x = rnd(0, W); } }
    if (staat !== 'spel') { for (const d of deeltjes) { d.t -= dt; d.x += d.vx * dt; d.y += d.vy * dt; } deeltjes = deeltjes.filter(d => d.t > 0); return; }
    // speler
    const sx = clamp(knop.rechts - knop.links + joy.x, -1, 1), sy = clamp(knop.neer - knop.op - joy.y, -1, 1), sp = 330 * U;
    speler.vx += (sx * sp - speler.vx) * Math.min(1, dt * 10);
    speler.x = clamp(speler.x + speler.vx * dt, 24 * U, W - 24 * U); speler.y = clamp(speler.y + sy * sp * .8 * dt, H * .3, H - 34 * U);
    herlaad -= dt; if (herlaad <= 0) { const nv = Math.min(MAXW, wapen + (dubbel > 0 ? 1 : 0)); herlaad = [.2, .18, .16, .14, .12][nv - 1]; geluid.schiet(); const v = -620 * U;
      const schoten = [[[-6, 0], [6, 0]], [[-10, -2], [0, 0], [10, 2]], [[-14, -3], [-5, 0], [5, 0], [14, 3]], [[-18, -5], [-9, -2], [0, 0], [9, 2], [18, 5]], [[-22, -8], [-13, -4], [-5, 0], [5, 0], [13, 4], [22, 8]]][nv - 1];
      for (const [o, hk] of schoten) kogels.push({ x: speler.x + o * U, y: speler.y - 24 * U, vx: hk * 30 * U, vy: v, dik: nv >= 4 });
      if (nv >= 5 && (tijd % .6) < .13) for (const o of [-1, 1]) kogels.push({ x: speler.x + o * 26 * U, y: speler.y, vx: o * 60 * U, vy: v * .8, raket: 1 }); }
    if (dubbel > 0) dubbel -= dt; if (onkw > 0) onkw -= dt;
    // vijanden maken
    spawnT -= dt; if (teSpawnen > 0 && spawnT <= 0) { spawn(); teSpawnen--; spawnT = Math.max(.45, 1.5 - golf * .1) * rnd(.7, 1.2); }
    if (teSpawnen <= 0 && !vijanden.length) { golfT += dt; if (golfT > 1.2) { golfT = 0; volgendeGolf(); if (Math.random() < .7) spullen.push({ soort: levens < 3 && Math.random() < .5 ? 'hart' : pick(['dubbel', 'schild']), x: rnd(40, W - 40), y: -20 }); } }
    // vijanden bewegen
    for (const v of vijanden) { v.t += dt; v.y += v.vy * dt;
      if (v.soort === 'drone') v.x = v.golfX + Math.sin(v.t * 2.2) * v.amp;
      if (v.soort === 'vlieg' && v.zig) v.x += Math.sin(v.t * v.zig) * 90 * U * dt;
      if (v.soort === 'heli') { v.x += v.vx * dt; if (v.x < v.w || v.x > W - v.w) v.vx *= -1; if (v.y > H * .3) v.vy = 12 * U; }
      v.x = clamp(v.x, 10, W - 10);
      if (v.schiet != null && v.schiet < 50) { v.schiet -= dt; if (v.schiet <= 0 && v.y > 0 && v.y < H * .7) { v.schiet = rnd(1.6, 3) - golf * .08; const dx = speler.x - v.x, dy = speler.y - v.y, d = Math.hypot(dx, dy) || 1, s = (150 + golf * 8) * U; vkogels.push({ x: v.x, y: v.y + v.w * .3, vx: dx / d * s, vy: dy / d * s }); } } }
    vijanden = vijanden.filter(v => v.y < H + 80);
    // kogels
    for (const k of kogels) { k.x += k.vx * dt; k.y += k.vy * dt; } kogels = kogels.filter(k => k.y > -20 && !k.weg);
    for (const k of vkogels) { k.x += k.vx * dt; k.y += k.vy * dt; } vkogels = vkogels.filter(k => k.y < H + 20 && k.y > -20 && k.x > -20 && k.x < W + 20 && !k.weg);
    for (const k of kogels) for (const v of vijanden) { if (v.dood || k.weg) continue; if (Math.abs(k.x - v.x) < v.w * .5 && Math.abs(k.y - v.y) < v.w * .5) { k.weg = 1; v.leven -= k.raket ? 2 : 1; v.flits = .08;
        if (v.leven <= 0) { v.dood = 1; punten += v.punten; geluid.boem(); ontplof(v.x, v.y, v.soort === 'boot' ? '#9aa3b0' : v.soort === 'drone' ? '#3a3f4c' : v.kleur || '#4b6b2e', 20); tekenHud();
          if (Math.random() < .12) spullen.push({ soort: pick(['dubbel', 'schild', levens < 3 ? 'hart' : 'dubbel']), x: v.x, y: v.y }); } } }
    vijanden = vijanden.filter(v => !v.dood);
    // botsen
    const pr = 18 * U;
    for (const k of vkogels) if (Math.hypot(k.x - speler.x, k.y - speler.y) < pr) { k.weg = 1; aua(); }
    for (const v of vijanden) if (!v.laag && Math.abs(v.x - speler.x) < v.w * .45 + pr * .6 && Math.abs(v.y - speler.y) < v.w * .45 + pr * .6) { v.dood = 1; ontplof(v.x, v.y, '#888', 14); aua(); }
    vijanden = vijanden.filter(v => !v.dood);
    for (const s of spullen) { s.y += 80 * U * dt; if (Math.hypot(s.x - speler.x, s.y - speler.y) < 34 * U) { s.weg = 1; geluid.power();
        if (s.soort === 'hart') { levens = Math.min(3, levens + 1); meld('❤️ Extra leven'); } else if (s.soort === 'dubbel') { if (wapen < MAXW) { wapen++; meld('⚡ Wapen ' + wapen + '!'); } else { dubbel = 8; punten += 50; meld('⚡ Super! +50'); } } else { schild = 1; meld('🛡️ Schild'); } tekenHud(); } }
    spullen = spullen.filter(s => !s.weg && s.y < H + 30);
    for (const d of deeltjes) { d.t -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= .97; d.vy *= .97; } deeltjes = deeltjes.filter(d => d.t > 0);
    for (const v of vijanden) if (v.flits > 0) v.flits -= dt;
  }
  function teken() {
    x.fillStyle = '#2a86d6'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 2; for (const g of golven) { x.beginPath(); x.moveTo(g.x - 8, g.y); x.quadraticCurveTo(g.x, g.y - 4, g.x + 8, g.y); x.stroke(); }
    for (const e of eilanden) tekenEiland(e);
    for (const v of vijanden) if (v.laag) boot(x, v);
    for (const s of spullen) { x.save(); x.translate(s.x, s.y); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(0, 0, 18 * U, 0, 7); x.fill(); x.strokeStyle = s.soort === 'hart' ? '#ff3b6b' : s.soort === 'dubbel' ? '#ffb020' : '#2f7cf6'; x.lineWidth = 3; x.stroke();
      x.font = `${20 * U}px system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s.soort === 'hart' ? '❤️' : s.soort === 'dubbel' ? '⚡' : '🛡️', 0, 1); x.restore(); }
    for (const v of vijanden) { if (v.laag) continue; x.save(); if (v.flits > 0) x.globalAlpha = .55;
      if (v.soort === 'vlieg') vliegtuig(x, v, v.kleur, v.w, -1); else if (v.soort === 'drone') drone(x, v); else heli(x, v); x.restore(); }
    for (const k of kogels) { if (k.raket) { x.fillStyle = '#ff9a3c'; x.fillRect(k.x - 3 * U, k.y - 9 * U, 6 * U, 16 * U); x.fillStyle = '#fff36b'; x.fillRect(k.x - 2 * U, k.y + 7 * U, 4 * U, 5 * U); } else { const b = k.dik ? 3 : 2; x.fillStyle = k.dik ? '#7af7ff' : '#fff36b'; x.fillRect(k.x - b * U, k.y - 7 * U, b * 2 * U, 12 * U); } }
    for (const k of vkogels) { x.fillStyle = '#ff7a1a'; x.beginPath(); x.arc(k.x, k.y, 6 * U, 0, 7); x.fill(); x.fillStyle = '#fff3a0'; x.beginPath(); x.arc(k.x, k.y, 2.5 * U, 0, 7); x.fill(); }
    if (speler && (staat === 'spel' || staat === 'pauze') && levens > 0 && !(onkw > 0 && Math.floor(tijd * 12) % 2)) {
      vliegtuig(x, speler, '#ff4b3e', 62 * U, 1);
      if (schild > 0) { x.strokeStyle = 'rgba(80,170,255,.8)'; x.lineWidth = 4; x.beginPath(); x.arc(speler.x, speler.y, 40 * U, 0, 7); x.stroke(); } }
    for (const w of wolken) { x.fillStyle = 'rgba(255,255,255,.55)'; for (const [a, b, k] of [[0, 0, 1], [w.r * .9, w.r * .2, .8], [-w.r * .9, w.r * .25, .75], [w.r * .3, -w.r * .4, .7]]) { x.beginPath(); x.arc(w.x + a, w.y + b, w.r * k, 0, 7); x.fill(); } }
    if (staat === 'spel' && joy.id != null) { const R = stickR(); x.fillStyle = 'rgba(255,255,255,.18)'; x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 3; x.beginPath(); x.arc(joy.ox, joy.oy, R, 0, 7); x.fill(); x.stroke();
      x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(joy.ox + joy.kx, joy.oy + joy.ky, R * .45, 0, 7); x.fill(); }
    for (const d of deeltjes) { x.globalAlpha = clamp(d.t * 2, 0, 1); x.fillStyle = d.k; x.fillRect(d.x - d.r, d.y - d.r, d.r * 2, d.r * 2); } x.globalAlpha = 1;
  }
  let vorige = performance.now(), raf = 0, dood = false;
  function lus(t) { if (dood) return; const dt = Math.min(.05, (t - vorige) / 1000); vorige = t; stap(dt); teken(); raf = requestAnimationFrame(lus); }
  const ro = new ResizeObserver(() => { const oudW = W; maat(); if (!oudW) vulAchtergrond(); }); ro.observe(stage); maat(); vulAchtergrond();
  if (api.record) api.record(best);
  menu(); raf = requestAnimationFrame(lus);
  stage._lp = { joy, knop, get staat() { return staat; }, get punten() { return punten; }, get levens() { return levens; }, get golf() { return golf; }, get afstand() { return golf; }, get wapen() { return wapen; }, set wapen(n) { wapen = clamp(n, 1, MAXW); tekenHud(); } };
  return () => { dood = true; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); wrap.remove(); delete stage._lp; };
}
