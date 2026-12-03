/* Vlakverdeler: verdeel het raster in rechthoeken. Elke rechthoek heeft precies één getal,
   en dat getal is het aantal vakjes van die rechthoek. Met dagpuzzel. */
import { puzzelKader } from './kader.js';
const NIV = [
  { n: '4×4 Makkelijk', sub: 'voor kinderen', kind: 1, g: 4, max: 4 },
  { n: '5×5 Makkelijk', g: 5, max: 6 },
  { n: '6×6 Gewoon', g: 6, max: 8 },
  { n: '7×7 Moeilijk', g: 7, max: 9 },
  { n: '8×8 Expert', g: 8, max: 10 },
];
const KLEUR = ['#ffd166', '#74c0fc', '#8ce99a', '#d0a8f0', '#ffa8a8', '#ffa94d', '#63e6be', '#c0c0c0'];
function verdeel(g, max, R) { const bezet = Array(g * g).fill(-1), rects = [];
  for (let k = 0; k < g * g; k++) { if (bezet[k] >= 0) continue; const r = Math.floor(k / g), c = k % g, opties = [];
    for (let h = 1; r + h <= g; h++) for (let w = 1; c + w <= g; w++) { if (w * h > max) break; let vrij = true; for (let i = 0; i < h && vrij; i++) for (let j = 0; j < w; j++) if (bezet[(r + i) * g + c + j] >= 0) { vrij = false; break; } if (!vrij) break; opties.push([w, h]); }
    let kies = opties.filter(([w, h]) => w * h >= 2); if (!kies.length) return null; const [w, h] = kies[Math.floor(R() * kies.length)];
    const id = rects.length; rects.push({ r, c, w, h }); for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) bezet[(r + i) * g + c + j] = id; }
  return rects; }
function kandidaten(g, clue, alle) { const [cr, cc] = [Math.floor(clue.k / g), clue.k % g], out = [];
  for (let h = 1; h <= clue.n; h++) { if (clue.n % h) continue; const w = clue.n / h; for (let r = cr - h + 1; r <= cr; r++) for (let c = cc - w + 1; c <= cc; c++) { if (r < 0 || c < 0 || r + h > g || c + w > g) continue;
    if (alle.some(o => o !== clue && Math.floor(o.k / g) >= r && Math.floor(o.k / g) < r + h && o.k % g >= c && o.k % g < c + w)) continue; out.push({ r, c, w, h }); } } return out; }
function telOpl(g, clues, max = 2) { const kand = clues.map(cl => kandidaten(g, cl, clues)); const bezet = Array(g * g).fill(0); const volg = clues.map((_, i) => i).sort((a, b) => kand[a].length - kand[b].length); let n = 0;
  (function rec(i) { if (n >= max) return; if (i === volg.length) { n++; return; } for (const q of kand[volg[i]]) { let ok = true; for (let a = 0; a < q.h && ok; a++) for (let b = 0; b < q.w; b++) if (bezet[(q.r + a) * g + q.c + b]) { ok = false; break; } if (!ok) continue;
      for (let a = 0; a < q.h; a++) for (let b = 0; b < q.w; b++) bezet[(q.r + a) * g + q.c + b] = 1; rec(i + 1); for (let a = 0; a < q.h; a++) for (let b = 0; b < q.w; b++) bezet[(q.r + a) * g + q.c + b] = 0; if (n >= max) return; } })(0);
  return n; }
export function maakVlakken(L, R) { let beste = null;
  for (let poging = 0; poging < 5000; poging++) { const rects = verdeel(L.g, L.max, R); if (!rects) continue; const clues = rects.map((q, i) => ({ k: (q.r + Math.floor(R() * q.h)) * L.g + q.c + Math.floor(R() * q.w), n: q.w * q.h, i }));
    beste = { g: L.g, rects, clues }; if (telOpl(L.g, clues) === 1) return beste; }
  return beste; }

export function start(stage, api) {
  return puzzelKader(stage, api, {
    id: 'vlakverdeler', titel: 'Vlak<b>verdeler</b>', dagNiv: 2, niveaus: NIV, maak: maakVlakken,
    kleur: { bg: 'linear-gradient(160deg,#f6f0ff,#e6dcff)', accent: '#7048e8', titel: '#7048e8', titel2: '#e8590c', ov: 'rgba(246,240,255,.97)' },
    uitleg: 'Verdeel het hele raster in rechthoeken en vierkanten. In elke vorm staat precies één getal, en dat getal zegt hoeveel vakjes de vorm heeft. Sleep van hoek naar hoek om een vorm te tekenen. Tik op een vorm om hem weg te halen.',
    css: `.vv{position:absolute;inset:0;background:#fff;border-radius:14px;border:3px solid #3b3355;overflow:hidden}
.vv-lijn{position:absolute;background:#b9b0d4}
.vv-rect{position:absolute;border-radius:10px;border:3px solid #3b3355;box-sizing:border-box;transition:background .15s}
.vv-rect.fout{background:repeating-linear-gradient(45deg,#cfc9df 0 6px,#e4dff0 6px 12px)!important;border-color:#8a80a8}
.vv-voor{position:absolute;border:3px dashed #3b3355;border-radius:10px;background:rgba(112,72,232,.15);pointer-events:none;box-sizing:border-box}
.vv-nr{position:absolute;display:grid;place-items:center;pointer-events:none;font-weight:800;color:#3b3355}
.vv-nr span{display:grid;place-items:center;width:64%;height:64%;border-radius:10px;background:#fff;border:2px solid #3b3355;box-sizing:border-box;color:#1a1a24}`,
    bord(el, P, k) {
      const g = P.g, pct = 100 / g; let rects = []; const hist = [];
      // kleur per vorm: buren krijgen een andere kleur
      const buur = (a, b) => (a.r < b.r + b.h && b.r < a.r + a.h && (a.c + a.w === b.c || b.c + b.w === a.c)) || (a.c < b.c + b.w && b.c < a.c + a.w && (a.r + a.h === b.r || b.r + b.h === a.r));
      const kl = []; P.rects.forEach((q, i) => { const bezet = new Set(P.rects.map((o, j) => j < i && buur(q, o) ? kl[j] : -1)); let c = (i * 3) % KLEUR.length; while (bezet.has(c)) c = (c + 1) % KLEUR.length; kl[i] = c; });
      el.innerHTML = `<div class="vv">${[...Array(g - 1)].map((_, i) => `<div class="vv-lijn" style="left:${(i + 1) * pct}%;top:0;bottom:0;width:1px"></div><div class="vv-lijn" style="top:${(i + 1) * pct}%;left:0;right:0;height:1px"></div>`).join('')}<div class="vv-lagen"></div><div class="vv-voor" hidden></div>${P.clues.map(c => `<div class="vv-nr" style="left:${c.k % g * pct}%;top:${Math.floor(c.k / g) * pct}%;width:${pct}%;height:${pct}%"><span>${c.n}</span></div>`).join('')}</div>`;
      const vv = el.firstChild, lagen = el.querySelector('.vv-lagen'), voor = el.querySelector('.vv-voor');
      const cluesIn = q => P.clues.filter(c => Math.floor(c.k / g) >= q.r && Math.floor(c.k / g) < q.r + q.h && c.k % g >= q.c && c.k % g < q.c + q.w);
      const goed = q => { const cs = cluesIn(q); return cs.length === 1 && cs[0].n === q.w * q.h; };
      const overlap = (a, b) => a.r < b.r + b.h && b.r < a.r + a.h && a.c < b.c + b.w && b.c < a.c + a.w;
      const zetPos = (d, q) => { d.style.left = q.c * pct + '%'; d.style.top = q.r * pct + '%'; d.style.width = q.w * pct + '%'; d.style.height = q.h * pct + '%'; };
      function teken() { lagen.innerHTML = ''; for (const q of rects) { const d = document.createElement('div'); const cs = cluesIn(q); d.className = 'vv-rect' + (goed(q) ? '' : ' fout'); zetPos(d, q); if (cs.length) d.style.background = KLEUR[kl[cs[0].i]]; lagen.appendChild(d); } }
      const cel = e => { const r = vv.getBoundingClientRect(); return [Math.max(0, Math.min(g - 1, Math.floor((e.clientY - r.top) / r.height * g))), Math.max(0, Math.min(g - 1, Math.floor((e.clientX - r.left) / r.width * g)))]; };
      let sleep = null;
      const rechthoek = (a, b) => ({ r: Math.min(a[0], b[0]), c: Math.min(a[1], b[1]), h: Math.abs(a[0] - b[0]) + 1, w: Math.abs(a[1] - b[1]) + 1 });
      el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} const a = cel(e); sleep = { id: e.pointerId, a, b: a, bewogen: false }; zetPos(voor, rechthoek(a, a)); voor.hidden = false; });
      el.addEventListener('pointermove', e => { if (!sleep || sleep.id !== e.pointerId) return; const b = cel(e); if (b[0] !== sleep.b[0] || b[1] !== sleep.b[1]) { sleep.b = b; sleep.bewogen = true; zetPos(voor, rechthoek(sleep.a, b)); k.tik(420 + 30 * rechthoek(sleep.a, b).w * rechthoek(sleep.a, b).h, .03, .03); } });
      const los = e => { if (!sleep || sleep.id !== e.pointerId) return; const s = sleep; sleep = null; voor.hidden = true; const q = rechthoek(s.a, s.b);
        const bestaand = rects.find(o => overlap(o, { r: s.a[0], c: s.a[1], w: 1, h: 1 }));
        if (!s.bewogen && bestaand) { hist.push(rects.slice()); rects = rects.filter(o => o !== bestaand); k.tik(300); }
        else { if (q.w * q.h === 1) return; hist.push(rects.slice()); rects = rects.filter(o => !overlap(o, q)); rects.push(q); k.tik(goed(q) ? 760 : 380, .1, .07); }
        teken(); k.knoppen(); k.klaar(); };
      el.addEventListener('pointerup', los); el.addEventListener('pointercancel', e => { sleep = null; voor.hidden = true; });
      teken();
      return {
        opgelost() { let n = 0; for (const q of rects) { if (!goed(q)) return false; n += q.w * q.h; } return n === g * g; },
        kanTerug: () => hist.length > 0,
        terug() { if (hist.length) { rects = hist.pop(); teken(); } },
        wis() { if (rects.length) { hist.push(rects.slice()); rects = []; teken(); } },
        hint() { const zelfde = (a, b) => a.r === b.r && a.c === b.c && a.w === b.w && a.h === b.h;
          const fout = rects.find(q => !goed(q)); const mist = P.rects.find(q => !rects.some(o => zelfde(o, q)));
          const doel = fout ? (P.rects.find(q => overlap(q, fout) && !rects.some(o => zelfde(o, q))) || mist) : mist; if (!doel) return false;
          hist.push(rects.slice()); rects = rects.filter(o => !overlap(o, doel)); rects.push({ ...doel }); teken(); return true; },
        maat(z) { el.querySelectorAll('.vv-nr').forEach(n => n.style.fontSize = (z / g * .36) + 'px'); },
        _vul: () => { rects = P.rects.map(q => ({ ...q })); teken(); },
      };
    },
  });
}
