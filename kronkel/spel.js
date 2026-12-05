/* Kronkelpad: trek één doorlopende lijn langs de cijfers 1, 2, 3... op volgorde en vul elk vakje.
   Puzzels worden willekeurig gemaakt (Hamilton-pad met backbite-stappen). Eigen ontwerp. */
import { maakStreak, streakHtml, zaadRng, vandaag } from '../dag/streak.js';
const SPEL_ID = 'kronkelpad';
const NIVEAUS = [
  { n: 'Heel makkelijk', g: 4, k: 7, kind: 1 },
  { n: 'Makkelijk', g: 5, k: 8, kind: 1 },
  { n: 'Gewoon', g: 6, k: 10 },
  { n: 'Moeilijk', g: 7, k: 11 },
  { n: 'Expert', g: 8, k: 12 },
];
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ---------- puzzel maken ---------- */
function maakPad(g, R) {
  let pad = []; for (let r = 0; r < g; r++) for (let c = 0; c < g; c++) pad.push([r, r % 2 ? g - 1 - c : c]);
  const buren = ([r, c]) => [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < g && b < g);
  const stappen = g * g * 60;
  for (let s = 0; s < stappen; s++) {
    if (R() < .5) pad.reverse();
    const kop = pad[pad.length - 1], bs = buren(kop); const nb = bs[Math.floor(R() * bs.length)];
    const i = pad.findIndex(([a, b]) => a === nb[0] && b === nb[1]); if (i >= pad.length - 2) continue;
    pad = pad.slice(0, i + 1).concat(pad.slice(i + 1).reverse());
  }
  return pad;
}
function maakPuzzel(niv, R = Math.random) {
  const g = niv.g, pad = maakPad(g, R), N = pad.length, k = Math.min(niv.k, N);
  const idx = new Set([0, N - 1]); const stap = (N - 1) / (k - 1);
  for (let i = 1; i < k - 1; i++) { let j = Math.round(i * stap + (R() - .5) * stap * .6); j = Math.max(1, Math.min(N - 2, j)); while (idx.has(j) && j < N - 2) j++; idx.add(j); }
  const lijst = [...idx].sort((a, b) => a - b); const nummers = {}; lijst.forEach((j, n) => nummers[pad[j][0] * g + pad[j][1]] = n + 1);
  return { g, oplossing: pad.map(([r, c]) => r * g + c), nummers, laatste: lijst.length };
}

export function start(stage, api) {
  const store = api.store;
  const wrap = document.createElement('div'); wrap.className = 'kp';
  wrap.innerHTML = `<style>
.kp{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;overflow:hidden;background:radial-gradient(circle at 12% 18%,rgba(255,255,255,.75),rgba(255,255,255,0) 30%),radial-gradient(rgba(120,70,20,.07) 1.2px,transparent 1.7px) 0 0/22px 22px,linear-gradient(160deg,#fff4dc,#ffe0c2);color:#3a2a1a;font-family:"Chakra Petch","Baloo 2",system-ui,sans-serif;user-select:none;-webkit-user-select:none}
.kp [hidden]{display:none!important}
.kp-kop{display:flex;align-items:center;gap:8px;width:100%;max-width:640px;padding:8px 12px 4px;font-weight:800;font-size:clamp(15px,2.8vw,20px)}
.kp-kop .kp-sp{flex:1}
.kp-chip{background:linear-gradient(#fff,#fbf3e6);border-radius:12px;padding:3px 10px;box-shadow:0 2px 0 rgba(0,0,0,.1)}
.kp-midden{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;gap:12px;padding:4px 10px}
.kp-bord{position:relative;touch-action:none;background:linear-gradient(135deg,#8a6038,#6b4a2b 50%,#5a3c20);border-radius:18px;padding:6px;box-shadow:0 6px 0 #4a3019,0 10px 24px rgba(0,0,0,.2)}
.kp-raster{display:grid;gap:3px;width:100%;height:100%}
.kp-vak{background:linear-gradient(#fff,#f7f1e8);border-radius:7px;box-shadow:inset 0 -2px 0 rgba(0,0,0,.05)}
.kp-vak.aan{background:#c5e3ff}
.kp-svg{position:absolute;inset:6px;pointer-events:none;overflow:visible}
.kp-nr{position:absolute;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle at 35% 30%,#4a4a5a,#1a1a24 60%);color:#fff;font-weight:800;pointer-events:none;border:2px solid #fff;box-sizing:border-box;box-shadow:0 2px 0 rgba(0,0,0,.3)}
.kp-nr.gehad{background:radial-gradient(circle at 35% 30%,#3d8bf0,#0b4f9c 60%)}.kp-nr.volgend{box-shadow:0 0 0 4px #ff8a00,0 2px 0 rgba(0,0,0,.3)}
.kp-knoppen{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;padding:6px 10px max(10px,env(safe-area-inset-bottom))}
.kp-zij{display:none}
.kp-k{border:0;border-radius:14px;padding:10px 16px;font-weight:800;font-size:clamp(15px,2.6vw,18px);background:linear-gradient(#fff,#f6efe4);color:#3a2a1a;box-shadow:0 4px 0 rgba(0,0,0,.15),0 6px 10px rgba(80,40,10,.1);min-height:46px}.kp-k:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.15)}
.kp-k:disabled{opacity:.45}
.kp-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:14px;text-align:center;background:rgba(255,244,220,.96);overflow:auto;z-index:3}
.kp-titel{font-size:clamp(30px,8vw,54px);font-weight:800;line-height:1;color:#e8590c;text-shadow:0 4px 0 #ffd8a8}.kp-titel b{color:#1f8a4c}
.kp-tekst{max-width:540px;font-size:clamp(15px,2.4vw,19px);line-height:1.35;background:#fff;border-radius:14px;padding:8px 14px}
.kp-lv{display:flex;flex-direction:column;gap:8px;width:min(420px,100%)}
.kp-lv button{border:0;border-radius:16px;padding:10px 14px;background:#fff;box-shadow:0 4px 0 rgba(0,0,0,.12);display:flex;align-items:center;gap:10px;font-weight:800;font-size:18px;color:#3a2a1a;text-align:left}
.kp-lv button span{flex:1}.kp-lv button small{font-weight:600;color:#8a6a4a;font-size:14px}
.kp-lv .kp-kind{background:#e6f7ea}.kp-lv .kp-dag{background:linear-gradient(#ffd8a8,#ffc078)}
.kp-go{background:linear-gradient(#3fd36a,#22a94a);color:#fff;font-weight:800;font-size:clamp(20px,4vw,26px);border-radius:18px;padding:10px 30px;box-shadow:0 6px 0 #157a33;border:0}
@media (orientation:landscape) and (max-height:520px){.kp-kop{display:none}.kp-knoppen{display:none}.kp-zij{display:flex;flex-direction:column;gap:8px;width:150px}.kp-zij .kp-chip{text-align:center;font-weight:800}
 .kp-ov{gap:6px;padding:8px}.kp-titel{font-size:30px}.kp-tekst{font-size:14px;padding:5px 10px}.kp-lv{flex-direction:row;flex-wrap:wrap;justify-content:center;width:100%;max-width:720px}.kp-lv button{padding:7px 10px;font-size:15px}}
</style>
<div class="kp-kop"><span class="kp-chip kp-niv"></span><span class="kp-sp"></span><span class="kp-chip kp-tijd">0:00</span></div>
<div class="kp-midden"><div class="kp-zij kp-zl"><span class="kp-chip kp-niv"></span><span class="kp-chip kp-tijd">0:00</span><button class="kp-k" data-a="menu">☰ Niveau</button></div>
<div class="kp-bord"><div class="kp-raster"></div><svg class="kp-svg"></svg><div class="kp-nrs"></div></div>
<div class="kp-zij"><button class="kp-k" data-a="terug">↶ Terug</button><button class="kp-k" data-a="hint">💡 Hint</button><button class="kp-k" data-a="wis">Wissen</button></div></div>
<div class="kp-knoppen"><button class="kp-k" data-a="terug">↶ Terug</button><button class="kp-k" data-a="hint">💡 Hint</button><button class="kp-k" data-a="wis">Wissen</button><button class="kp-k" data-a="menu">☰ Niveau</button></div>
<div class="kp-ov"></div>`;
  stage.appendChild(wrap);
  const $ = s => wrap.querySelector(s), $$ = s => [...wrap.querySelectorAll(s)];
  const bord = $('.kp-bord'), raster = $('.kp-raster'), svg = $('.kp-svg'), nrs = $('.kp-nrs'), ov = $('.kp-ov'), midden = $('.kp-midden');

  let P = null, niv = 0, pad = [], streken = [], tijd = 0, loopt = false, hints = 0, klaarVlag = false;
  const tik = (f, d = .06, v = .05) => { if (!api.geluid()) return; try { const a = tik.c || (tik.c = new (window.AudioContext || window.webkitAudioContext)()); if (a.state === 'suspended') a.resume(); const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; o.type = 'triangle'; g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + d); o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + d + .02); } catch (e) { } };

  function maat() { if (!P) return; const r = midden.getBoundingClientRect(); const zij = getComputedStyle($('.kp-zij')).display !== 'none' ? 2 * 162 : 0;
    const s = Math.max(160, Math.min(r.width - 20 - zij, r.height - 12, 620)); bord.style.width = bord.style.height = s + 'px'; teken(); }
  let dagModus = false; const streak = maakStreak(store, SPEL_ID, api.speler && api.speler());
  const DAG_NIV = 2;
  function nieuw(i, dag = false) { dagModus = dag; niv = i; P = maakPuzzel(NIVEAUS[i], dag ? zaadRng('kronkel-' + vandaag()) : Math.random); 
    const start = +Object.keys(P.nummers).find(k => P.nummers[k] === 1); pad = [start]; streken = []; tijd = 0; loopt = true; hints = 0; klaarVlag = false;
    raster.style.gridTemplateColumns = `repeat(${P.g},1fr)`; raster.innerHTML = Array.from({ length: P.g * P.g }, (_, k) => `<div class="kp-vak" data-k="${k}"></div>`).join('');
    nrs.innerHTML = Object.entries(P.nummers).map(([k, n]) => `<div class="kp-nr" data-k="${k}" data-n="${n}">${n}</div>`).join('');
    $$('.kp-niv').forEach(e => e.textContent = (dag ? '📅 Dagpuzzel' : NIVEAUS[i].n) + ' · ' + P.g + '×' + P.g); ov.hidden = true; if (!dag) store.set(SPEL_ID + '_niv', i); maat(); }
  function celMaat() { const b = bord.clientWidth - 12; return { b, c: (b - 3 * (P.g - 1)) / P.g }; }
  function midPunt(k) { const { c } = celMaat(), r = Math.floor(k / P.g), q = k % P.g; return [q * (c + 3) + c / 2, r * (c + 3) + c / 2]; }
  function volgendNr() { let m = 0; for (const k of pad) if (P.nummers[k]) m = Math.max(m, P.nummers[k]); return m + 1; }
  function teken() {
    if (!P) return; const { c } = celMaat(); const inPad = new Set(pad);
    $$('.kp-vak').forEach(v => v.classList.toggle('aan', inPad.has(+v.dataset.k)));
    const pts = pad.map(midPunt); const w = c * .5;
    svg.innerHTML = pts.length > 1 ? `<defs><linearGradient id="kpg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a8ff0"/><stop offset="1" stop-color="#1060c8"/></linearGradient></defs><polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="url(#kpg)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<circle cx="${pts[0][0]}" cy="${pts[0][1]}" r="${w / 2}" fill="#1c7ed6"/>`;
    const vn = volgendNr(), d = Math.max(20, c * .62);
    $$('.kp-nr').forEach(e => { const k = +e.dataset.k, [x, y] = midPunt(k); e.style.cssText = `left:${x + 6 - d / 2}px;top:${y + 6 - d / 2}px;width:${d}px;height:${d}px;font-size:${Math.max(12, d * .48)}px`; e.classList.toggle('gehad', inPad.has(k)); e.classList.toggle('volgend', +e.dataset.n === vn); });
    $$('[data-a="terug"]').forEach(b => b.disabled = pad.length < 2);
  }
  function buren(a, b) { const g = P.g; return Math.abs(Math.floor(a / g) - Math.floor(b / g)) + Math.abs(a % g - b % g) === 1; }
  function magNaar(k) { if (klaarVlag) return false; const eind = pad[pad.length - 1]; if (!buren(eind, k) || pad.includes(k)) return false; const n = P.nummers[k]; if (n && n !== volgendNr()) return false; if (P.nummers[eind] === P.laatste) return false; return true; }
  function stap(k) {
    const eind = pad[pad.length - 1]; if (k === eind) return false;
    if (pad.length > 1 && k === pad[pad.length - 2]) { pad.pop(); tik(330); return true; }
    if (magNaar(k)) { pad.push(k); tik(P.nummers[k] ? 880 : 520 + pad.length * 4); return true; } return false;
  }
  function celOnder(e) { const r = raster.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top; if (x < 0 || y < 0 || x > r.width || y > r.height) return -1; const g = P.g; return Math.min(g - 1, Math.floor(y / r.height * g)) * g + Math.min(g - 1, Math.floor(x / r.width * g)); }
  function naarToe(k) { // stap voor stap richting k (bij snel slepen)
    let veilig = 40; while (veilig-- > 0) { const eind = pad[pad.length - 1]; if (eind === k) return; const g = P.g; let er = Math.floor(eind / g), ec = eind % g; const kr = Math.floor(k / g), kc = k % g;
      const opties = []; if (kr !== er) opties.push((er + Math.sign(kr - er)) * g + ec); if (kc !== ec) opties.push(er * g + ec + Math.sign(kc - ec)); if (Math.abs(kc - ec) > Math.abs(kr - er)) opties.reverse();
      let gelukt = false; for (const o of opties) if (stap(o)) { gelukt = true; break; } if (!gelukt) return; }
  }
  let sleep = null;
  bord.addEventListener('pointerdown', e => { if (!P || klaarVlag) return; e.preventDefault(); const k = celOnder(e); if (k < 0) return; try { bord.setPointerCapture(e.pointerId); } catch (_) {}
    const i = pad.indexOf(k); streken.push(pad.slice());
    if (i >= 0 && i < pad.length - 1) { pad = pad.slice(0, i + 1); tik(300); } else if (i < 0) naarToe(k);
    if (streken.length && streken[streken.length - 1].join() === pad.join() && i < 0) { /* niets veranderd */ }
    sleep = e.pointerId; teken(); });
  bord.addEventListener('pointermove', e => { if (sleep !== e.pointerId) return; const k = celOnder(e); if (k < 0) return; naarToe(k); teken(); controleer(); });
  const los = e => { if (sleep !== e.pointerId) return; sleep = null; if (streken.length && streken[streken.length - 1].join() === pad.join()) streken.pop(); controleer(); };
  bord.addEventListener('pointerup', los); bord.addEventListener('pointercancel', los);

  function controleer() { if (klaarVlag || pad.length !== P.g * P.g) return; if (P.nummers[pad[pad.length - 1]] !== P.laatste) return;
    klaarVlag = true; loopt = false; const s = Math.round(tijd); const niveau = NIVEAUS[niv];
    if (api.addScore && !hints && !dagModus) api.addScore(SPEL_ID + '_' + niveau.g, s);
    const st = dagModus ? streak.klaar(s) : null;
    const rec = store.get(SPEL_ID + '_rec' + niveau.g, 0), nieuwRec = !hints && (!rec || s < rec); if (nieuwRec) store.set(SPEL_ID + '_rec' + niveau.g, s);
    const opgelost = store.get(SPEL_ID + '_aantal', 0) + 1; store.set(SPEL_ID + '_aantal', opgelost);
    setTimeout(() => { if (dood) return; ov.hidden = false; ov.innerHTML = `<div class="kp-titel">Gelukt!</div>${st ? streakHtml(st) : ''}<div class="kp-tekst">${dagModus ? 'Dagpuzzel' : niveau.n} (${niveau.g}×${niveau.g}) in ${tijdTekst(s)}${hints ? ` met ${hints} hint${hints > 1 ? 's' : ''}` : ''}.${nieuwRec ? '<br>🏆 Nieuw record!' : rec ? `<br>Record: ${tijdTekst(rec)}` : ''}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="kp-go" data-k="n">${dagModus ? 'Nog een puzzel' : 'Nieuwe puzzel'}</button><button class="kp-k" data-k="m">Ander niveau</button></div>`;
      ov.querySelectorAll('[data-k]').forEach(b => b.onclick = () => b.dataset.k === 'n' ? nieuw(dagModus ? DAG_NIV : niv) : menu());
      if (api.feest) api.feest(st ? '🔥 ' + st.reeks + (st.reeks === 1 ? ' dag' : ' dagen') + ' op rij!' : 'Gelukt!', (dagModus ? 'Dagpuzzel' : niveau.n) + ' in ' + tijdTekst(s)); }, 450); }
  const tijdTekst = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

  function actie(a) {
    if (a === 'menu') return menu(); if (!P || klaarVlag) return;
    if (a === 'terug') { if (streken.length) pad = streken.pop(); else if (pad.length > 1) pad.pop(); }
    if (a === 'wis') { streken.push(pad.slice()); pad = [pad[0]]; }
    if (a === 'hint') { // houd het juiste begin van de oplossing en teken door tot het volgende cijfer
      const opl = P.oplossing; let i = 0; while (i < pad.length && pad[i] === opl[i]) i++; streken.push(pad.slice());
      pad = opl.slice(0, Math.max(1, i)); let j = pad.length; while (j < opl.length) { pad.push(opl[j]); if (P.nummers[opl[j]]) break; j++; } hints++; tijd += 10; tik(660, .15, .08); }
    teken(); controleer(); }
  wrap.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) actie(b.dataset.a); });

  function menu() { loopt = false; ov.hidden = false; const laatst = store.get(SPEL_ID + '_niv', 0);
    ov.innerHTML = `<div class="kp-titel">Kronkel<b>pad</b></div><div class="kp-tekst">Trek één lijn van 1 naar 2, naar 3 en zo verder. Je lijn moet door <b>elk</b> vakje gaan. Sleep met je vinger, of tik terug op je lijn om een stuk weg te halen.</div>${streakHtml(streak.get())}
      <div class="kp-lv"><button data-dag="1" class="kp-dag"><span>📅 Dagpuzzel</span><small>${streak.get().vandaagKlaar ? '✅ vandaag gedaan in ' + tijdTekst(streak.get().tijdVandaag || 0) : 'iedere dag een nieuwe'}</small></button>${NIVEAUS.map((N, i) => `<button data-i="${i}" class="${N.kind ? 'kp-kind' : ''}"><span>${N.n}</span><small>${N.g}×${N.g}${store.get(SPEL_ID + '_rec' + N.g, 0) ? ' · 🏆 ' + tijdTekst(store.get(SPEL_ID + '_rec' + N.g, 0)) : ''}</small>${i === laatst ? '▶' : ''}</button>`).join('')}</div>`;
    ov.querySelectorAll('[data-i]').forEach(b => b.onclick = () => nieuw(+b.dataset.i)); ov.querySelector('[data-dag]').onclick = () => nieuw(DAG_NIV, true); }

  let raf = 0, vorige = performance.now(), dood = false, laatsteS = -1;
  function lus(t) { if (dood) return; const dt = Math.min(.1, (t - vorige) / 1000); vorige = t; if (loopt && ov.hidden) { tijd += dt; const s = Math.floor(tijd); if (s !== laatsteS) { laatsteS = s; $$('.kp-tijd').forEach(e => e.textContent = tijdTekst(s)); } } raf = requestAnimationFrame(lus); }
  const ro = new ResizeObserver(maat); ro.observe(stage); menu(); raf = requestAnimationFrame(lus);
  stage._kp = { get P() { return P; }, get pad() { return pad; }, nieuw, actie, get klaar() { return klaarVlag; } };
  return () => { dood = true; cancelAnimationFrame(raf); ro.disconnect(); try { tik.c && tik.c.close().catch(() => { }); } catch (e) { } wrap.remove(); delete stage._kp; };
}
