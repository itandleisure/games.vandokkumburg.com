/* Parachutesprong: spring uit het vliegtuig, pak sterren, ontwijk vogels en ballonnen,
   trek op tijd je parachute open en land zacht op het platform. Eigen figuren, alles getekend. */
import { maakJoystick } from '../vliegen/joystick.js';

const SPEL_ID = 'parachute';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const PLAT_H = 6; // hoogte platformtop boven het water

export function start(stage, api) {
  const store = api.store;
  const wrap = document.createElement('div'); wrap.className = 'pc';
  wrap.innerHTML = `<style>
.pc{position:absolute;inset:0;overflow:hidden;background:#7cc8ff;font-family:"Chakra Petch","Baloo 2",system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none}
.pc [hidden]{display:none!important}
.pc canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.pc-hud{position:absolute;top:8px;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));display:flex;gap:8px;flex-wrap:wrap;pointer-events:none}
.pc-chip{background:rgba(10,14,24,.55);border-radius:12px;padding:3px 10px;font-weight:700;font-size:clamp(14px,2.6vw,19px)}
.pc-open{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));width:clamp(110px,26vmin,150px);height:clamp(110px,26vmin,150px);border-radius:50%;border:0;background:radial-gradient(circle at 35% 30%,#7dff9d,#22b04a 60%,#157a33);color:#fff;font-weight:800;font-size:clamp(16px,3.6vmin,21px);line-height:1.1;box-shadow:0 7px 0 #0f5a25,0 10px 20px rgba(0,0,0,.3);touch-action:manipulation}
.pc-open:active{transform:translateY(4px);box-shadow:0 3px 0 #0f5a25}
.pc-open.knipper{animation:pcK .5s infinite alternate}@keyframes pcK{to{filter:brightness(1.35);transform:scale(1.07)}}
.pc-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;text-align:center;background:radial-gradient(ellipse at center,rgba(8,20,50,.35),rgba(8,20,50,.78));overflow:auto}
.pc-titel{font-size:clamp(30px,8vw,56px);font-weight:800;line-height:1;text-shadow:0 4px 0 #c0392b,0 8px 24px rgba(0,0,0,.35)}.pc-titel b{color:#ffd23f}
.pc-tekst{max-width:560px;font-size:clamp(15px,2.4vw,19px);line-height:1.35;background:rgba(10,14,24,.5);border-radius:14px;padding:8px 14px}
.pc-go{background:linear-gradient(#3fd36a,#22a94a);color:#fff;font-weight:800;font-size:clamp(20px,4vw,28px);border-radius:18px;padding:10px 34px;box-shadow:0 6px 0 #157a33;border:0}
.pc-msg{position:absolute;left:0;right:0;top:20%;text-align:center;font-weight:800;font-size:clamp(26px,6vw,44px);text-shadow:0 3px 0 rgba(0,0,0,.35);pointer-events:none}
.pc-tip{position:absolute;left:0;right:0;top:64px;text-align:center;font-weight:700;font-size:clamp(14px,2.4vw,18px);text-shadow:0 2px 3px rgba(0,0,0,.6);pointer-events:none}
.pc-top{font-size:15px;background:rgba(10,14,24,.5);border-radius:12px;padding:6px 14px;min-width:200px}
@media (max-height:460px){.pc-ov{gap:7px;padding:8px}.pc-titel{font-size:30px}.pc-tekst{font-size:14px;padding:6px 10px}}
</style><canvas></canvas>
<div class="pc-hud" hidden><span class="pc-chip pc-lv"></span><span class="pc-chip pc-hg"></span><span class="pc-chip pc-pt"></span><span class="pc-chip pc-lf"></span></div>
<div class="pc-tip" hidden></div><div class="pc-msg" hidden></div>
<button class="pc-open" hidden>Parachute<br>open!</button><div class="pc-ov"></div>`;
  stage.appendChild(wrap);
  const $ = s => wrap.querySelector(s);
  const cv = $('canvas'), x = cv.getContext('2d'), hud = $('.pc-hud'), ov = $('.pc-ov'), msg = $('.pc-msg'), tip = $('.pc-tip'), knop = $('.pc-open');
  let W = 0, H = 0, sc = 16, dpr = 1;
  function maat() { dpr = Math.min(2, devicePixelRatio || 1); W = stage.clientWidth; H = stage.clientHeight; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); sc = Math.max(12, Math.min(W, H) / 24); }

  /* ---------- geluid ---------- */
  let actx = null;
  function toon(f, d, t = 'triangle', v = .12, naar = 0) { if (!api.geluid()) return; try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
    const n = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(); o.type = t; o.frequency.setValueAtTime(f, n); if (naar) o.frequency.exponentialRampToValueAtTime(naar, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(g); g.connect(actx.destination); o.start(n); o.stop(n + d + .02); } catch (e) { } }

  /* ---------- besturing ---------- */
  const joy = maakJoystick(wrap, { opStart: () => toon(1, .01, 'sine', .001) }); joy.toon && joy.toon(false);
  const toets = {};
  const kd = e => { if (e.key === 'ArrowLeft') toets.l = 1; if (e.key === 'ArrowRight') toets.r = 1; if (e.key === ' ' || e.key === 'ArrowDown') { openen(); e.preventDefault(); } };
  const ku = e => { if (e.key === 'ArrowLeft') toets.l = 0; if (e.key === 'ArrowRight') toets.r = 0; };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  knop.addEventListener('pointerdown', e => { e.preventDefault(); openen(); });

  /* ---------- spel ---------- */
  let staat = 'menu', lvl = 0, levens = 3, punten = 0, p, obj = [], deeltjes = [], wind = 0, windDoel = 0, platB = 8, platX = 0, platV = 0, startH = 420, berichtT = 0, bomen = [], tijd = 0;
  function nieuwSpel() { lvl = 0; levens = 3; punten = 0; ov.hidden = true; hud.hidden = false; nieuweSprong(); }
  function nieuweSprong() {
    lvl++; startH = Math.min(560, 300 + lvl * 25); platB = Math.max(3, 8.5 - lvl * .6); windDoel = lvl < 2 ? 0 : rnd(-1, 1) * Math.min(3.5, (lvl - 1) * .7); wind = windDoel; platX = 0; platV = lvl >= 4 ? Math.min(2.4, .8 + (lvl - 4) * .3) : 0;
    p = { x: rnd(-14, 14), h: startH, vx: 0, vy: 0, open: 0, openT: 0, tuimel: 0, sterren: 0, geland: 0 };
    obj = []; deeltjes = [];
    for (let a = startH - 40; a > 45; a -= rnd(14, 24)) { const r = Math.random();
      if (r < .45) obj.push({ s: 'ster', x: rnd(-18, 18), h: a, r: .9 });
      else if (r < .45 + Math.min(.35, .12 + lvl * .04)) obj.push({ s: 'vogel', x: rnd(-22, 22), h: a, r: 1.1, v: rnd(2.5, 4.5) * (Math.random() < .5 ? -1 : 1), f: rnd(0, 6) });
      else obj.push({ s: 'ballon', x: rnd(-18, 18), h: a, r: 1.4, k: ['#ff4b6e', '#ffb020', '#7b61ff', '#2fb3ff'][Math.floor(rnd(0, 4))] }); }
    bomen = Array.from({ length: 14 }, (_, i) => ({ x: (i - 7) * 7 + rnd(-2, 2), s: rnd(.8, 1.3) }));
    staat = 'val'; knop.hidden = false; knop.classList.remove('knipper'); joy.toon && joy.toon(true); tekenHud();
    tip.hidden = false; tip.textContent = lvl === 1 ? 'Stuur met de joystick. Druk op de groene knop om je parachute te openen!' : (wind ? `Wind naar ${wind > 0 ? 'rechts' : 'links'}!` : '') + (platV ? ' Het vlot vaart heen en weer.' : '');
    setTimeout(() => { if (staat === 'val') tip.hidden = true; }, 4500);
  }
  function bericht(t, ms = 1600) { msg.textContent = t; msg.hidden = false; berichtT = ms / 1000; }
  function tekenHud() { $('.pc-lv').textContent = 'Sprong ' + lvl; $('.pc-pt').textContent = '⭐ ' + punten; $('.pc-lf').textContent = '❤️'.repeat(Math.max(0, levens)) || '–'; $('.pc-hg').textContent = Math.max(0, Math.round(p ? p.h : 0)) + ' m'; }
  function openen() { if (staat !== 'val' || p.open) return; p.open = 1; p.openT = 0; knop.hidden = true; toon(220, .35, 'sawtooth', .07, 520);
    const bonus = p.h < 120 ? 150 : p.h < 200 ? 75 : 0; if (bonus) { punten += bonus; bericht('Mooi laag! +' + bonus, 1200); } tekenHud(); }
  function landen() {
    const dx = Math.abs(p.x - platX), op = dx < platB / 2 + .3, hard = -p.vy > 7; p.geland = 1; staat = 'geland'; knop.hidden = true; joy.toon && joy.toon(false);
    if (op && !hard) { const precisie = dx < .5 ? 'Precies in de roos!' : dx < platB / 4 ? 'Mooie landing!' : 'Geland!'; const lp = Math.round(300 + (1 - dx / (platB / 2)) * 700) + (dx < .5 ? 500 : 0);
      punten += lp; p.h = PLAT_H; bericht(precisie + ' +' + lp, 2200); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => toon(f, .2, 'triangle', .14), i * 110));
      for (let i = 0; i < 40; i++) deeltjes.push({ x: p.x, h: p.h + 1, vx: rnd(-6, 6), vy: rnd(3, 10), t: rnd(.8, 1.6), k: ['#ffd23f', '#ff4b6e', '#3fd36a', '#2fb3ff'][i % 4] });
      setTimeout(() => { if (!dood) nieuweSprong(); }, 2300); }
    else { levens--; if (op) { p.h = PLAT_H; bericht('Au, te hard! Open eerder.', 2200); toon(120, .4, 'square', .1, 60); }
      else { p.h = 0; bericht('Plons! Mis.', 2200); toon(400, .5, 'sine', .14, 90); for (let i = 0; i < 30; i++) deeltjes.push({ x: p.x, h: .2, vx: rnd(-4, 4), vy: rnd(4, 9), t: rnd(.6, 1.2), k: '#bfe9ff' }); }
      tekenHud(); setTimeout(() => { if (dood) return; if (levens > 0) nieuweSprong(); else einde(); }, 2400); }
  }
  function einde() { staat = 'einde'; hud.hidden = true; tip.hidden = true; msg.hidden = true; joy.toon && joy.toon(false); knop.hidden = true;
    const rec = store.get(SPEL_ID + '_record', 0); if (punten > rec) store.set(SPEL_ID + '_record', punten); if (api.addScore) api.addScore(SPEL_ID, punten);
    ov.hidden = false; ov.innerHTML = `<div class="pc-titel">Goed <b>gesprongen!</b></div><div class="pc-tekst">${punten} punten in ${lvl} sprong${lvl > 1 ? 'en' : ''}${punten > rec ? '<br>🏆 Nieuw record!' : `<br>Record: ${rec}`}</div><button class="pc-go">Nog een keer</button>`;
    $('.pc-go').onclick = nieuwSpel; }
  function menu() { staat = 'menu'; ov.hidden = false; hud.hidden = true; knop.hidden = true; joy.toon && joy.toon(false); const rec = store.get(SPEL_ID + '_record', 0);
    ov.innerHTML = `<div class="pc-titel">Parachute<b>sprong</b></div><div class="pc-tekst">Spring uit het vliegtuig! Stuur met de joystick, pak sterren en ontwijk vogels en ballonnen. Druk op tijd op de groene knop voor je parachute en land zacht op het vlot. Hoe dichter bij het midden, hoe meer punten.</div>${rec ? `<div class="pc-top">Record: ${rec}</div>` : ''}<button class="pc-go">Springen!</button>`;
    $('.pc-go').onclick = nieuwSpel; }

  function stap(dt) {
    tijd += dt;
    if (berichtT > 0) { berichtT -= dt; if (berichtT <= 0) msg.hidden = true; }
    for (const d of deeltjes) { d.t -= dt; d.vy -= 14 * dt; d.x += d.vx * dt; d.h += d.vy * dt; } deeltjes = deeltjes.filter(d => d.t > 0);
    for (const o of obj) if (o.s === 'vogel') { o.x += o.v * dt; if (Math.abs(o.x) > 26) o.v *= -1; o.f += dt * 10; } else if (o.s === 'ballon') o.x += wind * dt * .4;
    if (platV) { platX += platV * dt; if (Math.abs(platX) > 7) { platV *= -1; platX = clamp(platX, -7, 7); } }
    if (staat !== 'val' || !p) return;
    if (Math.random() < dt * .3) windDoel = lvl < 2 ? 0 : clamp(windDoel + rnd(-1, 1), -Math.min(3.5, (lvl - 1) * .7), Math.min(3.5, (lvl - 1) * .7)); wind += (windDoel - wind) * dt * .5;
    let jx = joy.x || 0; if (toets.l) jx = -1; if (toets.r) jx = 1; if (p.tuimel > 0) { p.tuimel -= dt; jx = 0; }
    if (!p.open) { p.vy = Math.max(-18, p.vy - 12 * dt); p.vx += (jx * 11 - p.vx) * dt * 3; }
    else { p.openT += dt; const doel = -4.2 - Math.max(0, 1.4 - p.openT) * 0; p.vy += (doel - p.vy) * dt * clamp(p.openT * 2.2, .3, 3.2); p.vx += (jx * 5.5 + wind - p.vx) * dt * 2; }
    p.x = clamp(p.x + p.vx * dt, -30, 30); p.h += p.vy * dt;
    if (!p.open && p.h < 110) knop.classList.add('knipper');
    if (!p.open && p.h < 17) { openen(); bericht('Automatisch open, te laat!', 1500); }
    for (const o of obj) { if (o.weg) continue; const dx = o.x - p.x, dh = o.h - (p.h + (p.open ? 0 : 0)); if (Math.hypot(dx, dh) < o.r + .9 || (p.open && Math.abs(dx) < 2.2 && dh > 1 && dh < 4 && o.s !== 'ster')) {
      if (o.s === 'ster') { o.weg = 1; punten += 50; p.sterren++; toon(880 + p.sterren * 30, .12, 'triangle', .12); for (let i = 0; i < 10; i++) deeltjes.push({ x: o.x, h: o.h, vx: rnd(-4, 4), vy: rnd(-2, 4), t: .5, k: '#ffd23f' }); }
      else { o.weg = 1; if (o.s === 'ballon') { toon(700, .15, 'square', .1, 200); for (let i = 0; i < 12; i++) deeltjes.push({ x: o.x, h: o.h, vx: rnd(-5, 5), vy: rnd(-3, 5), t: .5, k: o.k }); } else toon(300, .2, 'sawtooth', .08, 600);
        if (!p.tuimel) { p.tuimel = .9; punten = Math.max(0, punten - 50); p.vx = -Math.sign(dx || 1) * 6; bericht(o.s === 'vogel' ? 'Oei, een vogel!' : 'Pang, ballon!', 900); } }
      tekenHud(); } }
    if (p.h <= PLAT_H && Math.abs(p.x - platX) < platB / 2 + .3) { p.h = PLAT_H; landen(); }
    else if (p.h <= 0) { p.h = 0; landen(); }
    $('.pc-hg').textContent = Math.max(0, Math.round(p.h - PLAT_H)) + ' m';
  }

  /* ---------- tekenen ---------- */
  function teken(t) {
    const camH = p ? Math.max(0, p.h - H * (p.open ? .5 : .63) / sc) : 0, Y = a => H * .85 - (a - camH) * sc, cx = p ? clamp(p.x * .6, -12, 12) : 0, X = q => W / 2 + (q - cx) * sc;
    const hoog = clamp(camH / 500, 0, 1), g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `hsl(${205 + hoog * 15},${80 - hoog * 10}%,${62 - hoog * 22}%)`); g.addColorStop(1, `hsl(200,85%,${84 - hoog * 18}%)`); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // wolken (parallax)
    x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 12; i++) { const wa = 60 + i * 55, wx = ((i * 37) % 60) - 30 + Math.sin(t / 5000 + i) * 2; const yy = Y(wa) * .6 + H * .4 * ((i % 3) / 3); if (yy < -60 || yy > H + 60) continue;
      for (const [a, b, k] of [[0, 0, 1], [1.4, .3, .7], [-1.4, .35, .65]]) { x.beginPath(); x.ellipse(X(wx + a) , yy + b * sc, 2.6 * k * sc, 1.3 * k * sc, 0, 0, 7); x.fill(); } }
    // vliegtuig bovenaan bij de start
    if (p && startH - camH < H * .9 / sc + 20) { const vy = Y(startH + 10), vx = X(-6 + (tijd * 9) % 50); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(vx, vy, 3.4 * sc, .8 * sc, 0, 0, 7); x.fill(); x.fillStyle = '#ff4b3e'; x.fillRect(vx - 1.2 * sc, vy - .1 * sc, 2.6 * sc, .5 * sc); x.fillRect(vx - 3.3 * sc, vy - 1.6 * sc, .7 * sc, 1.4 * sc); x.fillStyle = '#7fd3ff'; x.beginPath(); x.ellipse(vx + 2.3 * sc, vy - .2 * sc, .6 * sc, .35 * sc, 0, 0, 7); x.fill(); }
    // grond: heuvels, bomen, meer, vlot op palen
    const gy = Y(0);
    if (gy < H + 40) {
      x.fillStyle = '#7cc25a'; x.fillRect(0, gy - 1.2 * sc, W, H); x.fillStyle = '#5aa845'; for (const b of bomen) { const bx = X(b.x); if (Math.abs(b.x) < 12) continue; x.fillStyle = '#7a4a22'; x.fillRect(bx - .2 * sc, gy - 3 * b.s * sc, .4 * sc, 2 * b.s * sc); x.fillStyle = '#3f9a3a'; x.beginPath(); x.arc(bx, gy - 3.3 * b.s * sc, 1.4 * b.s * sc, 0, 7); x.fill(); }
      x.fillStyle = '#2f8fd8'; x.beginPath(); x.ellipse(X(0), gy, 12 * sc, 1.6 * sc, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = -3; i <= 3; i++) x.fillRect(X(i * 3 + Math.sin(t / 700 + i)) - .6 * sc, gy - .2 * sc, 1.2 * sc, 2);
      const px = X(platX), py = Y(PLAT_H), bw = platB * sc;
      x.fillStyle = '#7a4a22'; x.fillRect(px - bw * .35, py, .4 * sc, gy - py); x.fillRect(px + bw * .35 - .4 * sc, py, .4 * sc, gy - py);
      x.fillStyle = '#c98b4a'; x.fillRect(px - bw / 2, py, bw, .6 * sc);
      for (let i = 0; i < 3; i++) { x.fillStyle = i % 2 ? '#fff' : '#ff4b3e'; const rr = (3 - i) / 3; x.beginPath(); x.ellipse(px, py, bw / 2 * rr, .35 * sc * rr + 1, 0, 0, 7); x.fill(); }
      x.fillStyle = '#ffd23f'; x.beginPath(); x.ellipse(px, py, Math.max(3, .5 * sc), Math.max(2, .2 * sc), 0, 0, 7); x.fill();
    }
    // platform-pijl als het buiten beeld is
    if (p && staat === 'val') { const px = X(platX); if (px < 10 || px > W - 10) { const r = px < 10; x.fillStyle = '#ffd23f'; x.beginPath(); const ay = H * .6; if (r) { x.moveTo(8, ay); x.lineTo(26, ay - 12); x.lineTo(26, ay + 12); } else { x.moveTo(W - 8, ay); x.lineTo(W - 26, ay - 12); x.lineTo(W - 26, ay + 12); } x.fill(); } }
    // objecten
    for (const o of obj) { if (o.weg) continue; const ox = X(o.x), oy = Y(o.h); if (oy < -40 || oy > H + 40) continue;
      if (o.s === 'ster') { x.fillStyle = '#ffd23f'; x.strokeStyle = '#c98b00'; x.lineWidth = 2; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5 + t / 900, rr = (i % 2 ? .45 : 1) * o.r * sc; x.lineTo(ox + Math.cos(a) * rr, oy + Math.sin(a) * rr); } x.closePath(); x.fill(); x.stroke(); }
      else if (o.s === 'ballon') { x.strokeStyle = '#555'; x.lineWidth = 1; x.beginPath(); x.moveTo(ox, oy + o.r * sc); x.lineTo(ox + Math.sin(t / 400) * 4, oy + o.r * sc * 2.2); x.stroke(); x.fillStyle = o.k; x.beginPath(); x.ellipse(ox, oy, o.r * sc * .85, o.r * sc, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.ellipse(ox - o.r * sc * .3, oy - o.r * sc * .35, o.r * sc * .2, o.r * sc * .3, -.4, 0, 7); x.fill(); }
      else { const s = Math.sign(o.v), fl = Math.sin(o.f) * .8; x.fillStyle = '#3a3f4c'; x.beginPath(); x.ellipse(ox, oy, 1 * sc, .45 * sc, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(ox - .3 * sc, oy); x.lineTo(ox, oy - fl * 1.2 * sc); x.lineTo(ox + .4 * sc, oy); x.fill();
        x.fillStyle = '#ffb020'; x.beginPath(); x.moveTo(ox + s * .95 * sc, oy - .1 * sc); x.lineTo(ox + s * 1.5 * sc, oy); x.lineTo(ox + s * .95 * sc, oy + .12 * sc); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ox + s * .6 * sc, oy - .12 * sc, .14 * sc, 0, 7); x.fill(); } }
    // speler
    if (p) { const sx = X(p.x), sy = Y(p.h) - (p.geland ? 1.1 * sc : 0), kant = clamp(p.vx / 8, -1, 1);
      if (p.open && !p.geland) { const k = clamp(p.openT * 1.6, .2, 1), cw = 3.4 * sc * k, ch = 1.8 * sc * k, cy = sy - 4 * sc * (.4 + .6 * k);
        x.strokeStyle = 'rgba(40,40,40,.6)'; x.lineWidth = 1; x.beginPath(); for (const f of [-1, -.4, .4, 1]) { x.moveTo(sx, sy - .5 * sc); x.lineTo(sx + f * cw, cy); } x.stroke();
        const kl = ['#ff4b3e', '#fff', '#ffd23f', '#fff', '#2fb3ff', '#fff']; for (let i = 0; i < 6; i++) { x.fillStyle = kl[i]; x.beginPath(); x.moveTo(sx, cy - ch * .1); x.ellipse(sx, cy, cw, ch, 0, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); x.closePath(); x.fill(); } }
      x.save(); x.translate(sx, sy); x.rotate(p.tuimel > 0 ? p.tuimel * 9 : p.open ? kant * .15 : kant * .4); const s = sc * .55;
      if (!p.open) { x.strokeStyle = '#ff4b3e'; x.lineWidth = s * .55; x.lineCap = 'round'; x.beginPath(); x.moveTo(-s * 1.6, -s * .8); x.lineTo(0, -s * .3); x.lineTo(s * 1.6, -s * .8); x.moveTo(-s * .9, s * 1.5); x.lineTo(0, s * .6); x.lineTo(s * .9, s * 1.5); x.stroke(); }
      else { x.strokeStyle = '#ff4b3e'; x.lineWidth = s * .55; x.lineCap = 'round'; x.beginPath(); x.moveTo(-s * .9, -s * 1.4); x.lineTo(0, -s * .3); x.lineTo(s * .9, -s * 1.4); x.moveTo(-s * .4, s * 1.7); x.lineTo(0, s * .6); x.lineTo(s * .4, s * 1.7); x.stroke(); }
      x.fillStyle = '#ff4b3e'; x.beginPath(); x.ellipse(0, 0, s * .7, s * 1.1, 0, 0, 7); x.fill(); x.fillStyle = '#ffd23f'; x.fillRect(-s * .7, -s * .1, s * 1.4, s * .3);
      x.fillStyle = '#ffd7b0'; x.beginPath(); x.arc(0, -s * 1.5, s * .62, 0, 7); x.fill(); x.fillStyle = '#2f7cf6'; x.beginPath(); x.arc(0, -s * 1.6, s * .66, Math.PI, 0); x.fill(); x.fillStyle = '#7fd3ff'; x.fillRect(-s * .5, -s * 1.6, s, s * .28);
      x.restore(); }
    for (const d of deeltjes) { x.globalAlpha = clamp(d.t * 2, 0, 1); x.fillStyle = d.k; x.fillRect(X(d.x) - 3, Y(d.h) - 3, 6, 6); } x.globalAlpha = 1;
    // windzak
    if (p && lvl >= 2 && staat === 'val') { const wx = W - 70, wy = 70; x.fillStyle = 'rgba(10,14,24,.45)'; x.beginPath(); x.arc(wx + 30, wy + 14, 28, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(wx + 30 - wind * 6, wy + 14); x.lineTo(wx + 30 + wind * 6, wy + 14); x.stroke();
      if (Math.abs(wind) > .2) { const s = Math.sign(wind); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(wx + 30 + wind * 6 + s * 8, wy + 14); x.lineTo(wx + 30 + wind * 6, wy + 8); x.lineTo(wx + 30 + wind * 6, wy + 20); x.fill(); } x.font = '700 11px system-ui'; x.textAlign = 'center'; x.fillText('wind', wx + 30, wy + 34); }
  }

  let vorige = performance.now(), raf = 0, dood = false;
  function lus(t) { if (dood) return; const dt = Math.min(.05, (t - vorige) / 1000); vorige = t; try { stap(dt); } catch (e) { console.error(e); } teken(t); raf = requestAnimationFrame(lus); }
  const ro = new ResizeObserver(maat); ro.observe(stage); maat(); menu(); raf = requestAnimationFrame(lus);
  stage._pc = { get staat() { return staat; }, get p() { return p; }, get platX() { return platX; }, get levens() { return levens; }, get punten() { return punten; }, get lvl() { return lvl; }, openen, start: nieuwSpel, joy };
  return () => { dood = true; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); try { joy.weg && joy.weg(); } catch (e) { } try { actx && actx.close().catch(() => { }); } catch (e) { } wrap.remove(); delete stage._pc; };
}
