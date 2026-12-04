/* Smeltbollen: tik twee bollen aan om ze samen te smelten. Twee gelijke bollen worden één bol
   met de som. Een ruitje +n smelt met elke bol. Hou aan het eind precies één bol over. Met dagpuzzel. */
import { puzzelKader } from './kader.js';
const NIV = [
  { n: 'Makkelijk', sub: '5 bollen, voor kinderen', kind: 1, K: 5 },
  { n: 'Gewoon', sub: '7 bollen', K: 7 },
  { n: 'Moeilijk', sub: '9 bollen', K: 9 },
  { n: 'Expert', sub: '12 bollen', K: 12 },
];
const KL = ['#a5b4fc', '#7dd3fc', '#5eead4', '#86efac', '#fde68a', '#fdba74', '#fca5a5', '#f9a8d4', '#c4b5fd'];
const kleur = v => KL[Math.min(KL.length - 1, Math.floor(Math.log2(Math.max(1, v))))];
export function maakSmelt(L, R) {
  // Een goede puzzel: verschillende getallen (niet bijna alleen enen), een paar ruitjes,
  // en vanaf Gewoon ook valkuilen: wie zomaar wat samensmelt, loopt vaak vast.
  const starts = L.K <= 5 ? [10, 12, 14, 16, 18, 20, 24] : L.K <= 7 ? [24, 28, 32, 36, 40] : L.K <= 9 ? [36, 40, 48, 56, 64] : [48, 64, 72, 80, 96];
  let beste = null, besteScore = -1;
  for (let poging = 0; poging < 400; poging++) {
    let lijst = [{ v: starts[Math.floor(R() * starts.length)], plus: false }];
    while (lijst.length < L.K) {
      const kand = lijst.map((b, i) => i).filter(i => !lijst[i].plus && lijst[i].v >= 2).sort((i, j) => lijst[j].v - lijst[i].v);
      if (!kand.length) break;
      const i = kand[Math.floor(R() * Math.min(2, kand.length))], b = lijst[i];
      if (b.v % 2 === 0 && R() < .6) lijst.splice(i, 1, { v: b.v / 2, plus: false }, { v: b.v / 2, plus: false });
      else { const n = 1 + Math.floor(R() * Math.min(4, b.v - 1)); lijst.splice(i, 1, { v: b.v - n, plus: false }, { v: n, plus: true }); }
    }
    if (lijst.length !== L.K) continue;
    const plus = lijst.filter(b => b.plus).length; if (plus < 1 || plus > Math.ceil(L.K / 3)) continue;
    const tel = {}; for (const b of lijst) if (!b.plus) tel[b.v] = (tel[b.v] || 0) + 1;
    if (Math.max(...Object.values(tel)) > Math.ceil(L.K / 3)) continue;
    // hoe vaak loopt iemand vast die zomaar iets kiest?
    let vast = 0; const N = 24;
    for (let t = 0; t < N; t++) { let l = lijst.map(b => ({ ...b }));
      while (l.length > 1) { const par = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (magSamen(l[i], l[j])) par.push([i, j]);
        if (!par.length) { vast++; break; } const [i, j] = par[Math.floor(R() * par.length)]; l = l.filter((_, q) => q !== i && q !== j).concat([{ v: l[i].v + l[j].v, plus: false }]); } }
    const score = (L.kind ? 1 - Math.abs(vast / N - .1) : vast / N) + Object.keys(tel).length / L.K * .3 + R() * .15;
    if (score > besteScore) { beste = lijst; besteScore = score; }
    if (poging > 30 && (L.kind ? vast / N <= .25 : vast / N >= .45)) break;
  }
  for (let i = beste.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [beste[i], beste[j]] = [beste[j], beste[i]]; }
  return { bollen: beste };
}
const magSamen = (a, b) => (a.plus !== b.plus) || (!a.plus && !b.plus && a.v === b.v);
const sleutel = l => l.map(b => (b.plus ? '+' : '') + b.v).sort().join(',');
function zoekStap(lijst, dood = new Set()) { // geeft [i,j] die naar een oplossing leidt, of null
  if (lijst.length === 1) return []; const key = sleutel(lijst); if (dood.has(key)) return null;
  for (let i = 0; i < lijst.length; i++) for (let j = 0; j < lijst.length; j++) { if (i === j || !magSamen(lijst[i], lijst[j])) continue; if (lijst[i].plus && !lijst[j].plus) continue;
    const nieuw = lijst.filter((_, q) => q !== i && q !== j).concat([{ v: lijst[i].v + lijst[j].v, plus: false }]); const r = zoekStap(nieuw, dood); if (r) return [i, j]; }
  dood.add(key); return null; }

export function start(stage, api) {
  return puzzelKader(stage, api, {
    id: 'smeltbollen', titel: 'Smelt<b>bollen</b>', dagNiv: 2, niveaus: NIV, maak: maakSmelt,
    kleur: { bg: 'linear-gradient(160deg,#f0f4ff,#e0e7ff)', accent: '#4c6ef5', titel: '#4c6ef5', titel2: '#12b886', ov: 'rgba(240,244,255,.97)' },
    uitleg: 'Tik op twee bollen om ze samen te smelten. Twee <b>gelijke</b> bollen worden één bol: 3 en 3 wordt 6. Een ruitje <b>+2</b> mag bij elke bol: 4 en +2 wordt 6. Smelt alles samen tot er nog maar één bol over is!',
    css: `.sm{position:absolute;inset:0;display:grid;place-items:center}
.sm-b{position:absolute;display:grid;place-items:center;border-radius:50%;font-weight:800;color:#22263a;cursor:pointer;transition:left .25s,top .25s,width .25s,height .25s,transform .15s;box-shadow:0 4px 0 rgba(0,0,0,.12)}
.sm-b.plus{border-radius:22%;transform:rotate(45deg)}.sm-b.plus span{transform:rotate(-45deg)}
.sm-b.kies{box-shadow:0 0 0 5px #22263a,0 4px 0 rgba(0,0,0,.12)}.sm-b.plus.kies{transform:rotate(45deg) scale(1.08)}
.sm-b.schud{animation:smS .3s}@keyframes smS{25%{translate:-6px}75%{translate:6px}}
.sm-b.nieuw{animation:smN .35s}@keyframes smN{0%{scale:.4}70%{scale:1.15}100%{scale:1}}`,
    bord(el, P, k) {
      const K = P.bollen.length, kol = K <= 4 ? 2 : K <= 9 ? 3 : 4, rij = Math.ceil(K / kol); let id = 0;
      let lijst = P.bollen.map((b, i) => ({ ...b, slot: i, id: id++ })); const hist = []; let kies = null, z = 300;
      el.innerHTML = '<div class="sm"></div>'; const veld = el.firstChild;
      const maxV = P.bollen.reduce((s, b) => s + b.v, 0);
      function teken(nieuwId) { veld.innerHTML = ''; const cw = z / kol, chh = z / rij;
        for (const b of lijst) { const d = document.createElement('div'); const f = .42 + .5 * Math.min(1, Math.log2(b.v + 1) / Math.log2(maxV + 1)); const s = Math.min(cw, chh) * (b.plus ? .5 : f);
          d.className = 'sm-b' + (b.plus ? ' plus' : '') + (kies === b.id ? ' kies' : '') + (nieuwId === b.id ? ' nieuw' : ''); d.dataset.id = b.id;
          d.style.cssText = `left:${(b.slot % kol + .5) * cw - s / 2}px;top:${(Math.floor(b.slot / kol) + .5) * chh - s / 2}px;width:${s}px;height:${s}px;background:${b.plus ? '#e599f7' : kleur(b.v)};font-size:${Math.max(14, s * .36)}px`;
          d.innerHTML = `<span>${b.plus ? '+' : ''}${b.v}</span>`; veld.appendChild(d); } }
      function smelt(a, b) { hist.push(lijst.map(q => ({ ...q }))); const nieuw = { v: a.v + b.v, plus: false, slot: b.plus ? a.slot : b.slot, id: id++ }; lijst = lijst.filter(q => q !== a && q !== b).concat([nieuw]); kies = null;
        k.tik(400 + Math.min(800, nieuw.v * 20), .12, .08); teken(nieuw.id); k.knoppen();
        if (lijst.length > 1 && !lijst.some((p, i) => lijst.some((q, j) => i !== j && magSamen(p, q)))) k.meld('Vast! Tik op ↶ Terug'); k.klaar(); }
      el.addEventListener('pointerdown', e => { const d = e.target.closest('.sm-b'); if (!d) { kies = null; teken(); return; } e.preventDefault(); const b = lijst.find(q => q.id === +d.dataset.id);
        if (kies === null) { kies = b.id; k.tik(500, .04, .04); teken(); return; } if (kies === b.id) { kies = null; teken(); return; }
        const a = lijst.find(q => q.id === kies); if (magSamen(a, b)) smelt(a, b); else { d.classList.add('schud'); k.tik(160, .15, .06); k.meld(a.plus && b.plus ? 'Twee ruitjes kunnen niet samen' : `${a.v} en ${b.v} zijn niet gelijk, die smelten niet samen`); kies = null; setTimeout(() => teken(), 300); } });
      teken();
      return {
        opgelost: () => lijst.length === 1,
        kanTerug: () => hist.length > 0,
        terug() { if (hist.length) { lijst = hist.pop(); kies = null; teken(); } },
        wis() { if (hist.length) { lijst = hist[0]; hist.length = 0; kies = null; teken(); } },
        hint() { const st = zoekStap(lijst); if (!st) { k.meld('Zo lukt het niet meer. Ga eerst terug.'); return false; } if (!st.length) return false; smelt(lijst[st[0]], lijst[st[1]]); return true; },
        maat(nz) { z = nz; teken(); },
        _vul: () => { while (lijst.length > 1) { const st = zoekStap(lijst); if (!st) break; const a = lijst[st[0]], b = lijst[st[1]]; lijst = lijst.filter(q => q !== a && q !== b).concat([{ v: a.v + b.v, plus: false, slot: b.slot, id: id++ }]); } teken(); },
      };
    },
  });
}
