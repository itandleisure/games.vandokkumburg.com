/* Kleurcode: kraak de geheime code van kleuren. Na elke poging zie je hoeveel kleuren op de goede plek
   staan (rood pinnetje) en hoeveel kleuren goed zijn maar op de verkeerde plek (wit pinnetje).
   Alleen tegen de computer, tegen elkaar, of laat de computer jouw code raden. Eigen ontwerp. */
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const KLEUR = [
  ['rood', '#ff4b3e', '#a3121a'], ['blauw', '#2f7cf6', '#163f9c'], ['geel', '#ffd43b', '#b98a00'], ['groen', '#2fbf71', '#16703f'],
  ['oranje', '#ff8a1e', '#b0520a'], ['paars', '#9b4dea', '#5a2196'], ['roze', '#ff7ac0', '#b23c7c'], ['wit', '#f6f6f6', '#9a9a9a'],
];
const NIVEAUS = [
  { n: 'Heel makkelijk', g: 3, k: 4, dub: false, max: 8, s: '3 plekjes, 4 kleuren' },
  { n: 'Makkelijk', g: 4, k: 6, dub: false, max: 10, s: '4 plekjes, geen dubbele' },
  { n: 'Gewoon', g: 4, k: 6, dub: true, max: 10, s: 'kleuren kunnen dubbel' },
  { n: 'Moeilijk', g: 5, k: 8, dub: true, max: 12, s: '5 plekjes, 8 kleuren' },
];
function score(code, gok) {
  let goed = 0, bijna = 0; const a = {}, b = {};
  for (let i = 0; i < code.length; i++) { if (code[i] === gok[i]) goed++; else { a[code[i]] = (a[code[i]] || 0) + 1; b[gok[i]] = (b[gok[i]] || 0) + 1 } }
  for (const k in b) bijna += Math.min(b[k], a[k] || 0);
  return [goed, bijna];
}
function alleCodes(g, k, dub) {
  const out = [], cur = [];
  const rec = () => { if (cur.length === g) { out.push(cur.slice()); return } for (let c = 0; c < k; c++) { if (!dub && cur.includes(c)) continue; cur.push(c); rec(); cur.pop() } };
  rec(); return out;
}
function willekeurig(niv) { const l = alleCodes(niv.g, niv.k, niv.dub); return l[Math.random() * l.length | 0] }

export function start(stage, api) {
  const store = api.store, ik = () => (api.speler ? api.speler() : 'Jij');
  const wrap = document.createElement('div'); wrap.className = 'kc';
  wrap.innerHTML = `<style>
.kc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;gap:6px;padding:6px 8px max(8px,env(safe-area-inset-bottom));background:radial-gradient(circle at 15% 10%,rgba(255,255,255,.1),transparent 40%),linear-gradient(160deg,#2a1f5c,#141033);color:#fff;font-family:"Baloo 2","Chakra Petch",system-ui,sans-serif;user-select:none;-webkit-user-select:none;overflow:hidden}
.kc.lig{flex-direction:row;justify-content:center;align-items:stretch}
.kc-kop{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;font-weight:800;font-size:clamp(14px,2.2vw,18px)}
.kc-chip{background:rgba(255,255,255,.1);border-radius:12px;padding:3px 10px}
.kc-uitleg{display:flex;gap:12px;font-size:clamp(12px,1.9vw,15px);font-weight:600;opacity:.9;align-items:center;flex-wrap:wrap;justify-content:center}
.kc-uitleg i{display:inline-block;width:12px;height:12px;border-radius:50%;vertical-align:-1px;margin-right:4px}
.kc-plank{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(135deg,#6b4a2b,#4a3019);border-radius:18px;padding:8px;box-shadow:0 6px 0 #2e1d10,0 10px 24px rgba(0,0,0,.4);display:flex;flex-direction:column;gap:var(--gap)}
.kc-rij{display:flex;align-items:center;gap:var(--gap);padding:3px 6px;border-radius:12px}
.kc-rij.nu{background:rgba(255,255,255,.14);box-shadow:inset 0 0 0 2px #ffcf33}
.kc-nr{width:1.6em;text-align:right;font-weight:800;opacity:.6;font-size:calc(var(--p)*.42)}
.kc-gat{width:var(--p);height:var(--p);border-radius:50%;background:radial-gradient(circle at 50% 40%,#2a1a0c,#3a2616);box-shadow:inset 0 3px 4px rgba(0,0,0,.6);flex:none;position:relative}
.kc-pin{position:absolute;inset:6%;border-radius:50%;box-shadow:0 2px 0 rgba(0,0,0,.4),inset 0 -3px 0 rgba(0,0,0,.2)}
.kc-rij.nu .kc-gat{cursor:pointer}
.kc-rij.nu .kc-gat.vol::after{content:'';position:absolute;inset:-3px;border-radius:50%}
.kc-rij.nu .kc-gat.volgend{box-shadow:inset 0 3px 4px rgba(0,0,0,.6),0 0 0 3px rgba(255,207,51,.7)}
.kc-fb{display:grid;gap:2px;margin-left:6px;width:calc(var(--p)*.9);flex:none}
.kc-fb i{width:calc(var(--p)*.36);height:calc(var(--p)*.36);border-radius:50%;background:#2a1a0c;box-shadow:inset 0 1px 2px rgba(0,0,0,.6)}
.kc-fb i.g{background:radial-gradient(circle at 35% 30%,#ff9b8f,#e8262c 55%,#9c0f17)}
.kc-fb i.b{background:radial-gradient(circle at 35% 30%,#fff,#ddd 60%,#999)}
.kc-geheim{display:flex;gap:var(--gap);align-items:center;padding:4px 10px;background:rgba(0,0,0,.25);border-radius:12px}
.kc-geheim .kc-gat{background:#1a1030}
.kc-dicht{position:absolute;inset:6%;border-radius:50%;background:repeating-linear-gradient(45deg,#4a3a8a 0 4px,#3a2c70 4px 8px);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:calc(var(--p)*.45)}
.kc-onder{display:flex;flex-direction:column;align-items:center;gap:6px}
.kc.lig .kc-onder{justify-content:center;width:min(300px,38vw)}
.kc-pal{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:440px}
.kc-pal button{width:var(--k);height:var(--k);border-radius:50%;border:3px solid rgba(255,255,255,.85);box-shadow:0 4px 0 rgba(0,0,0,.4);flex:none}
.kc-pal button:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.4)}
.kc-pal button:disabled{opacity:.25}
.kc-kn{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.kc-k{border:0;border-radius:14px;padding:8px 14px;font-weight:800;font-size:clamp(14px,2.2vw,17px);background:linear-gradient(#fff,#ece6ff);color:#2a1f5c;box-shadow:0 4px 0 rgba(0,0,0,.35);min-height:42px;font-family:inherit}
.kc-k.go{background:linear-gradient(#ffe066,#ffc61a);color:#3a2a00}
.kc-k:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.35)}.kc-k:disabled{opacity:.4}
.kc-msg{min-height:1.3em;font-weight:800;color:#ffcf33;text-align:center;font-size:clamp(14px,2.3vw,19px)}
.kc-links{display:flex;flex-direction:column;align-items:center;gap:6px;min-height:0;flex:1;max-width:560px;width:100%}
.kc.lig .kc-links{flex:0 1 auto;width:auto}
.kc-u2{display:none}.kc.lig .kc-u2{display:flex;flex-direction:column;gap:4px}.kc.lig .kc-links .kc-uitleg{display:none}
@keyframes kcplop{0%{transform:scale(.3)}70%{transform:scale(1.15)}100%{transform:scale(1)}}
.kc-pin.nieuw{animation:kcplop .25s ease-out}
</style><div class="kc-links"><div class="kc-kop"></div><div class="kc-uitleg"><span><i style="background:#e8262c"></i>goede kleur op de goede plek</span><span><i style="background:#eee"></i>goede kleur, andere plek</span></div><div class="kc-geheim"></div><div class="kc-plank"></div></div><div class="kc-onder"><div class="kc-uitleg kc-u2"><span><i style="background:#e8262c"></i>goede kleur op de goede plek</span><span><i style="background:#eee"></i>goede kleur, andere plek</span></div><div class="kc-msg"></div><div class="kc-pal"></div><div class="kc-kn"></div></div>`;
  stage.appendChild(wrap);
  const kop = wrap.querySelector('.kc-kop'), plank = wrap.querySelector('.kc-plank'), pal = wrap.querySelector('.kc-pal'), kn = wrap.querySelector('.kc-kn'), msgEl = wrap.querySelector('.kc-msg'), geheimEl = wrap.querySelector('.kc-geheim');
  const ov = api.overlay(stage, ''); ov.hidden = true;
  const geluid = (f, d = .07, t = 'triangle') => { if (api.beep && (!api.geluid || api.geluid())) try { api.beep(f, d, t) } catch (e) { } };

  let lvl = +store.get('kc_lvl', 1) || 0, niv = NIVEAUS[lvl], modus = 'alleen', code = null, rijen = [], nu = [], klaar = false, gestopt = false, timer = null;
  let namen = null, duel = null; // duel: {ronde, pogingen:[a,b]}
  let invoerCode = false; // speler maakt een code

  function maat() {
    const W = stage.clientWidth, H = stage.clientHeight, lig = W > H * 1.25 && H < 700;
    wrap.classList.toggle('lig', lig);
    const nRij = invoerCode ? 1 : niv.max;
    const beschikbaarH = lig ? H - 75 : H - 250;
    const breedte = lig ? Math.min(560, W - Math.min(300, W * .38) - 40) : Math.min(560, W - 24);
    let p = Math.min(54, (breedte - 100) / (niv.g + 1.6), (beschikbaarH / Math.min(nRij, lig ? 7 : 8)) - 8);
    p = Math.max(26, Math.floor(p));
    wrap.style.setProperty('--p', p + 'px'); wrap.style.setProperty('--gap', Math.max(4, Math.round(p * .16)) + 'px');
    const k = Math.max(38, Math.min(58, Math.floor((lig ? Math.min(300, W * .38) - 30 : Math.min(440, W - 30)) / Math.ceil(niv.k / (lig ? 2 : 1)) - 8)));
    wrap.style.setProperty('--k', k + 'px');
  }
  const ro = new ResizeObserver(maat); ro.observe(stage);

  const pin = (c, nieuw) => c == null ? '' : `<span class="kc-pin${nieuw ? ' nieuw' : ''}" style="background:radial-gradient(circle at 35% 30%,#fff 0,${KLEUR[c][1]} 40%,${KLEUR[c][2]} 100%)"></span>`;
  const fbHtml = (fb, g) => { const l = []; for (let i = 0; i < fb[0]; i++) l.push('g'); for (let i = 0; i < fb[1]; i++) l.push('b'); while (l.length < g) l.push(''); return `<div class="kc-fb" style="grid-template-columns:repeat(${Math.ceil(g / 2)},1fr)">${l.map(x => `<i class="${x}"></i>`).join('')}</div>` };
  let laatstGezet = -1;
  function teken() {
    const wie = modus === 'tegen' && duel ? esc(namen[duel.ronde === 0 ? 1 : 0]) + ' raadt' : modus === 'computer' ? 'De computer raadt' : esc(ik());
    const best = store.get('kc_best', {})[lvl];
    kop.innerHTML = `<span class="kc-chip">${wie}</span><span class="kc-chip">${niv.n}</span><span class="kc-chip">Poging ${Math.min(rijen.length + (klaar ? 0 : 1), niv.max)} van ${niv.max}</span>${modus === 'alleen' && best ? `<span class="kc-chip">Record: ${best}</span>` : ''}`;
    geheimEl.innerHTML = `<span style="font-weight:800;font-size:14px;opacity:.85">Code:</span>` + Array.from({ length: niv.g }, (_, i) => `<div class="kc-gat">${klaar || modus === 'computer' ? pin(code[i]) : '<span class="kc-dicht">?</span>'}</div>`).join('');
    let h = '';
    const totaal = Math.max(niv.max, rijen.length + 1);
    for (let r = 0; r < niv.max; r++) {
      const ok = rijen[r], actief = !klaar && r === rijen.length && modus !== 'computer';
      const kleuren = ok ? ok.g : actief ? nu : [];
      const volgend = actief ? nu.findIndex(x => x == null) : -1;
      h += `<div class="kc-rij${actief ? ' nu' : ''}" data-r="${r}"><span class="kc-nr">${r + 1}</span>${Array.from({ length: niv.g }, (_, i) => `<div class="kc-gat${actief && i === (volgend < 0 ? -1 : volgend) ? ' volgend' : ''}" data-g="${actief ? i : ''}">${pin(kleuren[i], actief && i === laatstGezet)}</div>`).join('')}${ok ? fbHtml(ok.fb, niv.g) : `<div class="kc-fb" style="grid-template-columns:repeat(${Math.ceil(niv.g / 2)},1fr);opacity:.35">${'<i></i>'.repeat(niv.g)}</div>`}</div>`;
    }
    plank.innerHTML = h; laatstGezet = -1;
    const act = plank.querySelector('.kc-rij.nu') || plank.querySelector(`[data-r="${Math.max(0, rijen.length - 1)}"]`);
    if (act) { const pr = plank.getBoundingClientRect(), ar = act.getBoundingClientRect(); if (ar.bottom > pr.bottom || ar.top < pr.top) plank.scrollTop += ar.top - pr.top - pr.height / 2 + ar.height / 2 }
    const magKiezen = !klaar && modus !== 'computer';
    pal.innerHTML = magKiezen ? KLEUR.slice(0, niv.k).map((k, i) => `<button data-c="${i}" aria-label="${k[0]}" style="background:radial-gradient(circle at 35% 30%,#fff 0,${k[1]} 40%,${k[2]} 100%)" ${!niv.dub && nu.includes(i) ? 'disabled' : ''}></button>`).join('') : '';
    const vol = nu.every(x => x != null) && nu.length === niv.g;
    kn.innerHTML = magKiezen ? `<button class="kc-k" data-a="wis" ${nu.some(x => x != null) ? '' : 'disabled'}>⌫ Wis</button><button class="kc-k go" data-a="check" ${vol ? '' : 'disabled'}>Controleer</button><button class="kc-k" data-a="menu">Menu</button>` : `<button class="kc-k" data-a="menu">Menu</button>`;
  }
  wrap.addEventListener('click', e => {
    const a = e.target.closest('[data-a]');
    if (a && !a.disabled) {
      if (a.dataset.a === 'menu') return menu();
      if (a.dataset.a === 'wis') { let i = nu.length - 1; while (i >= 0 && nu[i] == null) i--; if (i >= 0) nu[i] = null; geluid(300, .05); return teken() }
      if (a.dataset.a === 'check') return controleer();
    }
    const c = e.target.closest('[data-c]');
    if (c && !c.disabled) { const i = nu.findIndex(x => x == null); if (i < 0) return; nu[i] = +c.dataset.c; laatstGezet = i; geluid(440 + i * 80, .06); return teken() }
    const g = e.target.closest('[data-g]');
    if (g && g.dataset.g !== '') { const i = +g.dataset.g; if (nu[i] != null) { nu[i] = null; geluid(300, .05); teken() } }
  });
  function controleer() {
    const g = nu.slice(), fb = score(code, g); rijen.push({ g, fb }); nu = Array(niv.g).fill(null);
    if (fb[0] === niv.g) { klaar = true; geluid(784, .25); teken(); return setTimeout(() => !gestopt && gewonnen(), 700) }
    geluid(fb[0] ? 520 : 330, .1, 'sine');
    msgEl.textContent = fb[0] + fb[1] === 0 ? 'Geen van deze kleuren zit erin!' : '';
    if (rijen.length >= niv.max) { klaar = true; teken(); return setTimeout(() => !gestopt && verloren(), 700) }
    teken();
  }
  function knoppen(extra = '') { return `${extra}<button class="big">Nog een keer</button><button class="choice" data-b="menu" style="min-width:0">Menu</button>` }
  function eindScherm(html, opnieuw) {
    ov.innerHTML = html; ov.hidden = false;
    const big = ov.querySelector('.big'); if (big) big.onclick = () => { ov.hidden = true; opnieuw() };
    const m = ov.querySelector('[data-b=menu]'); if (m) m.onclick = menu;
    const kijk = ov.querySelector('[data-b=kijk]'); if (kijk) kijk.onclick = () => { ov.hidden = true };
  }
  const codeHtml = () => `<div style="display:flex;gap:8px;justify-content:center;--p:44px">${code.map(c => `<div class="kc-gat">${pin(c)}</div>`).join('')}</div>`;
  function gewonnen() {
    const n = rijen.length;
    if (modus === 'tegen') return duelStap(n);
    const best = store.get('kc_best', {}); const nieuw = !best[lvl] || n < best[lvl]; if (nieuw) { best[lvl] = n; store.set('kc_best', best) }
    if (api.addScore) api.addScore('kleurcode-' + lvl, n);
    eindScherm(`<h3>Gekraakt!</h3><p>Je vond de code in ${n} ${n === 1 ? 'poging' : 'pogingen'}.${nieuw ? '<br><b style="color:#ffcf33">Nieuw record!</b>' : ''}</p>${codeHtml()}${knoppen('<button class="choice" data-b="kijk" style="min-width:0">Bord bekijken</button>')}`, () => nieuweCode());
    if (api.confetti) api.confetti();
  }
  function verloren() {
    if (modus === 'tegen') return duelStap(niv.max + 1);
    eindScherm(`<h3>Helaas!</h3><p>Dit was de geheime code:</p>${codeHtml()}${knoppen('<button class="choice" data-b="kijk" style="min-width:0">Bord bekijken</button>')}`, () => nieuweCode());
  }
  function nieuweCode() { code = willekeurig(niv); begin() }
  function begin() { rijen = []; nu = Array(niv.g).fill(null); klaar = false; invoerCode = false; msgEl.textContent = ''; maat(); teken() }

  /* ----- speler maakt een code (tegen elkaar of voor de computer) ----- */
  function maakCode(titel, tekst, klaarCb) {
    let keuze = Array(niv.g).fill(null);
    const teken2 = () => {
      ov.innerHTML = `<h3>${titel}</h3><p>${tekst}</p><div style="display:flex;gap:8px;justify-content:center;--p:48px">${keuze.map((c, i) => `<div class="kc-gat" data-x="${i}" style="cursor:pointer">${pin(c)}</div>`).join('')}</div><div class="kc-pal" style="--k:46px">${KLEUR.slice(0, niv.k).map((k, i) => `<button data-q="${i}" aria-label="${k[0]}" style="background:radial-gradient(circle at 35% 30%,#fff 0,${k[1]} 40%,${k[2]} 100%)" ${!niv.dub && keuze.includes(i) ? 'disabled' : ''}></button>`).join('')}</div><button class="big" ${keuze.every(x => x != null) ? '' : 'disabled style="opacity:.4"'}>Klaar</button><button class="choice" data-b="menu" style="min-width:0">Terug</button>`;
      ov.hidden = false;
      ov.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const i = keuze.findIndex(x => x == null); if (i < 0) return; keuze[i] = +b.dataset.q; geluid(440 + i * 80, .06); teken2() });
      ov.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { keuze[+b.dataset.x] = null; teken2() });
      ov.querySelector('[data-b=menu]').onclick = menu;
      const big = ov.querySelector('.big'); big.onclick = () => { if (keuze.every(x => x != null)) klaarCb(keuze.slice()) };
    };
    invoerCode = true; teken2();
  }
  function duelStart() {
    const maker = namen[duel.ronde], rader = namen[1 - duel.ronde];
    maakCode(esc(maker) + ' maakt een code', `${esc(rader)}, kijk even niet! ${esc(maker)} kiest ${niv.g} kleuren.`, k => {
      code = k; ov.innerHTML = `<h3>Code is klaar!</h3><p>Geef het apparaat aan ${esc(rader)}. Kun jij de code kraken?</p><button class="big">Start met raden</button>`;
      ov.querySelector('.big').onclick = () => { ov.hidden = true; begin() };
    });
  }
  function duelStap(n) {
    duel.pogingen[1 - duel.ronde] = n;
    const rader = namen[1 - duel.ronde];
    if (duel.ronde === 0) {
      eindScherm(`<h3>${n <= niv.max ? esc(rader) + ' kraakt de code!' : 'Niet gekraakt!'}</h3><p>${n <= niv.max ? `In ${n} ${n === 1 ? 'poging' : 'pogingen'}.` : 'Dit was de code:'}</p>${codeHtml()}<p>Nu wisselen: ${esc(rader)} maakt een code en ${esc(namen[0])} gaat raden.</p><button class="big">Verder</button>`, () => { duel.ronde = 1; duelStart() });
      return;
    }
    const [a, b] = duel.pogingen; // a = pogingen van namen[0], b = van namen[1]
    const w = a < b ? namen[0] : b < a ? namen[1] : null;
    if (api.duel) api.duel('kleurcode', namen[0], namen[1], w);
    const t = x => x > niv.max ? 'niet gekraakt' : x + ' pogingen';
    eindScherm(`<h3>${w ? esc(w) + ' wint!' : 'Gelijkspel!'}</h3><p>${esc(namen[0])}: ${t(a)}<br>${esc(namen[1])}: ${t(b)}</p>${codeHtml()}${api.duelLijn ? api.duelLijn(namen[0], namen[1], 'kleurcode') : ''}${knoppen()}`, () => { duel = { ronde: 0, pogingen: [0, 0] }; namen = [namen[1], namen[0]]; duelStart() });
    if (w && api.confetti) api.confetti();
  }

  /* ----- computer raadt jouw code ----- */
  function computerStart() {
    maakCode('Jouw geheime code', 'Kies een code. De computer probeert hem te raden!', k => {
      code = k; ov.hidden = true; modus = 'computer'; begin();
      let kand = alleCodes(niv.g, niv.k, niv.dub);
      const stapC = () => {
        if (gestopt || modus !== 'computer' || klaar) return;
        let gok;
        if (!rijen.length) gok = niv.dub ? Array.from({ length: niv.g }, (_, i) => i < niv.g / 2 ? 0 : 1) : Array.from({ length: niv.g }, (_, i) => i);
        else gok = kand[Math.random() * kand.length | 0];
        const fb = score(code, gok); rijen.push({ g: gok, fb });
        kand = kand.filter(c => { const s = score(c, gok); return s[0] === fb[0] && s[1] === fb[1] });
        geluid(fb[0] === niv.g ? 784 : 440, .08);
        msgEl.textContent = fb[0] === niv.g ? '' : `Nog ${kand.length} code${kand.length === 1 ? '' : 's'} mogelijk…`;
        if (fb[0] === niv.g || rijen.length >= niv.max) {
          klaar = true; teken();
          const n = rijen.length, gelukt = fb[0] === niv.g;
          timer = setTimeout(() => !gestopt && eindScherm(`<h3>${gelukt ? 'Geraden!' : 'Jij wint!'}</h3><p>${gelukt ? `De computer vond jouw code in ${n} ${n === 1 ? 'poging' : 'pogingen'}.` : 'De computer kon jouw code niet kraken!'}</p>${codeHtml()}${knoppen('<button class="choice" data-b="kijk" style="min-width:0">Bord bekijken</button>')}`, () => computerStart()), 900);
          return;
        }
        teken(); timer = setTimeout(stapC, 1200);
      };
      timer = setTimeout(stapC, 700);
    });
  }

  function menu() {
    clearTimeout(timer); klaar = true;
    const tekenMenu = () => {
      ov.innerHTML = `<h3>Kleurcode</h3><p>Kraak de geheime kleurcode! Rood pinnetje: goede kleur op de goede plek. Wit pinnetje: goede kleur, andere plek.</p><div class="choices" style="gap:6px">${NIVEAUS.map((l, i) => `<button class="choice" data-l="${i}" style="min-width:0;padding:6px 12px${i === lvl ? ';outline:3px solid #ffcf33' : ''}">${l.n}<small style="font-weight:500;font-size:13px;display:block">${l.s}</small></button>`).join('')}</div><div class="choices"><button class="big" data-m="alleen">Kraak de code</button></div><div class="choices"><button class="choice" data-m="tegen" style="min-width:0">Tegen elkaar<small style="font-weight:500;font-size:13px;display:block">wie kraakt het snelst?</small></button><button class="choice" data-m="computer" style="min-width:0">Computer raadt<small style="font-weight:500;font-size:13px;display:block">jij maakt de code</small></button></div>`;
      ov.hidden = false;
      ov.querySelectorAll('[data-l]').forEach(e => e.onclick = () => { lvl = +e.dataset.l; niv = NIVEAUS[lvl]; store.set('kc_lvl', lvl); geluid(600, .04); tekenMenu() });
      ov.querySelectorAll('[data-m]').forEach(e => e.onclick = () => {
        const m = e.dataset.m; niv = NIVEAUS[lvl];
        if (m === 'alleen') { modus = 'alleen'; ov.hidden = true; nieuweCode() }
        else if (m === 'computer') { modus = 'computer'; computerStart() }
        else {
          const kies = n => { namen = n; modus = 'tegen'; duel = { ronde: 0, pogingen: [0, 0] }; duelStart() };
          const dot = c => `<span style="width:40px;height:40px;border-radius:50%;display:block;background:radial-gradient(circle at 35% 30%,#fff 0,${KLEUR[c][1]} 40%,${KLEUR[c][2]} 100%)"></span>`;
          if (api.pickTwo) api.pickTwo(ov, 'Kleurcode', [dot(0), dot(1)], kies); else kies(['Speler 1', 'Speler 2']);
        }
      });
    };
    tekenMenu();
  }
  maat(); code = willekeurig(niv); begin(); menu();
  return () => { gestopt = true; clearTimeout(timer); ro.disconnect(); wrap.remove() };
}

export const _motor = { score, alleCodes };
