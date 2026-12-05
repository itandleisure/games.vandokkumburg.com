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
// Bollen liggen in een rooster. Alleen buren (links, rechts, boven, onder) mogen samensmelten.
// De nieuwe bol komt op de plek van de bol die je als tweede aantikt.
const ROOSTER = { 5: [3, 2], 7: [3, 3], 9: [3, 3], 12: [4, 3] };
const magSamen = (a, b) => (a.plus !== b.plus) || (!a.plus && !b.plus && a.v === b.v);
function buren(kol, rij) { const n = kol * rij, B = []; for (let s = 0; s < n; s++) { const c = s % kol, r = Math.floor(s / kol), l = [];
  if (c > 0) l.push(s - 1); if (c < kol - 1) l.push(s + 1); if (r > 0) l.push(s - kol); if (r < rij - 1) l.push(s + kol); B.push(l); } return B; }
const sl = v => v ? (v.plus ? '+' : '') + v.v : '.';
// Zoekt een zet [van, naar] die naar een oplossing leidt; [] als er nog maar één bol is; null als het niet meer kan.
function zoek(vak, B, dood, teller) {
  const vol = vak.filter(Boolean).length; if (vol === 1) return []; const key = vak.map(sl).join(','); if (dood.has(key)) return null;
  if (teller && ++teller.n > teller.max) return null;
  for (let i = 0; i < vak.length; i++) { if (!vak[i]) continue; for (const j of B[i]) { const a = vak[i], b = vak[j]; if (!b || !magSamen(a, b)) continue;
    const nieuw = vak.slice(); nieuw[i] = null; nieuw[j] = { v: a.v + b.v, plus: false }; if (zoek(nieuw, B, dood, teller)) return [i, j]; } }
  dood.add(key); return null; }
function kanZet(vak, B) { for (let i = 0; i < vak.length; i++) if (vak[i]) for (const j of B[i]) if (vak[j] && magSamen(vak[i], vak[j])) return true; return false; }

export function maakSmelt(L, R) {
  const [kol, rij] = ROOSTER[L.K] || [Math.ceil(Math.sqrt(L.K)), Math.ceil(L.K / Math.ceil(Math.sqrt(L.K)))], n = kol * rij, B = buren(kol, rij);
  const starts = L.K <= 5 ? [10, 12, 14, 16, 18, 20, 24] : L.K <= 7 ? [24, 28, 32, 36, 40] : L.K <= 9 ? [36, 40, 48, 56, 64] : [48, 64, 72, 80, 96];
  let beste = null, besteScore = -1;
  // Achteruit bouwen vanaf één bol: telkens een bol splitsen in twee buren. Dan is er altijd een oplossing.
  for (let poging = 0; poging < 120; poging++) {
    const vak = Array(n).fill(null); vak[Math.floor(R() * n)] = { v: starts[Math.floor(R() * starts.length)], plus: false }; let aantal = 1;
    while (aantal < L.K) {
      const kand = []; for (let i = 0; i < n; i++) { const b = vak[i]; if (!b || b.plus || b.v < 2) continue; const leeg = B[i].filter(j => !vak[j]); if (leeg.length) kand.push([i, leeg]); }
      if (!kand.length) break; kand.sort((p, q) => vak[q[0]].v - vak[p[0]].v);
      const [i, leeg] = kand[Math.floor(R() * Math.min(3, kand.length))], j = leeg[Math.floor(R() * leeg.length)], v = vak[i].v;
      let d1, d2; if (v % 2 === 0 && R() < .55) { d1 = { v: v / 2, plus: false }; d2 = { v: v / 2, plus: false }; }
      else { const k = 1 + Math.floor(R() * Math.min(4, v - 1)); d1 = { v: v - k, plus: false }; d2 = { v: k, plus: true }; if (R() < .5) [d1, d2] = [d2, d1]; }
      vak[i] = d1; vak[j] = d2; aantal++;
    }
    if (aantal !== L.K) continue;
    const lijst = vak.filter(Boolean), plus = lijst.filter(b => b.plus).length; if (plus < 1 || plus > Math.ceil(L.K / 3)) continue;
    const tel = {}; for (const b of lijst) if (!b.plus) tel[b.v] = (tel[b.v] || 0) + 1;
    if (Math.max(...Object.values(tel)) > Math.ceil(L.K / 3)) continue;
    // hoe vaak loopt iemand vast die zomaar een mogelijke zet kiest?
    let vast = 0; const N = 16;
    for (let t = 0; t < N; t++) { let v = vak.slice();
      while (v.filter(Boolean).length > 1) { const par = []; for (let i = 0; i < n; i++) if (v[i]) for (const j of B[i]) if (v[j] && magSamen(v[i], v[j])) par.push([i, j]);
        if (!par.length) { vast++; break; } const [i, j] = par[Math.floor(R() * par.length)]; v = v.slice(); v[j] = { v: v[i].v + v[j].v, plus: false }; v[i] = null; } }
    const score = (L.kind ? 1 - Math.abs(vast / N - .15) : vast / N) + Object.keys(tel).length / L.K * .3 + R() * .15;
    if (score > besteScore) { beste = vak; besteScore = score; }
    if (poging > 20 && (L.kind ? besteScore > .9 : besteScore > .75)) break;
  }
  return { kol, rij, bollen: beste.map((b, slot) => b && { ...b, slot }).filter(Boolean) };
}

export function start(stage, api) {
  return puzzelKader(stage, api, {
    id: 'smeltbollen', titel: 'Smelt<b>bollen</b>', dagNiv: 2, niveaus: NIV, maak: maakSmelt,
    kleur: { bg: 'linear-gradient(160deg,#f0f4ff,#e0e7ff)', accent: '#4c6ef5', titel: '#4c6ef5', titel2: '#12b886', ov: 'rgba(240,244,255,.97)' },
    uitleg: 'Tik op twee bollen die <b>naast elkaar</b> liggen (links, rechts, boven of onder) om ze samen te smelten. De nieuwe bol komt op de plek van de tweede. Twee <b>gelijke</b> bollen worden één bol: 3 en 3 wordt 6. Een ruitje <b>+2</b> mag bij elke bol: 4 en +2 wordt 6. Smelt alles samen tot er nog maar één bol over is!',
    css: `.sm{position:absolute;inset:0;display:grid;place-items:center}
.sm-b{position:absolute;display:grid;place-items:center;border-radius:50%;font-weight:800;color:#22263a;cursor:pointer;transition:left .25s,top .25s,width .25s,height .25s,transform .15s;box-shadow:0 4px 0 rgba(0,0,0,.14),0 8px 14px rgba(30,40,80,.14),inset 0 -6px 10px rgba(0,0,0,.1);background-image:radial-gradient(circle at 32% 28%,rgba(255,255,255,.85),rgba(255,255,255,0) 38%)}
.sm-b.plus{border-radius:22%;transform:rotate(45deg)}.sm-b.plus span{transform:rotate(-45deg)}
.sm-b.kies{box-shadow:0 0 0 5px #22263a,0 4px 0 rgba(0,0,0,.12)}.sm-b.plus.kies{transform:rotate(45deg) scale(1.08)}
.sm-b.schud{animation:smS .3s}@keyframes smS{25%{translate:-6px}75%{translate:6px}}
.sm-b.nieuw{animation:smN .35s}@keyframes smN{0%{scale:.4}70%{scale:1.15}100%{scale:1}}`,
    bord(el, P, k) {
      const K = P.bollen.length, kol = P.kol || 3, rij = P.rij || Math.ceil(K / kol), B = buren(kol, rij); let id = 0;
      let lijst = P.bollen.map((b, i) => ({ ...b, slot: b.slot ?? i, id: id++ }));
      const vakken = () => { const v = Array(kol * rij).fill(null); for (const b of lijst) v[b.slot] = b; return v; };
      const naast = (a, b) => B[a.slot].includes(b.slot); const hist = []; let kies = null, z = 300;
      el.innerHTML = '<div class="sm"></div>'; const veld = el.firstChild;
      const maxV = P.bollen.reduce((s, b) => s + b.v, 0);
      function teken(nieuwId) { veld.innerHTML = ''; const cw = z / kol, chh = z / rij;
        for (const b of lijst) { const d = document.createElement('div'); const f = .42 + .5 * Math.min(1, Math.log2(b.v + 1) / Math.log2(maxV + 1)); const s = Math.min(cw, chh) * (b.plus ? .5 : f);
          d.className = 'sm-b' + (b.plus ? ' plus' : '') + (kies === b.id ? ' kies' : '') + (nieuwId === b.id ? ' nieuw' : ''); d.dataset.id = b.id;
          d.style.cssText = `left:${(b.slot % kol + .5) * cw - s / 2}px;top:${(Math.floor(b.slot / kol) + .5) * chh - s / 2}px;width:${s}px;height:${s}px;background-color:${b.plus ? '#e599f7' : kleur(b.v)};font-size:${Math.max(14, s * .36)}px`;
          d.innerHTML = `<span>${b.plus ? '+' : ''}${b.v}</span>`; veld.appendChild(d); } }
      function smelt(a, b) { hist.push(lijst.map(q => ({ ...q }))); const nieuw = { v: a.v + b.v, plus: false, slot: b.slot, id: id++ }; lijst = lijst.filter(q => q !== a && q !== b).concat([nieuw]); kies = null;
        k.tik(400 + Math.min(800, nieuw.v * 20), .12, .08); teken(nieuw.id); k.knoppen();
        if (lijst.length > 1 && !kanZet(vakken(), B)) k.meld('Vast! Tik op ↶ Terug'); k.klaar(); }
      el.addEventListener('pointerdown', e => { const d = e.target.closest('.sm-b'); if (!d) { kies = null; teken(); return; } e.preventDefault(); const b = lijst.find(q => q.id === +d.dataset.id);
        if (kies === null) { kies = b.id; k.tik(500, .04, .04); teken(); return; } if (kies === b.id) { kies = null; teken(); return; }
        const a = lijst.find(q => q.id === kies); if (!naast(a, b)) { d.classList.add('schud'); k.tik(160, .15, .06); k.meld('Die liggen niet naast elkaar. Alleen buren smelten samen.'); kies = null; setTimeout(() => teken(), 300); return; }
        if (magSamen(a, b)) smelt(a, b); else { d.classList.add('schud'); k.tik(160, .15, .06); k.meld(a.plus && b.plus ? 'Twee ruitjes smelten niet samen' : `${a.v} en ${b.v} zijn niet gelijk, dat kan niet`); kies = null; setTimeout(() => teken(), 300); } });
      teken();
      return {
        opgelost: () => lijst.length === 1,
        kanTerug: () => hist.length > 0,
        terug() { if (hist.length) { lijst = hist.pop(); kies = null; teken(); } },
        wis() { if (hist.length) { lijst = hist[0]; hist.length = 0; kies = null; teken(); } },
        hint() { const v = vakken(), st = zoek(v, B, new Set()); if (!st) { k.meld('Zo lukt het niet meer. Ga eerst terug.'); return false; } if (!st.length) return false; smelt(v[st[0]], v[st[1]]); return true; },
        maat(nz) { z = nz; teken(); },
        _vul: () => { while (lijst.length > 1) { const v = vakken(), st = zoek(v, B, new Set()); if (!st) break; const a = v[st[0]], b = v[st[1]]; lijst = lijst.filter(q => q !== a && q !== b).concat([{ v: a.v + b.v, plus: false, slot: b.slot, id: id++ }]); } teken(); },
      };
    },
  });
}
