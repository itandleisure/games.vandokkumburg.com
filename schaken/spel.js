/* Schaken: tegen de computer in 4 niveaus, of met z'n tweeën op één apparaat.
   Volledige regels: rokade, en passant, promotie, schaakmat, pat, remise door herhaling,
   50-zettenregel en te weinig materiaal. Eigen ontwerp en eigen tekeningen. */
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ---------- stukken tekenen (viewBox 45x45) ---------- */
const VOET = 'M10.5 39.5h24v-2.8c0-1.6-1.1-2.7-2.7-2.7H13.2c-1.6 0-2.7 1.1-2.7 2.7z';
const VORM = {
  1: `<circle cx="22.5" cy="12.5" r="5.2"/><path d="M15.5 34c.5-6 4-9.5 4.5-14h-2.5v-2.8h10v2.8H25c.5 4.5 4 8 4.5 14z"/>`,
  2: `<path d="M14 34c0-5.5 2.2-8.8 6.2-11.6l-7.4 1.6c-1.7.3-3-1-2.6-2.6.6-2.4 3-4.6 5-7.4 1.4-2 2.3-4.2 3.2-6.4l1.8 2.4 1.4-3.4 2.3 3.6c6.2.8 10.4 5.6 10.9 12.6.3 4.4-.4 8.6-1.3 11.2z"/><circle class="o" cx="17.6" cy="14.2" r="1.4"/><path class="l" d="M26 11c3.6 2.6 5.4 6.6 5.2 12"/>`,
  3: `<path d="M15 34c1-4.4 4.2-5.6 4.4-8.8h6.2c.2 3.2 3.4 4.4 4.4 8.8z"/><path d="M17.5 25.6h10v-2.8h-10z"/><path d="M22.5 7.6c-5 3.8-7.6 8.4-7.6 11.6 0 2.6 2.6 3.6 7.6 3.6s7.6-1 7.6-3.6c0-3.2-2.6-7.8-7.6-11.6z"/><circle cx="22.5" cy="5.8" r="2.3"/><path class="l" d="M25.4 12.6l-4.4 5.2"/>`,
  4: `<path d="M12.5 34l2.2-4.4h15.6l2.2 4.4z"/><path d="M15.2 29.6l1-14.4h12.6l1 14.4z"/><path d="M12.6 15.2V8.6h4.2v3h3.2v-3h5v3h3.2v-3h4.2v6.6z"/><path class="l" d="M16.4 15.4h12.2"/>`,
  5: `<path d="M12.5 34l1.2-8.6L9 13.4l6.2 6.6.6-10.6 4.2 9.6 2.5-10.8 2.5 10.8 4.2-9.6.6 10.6 6.2-6.6-4.7 12 1.2 8.6z"/><circle cx="9" cy="12.6" r="2.3"/><circle cx="15.8" cy="8.6" r="2.3"/><circle cx="22.5" cy="6.6" r="2.3"/><circle cx="29.2" cy="8.6" r="2.3"/><circle cx="36" cy="12.6" r="2.3"/><path class="l" d="M14 28.6c5.6-1.6 11.4-1.6 17 0"/>`,
  6: `<path d="M12.5 34l1-8.4c-4.4-3.2-5.4-8.4-1.8-11 3.4-2.4 7.6-.4 10.8 4.6 3.2-5 7.4-7 10.8-4.6 3.6 2.6 2.6 7.8-1.8 11l1 8.4z"/><path d="M21 19.6h3V14h-3z"/><path class="k" d="M22.5 3.6v9.2M18.4 7.6h8.2"/><path class="l" d="M14 28.4c5.6-1.6 11.4-1.6 17 0"/>`,
};
function stukSvg(p) {
  if (!p) return '';
  const wit = p > 0, t = Math.abs(p);
  return `<svg viewBox="0 0 45 45" class="sk-st ${wit ? 'w' : 'z'}"><g class="v">${VORM[t]}<path d="${VOET}"/></g></svg>`;
}

/* ---------- motor ---------- */
const WAARDE = [0, 100, 320, 330, 500, 900, 0];
// Positietabellen vanuit wit gezien, rij 0 = achterste rij van zwart (rij 8).
const PST = {
  1: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  2: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  3: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  4: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  5: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  6: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
  7: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50],
};
const rc = i => [i >> 3, i & 7], ok = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const SPR = [], KON = [], STRAAL = [];
for (let i = 0; i < 64; i++) {
  const [r, c] = rc(i);
  SPR[i] = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]].filter(([a, b]) => ok(r + a, c + b)).map(([a, b]) => (r + a) * 8 + c + b);
  KON[i] = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]].filter(([a, b]) => ok(r + a, c + b)).map(([a, b]) => (r + a) * 8 + c + b);
  // 0-3 recht, 4-7 schuin
  STRAAL[i] = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => { const l = []; let rr = r + a, cc = c + b; while (ok(rr, cc)) { l.push(rr * 8 + cc); rr += a; cc += b } return l });
}
function nieuwStand() {
  const b = new Int8Array(64), achter = [4, 2, 3, 5, 6, 3, 2, 4];
  for (let c = 0; c < 8; c++) { b[c] = -achter[c]; b[8 + c] = -1; b[48 + c] = 1; b[56 + c] = achter[c] }
  return { b, zij: 1, rok: 15, ep: -1, half: 0, k: { 1: 60, '-1': 4 } };
}
function aangevallen(S, sq, door) {
  const b = S.b, [r, c] = rc(sq);
  const pr = r + door; // witte pion (door=1) staat een rij lager (r+1)
  if (pr >= 0 && pr < 8) { if (c > 0 && b[pr * 8 + c - 1] === door) return true; if (c < 7 && b[pr * 8 + c + 1] === door) return true }
  for (const t of SPR[sq]) if (b[t] === 2 * door) return true;
  for (const t of KON[sq]) if (b[t] === 6 * door) return true;
  const st = STRAAL[sq];
  for (let d = 0; d < 8; d++) for (const t of st[d]) { const p = b[t]; if (!p) continue; if (p * door > 0) { const a = Math.abs(p); if (a === 5 || (d < 4 ? a === 4 : a === 3)) return true } break }
  return false;
}
const inSchaak = (S, zij) => aangevallen(S, S.k[zij], -zij);
function pseudo(S, alleenSlaan) {
  const b = S.b, z = S.zij, ms = [];
  const add = (f, t, fl = 0, pr = 0) => ms.push({ f, t, fl, pr, sl: b[t] ? Math.abs(b[t]) : (fl === 1 ? 1 : 0) });
  for (let f = 0; f < 64; f++) {
    const p = b[f]; if (!p || p * z < 0) continue; const a = Math.abs(p), [r, c] = rc(f);
    if (a === 1) {
      const dr = -z, r1 = r + dr, laatste = z > 0 ? 0 : 7, start = z > 0 ? 6 : 1;
      const promo = (t, fl) => { if (r1 === laatste) for (const q of [5, 2, 4, 3]) add(f, t, fl, q); else add(f, t, fl) };
      if (r1 >= 0 && r1 < 8) {
        const t = r1 * 8 + c;
        if (!b[t] && (!alleenSlaan || r1 === laatste)) { promo(t, 0); if (r === start && !b[t + dr * 8]) add(f, t + dr * 8, 3) }
        for (const dc of [-1, 1]) { const cc = c + dc; if (cc < 0 || cc > 7) continue; const t2 = r1 * 8 + cc; if (b[t2] * z < 0) promo(t2, 0); else if (t2 === S.ep) add(f, t2, 1) }
      }
    } else if (a === 2 || a === 6) {
      for (const t of (a === 2 ? SPR : KON)[f]) { if (b[t] * z > 0) continue; if (alleenSlaan && !b[t]) continue; add(f, t) }
      if (a === 6 && !alleenSlaan) {
        const thuis = z > 0 ? 60 : 4, kb = z > 0 ? 1 : 4, qb = z > 0 ? 2 : 8;
        if (f === thuis && !inSchaak(S, z)) {
          if ((S.rok & kb) && !b[f + 1] && !b[f + 2] && b[f + 3] === 4 * z && !aangevallen(S, f + 1, -z) && !aangevallen(S, f + 2, -z)) add(f, f + 2, 2);
          if ((S.rok & qb) && !b[f - 1] && !b[f - 2] && !b[f - 3] && b[f - 4] === 4 * z && !aangevallen(S, f - 1, -z) && !aangevallen(S, f - 2, -z)) add(f, f - 2, 2);
        }
      }
    } else {
      const d0 = a === 3 ? 4 : 0, d1 = a === 4 ? 4 : 8;
      for (let d = d0; d < d1; d++) for (const t of STRAAL[f][d]) { if (b[t] * z > 0) break; if (b[t]) { add(f, t); break } if (!alleenSlaan) add(f, t) }
    }
  }
  return ms;
}
function doe(S, m) {
  const b = S.b, p = b[m.f], z = S.zij;
  const u = { m, gesl: b[m.t], rok: S.rok, ep: S.ep, half: S.half };
  b[m.t] = m.pr ? m.pr * z : p; b[m.f] = 0;
  if (m.fl === 1) { const v = m.t + 8 * z; u.gesl = b[v]; u.epv = v; b[v] = 0 }
  if (m.fl === 2) { if (m.t > m.f) { b[m.f + 1] = b[m.f + 3]; b[m.f + 3] = 0 } else { b[m.f - 1] = b[m.f - 4]; b[m.f - 4] = 0 } }
  if (Math.abs(p) === 6) { S.k[z] = m.t; S.rok &= z > 0 ? ~3 : ~12 }
  for (const [sq, bit] of [[63, 1], [56, 2], [7, 4], [0, 8]]) if (m.f === sq || m.t === sq) S.rok &= ~bit;
  S.ep = m.fl === 3 ? (m.f + m.t) >> 1 : -1;
  S.half = (Math.abs(p) === 1 || u.gesl) ? 0 : S.half + 1;
  S.zij = -z;
  return u;
}
function terug(S, u) {
  const m = u.m, b = S.b; S.zij = -S.zij; const z = S.zij;
  const p = m.pr ? z : b[m.t];
  b[m.f] = p; b[m.t] = m.fl === 1 ? 0 : u.gesl;
  if (m.fl === 1) b[u.epv] = u.gesl;
  if (m.fl === 2) { if (m.t > m.f) { b[m.f + 3] = b[m.f + 1]; b[m.f + 1] = 0 } else { b[m.f - 4] = b[m.f - 1]; b[m.f - 1] = 0 } }
  if (Math.abs(p) === 6) S.k[z] = m.f;
  S.rok = u.rok; S.ep = u.ep; S.half = u.half;
}
function legaal(S, alleenSlaan) {
  const z = S.zij, out = [];
  for (const m of pseudo(S, alleenSlaan)) { const u = doe(S, m); if (!inSchaak(S, z)) out.push(m); terug(S, u) }
  return out;
}
function eindspel(b) { let q = 0, minor = 0; for (let i = 0; i < 64; i++) { const a = Math.abs(b[i]); if (a === 5) q++; else if (a === 2 || a === 3 || a === 4) minor++ } return q === 0 || (minor <= 2) }
function waardeer(S) {
  const b = S.b, eind = eindspel(b); let s = 0;
  for (let i = 0; i < 64; i++) {
    const p = b[i]; if (!p) continue; const a = Math.abs(p);
    const tab = PST[a === 6 && eind ? 7 : a];
    if (p > 0) s += WAARDE[a] + tab[i]; else s -= WAARDE[a] + tab[(7 - (i >> 3)) * 8 + (i & 7)];
  }
  return s * S.zij;
}
function teWeinig(b) {
  let licht = 0;
  for (let i = 0; i < 64; i++) { const a = Math.abs(b[i]); if (a === 1 || a === 4 || a === 5) return false; if (a === 2 || a === 3) licht++ }
  return licht <= 1;
}
const sleutel = S => S.b.join(',') + '|' + S.zij + '|' + S.rok + '|' + S.ep;

function zoek(S, opties) {
  const { diepte, tijd = 1e9, ruis = 0, rust = true } = opties;
  const eindTijd = Date.now() + tijd; let knopen = 0, gestopt = false;
  function rustig(a, be, ply) {
    if ((++knopen & 1023) === 0 && Date.now() > eindTijd) gestopt = true;
    const st = waardeer(S); if (st >= be) return st; if (st > a) a = st; if (ply > 8) return st;
    const ms = pseudo(S, true); ms.sort((x, y) => (y.sl * 10 - Math.abs(S.b[y.f])) - (x.sl * 10 - Math.abs(S.b[x.f])));
    for (const m of ms) {
      const u = doe(S, m); if (inSchaak(S, -S.zij)) { terug(S, u); continue }
      const v = -rustig(-be, -a, ply + 1); terug(S, u); if (gestopt) return 0;
      if (v >= be) return v; if (v > a) a = v;
    }
    return a;
  }
  function nega(d, a, be, ply) {
    if ((++knopen & 1023) === 0 && Date.now() > eindTijd) gestopt = true;
    if (gestopt) return 0;
    if (S.half >= 100) return 0;
    if (d <= 0) return rust ? rustig(a, be, 0) : waardeer(S);
    const ms = pseudo(S, false); ms.sort((x, y) => (y.sl * 10 - Math.abs(S.b[y.f]) * (y.sl ? 1 : 0) + (y.pr ? 900 : 0)) - (x.sl * 10 - Math.abs(S.b[x.f]) * (x.sl ? 1 : 0) + (x.pr ? 900 : 0)));
    let best = -1e9, legal = 0; const z = S.zij;
    for (const m of ms) {
      const u = doe(S, m); if (inSchaak(S, z)) { terug(S, u); continue }
      legal++; const v = -nega(d - 1, -be, -a, ply + 1); terug(S, u); if (gestopt) return 0;
      if (v > best) best = v; if (v > a) a = v; if (a >= be) break;
    }
    if (!legal) return inSchaak(S, z) ? -100000 + ply : 0;
    return best;
  }
  const wortel = legaal(S);
  if (!wortel.length) return null;
  let besteZet = wortel[0], volgorde = wortel.slice();
  for (let d = 1; d <= diepte; d++) {
    let best = -1e9, bz = null; const scores = [];
    for (const m of volgorde) {
      const u = doe(S, m); let v = -nega(d - 1, -1e9, 1e9, 1); terug(S, u); if (gestopt) break;
      if (ruis) v += (Math.random() - .5) * ruis * 2;
      scores.push([v, m]); if (v > best) { best = v; bz = m }
    }
    if (gestopt && d > 1) break;
    if (bz) besteZet = bz;
    volgorde = scores.sort((a, b) => b[0] - a[0]).map(x => x[1]).concat(volgorde.filter(m => !scores.some(s => s[1] === m)));
    if (Math.abs(best) > 90000) break;
  }
  return besteZet;
}

const NIVEAUS = [
  { n: 'Beginner', s: 'speelt nog veel weg', d: 1, ruis: 260, gok: .35 },
  { n: 'Makkelijk', s: 'kijkt 2 zetten vooruit', d: 2, ruis: 60 },
  { n: 'Gewoon', s: 'een echte tegenstander', d: 3, ruis: 12 },
  { n: 'Moeilijk', s: 'denkt diep na', d: 5, tijd: 2200 },
];
const NAAM_STUK = { 1: 'pion', 2: 'paard', 3: 'loper', 4: 'toren', 5: 'dame', 6: 'koning' };

export function start(stage, api) {
  const store = api.store, ik = () => (api.speler ? api.speler() : 'Jij');
  const wrap = document.createElement('div'); wrap.className = 'sk';
  wrap.innerHTML = `<style>
.sk{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:14px;padding:8px;background:radial-gradient(circle at 20% 10%,rgba(255,255,255,.12),transparent 40%),linear-gradient(160deg,#3b2a1e,#1f1610);color:#fff;font-family:"Baloo 2","Chakra Petch",system-ui,sans-serif;user-select:none;-webkit-user-select:none;overflow:hidden}
.sk.staand{flex-direction:column;gap:8px}
.sk-zij{display:flex;flex-direction:column;gap:8px;align-items:stretch;width:min(220px,26vw)}
.sk.staand .sk-zij{flex-direction:row;flex-wrap:wrap;justify-content:center;width:100%;max-width:640px}
.sk-sp{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.08);border-radius:14px;padding:6px 10px;font-weight:800;font-size:clamp(14px,2.2vw,18px);border:2px solid transparent;min-width:0}
.sk.staand .sk-sp{flex:1}
.sk-sp.aan{border-color:#ffcf33;background:rgba(255,207,51,.16)}
.sk-sp i{width:18px;height:18px;border-radius:50%;flex:none;border:2px solid #000}
.sk-sp span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sk-sp small{font-weight:600;opacity:.8;display:block;font-size:.75em;line-height:1}
.sk-bord{position:relative;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:8px;overflow:hidden;box-shadow:0 0 0 6px #6b4a2b,0 0 0 9px #3a2616,0 12px 30px rgba(0,0,0,.5);touch-action:manipulation;flex:none}
.sk-v{position:relative;display:flex;align-items:center;justify-content:center}
.sk-v.l{background:#f0dcb4}.sk-v.d{background:#b5835a}
.sk-v.laatst.l{background:#f3e27a}.sk-v.laatst.d{background:#d1b148}
.sk-v.sel{box-shadow:inset 0 0 0 4px #2f7cf6}
.sk-v.schaak{background:radial-gradient(circle,#ff4b3e 0,#ff4b3e88 45%,transparent 75%)}
.sk-v .stip{position:absolute;width:30%;height:30%;border-radius:50%;background:rgba(30,60,140,.45);pointer-events:none}
.sk-v .ring{position:absolute;inset:4%;border-radius:50%;border:4px solid rgba(30,60,140,.5);pointer-events:none}
.sk-v .tip{position:absolute;inset:0;box-shadow:inset 0 0 0 4px #2fbf71;pointer-events:none}
.sk-v b{position:absolute;font-size:10px;font-weight:700;opacity:.6;color:#3a2616;pointer-events:none}
.sk-v b.r{left:2px;top:1px}.sk-v b.c{right:3px;bottom:0}
.sk-st{width:92%;height:92%;pointer-events:none;position:relative;z-index:1;transition:transform .22s ease-out}
.sk-st.w .v{fill:#fffaf0;stroke:#2a1d12;stroke-width:1.5;stroke-linejoin:round}
.sk-st.z .v{fill:#2b2622;stroke:#0d0a08;stroke-width:1.5;stroke-linejoin:round}
.sk-st .l,.sk-st .k{fill:none}.sk-st.z .l{stroke:#e8dccb;stroke-width:1.2}.sk-st.w .l{stroke-width:1.2}
.sk-st .k{stroke-width:2.6!important}.sk-st.z .k{stroke:#2b2622}
.sk-st.z .o{fill:#e8dccb;stroke:none}.sk-st.w .o{fill:#2a1d12;stroke:none}
.sk-st{filter:drop-shadow(0 2px 1px rgba(0,0,0,.35))}
.sk-knop{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.sk:not(.staand) .sk-knop{flex-direction:column}
.sk-k{border:0;border-radius:14px;padding:8px 14px;font-weight:800;font-size:clamp(14px,2.2vw,17px);background:linear-gradient(#fff,#efe4d2);color:#3a2616;box-shadow:0 4px 0 rgba(0,0,0,.35);min-height:42px;font-family:inherit}
.sk-k:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.35)}.sk-k:disabled{opacity:.4}
.sk-msg{min-height:1.4em;text-align:center;font-weight:800;font-size:clamp(15px,2.4vw,20px);color:#ffcf33}
.sk.staand .sk-msg{width:100%}
.sk-gesl{display:flex;flex-wrap:wrap;gap:0;min-height:20px}.sk-gesl svg{width:20px;height:20px}
.sk-promo{position:absolute;inset:0;z-index:4;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;gap:6px}
.sk-promo button{width:22%;aspect-ratio:1;border:0;border-radius:14px;background:#f0dcb4;box-shadow:0 4px 0 #6b4a2b;display:flex;align-items:center;justify-content:center;padding:4px}
.sk-denk{display:inline-block;width:.9em;height:.9em;border:3px solid #ffcf33;border-right-color:transparent;border-radius:50%;animation:skd .8s linear infinite;vertical-align:-2px;margin-right:6px}
@keyframes skd{to{transform:rotate(360deg)}}
</style><div class="sk-zij sk-a"></div><div class="sk-bord"></div><div class="sk-zij sk-b"></div>`;
  stage.appendChild(wrap);
  const bordEl = wrap.querySelector('.sk-bord'), zijA = wrap.querySelector('.sk-a'), zijB = wrap.querySelector('.sk-b');
  const ov = api.overlay(stage, ''); ov.hidden = true;

  let S = null, modus = 'c', lvl = +store.get('schaak_lvl', 1) || 0, mensKleur = 1, namen = ['Wit', 'Zwart'], hist = [], stand = {}, laatst = null, sel = -1, zetten = [], klaar = false, denkt = false, tipZet = null, gestopt = false, beurtNr = 0, score = [0, 0, 0], omgedraaid = false, gesl = { 1: [], '-1': [] };

  const geluid = (f, d = .07, t = 'triangle') => { if (api.beep && (!api.geluid || api.geluid())) try { api.beep(f, d, t) } catch (e) { } };
  const naam = z => modus === 'c' ? (z === mensKleur ? ik() : 'Computer') : namen[z > 0 ? 0 : 1];

  function maat() {
    const W = stage.clientWidth, H = stage.clientHeight, staand = H > W * 1.05;
    wrap.classList.toggle('staand', staand);
    const n = staand ? Math.floor(Math.min(W - 28, H - 190)) : Math.floor(Math.min(H - 30, W - 2 * Math.min(220, W * .26) - 60));
    const s = Math.max(200, Math.floor(n / 8) * 8);
    bordEl.style.width = bordEl.style.height = s + 'px';
  }
  const ro = new ResizeObserver(() => { maat() }); ro.observe(stage); maat();

  function teken(anim) {
    if (!S) return;
    const b = S.b, sch = inSchaak(S, S.zij) ? S.k[S.zij] : -1, doel = new Map();
    if (sel >= 0) for (const m of zetten) if (m.f === sel) doel.set(m.t, m);
    let h = '';
    for (let v = 0; v < 64; v++) {
      const i = omgedraaid ? 63 - v : v, [r, c] = rc(i);
      const cls = ['sk-v', (r + c) % 2 ? 'd' : 'l'];
      if (laatst && (laatst.f === i || laatst.t === i)) cls.push('laatst');
      if (i === sel) cls.push('sel'); if (i === sch) cls.push('schaak');
      const vr = v >> 3, vc = v & 7;
      h += `<div class="${cls.join(' ')}" data-i="${i}">${vc === 0 ? `<b class="r">${8 - r}</b>` : ''}${vr === 7 ? `<b class="c">${'abcdefgh'[c]}</b>` : ''}${stukSvg(b[i])}${doel.has(i) ? (b[i] || doel.get(i).fl === 1 ? '<i class="ring"></i>' : '<i class="stip"></i>') : ''}${tipZet && (tipZet.f === i || tipZet.t === i) ? '<i class="tip"></i>' : ''}</div>`;
    }
    bordEl.innerHTML = h;
    if (anim && laatst) {
      const naar = bordEl.querySelector(`[data-i="${laatst.t}"] .sk-st`), van = bordEl.querySelector(`[data-i="${laatst.f}"]`), doelV = bordEl.querySelector(`[data-i="${laatst.t}"]`);
      if (naar && van && doelV) {
        const a = van.getBoundingClientRect(), z = doelV.getBoundingClientRect();
        naar.style.transition = 'none'; naar.style.transform = `translate(${a.left - z.left}px,${a.top - z.top}px)`; naar.style.zIndex = 3;
        requestAnimationFrame(() => requestAnimationFrame(() => { naar.style.transition = ''; naar.style.transform = '' }));
      }
    }
    zijPanelen();
  }
  function spelerHtml(z) {
    const g = gesl[-z].slice().sort((a, b) => b - a);
    return `<div class="sk-sp ${S.zij === z && !klaar ? 'aan' : ''}"><i style="background:${z > 0 ? '#fffaf0' : '#2b2622'}"></i><span>${esc(naam(z))}<small>${z > 0 ? 'wit' : 'zwart'}${modus === 'c' && z !== mensKleur ? ' · ' + NIVEAUS[lvl].n.toLowerCase() : ''}</small></span><div class="sk-gesl">${g.map(a => stukSvg(a * -z)).join('')}</div></div>`;
  }
  let bericht = '';
  function zijPanelen() {
    const boven = omgedraaid ? 1 : -1, onder = -boven;
    const staand = wrap.classList.contains('staand');
    const knoppen = `<div class="sk-knop"><button class="sk-k" data-a="terug" ${hist.length && !denkt && !klaar ? '' : 'disabled'}>↶ Terug</button><button class="sk-k" data-a="tip" ${klaar || denkt || (modus === 'c' && S.zij !== mensKleur) ? 'disabled' : ''}>💡 Tip</button><button class="sk-k" data-a="menu">Menu</button></div>`;
    const msg = `<div class="sk-msg">${denkt ? '<span class="sk-denk"></span>Computer denkt na…' : bericht}</div>`;
    if (staand) { zijA.innerHTML = spelerHtml(boven); zijB.innerHTML = spelerHtml(onder) + msg + knoppen }
    else { zijA.innerHTML = spelerHtml(boven) + msg; zijB.innerHTML = spelerHtml(onder) + knoppen }
  }
  wrap.addEventListener('click', e => {
    const k = e.target.closest('[data-a]'); if (!k || k.disabled) return;
    const a = k.dataset.a;
    if (a === 'menu') return menu();
    if (a === 'tip') { tipZet = zoek(S, { diepte: 3, tijd: 900 }); sel = -1; teken(); geluid(880, .1, 'sine'); return }
    if (a === 'terug') {
      const n = modus === 'c' ? (S.zij === mensKleur ? 2 : 1) : 1;
      for (let i = 0; i < n && hist.length; i++) { const h = hist.pop(); stand[h.key] = (stand[h.key] || 1) - 1; terug(S, h.u); if (h.u.gesl) gesl[S.zij].pop() }
      laatst = hist.length ? hist[hist.length - 1].u.m : null; sel = -1; tipZet = null; bericht = ''; teken();
      if (modus === 'c' && S.zij !== mensKleur) computer();
    }
  });
  bordEl.addEventListener('click', e => {
    const v = e.target.closest('[data-i]'); if (!v || klaar || denkt) return;
    if (modus === 'c' && S.zij !== mensKleur) return;
    const i = +v.dataset.i, p = S.b[i];
    if (sel >= 0) {
      const opties = zetten.filter(m => m.f === sel && m.t === i);
      if (opties.length === 1) return speel(opties[0], true);
      if (opties.length > 1) return kiesPromo(opties);
    }
    if (p && p * S.zij > 0) { sel = sel === i ? -1 : i; geluid(520, .04); teken(); return }
    if (sel >= 0) { sel = -1; teken() }
  });
  function kiesPromo(opties) {
    const d = document.createElement('div'); d.className = 'sk-promo';
    d.innerHTML = [5, 4, 3, 2].map(q => `<button data-q="${q}">${stukSvg(q * S.zij)}</button>`).join('');
    bordEl.appendChild(d);
    d.onclick = e => { const q = e.target.closest('[data-q]'); if (!q) { d.remove(); return } d.remove(); speel(opties.find(m => m.pr === +q.dataset.q), true) };
  }
  function speel(m, mens) {
    const z = S.zij, sl = S.b[m.t] ? Math.abs(S.b[m.t]) : (m.fl === 1 ? 1 : 0);
    const u = doe(S, m); const key = sleutel(S);
    hist.push({ u, key }); stand[key] = (stand[key] || 0) + 1; if (sl) gesl[z].push(sl);
    laatst = m; sel = -1; tipZet = null; beurtNr++;
    zetten = legaal(S);
    const schaak = inSchaak(S, S.zij);
    bericht = '';
    if (!zetten.length) {
      klaar = true;
      if (schaak) { bericht = 'Schaakmat!'; einde(z) } else { bericht = 'Pat! Gelijkspel.'; einde(0, 'Pat') }
    } else if (stand[key] >= 3) { klaar = true; bericht = 'Remise door herhaling'; einde(0, 'Drie keer dezelfde stand') }
    else if (S.half >= 100) { klaar = true; bericht = 'Remise: 50 zetten'; einde(0, '50 zetten zonder slaan of pionzet') }
    else if (teWeinig(S.b)) { klaar = true; bericht = 'Remise: te weinig stukken'; einde(0, 'Niemand kan nog mat zetten') }
    else if (schaak) bericht = 'Schaak!';
    if (schaak) geluid(330, .18, 'square'); else if (sl) geluid(220, .12, 'sawtooth'); else geluid(m.fl === 2 ? 600 : 440, .06);
    teken(true);
    if (!klaar && modus === 'c' && S.zij !== mensKleur) computer();
  }
  function computer() {
    denkt = true; teken();
    const nv = NIVEAUS[lvl], nr = beurtNr;
    setTimeout(() => {
      if (gestopt || nr !== beurtNr) return;
      let m;
      if (nv.gok && Math.random() < nv.gok) { const l = legaal(S); m = l[Math.random() * l.length | 0] }
      else m = zoek(S, { diepte: nv.d, tijd: nv.tijd || 1500, ruis: nv.ruis || 0 });
      denkt = false;
      if (m) speel(m, false);
    }, 350);
  }
  function einde(winnaar, reden) {
    const nm = [naam(1), naam(-1)];
    if (winnaar) score[winnaar > 0 ? 0 : 1]++; else score[2]++;
    if (modus === '2' && api.duel) api.duel('schaken', nm[0], nm[1], winnaar ? naam(winnaar) : null);
    const mensWint = modus === 'c' && winnaar === mensKleur;
    setTimeout(() => {
      if (gestopt) return;
      const titel = winnaar ? (modus === 'c' ? (mensWint ? 'Jij wint!' : 'De computer wint!') : esc(naam(winnaar)) + ' wint!') : 'Gelijkspel!';
      ov.innerHTML = `<h3>${titel}</h3><p>${winnaar ? 'Schaakmat in ' + Math.ceil(hist.length / 2) + ' zetten.' : esc(reden || '')}</p><p style="font-size:17px">Stand: ${esc(nm[0])} ${score[0]} · ${score[1]} ${esc(nm[1])}${score[2] ? ' · ' + score[2] + '× gelijk' : ''}</p>${modus === '2' && api.duelLijn ? api.duelLijn(nm[0], nm[1], 'schaken') : ''}<button class="big">Nog een potje</button><button class="choice" data-b="bord" style="min-width:0">Bord bekijken</button><button class="choice" data-b="menu" style="min-width:0">Menu</button>`;
      ov.hidden = false;
      ov.querySelector('.big').onclick = () => { ov.hidden = true; if (modus === 'c') mensKleur = -mensKleur; else namen = [namen[1], namen[0]]; nieuwPotje() };
      ov.querySelector('[data-b=bord]').onclick = () => { ov.hidden = true; teken() };
      ov.querySelector('[data-b=menu]').onclick = menu;
      if (mensWint || (modus === '2' && winnaar)) { if (api.feest && mensWint && lvl >= 2) api.feest('Gewonnen!', 'Je versloeg de computer op ' + NIVEAUS[lvl].n.toLowerCase()); else if (api.confetti) api.confetti() }
    }, 1100);
  }
  function nieuwPotje() {
    S = nieuwStand(); hist = []; stand = {}; laatst = null; sel = -1; klaar = false; denkt = false; tipZet = null; bericht = ''; beurtNr++; gesl = { 1: [], '-1': [] };
    omgedraaid = modus === 'c' && mensKleur < 0;
    stand[sleutel(S)] = 1; zetten = legaal(S); maat(); teken();
    if (modus === 'c' && S.zij !== mensKleur) computer();
  }
  function menu() {
    beurtNr++; denkt = false;
    ov.innerHTML = `<h3>Schaken</h3><p>Zet de koning van de ander schaakmat. Tik op een stuk en dan op een stip om te zetten.</p><p style="font-size:16px;opacity:.85;margin-top:4px">Tegen de computer</p><div class="choices">${NIVEAUS.map((l, i) => `<button class="choice" data-l="${i}" style="min-width:0${i === lvl ? ';outline:3px solid #ffcf33' : ''}">${l.n}<small style="font-weight:500;font-size:13px;display:block">${l.s}</small></button>`).join('')}</div><div class="choices"><button class="choice" data-l="2" data-m="2" style="min-width:0">Met z'n tweeën<small style="font-weight:500;font-size:13px;display:block">op dit apparaat</small></button></div>`;
    ov.hidden = false;
    ov.querySelectorAll('[data-l]').forEach(e => e.onclick = () => {
      if (e.dataset.m === '2') {
        const kies = n => { namen = n; modus = '2'; score = [0, 0, 0]; ov.hidden = true; nieuwPotje() };
        if (api.pickTwo) api.pickTwo(ov, 'Schaken', [stukSvg(6), stukSvg(-6)], kies); else kies(['Wit', 'Zwart']);
        return;
      }
      lvl = +e.dataset.l; store.set('schaak_lvl', lvl); modus = 'c'; mensKleur = 1; score = [0, 0, 0]; ov.hidden = true; nieuwPotje();
    });
  }
  menu();
  return () => { gestopt = true; ro.disconnect(); wrap.remove() };
}

/* voor tests */
export const _motor = { nieuwStand, legaal, doe, terug, zoek, inSchaak };
