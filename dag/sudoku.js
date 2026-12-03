/* Zessudoku: kleine sudoku (4×4 voor kinderen, 6×6 voor groten) met notities, hint en dagpuzzel. */
import { puzzelKader } from './kader.js';
const NIV = [
  { n: '4×4 Makkelijk', sub: 'voor kinderen', kind: 1, N: 4, br: 2, bc: 2, weg: 7 },
  { n: '6×6 Makkelijk', N: 6, br: 2, bc: 3, weg: 16 },
  { n: '6×6 Gewoon', N: 6, br: 2, bc: 3, weg: 22 },
  { n: '6×6 Moeilijk', N: 6, br: 2, bc: 3, weg: 30 },
];
function schud(a, R) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function kan(g, N, br, bc, k, v) { const r = Math.floor(k / N), c = k % N; for (let i = 0; i < N; i++) { if (g[r * N + i] === v || g[i * N + c] === v) return false; }
  const r0 = r - r % br, c0 = c - c % bc; for (let i = 0; i < br; i++) for (let j = 0; j < bc; j++) if (g[(r0 + i) * N + c0 + j] === v) return false; return true; }
function vul(g, N, br, bc, R) { const k = g.indexOf(0); if (k < 0) return true; for (const v of schud([...Array(N)].map((_, i) => i + 1), R)) if (kan(g, N, br, bc, k, v)) { g[k] = v; if (vul(g, N, br, bc, R)) return true; g[k] = 0; } return false; }
function tel(g, N, br, bc, max = 2) { const k = g.indexOf(0); if (k < 0) return 1; let n = 0; for (let v = 1; v <= N; v++) if (kan(g, N, br, bc, k, v)) { g[k] = v; n += tel(g, N, br, bc, max - n); g[k] = 0; if (n >= max) break; } return n; }
export function maakSudoku(L, R) { const { N, br, bc } = L; const opl = Array(N * N).fill(0); vul(opl, N, br, bc, R); const g = opl.slice(); let weg = 0;
  for (const k of schud([...Array(N * N).keys()], R)) { if (weg >= L.weg) break; const v = g[k]; g[k] = 0; if (tel(g.slice(), N, br, bc) === 1) weg++; else g[k] = v; }
  return { N, br, bc, opl, start: g }; }

export function start(stage, api) {
  return puzzelKader(stage, api, {
    id: 'zessudoku', titel: 'Zes<b>sudoku</b>', dagNiv: 2, niveaus: NIV, maak: maakSudoku,
    kleur: { bg: 'linear-gradient(160deg,#eefaf3,#d6f0e2)', accent: '#1f8a4c', titel: '#1f8a4c', titel2: '#e8590c', ov: 'rgba(238,250,243,.97)' },
    uitleg: 'Vul elk vakje met een cijfer. In elke rij, elke kolom en elk dik omrand blok staat ieder cijfer precies één keer. Tik op een vakje en dan op een cijfer.',
    css: `.sd{display:grid;width:100%;height:100%;background:#22263a;border:3px solid #22263a;border-radius:12px;overflow:hidden;gap:1px}
.sd-c{background:#fff;display:grid;place-items:center;font-weight:700;color:#2f6fd8;position:relative;cursor:pointer}
.sd-c.vast{color:#22263a;font-weight:800;background:#f4f6fa}.sd-c.rb{border-right:2px solid #22263a}.sd-c.ob{border-bottom:2px solid #22263a}
.sd-c.zelfde{background:#e6f0ff}.sd-c.vast.zelfde{background:#dde7f7}.sd-c.kies{background:#ffe08a!important}.sd-c.fout{color:#e03131}.sd-c.fout.vast{color:#e03131}
.sd-n{position:absolute;inset:2px;display:grid;font-size:.32em;color:#6a7088;font-weight:700;place-items:center}
.sd-pad{display:grid;gap:6px;width:100%}.sd-pad button{border:0;border-radius:14px;background:#fff;box-shadow:0 4px 0 rgba(0,0,0,.14);font-size:clamp(20px,5vmin,28px);font-weight:800;color:#22263a;min-height:48px}
.sd-pad .sd-not{font-size:15px}.sd-pad .sd-not.aan{background:#1f8a4c;color:#fff}`,
    bord(el, P, k) {
      const { N, br, bc, opl } = P; let g = P.start.slice(), noten = Array.from({ length: N * N }, () => new Set()), kies = g.indexOf(0), notMode = false; const hist = [];
      el.innerHTML = `<div class="sd" style="grid-template-columns:repeat(${N},1fr);grid-template-rows:repeat(${N},1fr)">${g.map((v, i) => `<div class="sd-c${P.start[i] ? ' vast' : ''}${(i % N) % bc === bc - 1 && i % N < N - 1 ? ' rb' : ''}${Math.floor(i / N) % br === br - 1 && Math.floor(i / N) < N - 1 ? ' ob' : ''}" data-i="${i}"></div>`).join('')}</div>`;
      k.pad.innerHTML = `<div class="sd-pad" style="grid-template-columns:repeat(${Math.ceil((N + 1) / 2)},1fr)">${[...Array(N)].map((_, i) => `<button data-v="${i + 1}">${i + 1}</button>`).join('')}<button class="sd-not">✏️ Notities</button></div>`;
      const cellen = [...el.querySelectorAll('.sd-c')];
      const fout = i => { const v = g[i]; if (!v) return false; const r = Math.floor(i / N), c = i % N; for (let j = 0; j < N * N; j++) { if (j === i || g[j] !== v) continue; const r2 = Math.floor(j / N), c2 = j % N; if (r2 === r || c2 === c || (Math.floor(r2 / br) === Math.floor(r / br) && Math.floor(c2 / bc) === Math.floor(c / bc))) return true; } return false; };
      function teken() { const kv = kies >= 0 ? g[kies] : 0;
        cellen.forEach((c, i) => { c.classList.toggle('kies', i === kies); c.classList.toggle('zelfde', kv && g[i] === kv && i !== kies); c.classList.toggle('fout', fout(i));
          if (g[i]) c.textContent = g[i]; else c.innerHTML = noten[i].size ? `<div class="sd-n" style="grid-template-columns:repeat(${bc},1fr)">${[...Array(N)].map((_, v) => `<span>${noten[i].has(v + 1) ? v + 1 : ''}</span>`).join('')}</div>` : ''; });
        k.pad.querySelector('.sd-not').classList.toggle('aan', notMode); }
      function zet(v) { if (kies < 0 || P.start[kies]) return; hist.push([kies, g[kies], new Set(noten[kies])]);
        if (notMode && v) { if (g[kies]) return; noten[kies].has(v) ? noten[kies].delete(v) : noten[kies].add(v); }
        else { g[kies] = g[kies] === v ? 0 : v; if (v) { // haal notities met dit cijfer weg bij buren
            const r = Math.floor(kies / N), c = kies % N; for (let j = 0; j < N * N; j++) { const r2 = Math.floor(j / N), c2 = j % N; if (r2 === r || c2 === c || (Math.floor(r2 / br) === Math.floor(r / br) && Math.floor(c2 / bc) === Math.floor(c / bc))) noten[j].delete(v); } } }
        k.tik(fout(kies) ? 200 : 520); teken(); k.knoppen(); k.klaar(); }
      el.addEventListener('pointerdown', e => { const c = e.target.closest('.sd-c'); if (!c) return; kies = +c.dataset.i; k.tik(400, .03, .03); teken(); });
      k.pad.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('sd-not')) { notMode = !notMode; teken(); return; } zet(+b.dataset.v); });
      teken();
      return {
        opgelost: () => g.every((v, i) => v === opl[i]),
        kanTerug: () => hist.length > 0,
        terug() { const h = hist.pop(); if (!h) return; g[h[0]] = h[1]; noten[h[0]] = h[2]; kies = h[0]; teken(); },
        wis() { if (kies >= 0 && !P.start[kies] && (g[kies] || noten[kies].size)) { hist.push([kies, g[kies], new Set(noten[kies])]); g[kies] = 0; noten[kies].clear(); teken(); } },
        hint() { let i = kies >= 0 && g[kies] !== opl[kies] ? kies : g.findIndex((v, j) => v && v !== opl[j]); if (i < 0) i = g.findIndex(v => !v); if (i < 0) return false;
          hist.push([i, g[i], new Set(noten[i])]); g[i] = opl[i]; noten[i].clear(); kies = i; teken(); k.meld(g[i] !== 0 ? 'Hier hoort een ' + opl[i] : ''); return true; },
        toets(e) { if (/^[1-9]$/.test(e.key) && +e.key <= N) zet(+e.key); else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') this.wis();
          else if (e.key.startsWith('Arrow')) { if (kies < 0) kies = 0; const r = Math.floor(kies / N), c = kies % N; const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]; kies = ((r + d[0] + N) % N) * N + (c + d[1] + N) % N; teken(); e.preventDefault(); }
          else if (e.key === 'n') { notMode = !notMode; teken(); } },
        maat(z) { el.firstChild.style.fontSize = (z / N * .5) + 'px'; },
        _vul: () => { g = opl.slice(); teken(); },
      };
    },
  });
}
