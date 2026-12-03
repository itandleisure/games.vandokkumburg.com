/* Tulpenveld: zet in elke rij, elke kolom en elk kleurvlak precies één tulp.
   Tulpen mogen elkaar niet raken, ook niet schuin. Met × markeer je vakjes. Met dagpuzzel. */
import { puzzelKader } from './kader.js';
const NIV = [
  { n: '5×5 Makkelijk', sub: 'voor kinderen', kind: 1, N: 5 },
  { n: '6×6 Gewoon', N: 6 },
  { n: '7×7 Moeilijk', N: 7 },
  { n: '8×8 Expert', N: 8 },
];
const KL = ['#ffc9a3', '#a5c8ff', '#b2e5a3', '#d3b6f2', '#fff09e', '#ff9b8a', '#bfeff0', '#d8cfb8', '#f7b6d8', '#c6d0e0'];
function schud(a, R) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function plaats(N, R) { const p = []; const used = new Set();
  return (function rec(r) { if (r === N) return true; for (const c of schud([...Array(N).keys()], R)) { if (used.has(c) || (r && Math.abs(p[r - 1] - c) < 2)) continue; p[r] = c; used.add(c); if (rec(r + 1)) return true; used.delete(c); } return false; })(0) ? p : null; }
function losOp(N, reg, max = 2) { const sols = [], p = [], col = new Set(), rg = new Set();
  (function rec(r) { if (sols.length >= max) return; if (r === N) { sols.push(p.slice()); return; }
    for (let c = 0; c < N; c++) { const g = reg[r * N + c]; if (col.has(c) || rg.has(g) || (r && Math.abs(p[r - 1] - c) < 2)) continue; p[r] = c; col.add(c); rg.add(g); rec(r + 1); col.delete(c); rg.delete(g); if (sols.length >= max) return; } })(0);
  return sols; }
function samenhangend(N, reg, g) { const cellen = reg.map((v, i) => v === g ? i : -1).filter(i => i >= 0); if (!cellen.length) return false; const zien = new Set([cellen[0]]), st = [cellen[0]];
  while (st.length) { const k = st.pop(), r = Math.floor(k / N), c = k % N; for (const [a, b] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) { if (a < 0 || b < 0 || a >= N || b >= N) continue; const q = a * N + b; if (reg[q] === g && !zien.has(q)) { zien.add(q); st.push(q); } } }
  return zien.size === cellen.length; }
export function maakTulpen(L, R) { const N = L.N;
  for (let poging = 0; poging < 40; poging++) {
    const p = plaats(N, R); const reg = Array(N * N).fill(-1); p.forEach((c, r) => reg[r * N + c] = r);
    let vrij = N * N - N; while (vrij > 0) { const g = Math.floor(R() * N); const kand = []; reg.forEach((v, i) => { if (v !== g) return; const r = Math.floor(i / N), c = i % N; for (const [a, b] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (a >= 0 && b >= 0 && a < N && b < N && reg[a * N + b] < 0) kand.push(a * N + b); });
      if (!kand.length) continue; reg[kand[Math.floor(R() * kand.length)]] = g; vrij--; }
    const koningen = new Set(p.map((c, r) => r * N + c));
    for (let it = 0; it < 400; it++) { const sols = losOp(N, reg); if (sols.length === 1) return { N, reg, opl: p };
      const alt = sols.find(s => s.some((c, r) => c !== p[r])); const kandidaten = schud(alt.map((c, r) => r * N + c).filter(k => !koningen.has(k)), R); let gelukt = false;
      for (const k of kandidaten) { const r = Math.floor(k / N), c = k % N, oud = reg[k]; const bur = schud([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N).map(([a, b]) => reg[a * N + b]).filter(g => g !== oud), R);
        for (const g of bur) { reg[k] = g; if (samenhangend(N, reg, oud)) { gelukt = true; break; } reg[k] = oud; } if (gelukt) break; }
      if (!gelukt) break; }
  }
  return null; }

export function start(stage, api) {
  return puzzelKader(stage, api, {
    id: 'tulpenveld', titel: 'Tulpen<b>veld</b>', dagNiv: 2, niveaus: NIV, maak: (L, R) => { let P = null; while (!P) P = maakTulpen(L, R); return P; },
    kleur: { bg: 'linear-gradient(160deg,#fff0f6,#ffdeeb)', accent: '#d6336c', titel: '#c2255c', titel2: '#2f9e44', ov: 'rgba(255,240,246,.97)' },
    uitleg: 'Zet in elke rij, elke kolom en elk kleurvlak precies één 🌷. Tulpen mogen elkaar niet raken, ook niet schuin. Tik één keer voor een ×, nog een keer voor een tulp. Sleep om veel × tegelijk te zetten.',
    css: `.tv{position:absolute;inset:0;display:grid;border:3px solid #22263a;border-radius:10px;overflow:hidden;background:#22263a;gap:0}
.tv-c{display:grid;place-items:center;line-height:1;cursor:pointer;box-shadow:inset 0 0 0 .5px rgba(0,0,0,.18);color:#4a4f66;font-weight:700}
.tv-c.fout{background-image:repeating-linear-gradient(45deg,rgba(224,49,49,.35) 0 5px,transparent 5px 10px)}`,
    bord(el, P, k) {
      const N = P.N, reg = P.reg; let s = Array(N * N).fill(0); const hist = []; // 0 leeg, 1 ×, 2 tulp
      el.innerHTML = `<div class="tv" style="grid-template-columns:repeat(${N},1fr);grid-template-rows:repeat(${N},1fr)">${reg.map((g, i) => { const r = Math.floor(i / N), c = i % N; const b = [r > 0 && reg[i - N] !== g ? 3 : 0, c < N - 1 && reg[i + 1] !== g ? 3 : 0, r < N - 1 && reg[i + N] !== g ? 3 : 0, c > 0 && reg[i - 1] !== g ? 3 : 0];
        return `<div class="tv-c" data-i="${i}" style="background-color:${KL[g % KL.length]};border-style:solid;border-color:#22263a;border-width:${b.map(x => x / 2 + 'px').join(' ')}"></div>`; }).join('')}</div>`;
      const cellen = [...el.querySelectorAll('.tv-c')];
      function fouten() { const f = new Set(), t = s.map((v, i) => v === 2 ? i : -1).filter(i => i >= 0);
        for (let a = 0; a < t.length; a++) for (let b = a + 1; b < t.length; b++) { const x = t[a], y = t[b], rx = Math.floor(x / N), cx = x % N, ry = Math.floor(y / N), cy = y % N;
          if (rx === ry || cx === cy || reg[x] === reg[y] || (Math.abs(rx - ry) <= 1 && Math.abs(cx - cy) <= 1)) { f.add(x); f.add(y); } } return f; }
      function teken() { const f = fouten(); cellen.forEach((c, i) => { c.textContent = s[i] === 2 ? '🌷' : s[i] === 1 ? '×' : ''; c.classList.toggle('fout', f.has(i)); }); }
      let sleep = null;
      const cel = e => { const r = el.getBoundingClientRect(); const x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N); return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
      el.addEventListener('pointerdown', e => { e.preventDefault(); const i = cel(e); if (i < 0) return; try { el.setPointerCapture(e.pointerId); } catch (_) {} hist.push(s.slice()); sleep = { id: e.pointerId, start: i, bewogen: false, modus: s[i] === 0 ? 1 : null }; });
      el.addEventListener('pointermove', e => { if (!sleep || sleep.id !== e.pointerId) return; const i = cel(e); if (i < 0 || (i === sleep.start && !sleep.bewogen)) return;
        if (!sleep.bewogen) { sleep.bewogen = true; if (sleep.modus === null) sleep.modus = s[sleep.start] === 1 ? 0 : 1; if (s[sleep.start] !== 2) s[sleep.start] = sleep.modus; }
        if (s[i] !== 2 && s[i] !== sleep.modus) { s[i] = sleep.modus; k.tik(300, .02, .02); teken(); } });
      const los = e => { if (!sleep || sleep.id !== e.pointerId) return; const sl = sleep; sleep = null; if (!sl.bewogen) { const i = sl.start; s[i] = (s[i] + 1) % 3; k.tik(s[i] === 2 ? 760 : 420); }
        if (hist.length && hist[hist.length - 1].join() === s.join()) hist.pop(); teken(); k.knoppen(); k.klaar(); };
      el.addEventListener('pointerup', los); el.addEventListener('pointercancel', los);
      teken();
      return {
        opgelost() { const t = s.map((v, i) => v === 2 ? i : -1).filter(i => i >= 0); return t.length === N && !fouten().size; },
        kanTerug: () => hist.length > 0,
        terug() { if (hist.length) { s = hist.pop(); teken(); } },
        wis() { if (s.some(v => v)) { hist.push(s.slice()); s.fill(0); teken(); } },
        hint() { const goed = new Set(P.opl.map((c, r) => r * N + c)); hist.push(s.slice());
          const fout = s.findIndex((v, i) => v === 2 && !goed.has(i)); if (fout >= 0) { s[fout] = 1; k.meld('Daar hoort geen tulp'); teken(); return true; }
          const xfout = [...goed].find(i => s[i] === 1); if (xfout !== undefined) { s[xfout] = 2; k.meld('Hier hoort juist wel een tulp'); teken(); return true; }
          const leeg = [...goed].filter(i => s[i] !== 2); if (!leeg.length) { hist.pop(); return false; } const i = leeg[Math.floor(Math.random() * leeg.length)]; s[i] = 2;
          // zet ook de × in rij, kolom, vlak en rondom
          const r = Math.floor(i / N), c = i % N; for (let j = 0; j < N * N; j++) { if (j === i || s[j]) continue; const rj = Math.floor(j / N), cj = j % N; if (rj === r || cj === c || reg[j] === reg[i] || (Math.abs(rj - r) <= 1 && Math.abs(cj - c) <= 1)) s[j] = 1; }
          teken(); return true; },
        maat(z) { el.firstChild.style.fontSize = (z / N * .55) + 'px'; },
        _vul: () => { s = Array(N * N).fill(0); P.opl.forEach((c, r) => s[r * N + c] = 2); teken(); },
      };
    },
  });
}
