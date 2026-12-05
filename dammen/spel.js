/* Dammen: internationale regels op een bord van 10x10 (of 8x8 voor een korter potje).
   Slaan is verplicht en je moet de meeste stukken slaan. Schijven slaan vooruit en achteruit,
   dammen mogen ver over het bord. Tegen de computer in 4 niveaus of met z'n tweeën. Eigen ontwerp. */
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

/* ---------- motor ---------- */
function nieuwBord(N) {
  const b = new Int8Array(N * N), rijen = N === 10 ? 4 : 3;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if ((r + c) % 2) { if (r < rijen) b[r * N + c] = -1; else if (r >= N - rijen) b[r * N + c] = 1 }
  return b;
}
function zetten(b, N, z) {
  // slagen
  let slag = [], max = 0;
  for (let f = 0; f < N * N; f++) {
    const p = b[f]; if (p * z <= 0) continue;
    const koning = Math.abs(p) === 2; b[f] = 0;
    const dfs = (pos, pad, caps) => {
      let verder = false; const r = (pos / N) | 0, c = pos % N;
      for (const [dr, dc] of DIRS) {
        if (!koning) {
          const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
          if (r2 < 0 || r2 >= N || c2 < 0 || c2 >= N) continue;
          const mid = r1 * N + c1, land = r2 * N + c2;
          if (b[mid] * z < 0 && !caps.includes(mid) && b[land] === 0) { verder = true; dfs(land, pad.concat(land), caps.concat(mid)) }
        } else {
          let rr = r + dr, cc = c + dc;
          while (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc] === 0) { rr += dr; cc += dc }
          if (rr < 0 || rr >= N || cc < 0 || cc >= N) continue;
          const mid = rr * N + cc; if (b[mid] * z >= 0 || caps.includes(mid)) continue;
          rr += dr; cc += dc;
          while (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc] === 0) { const land = rr * N + cc; verder = true; dfs(land, pad.concat(land), caps.concat(mid)); rr += dr; cc += dc }
        }
      }
      if (!verder && caps.length) {
        if (caps.length > max) { max = caps.length; slag = [] }
        if (caps.length === max) slag.push({ f, t: pos, pad, caps });
      }
    };
    dfs(f, [], []); b[f] = p;
  }
  if (slag.length) {
    const gezien = new Set(), uniek = [];
    for (const m of slag) { const k = m.f + '>' + m.t + ':' + m.caps.slice().sort((a, b) => a - b).join(','); if (!gezien.has(k)) { gezien.add(k); uniek.push(m) } }
    return uniek;
  }
  const ms = [];
  for (let f = 0; f < N * N; f++) {
    const p = b[f]; if (p * z <= 0) continue; const r = (f / N) | 0, c = f % N;
    if (Math.abs(p) === 1) {
      for (const dc of [-1, 1]) { const rr = r - z, cc = c + dc; if (rr < 0 || rr >= N || cc < 0 || cc >= N) continue; const t = rr * N + cc; if (!b[t]) ms.push({ f, t, pad: [t], caps: [] }) }
    } else for (const [dr, dc] of DIRS) {
      let rr = r + dr, cc = c + dc;
      while (rr >= 0 && rr < N && cc >= 0 && cc < N && !b[rr * N + cc]) { const t = rr * N + cc; ms.push({ f, t, pad: [t], caps: [] }); rr += dr; cc += dc }
    }
  }
  return ms;
}
function speelOp(b, N, m) {
  const p = b[m.f]; b[m.f] = 0; for (const x of m.caps) b[x] = 0;
  const r = (m.t / N) | 0;
  b[m.t] = (p === 1 && r === 0) ? 2 : (p === -1 && r === N - 1) ? -2 : p;
}
function waardeer(b, N, z) {
  let s = 0, wit = 0, zw = 0;
  for (let i = 0; i < N * N; i++) {
    const p = b[i]; if (!p) continue; const r = (i / N) | 0, c = i % N;
    const midden = (c >= 2 && c <= N - 3) ? 4 : 0;
    if (p === 1) { s += 100 + (N - 1 - r) * 4 + midden + (r === N - 1 ? 6 : 0); wit++ }
    else if (p === 2) { s += 330; wit++ }
    else if (p === -1) { s -= 100 + r * 4 + midden + (r === 0 ? 6 : 0); zw++ }
    else { s -= 330; zw++ }
  }
  // ruilen is goed als je voor staat
  if (wit !== zw) s += (wit - zw) * 600 / (wit + zw + 4);
  return s * z;
}
function zoek(b, N, z, opties) {
  const { diepte, tijd = 1500, ruis = 0 } = opties;
  const eind = Date.now() + tijd; let knopen = 0, gestopt = false;
  function nega(bb, zz, d, a, be, ply) {
    if ((++knopen & 511) === 0 && Date.now() > eind) gestopt = true;
    if (gestopt) return 0;
    const ms = zetten(bb, N, zz);
    if (!ms.length) return -100000 + ply;
    const slaan = ms[0].caps.length > 0;
    if (d <= 0 && (!slaan || d < -6)) return waardeer(bb, N, zz);
    if (slaan) ms.sort((x, y) => y.caps.length - x.caps.length);
    let best = -1e9;
    for (const m of ms) {
      const kb = bb.slice(); speelOp(kb, N, m);
      const v = -nega(kb, -zz, d - 1, -be, -a, ply + 1); if (gestopt) return 0;
      if (v > best) best = v; if (v > a) a = v; if (a >= be) break;
    }
    return best;
  }
  let wortel = zetten(b, N, z); if (!wortel.length) return null;
  if (wortel.length === 1) return wortel[0];
  let beste = wortel[0];
  for (let d = 1; d <= diepte; d++) {
    let best = -1e9, bz = null; const sc = [];
    for (const m of wortel) {
      const kb = b.slice(); speelOp(kb, N, m);
      let v = -nega(kb, -z, d - 1, -1e9, 1e9, 1); if (gestopt) break;
      if (ruis) v += (Math.random() - .5) * 2 * ruis;
      sc.push([v, m]); if (v > best) { best = v; bz = m }
    }
    if (gestopt && d > 1) break;
    if (bz) beste = bz;
    wortel = sc.sort((x, y) => y[0] - x[0]).map(x => x[1]).concat(wortel.filter(m => !sc.some(s => s[1] === m)));
    if (Math.abs(best) > 90000) break;
  }
  return beste;
}

const NIVEAUS = [
  { n: 'Beginner', s: 'let nog niet goed op', d: 1, ruis: 120, gok: .4 },
  { n: 'Makkelijk', s: 'kijkt 2 zetten vooruit', d: 2, ruis: 30 },
  { n: 'Gewoon', s: 'een echte tegenstander', d: 4, ruis: 6 },
  { n: 'Moeilijk', s: 'denkt diep na', d: 10, tijd: 2200 },
];
const KROON = `<svg viewBox="0 0 24 24" class="dm-kr"><path d="M3 17l-1-10 5.5 4L12 4l4.5 7L22 7l-1 10z"/><rect x="3" y="18.5" width="18" height="2.6" rx="1"/></svg>`;

export function start(stage, api) {
  const store = api.store, ik = () => (api.speler ? api.speler() : 'Jij');
  const wrap = document.createElement('div'); wrap.className = 'dm';
  wrap.innerHTML = `<style>
.dm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:14px;padding:8px;background:radial-gradient(circle at 80% 10%,rgba(255,255,255,.14),transparent 40%),linear-gradient(160deg,#1f4a3a,#0f2a20);color:#fff;font-family:"Baloo 2","Chakra Petch",system-ui,sans-serif;user-select:none;-webkit-user-select:none;overflow:hidden}
.dm.staand{flex-direction:column;gap:8px}
.dm-zij{display:flex;flex-direction:column;gap:8px;align-items:stretch;width:min(220px,26vw)}
.dm.staand .dm-zij{flex-direction:row;flex-wrap:wrap;justify-content:center;width:100%;max-width:640px}
.dm-sp{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.08);border-radius:14px;padding:6px 10px;font-weight:800;font-size:clamp(14px,2.2vw,18px);border:2px solid transparent;min-width:0}
.dm.staand .dm-sp{flex:1}
.dm-sp.aan{border-color:#ffcf33;background:rgba(255,207,51,.16)}
.dm-sp i{width:20px;height:20px;border-radius:50%;flex:none;box-shadow:inset 0 -3px 0 rgba(0,0,0,.3)}
.dm-sp span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dm-sp small{font-weight:600;opacity:.8;display:block;font-size:.75em;line-height:1}
.dm-sp em{font-style:normal;font-size:.9em;opacity:.9}
.dm-bord{position:relative;display:grid;border-radius:6px;overflow:hidden;box-shadow:0 0 0 6px #5a3a22,0 0 0 9px #2e1d10,0 12px 30px rgba(0,0,0,.5);touch-action:manipulation;flex:none}
.dm-v{position:relative;display:flex;align-items:center;justify-content:center}
.dm-v.l{background:#f3e3c3}.dm-v.d{background:#8b5a3c}
.dm-v.laatst{background:#a8753e}.dm-v.pad{background:#5f8f5a}
.dm-v .stip{position:absolute;width:32%;height:32%;border-radius:50%;background:rgba(255,230,120,.75);pointer-events:none;box-shadow:0 0 0 3px rgba(0,0,0,.2)}
.dm-v .tip{position:absolute;inset:0;box-shadow:inset 0 0 0 4px #ffcf33;pointer-events:none}
.dm-s{width:80%;height:80%;border-radius:50%;position:relative;display:flex;align-items:center;justify-content:center;pointer-events:none;transition:transform .2s ease-out}
.dm-s.w{background:radial-gradient(circle at 35% 30%,#fff 0,#f4ead8 45%,#cdbb9a 100%);box-shadow:0 3px 0 #8f7a58,0 5px 6px rgba(0,0,0,.4),inset 0 0 0 3px rgba(0,0,0,.06),inset 0 0 0 7px rgba(255,255,255,.5),inset 0 0 0 8px rgba(0,0,0,.08)}
.dm-s.z{background:radial-gradient(circle at 35% 30%,#6a5c52 0,#2c2420 50%,#14100d 100%);box-shadow:0 3px 0 #000,0 5px 6px rgba(0,0,0,.45),inset 0 0 0 7px rgba(255,255,255,.06),inset 0 0 0 8px rgba(0,0,0,.4)}
.dm-s.sel{outline:4px solid #2f9cff;outline-offset:2px}
.dm-s.kan{box-shadow:0 0 0 3px #ffcf33,0 3px 0 #000,0 5px 6px rgba(0,0,0,.4)}
.dm-s.weg{opacity:.35;transform:scale(.8)}
.dm-kr{width:58%;height:58%}.dm-s.w .dm-kr{fill:#c4860c}.dm-s.z .dm-kr{fill:#ffcf33}
.dm-knop{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.dm:not(.staand) .dm-knop{flex-direction:column}
.dm-k{border:0;border-radius:14px;padding:8px 14px;font-weight:800;font-size:clamp(14px,2.2vw,17px);background:linear-gradient(#fff,#e7efe9);color:#173a2c;box-shadow:0 4px 0 rgba(0,0,0,.35);min-height:42px;font-family:inherit}
.dm-k:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.35)}.dm-k:disabled{opacity:.4}
.dm-msg{min-height:1.4em;text-align:center;font-weight:800;font-size:clamp(15px,2.4vw,20px);color:#ffcf33}
.dm.staand .dm-msg{width:100%}
.dm-denk{display:inline-block;width:.9em;height:.9em;border:3px solid #ffcf33;border-right-color:transparent;border-radius:50%;animation:dmd .8s linear infinite;vertical-align:-2px;margin-right:6px}
@keyframes dmd{to{transform:rotate(360deg)}}
</style><div class="dm-zij dm-a"></div><div class="dm-bord"></div><div class="dm-zij dm-b"></div>`;
  stage.appendChild(wrap);
  const bordEl = wrap.querySelector('.dm-bord'), zijA = wrap.querySelector('.dm-a'), zijB = wrap.querySelector('.dm-b');
  const ov = api.overlay(stage, ''); ov.hidden = true;

  let N = +store.get('dam_n', 10) === 8 ? 8 : 10, b = null, zij = 1, modus = 'c', lvl = +store.get('dam_lvl', 1) || 0, mensKleur = 1, namen = ['Wit', 'Zwart'];
  let ms = [], sel = -1, stap = [], hist = [], stand = {}, laatst = null, klaar = false, denkt = false, anim = false, tipZet = null, gestopt = false, nr = 0, damZetten = 0, score = [0, 0, 0], bericht = '', omgedraaid = false;
  const geluid = (f, d = .07, t = 'triangle') => { if (api.beep && (!api.geluid || api.geluid())) try { api.beep(f, d, t) } catch (e) { } };
  const naam = z => modus === 'c' ? (z === mensKleur ? ik() : 'Computer') : namen[z > 0 ? 0 : 1];
  const tel = z => { let n = 0, k = 0; for (const p of b) if (p * z > 0) { n++; if (Math.abs(p) === 2) k++ } return [n, k] };

  function maat() {
    const W = stage.clientWidth, H = stage.clientHeight, staand = H > W * 1.05;
    wrap.classList.toggle('staand', staand);
    const n = staand ? Math.floor(Math.min(W - 28, H - 190)) : Math.floor(Math.min(H - 30, W - 2 * Math.min(220, W * .26) - 60));
    const s = Math.max(200, Math.floor(n / N) * N);
    bordEl.style.width = bordEl.style.height = s + 'px';
    bordEl.style.gridTemplateColumns = bordEl.style.gridTemplateRows = `repeat(${N},1fr)`;
  }
  const ro = new ResizeObserver(maat); ro.observe(stage);

  function kandidaten() { return ms.filter(m => m.f === sel && stap.every((s, i) => m.pad[i] === s)) }
  function teken(bb = b, extra = {}) {
    const kand = sel >= 0 ? kandidaten() : [], volgende = new Set(kand.map(m => m.pad[stap.length]).filter(x => x != null));
    const eindDoel = new Set(kand.map(m => m.t));
    const kan = new Set(!klaar && !denkt && !anim && sel < 0 && ms.length && ms[0].caps.length && (modus !== 'c' || zij === mensKleur) ? ms.map(m => m.f) : []);
    const weg = new Set(extra.weg || []), padSet = new Set(stap);
    const pos = stap.length ? stap[stap.length - 1] : -1;
    let h = '';
    for (let v = 0; v < N * N; v++) {
      const i = omgedraaid ? N * N - 1 - v : v, r = (i / N) | 0, c = i % N, donker = (r + c) % 2;
      const cls = ['dm-v', donker ? 'd' : 'l'];
      if (laatst && !extra.weg && (laatst.f === i || laatst.t === i)) cls.push('laatst');
      if (padSet.has(i) || i === sel && stap.length) cls.push('pad');
      let p = bb[i];
      if (stap.length && i === sel) p = 0;
      if (stap.length && i === pos) p = bb[sel];
      const st = p ? `<div class="dm-s ${p > 0 ? 'w' : 'z'}${i === sel && !stap.length || i === pos ? ' sel' : ''}${kan.has(i) ? ' kan' : ''}${weg.has(i) ? ' weg' : ''}">${Math.abs(p) === 2 ? KROON : ''}</div>` : '';
      h += `<div class="${cls.join(' ')}" data-i="${i}">${st}${volgende.has(i) || (eindDoel.has(i) && !p) ? '<i class="stip"></i>' : ''}${tipZet && (tipZet.f === i || tipZet.t === i) ? '<i class="tip"></i>' : ''}</div>`;
    }
    bordEl.innerHTML = h;
    zijPanelen();
  }
  function spelerHtml(z) {
    const [n, k] = tel(z);
    return `<div class="dm-sp ${zij === z && !klaar ? 'aan' : ''}"><i style="background:${z > 0 ? '#f4ead8' : '#2c2420'}"></i><span>${esc(naam(z))}<small>${z > 0 ? 'wit' : 'zwart'}${modus === 'c' && z !== mensKleur ? ' · ' + NIVEAUS[lvl].n.toLowerCase() : ''} · ${n} stuk${n === 1 ? '' : 'ken'}${k ? `, ${k} dam` : ''}</small></span></div>`;
  }
  function zijPanelen() {
    const boven = omgedraaid ? 1 : -1, onder = -boven, staand = wrap.classList.contains('staand');
    const knoppen = `<div class="dm-knop"><button class="dm-k" data-a="terug" ${hist.length && !denkt && !klaar && !anim ? '' : 'disabled'}>↶ Terug</button><button class="dm-k" data-a="tip" ${klaar || denkt || anim || (modus === 'c' && zij !== mensKleur) ? 'disabled' : ''}>💡 Tip</button><button class="dm-k" data-a="menu">Menu</button></div>`;
    const msg = `<div class="dm-msg">${denkt ? '<span class="dm-denk"></span>Computer denkt na…' : bericht}</div>`;
    if (staand) { zijA.innerHTML = spelerHtml(boven); zijB.innerHTML = spelerHtml(onder) + msg + knoppen }
    else { zijA.innerHTML = spelerHtml(boven) + msg; zijB.innerHTML = spelerHtml(onder) + knoppen }
  }
  wrap.addEventListener('click', e => {
    const k = e.target.closest('[data-a]'); if (!k || k.disabled) return;
    const a = k.dataset.a;
    if (a === 'menu') return menu();
    if (a === 'tip') { tipZet = zoek(b, N, zij, { diepte: 4, tijd: 800 }); sel = -1; stap = []; teken(); geluid(880, .1, 'sine'); return }
    if (a === 'terug') {
      const n = modus === 'c' ? (zij === mensKleur ? 2 : 1) : 1;
      for (let i = 0; i < n && hist.length; i++) { const h = hist.pop(); if (h.key) stand[h.key]--; b = h.b; zij = h.zij; damZetten = h.dz; laatst = h.laatstVoor }
      sel = -1; stap = []; tipZet = null; bericht = ''; ms = zetten(b, N, zij); teken();
      if (modus === 'c' && zij !== mensKleur) computer();
    }
  });
  bordEl.addEventListener('click', e => {
    const v = e.target.closest('[data-i]'); if (!v || klaar || denkt || anim) return;
    if (modus === 'c' && zij !== mensKleur) return;
    const i = +v.dataset.i;
    if (sel >= 0) {
      const kand = kandidaten();
      // direct naar het eindpunt getikt?
      const naarEind = kand.filter(m => m.t === i && (m.pad.length > stap.length));
      if (naarEind.length && new Set(naarEind.map(m => m.caps.slice().sort().join(','))).size === 1 && !kand.some(m => m.pad[stap.length] === i && m.t !== i)) return speel(naarEind[0]);
      const verder = kand.filter(m => m.pad[stap.length] === i);
      if (verder.length) {
        stap.push(i); geluid(600, .04);
        const af = verder.filter(m => m.pad.length === stap.length);
        if (af.length && verder.length === af.length) return speel(af[0]);
        teken(); return;
      }
    }
    if (b[i] * zij > 0) {
      if (!ms.some(m => m.f === i)) { bericht = ms[0] && ms[0].caps.length ? 'Je moet slaan! (met de meeste stukken)' : 'Dit stuk kan niet bewegen'; sel = -1; stap = []; geluid(200, .12, 'square'); teken(); return }
      sel = sel === i && !stap.length ? -1 : i; stap = []; bericht = ''; geluid(520, .04); teken(); return;
    }
    if (sel >= 0) { sel = -1; stap = []; teken() }
  });
  function speel(m) {
    hist.push({ b: b.slice(), zij, laatstVoor: laatst, key: null, dz: damZetten });
    const voor = b.slice(); const dam = Math.abs(b[m.f]) === 2;
    anim = true; sel = m.f; stap = []; tipZet = null;
    const z = zij; const nrNu = ++nr;
    // stap voor stap laten zien
    let k = 0; const weg = [];
    const volgende = () => {
      if (gestopt || nrNu !== nr) return;
      if (k < m.pad.length) {
        stap = m.pad.slice(0, k + 1); if (m.caps[k] != null) weg.push(m.caps[k]);
        teken(voor, { weg }); geluid(m.caps.length ? 300 + k * 60 : 440, .06, m.caps.length ? 'sawtooth' : 'triangle'); k++;
        setTimeout(volgende, m.caps.length ? 260 : 120); return;
      }
      speelOp(b, N, m); sel = -1; stap = []; anim = false; laatst = m;
      damZetten = (dam && !m.caps.length) ? damZetten + 1 : 0;
      zij = -z; ms = zetten(b, N, zij);
      const key = b.join('') + zij; stand[key] = (stand[key] || 0) + 1; hist[hist.length - 1].key = key;
      bericht = '';
      if (!ms.length) { klaar = true; const [n] = tel(zij); bericht = n ? 'Geen zet meer mogelijk!' : 'Alle stukken geslagen!'; teken(); return einde(z) }
      if (stand[key] >= 3) { klaar = true; bericht = 'Remise door herhaling'; teken(); return einde(0, 'Drie keer dezelfde stand') }
      if (damZetten >= 50) { klaar = true; bericht = 'Remise'; teken(); return einde(0, '25 damzetten zonder slaan') }
      if (ms[0].caps.length) bericht = (modus === 'c' && zij !== mensKleur) ? '' : 'Je moet slaan!';
      teken();
      if (modus === 'c' && zij !== mensKleur) computer();
    };
    volgende();
  }
  function computer() {
    denkt = true; teken();
    const nv = NIVEAUS[lvl], n0 = nr;
    setTimeout(() => {
      if (gestopt || n0 !== nr) return;
      let m;
      if (nv.gok && Math.random() < nv.gok) m = ms[Math.random() * ms.length | 0];
      else m = zoek(b, N, zij, { diepte: nv.d, tijd: nv.tijd || 1200, ruis: nv.ruis || 0 });
      denkt = false; if (m) speel(m);
    }, 380);
  }
  function einde(winnaar, reden) {
    const nm = [naam(1), naam(-1)];
    if (winnaar) score[winnaar > 0 ? 0 : 1]++; else score[2]++;
    if (modus === '2' && api.duel) api.duel('dammen', nm[0], nm[1], winnaar ? naam(winnaar) : null);
    const mensWint = modus === 'c' && winnaar === mensKleur;
    geluid(winnaar && (modus !== 'c' || mensWint) ? 784 : 262, .3, 'triangle');
    setTimeout(() => {
      if (gestopt) return;
      const titel = winnaar ? (modus === 'c' ? (mensWint ? 'Jij wint!' : 'De computer wint!') : esc(naam(winnaar)) + ' wint!') : 'Gelijkspel!';
      ov.innerHTML = `<h3>${titel}</h3><p>${winnaar ? esc(bericht) : esc(reden || '')}</p><p style="font-size:17px">Stand: ${esc(nm[0])} ${score[0]} · ${score[1]} ${esc(nm[1])}${score[2] ? ' · ' + score[2] + '× gelijk' : ''}</p>${modus === '2' && api.duelLijn ? api.duelLijn(nm[0], nm[1], 'dammen') : ''}<button class="big">Nog een potje</button><button class="choice" data-b="bord" style="min-width:0">Bord bekijken</button><button class="choice" data-b="menu" style="min-width:0">Menu</button>`;
      ov.hidden = false;
      ov.querySelector('.big').onclick = () => { ov.hidden = true; if (modus === 'c') mensKleur = -mensKleur; else namen = [namen[1], namen[0]]; nieuwPotje() };
      ov.querySelector('[data-b=bord]').onclick = () => { ov.hidden = true; teken() };
      ov.querySelector('[data-b=menu]').onclick = menu;
      if (mensWint && api.feest && lvl >= 2) api.feest('Gewonnen!', 'Je versloeg de computer op ' + NIVEAUS[lvl].n.toLowerCase());
      else if ((mensWint || (modus === '2' && winnaar)) && api.confetti) api.confetti();
    }, 900);
  }
  function nieuwPotje() {
    b = nieuwBord(N); zij = 1; hist = []; stand = {}; laatst = null; sel = -1; stap = []; klaar = false; denkt = false; anim = false; tipZet = null; bericht = ''; damZetten = 0; nr++;
    omgedraaid = modus === 'c' && mensKleur < 0;
    ms = zetten(b, N, zij); maat(); teken();
    if (modus === 'c' && zij !== mensKleur) computer();
  }
  function menu() {
    nr++; denkt = false; anim = false;
    const tekenMenu = () => {
      ov.innerHTML = `<h3>Dammen</h3><p>Spring over de stukken van de ander. Slaan is verplicht! Kom je aan de overkant, dan krijg je een dam.</p><div class="choices" style="gap:6px"><span style="align-self:center;font-weight:700">Bord:</span>${[10, 8].map(n => `<button class="choice" data-n="${n}" style="min-width:0;padding:6px 14px${n === N ? ';outline:3px solid #ffcf33' : ''}">${n}×${n}${n === 8 ? '<small style="font-weight:500;font-size:13px;display:block">korter potje</small>' : '<small style="font-weight:500;font-size:13px;display:block">echt dambord</small>'}</button>`).join('')}</div><p style="font-size:16px;opacity:.85;margin-top:4px">Tegen de computer</p><div class="choices">${NIVEAUS.map((l, i) => `<button class="choice" data-l="${i}" style="min-width:0${i === lvl ? ';outline:3px solid #ffcf33' : ''}">${l.n}<small style="font-weight:500;font-size:13px;display:block">${l.s}</small></button>`).join('')}</div><div class="choices"><button class="choice" data-m="2" style="min-width:0">Met z'n tweeën<small style="font-weight:500;font-size:13px;display:block">op dit apparaat</small></button></div>`;
      ov.hidden = false;
      ov.querySelectorAll('[data-n]').forEach(e => e.onclick = () => { N = +e.dataset.n; store.set('dam_n', N); tekenMenu() });
      ov.querySelectorAll('[data-l]').forEach(e => e.onclick = () => { lvl = +e.dataset.l; store.set('dam_lvl', lvl); modus = 'c'; mensKleur = 1; score = [0, 0, 0]; ov.hidden = true; nieuwPotje() });
      ov.querySelector('[data-m]').onclick = () => {
        const kies = n => { namen = n; modus = '2'; score = [0, 0, 0]; ov.hidden = true; nieuwPotje() };
        const sch = w => `<span style="width:40px;height:40px;border-radius:50%;display:block;background:${w ? 'radial-gradient(circle at 35% 30%,#fff,#e8dcc4 60%,#bfae8e)' : 'radial-gradient(circle at 35% 30%,#6a5c52,#1c1612 70%)'};box-shadow:0 3px 0 rgba(0,0,0,.5)"></span>`;
        if (api.pickTwo) api.pickTwo(ov, 'Dammen', [sch(1), sch(0)], kies); else kies(['Wit', 'Zwart']);
      };
    };
    tekenMenu();
  }
  maat(); menu();
  return () => { gestopt = true; nr++; ro.disconnect(); wrap.remove() };
}

export const _motor = { nieuwBord, zetten, speelOp, zoek };
