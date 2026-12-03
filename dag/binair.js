/* Appels & Peren: vul elk vakje met een appel of een peer. Nooit drie dezelfde op een rij,
   elke rij en kolom evenveel van allebei, = betekent gelijk en × betekent verschillend. */
import { puzzelKader } from './kader.js';
const NIV = [
  { n: '4×4 Makkelijk', sub: 'voor kinderen', kind: 1, N: 4, tekens: 2, min: 5 },
  { n: '6×6 Makkelijk', N: 6, tekens: 4, min: 12 },
  { n: '6×6 Gewoon', N: 6, tekens: 6, min: 6 },
  { n: '6×6 Moeilijk', N: 6, tekens: 7, min: 0 },
];
const SYM = ['', '🍎', '🍐'];
function schud(a, R) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// controleert of waarde v in cel k past bij wat er al staat (g: 0 leeg, 1/2)
function past(g, N, k, v, tekens) { const r = Math.floor(k / N), c = k % N, h = N / 2; g[k] = v; let ok = true;
  const rij = i => g[r * N + i], kol = i => g[i * N + c];
  for (const f of [rij, kol]) { let n = 0; for (let i = 0; i < N; i++) if (f(i) === v) n++; if (n > h) ok = false;
    for (let i = 0; i + 2 < N && ok; i++) if (f(i) && f(i) === f(i + 1) && f(i) === f(i + 2)) ok = false; }
  if (ok) for (const t of tekens) { if (t.a !== k && t.b !== k) continue; const x = g[t.a], y = g[t.b]; if (x && y && ((t.s === '=') !== (x === y))) { ok = false; break; } }
  g[k] = 0; return ok; }
function los(g, N, tekens, max, R) { let n = 0; const opl = [];
  (function rec() { if (n >= max) return; const k = g.indexOf(0); if (k < 0) { n++; if (!opl.length) opl.push(g.slice()); return; }
    for (const v of R ? schud([1, 2], R) : [1, 2]) if (past(g, N, k, v, tekens)) { g[k] = v; rec(); g[k] = 0; if (n >= max) return; } })();
  return { n, opl: opl[0] }; }
export function maakBinair(L, R) { const N = L.N; const opl = los(Array(N * N).fill(0), N, [], 1, R).opl;
  const paren = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { if (c + 1 < N) paren.push([r * N + c, r * N + c + 1]); if (r + 1 < N) paren.push([r * N + c, (r + 1) * N + c]); }
  const tekens = schud(paren, R).slice(0, L.tekens).map(([a, b]) => ({ a, b, s: opl[a] === opl[b] ? '=' : '×' }));
  const start = opl.slice(); let over = N * N;
  for (const k of schud([...Array(N * N).keys()], R)) { if (over <= L.min) break; const v = start[k]; start[k] = 0; if (los(start.slice(), N, tekens, 2).n === 1) over--; else start[k] = v; }
  return { N, opl, start, tekens }; }

export function start(stage, api) {
  return puzzelKader(stage, api, {
    id: 'appelsperen', titel: 'Appels &amp; <b>Peren</b>', dagNiv: 2, niveaus: NIV, maak: maakBinair,
    kleur: { bg: 'linear-gradient(160deg,#fff6e6,#ffe7c7)', accent: '#e8590c', titel: '#d9480f', titel2: '#5c940d', ov: 'rgba(255,246,230,.97)' },
    uitleg: 'Tik op een vakje voor een 🍎, nog eens voor een 🍐. Nooit meer dan twee dezelfde naast of onder elkaar. In elke rij en kolom evenveel appels als peren. Bij <b>=</b> zijn twee buren gelijk, bij <b>×</b> zijn ze verschillend.',
    css: `.ap{position:absolute;inset:0;display:grid;gap:3px;background:#e9d8bd;border:3px solid #b98a4e;border-radius:14px;padding:3px}
.ap-c{background:#fffaf0;border-radius:8px;display:grid;place-items:center;cursor:pointer;line-height:1}
.ap-c.vast{background:#f1e4cc}.ap-c.fout{box-shadow:inset 0 0 0 3px #e03131;background:#ffe3e3}
.ap-t{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:#fff;border:2px solid #b98a4e;display:grid;place-items:center;font-weight:800;color:#7a5a2e;font-size:15px;pointer-events:none;z-index:2}
.ap-t.fout{background:#e03131;color:#fff;border-color:#e03131}`,
    bord(el, P, k) {
      const N = P.N; let g = P.start.slice(); const hist = [];
      el.innerHTML = `<div class="ap" style="grid-template-columns:repeat(${N},1fr);grid-template-rows:repeat(${N},1fr)">${g.map((_, i) => `<div class="ap-c${P.start[i] ? ' vast' : ''}" data-i="${i}"></div>`).join('')}</div>${P.tekens.map(t => `<div class="ap-t">${t.s}</div>`).join('')}`;
      const cellen = [...el.querySelectorAll('.ap-c')], tk = [...el.querySelectorAll('.ap-t')];
      function fouten() { const f = new Set(), tf = new Set(), h = N / 2;
        for (let r = 0; r < N; r++) for (const lijn of [[...Array(N)].map((_, i) => r * N + i), [...Array(N)].map((_, i) => i * N + r)]) {
          for (let i = 0; i + 2 < N; i++) { const [a, b, c] = [lijn[i], lijn[i + 1], lijn[i + 2]]; if (g[a] && g[a] === g[b] && g[a] === g[c]) { f.add(a); f.add(b); f.add(c); } }
          for (const v of [1, 2]) if (lijn.filter(q => g[q] === v).length > h) lijn.forEach(q => g[q] === v && f.add(q)); }
        P.tekens.forEach((t, i) => { if (g[t.a] && g[t.b] && ((t.s === '=') !== (g[t.a] === g[t.b]))) tf.add(i); }); return { f, tf }; }
      function teken() { const { f, tf } = fouten(); cellen.forEach((c, i) => { c.textContent = SYM[g[i]]; c.classList.toggle('fout', f.has(i)); }); tk.forEach((t, i) => t.classList.toggle('fout', tf.has(i))); }
      el.addEventListener('pointerdown', e => { const c = e.target.closest('.ap-c'); if (!c) return; e.preventDefault(); const i = +c.dataset.i; if (P.start[i]) { k.tik(180, .05, .03); return; }
        hist.push(g.slice()); g[i] = (g[i] + 1) % 3; k.tik(g[i] === 1 ? 620 : g[i] === 2 ? 520 : 360); teken(); k.knoppen(); k.klaar(); });
      teken();
      return {
        opgelost: () => g.every(v => v) && !fouten().f.size && !fouten().tf.size,
        kanTerug: () => hist.length > 0,
        terug() { if (hist.length) { g = hist.pop(); teken(); } },
        wis() { if (g.some((v, i) => v && !P.start[i])) { hist.push(g.slice()); g = P.start.slice(); teken(); } },
        hint() { let i = g.findIndex((v, j) => v && v !== P.opl[j]); if (i < 0) { // kies een leeg vakje met zo veel mogelijk gevulde buren
            let best = -1, bs = -1; g.forEach((v, j) => { if (v) return; const r = Math.floor(j / N), c = j % N; const s = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && g[a * N + b]).length; if (s > bs) { bs = s; best = j; } }); i = best; }
          if (i < 0) return false; hist.push(g.slice()); g[i] = P.opl[i]; teken(); cellen[i].animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], 400); return true; },
        maat(z) { const cel = (z - 6 - 6 - 3 * (N - 1)) / N; el.firstChild.style.fontSize = cel * .58 + 'px';
          P.tekens.forEach((t, i) => { const pos = q => [3 + 3 + (q % N) * (cel + 3) + cel / 2, 3 + 3 + Math.floor(q / N) * (cel + 3) + cel / 2]; const [x1, y1] = pos(t.a), [x2, y2] = pos(t.b); tk[i].style.left = (x1 + x2) / 2 + 'px'; tk[i].style.top = (y1 + y2) / 2 + 'px'; }); },
        _vul: () => { g = P.opl.slice(); teken(); },
      };
    },
  });
}
