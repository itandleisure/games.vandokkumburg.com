/* Feestspellen: korte minispelletjes voor 2 tot 4 spelers op één scherm.
   Iedere speler heeft een eigen grote knop onderaan (multi-touch). Eigen ontwerp. */
const SPEL_ID = 'feestspellen';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const DIEREN = ['🦊', '🐳', '🐥', '🐸', '🐼', '🦄'];
const TOETSEN = ['a', 'l', 'q', 'p'];

/* ---------- minispelletjes ----------
   elk: {naam, uitleg, start(veld, sp, klaar)} → {druk(i), tik(dt), stop()}; klaar(rang) met rang = lijst spelerindexen van eerste naar laatste */
const MINI = [
  { id: 'race', naam: 'Knoppenrace', icoon: '🏁', uitleg: 'Tik zo snel als je kan op je knop. Wie het eerst bij de vlag is, wint!',
    start(veld, sp, klaar) { const pos = sp.map(() => 0), fin = []; let af = false;
      veld.innerHTML = `<div class="fm-banen">${sp.map((s, i) => `<div class="fm-baan"><div class="fm-lijn"></div><div class="fm-loper" data-i="${i}" style="--k:${s.k}">${s.e}</div></div>`).join('')}</div>`;
      const lopers = [...veld.querySelectorAll('.fm-loper')];
      const zet = () => lopers.forEach((l, i) => l.style.left = `calc(${pos[i]}% * .86)`);
      zet();
      return { druk(i) { if (af || fin.includes(i)) return; pos[i] = Math.min(100, pos[i] + 3.4); if (pos[i] >= 100) { fin.push(i); if (fin.length >= sp.length - 1 || fin.length === 1) { af = true; const rest = sp.map((_, j) => j).filter(j => !fin.includes(j)).sort((a, b) => pos[b] - pos[a]); setTimeout(() => klaar([...fin, ...rest]), 500); } } zet(); return 1; }, tik() {}, stop() {} }; } },
  { id: 'reactie', naam: 'Wie is het snelst?', icoon: '🚦', uitleg: 'Wacht tot het licht groen wordt en druk dan meteen. Druk je te vroeg, dan ben je af!',
    start(veld, sp, klaar) { veld.innerHTML = `<div class="fm-licht rood">Wachten…</div><div class="fm-sub"></div>`; const licht = veld.querySelector('.fm-licht'), sub = veld.querySelector('.fm-sub');
      let groen = false, t = 0, wacht = rnd(1.8, 4.2), vroeg = [], snel = [], af = false;
      const eind = () => { if (af) return; af = true; const rest = sp.map((_, j) => j).filter(j => !snel.includes(j) && !vroeg.includes(j)); setTimeout(() => klaar([...snel, ...rest, ...vroeg]), 900); };
      return { druk(i) { if (af || vroeg.includes(i) || snel.includes(i)) return; if (!groen) { vroeg.push(i); sub.innerHTML += `<span style="color:${sp[i].k}">${sp[i].e} te vroeg!</span> `; if (vroeg.length >= sp.length - 1 && !groen) { const over = sp.map((_, j) => j).filter(j => !vroeg.includes(j)); snel.push(...over); eind(); } return -1; }
          snel.push(i); sub.innerHTML += `<span style="color:${sp[i].k}">${sp[i].e} ${(t - wacht).toFixed(2)}s</span> `; if (snel.length + vroeg.length >= sp.length) eind(); return 1; },
        tik(dt) { t += dt; if (!groen && t >= wacht && !af) { groen = true; licht.className = 'fm-licht groen'; licht.textContent = 'NU!'; } if (groen && t > wacht + 3) eind(); }, stop() {} }; } },
  { id: 'ballon', naam: 'Ballon oppompen', icoon: '🎈', uitleg: 'Pomp je ballon op door op je knop te tikken. Wie hem het eerst laat knallen, wint!',
    start(veld, sp, klaar) { const n = sp.map(() => 0), MAX = 26, fin = []; let af = false;
      veld.innerHTML = `<div class="fm-ballons">${sp.map((s, i) => `<div class="fm-bwrap"><div class="fm-ballon" style="--k:${s.k}"></div><div class="fm-pomp">${s.e}</div></div>`).join('')}</div>`;
      const bl = [...veld.querySelectorAll('.fm-ballon')]; const zet = () => bl.forEach((b, i) => { if (!b.classList.contains('knal')) b.style.transform = `scale(${.35 + n[i] / MAX * .9})`; }); zet();
      return { druk(i) { if (af || fin.includes(i)) return; n[i]++; if (n[i] >= MAX) { fin.push(i); bl[i].classList.add('knal'); bl[i].style.transform = ''; if (fin.length === 1) { af = true; const rest = sp.map((_, j) => j).filter(j => !fin.includes(j)).sort((a, b) => n[b] - n[a]); setTimeout(() => klaar([...fin, ...rest]), 900); } } zet(); return 1; }, tik() {}, stop() {} }; } },
  { id: 'streep', naam: 'Precies op de streep', icoon: '🎯', uitleg: 'Je bolletje schuift heen en weer. Druk als het precies op de gele streep staat. Wie het dichtst bij is, wint!',
    start(veld, sp, klaar) { const f = sp.map(() => rnd(0, 6)), stil = sp.map(() => null), snel = rnd(1.6, 2.2); let t = 0, af = false;
      veld.innerHTML = `<div class="fm-banen">${sp.map((s, i) => `<div class="fm-baan"><div class="fm-streep"></div><div class="fm-bol" style="--k:${s.k}">${s.e}</div></div>`).join('')}</div>`;
      const bol = [...veld.querySelectorAll('.fm-bol')]; const p = i => stil[i] != null ? stil[i] : (Math.sin(t * snel + f[i]) + 1) / 2;
      const eind = () => { if (af) return; af = true; for (let i = 0; i < sp.length; i++) if (stil[i] == null) stil[i] = p(i); setTimeout(() => klaar(sp.map((_, j) => j).sort((a, b) => Math.abs(stil[a] - .5) - Math.abs(stil[b] - .5))), 1100); };
      return { druk(i) { if (af || stil[i] != null) return; stil[i] = p(i); bol[i].classList.add('stil'); if (stil.every(v => v != null)) eind(); return 1; },
        tik(dt) { t += dt; bol.forEach((b, i) => b.style.left = `calc(${p(i) * 100}% * .88)`); if (t > 9) eind(); }, stop() {} }; } },
  { id: 'kleur', naam: 'Jouw kleur!', icoon: '🎨', uitleg: 'Het grote vak wisselt van kleur. Druk alleen als je eigen kleur er staat! Goed is +1, fout is -1. Wie eerst 5 heeft, wint.',
    start(veld, sp, klaar) { const pt = sp.map(() => 0); let t = 0, wissel = 0, kleur = -1, af = false, gepakt = new Set();
      veld.innerHTML = `<div class="fm-vak"></div><div class="fm-stand">${sp.map((s, i) => `<span style="--k:${s.k}">${s.e} <b>0</b></span>`).join('')}</div>`;
      const vak = veld.querySelector('.fm-vak'), st = [...veld.querySelectorAll('.fm-stand b')];
      const nieuw = () => { let k; do k = Math.floor(Math.random() * (sp.length + 1)); while (k === kleur); kleur = k; gepakt = new Set(); vak.style.background = k < sp.length ? sp[k].k : '#ffffff'; vak.textContent = k < sp.length ? sp[k].e : ''; wissel = rnd(.9, 1.4); };
      nieuw();
      return { druk(i) { if (af || gepakt.has(i)) return; gepakt.add(i); if (kleur === i) pt[i]++; else pt[i] = Math.max(0, pt[i] - 1); st[i].textContent = pt[i];
          if (pt[i] >= 5) { af = true; setTimeout(() => klaar(sp.map((_, j) => j).sort((a, b) => pt[b] - pt[a])), 700); } return kleur === i ? 1 : -1; },
        tik(dt) { if (af) return; t += dt; wissel -= dt; if (wissel <= 0) nieuw(); if (t > 40) { af = true; klaar(sp.map((_, j) => j).sort((a, b) => pt[b] - pt[a])); } }, stop() {} }; } },
];

export function start(stage, api) {
  const store = api.store, SPELERS = api.spelers || [['Speler 1', '#ff4b3e'], ['Speler 2', '#2f7cf6'], ['Speler 3', '#ffc400'], ['Speler 4', '#2fb34a']];
  const wrap = document.createElement('div'); wrap.className = 'fs';
  wrap.innerHTML = `<style>
.fs{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;background:linear-gradient(160deg,#3b2a7a,#7a2a6a);font-family:"Chakra Petch","Baloo 2",system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.fs [hidden]{display:none!important}
.fs-boven{flex:1;min-height:0;position:relative;display:flex;flex-direction:column}
.fs-kop{display:flex;align-items:center;gap:8px;padding:6px 12px;font-weight:800;font-size:clamp(16px,3vw,22px)}
.fs-kop .fs-sp{flex:1}.fs-kop small{font-weight:600;opacity:.8;font-size:.8em}
.fs-veld{flex:1;min-height:0;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:6px 12px;gap:8px}
.fs-knoppen{display:flex;gap:8px;padding:8px max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));height:clamp(88px,22vh,150px);flex:none}
.fs-knop{flex:1;border:0;border-radius:22px;background:var(--k);color:#fff;font-weight:800;font-size:clamp(16px,3.4vmin,24px);box-shadow:0 7px 0 rgba(0,0,0,.3);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-shadow:0 2px 2px rgba(0,0,0,.35);touch-action:none;min-width:0}
.fs-knop span{font-size:1.6em;line-height:1}.fs-knop.in{transform:translateY(5px);box-shadow:0 2px 0 rgba(0,0,0,.3)}.fs-knop.fout{filter:grayscale(.8) brightness(.7)}
.fs-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:14px;text-align:center;background:rgba(20,10,50,.82);overflow:auto;z-index:3}
.fs-titel{font-size:clamp(28px,7vw,52px);font-weight:800;line-height:1.05;text-shadow:0 4px 0 #ff5fa2}.fs-titel b{color:#ffd23f}
.fs-tekst{max-width:560px;font-size:clamp(15px,2.4vw,19px);line-height:1.35;background:rgba(255,255,255,.1);border-radius:14px;padding:8px 14px}
.fs-go{background:linear-gradient(#3fd36a,#22a94a);color:#fff;font-weight:800;font-size:clamp(20px,4vw,28px);border-radius:18px;padding:10px 34px;box-shadow:0 6px 0 #157a33;border:0}
.fs-go[disabled]{opacity:.45}
.fs-kies{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:620px}
.fs-kies button{border:3px solid rgba(255,255,255,.25);border-radius:16px;padding:8px 14px;background:rgba(255,255,255,.08);color:#fff;font-weight:800;font-size:18px;opacity:.6}
.fs-kies button.aan{background:var(--k);border-color:#fff;opacity:1}
.fs-tabel{display:flex;flex-direction:column;gap:6px;min-width:min(420px,90%)}
.fs-rij{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.1);border-radius:14px;padding:6px 12px;font-weight:800;font-size:clamp(16px,2.8vw,21px)}
.fs-rij i{font-style:normal;width:1.6em}.fs-rij .fs-n{flex:1;text-align:left}.fs-rij .fs-plus{color:#7dff9d;font-size:.85em}
.fs-rij .fs-dot{width:14px;height:14px;border-radius:50%;background:var(--k)}
.fs-mini{font-size:clamp(40px,10vmin,70px);line-height:1}
.fs-tel{position:absolute;inset:0;display:grid;place-items:center;font-size:clamp(60px,18vmin,130px);font-weight:800;text-shadow:0 6px 0 rgba(0,0,0,.3);pointer-events:none;z-index:2}
/* minispelletjes */
.fm-banen{width:100%;max-width:900px;display:flex;flex-direction:column;gap:6px;flex:1;justify-content:center;min-height:0}
.fm-baan{position:relative;flex:1;max-height:70px;min-height:30px;background:rgba(255,255,255,.12);border-radius:14px}
.fm-lijn{position:absolute;right:8px;top:4px;bottom:4px;width:10px;background:repeating-linear-gradient(#fff 0 6px,#222 6px 12px);border-radius:3px}
.fm-loper,.fm-bol{position:absolute;top:50%;transform:translateY(-50%);width:clamp(28px,10%,56px);aspect-ratio:1;display:grid;place-items:center;border-radius:50%;background:var(--k);font-size:clamp(16px,4vmin,30px);border:3px solid #fff;transition:left .08s}
.fm-bol{transition:none}.fm-bol.stil{box-shadow:0 0 0 5px #fff8}
.fm-streep{position:absolute;left:50%;top:2px;bottom:2px;width:6px;margin-left:-3px;background:#ffd23f;border-radius:3px;box-shadow:0 0 10px #ffd23f}
.fm-licht{width:clamp(120px,40vmin,260px);aspect-ratio:1;border-radius:50%;display:grid;place-items:center;font-size:clamp(22px,6vmin,44px);font-weight:800;border:6px solid rgba(255,255,255,.3)}
.fm-licht.rood{background:radial-gradient(circle at 35% 30%,#ff8a80,#d81b1b)}.fm-licht.groen{background:radial-gradient(circle at 35% 30%,#9dffb0,#1fae46);transform:scale(1.08)}
.fm-sub{min-height:1.4em;font-weight:800;font-size:clamp(15px,2.6vw,20px);text-align:center}
.fm-ballons{display:flex;gap:6px;width:100%;flex:1;min-height:0;align-items:flex-end;justify-content:space-around}
.fm-bwrap{flex:1;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-width:0}
.fm-ballon{width:min(100%,24vmin);aspect-ratio:.85;border-radius:50% 50% 48% 48%;background:radial-gradient(circle at 35% 30%,#fff9,transparent 30%),var(--k);transform-origin:50% 100%;transition:transform .08s;position:relative}
.fm-ballon.knal{animation:fmK .5s forwards}@keyframes fmK{0%{transform:scale(1.4)}40%{transform:scale(1.7);opacity:.7}100%{transform:scale(2.2);opacity:0}}
.fm-pomp{font-size:clamp(20px,5vmin,34px)}
.fm-vak{width:min(70vmin,420px);flex:1;max-height:60%;min-height:80px;border-radius:24px;border:6px solid #fff;display:grid;place-items:center;font-size:clamp(40px,12vmin,90px);transition:background .1s}
.fm-stand{display:flex;gap:12px;font-weight:800;font-size:clamp(16px,3vw,22px)}.fm-stand span{background:var(--k);border-radius:12px;padding:2px 10px}
@media (max-height:460px){.fs-ov{gap:6px;padding:8px}.fs-titel{font-size:28px}.fs-tekst{font-size:14px;padding:5px 10px}.fs-kop{padding:3px 12px;font-size:15px}.fs-rij{padding:3px 10px;font-size:15px}.fs-mini{font-size:36px}}
</style>
<div class="fs-boven"><div class="fs-kop" hidden><span class="fs-mn"></span><span class="fs-sp"></span><small class="fs-rd"></small></div><div class="fs-veld"></div><div class="fs-ov"></div></div>
<div class="fs-knoppen" hidden></div>`;
  stage.appendChild(wrap);
  const $ = s => wrap.querySelector(s);
  const veld = $('.fs-veld'), ov = $('.fs-ov'), kop = $('.fs-kop'), knoppen = $('.fs-knoppen');

  let actx = null;
  function toon(f, d, t = 'triangle', v = .12, naar = 0) { if (!api.geluid()) return; try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
    const n = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(); o.type = t; o.frequency.setValueAtTime(f, n); if (naar) o.frequency.exponentialRampToValueAtTime(naar, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(g); g.connect(actx.destination); o.start(n); o.stop(n + d + .02); } catch (e) { } }

  let gekozen = store.get(SPEL_ID + '_wie', SPELERS.slice(0, 2).map(s => s[0])).filter(n => SPELERS.some(s => s[0] === n));
  let sp = [], totaal = [], ronde = 0, volgorde = [], mini = null, staat = 'menu', telT = 0, rondes = 5;
  const timers = new Set(); const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); if (!dood) f(); }, ms); timers.add(t); };

  function menu() { staat = 'menu'; kop.hidden = true; knoppen.hidden = true; veld.innerHTML = ''; ov.hidden = false;
    const teken = () => { ov.innerHTML = `<div class="fs-titel">Feest<b>spellen</b></div><div class="fs-tekst">Korte spelletjes met z'n tweeën, drieën of vieren op één scherm. Iedereen krijgt een eigen knop onderaan. Wie de meeste punten haalt, wint de kroon!</div>
      <div class="fs-kies">${SPELERS.map(([n, k], i) => `<button data-n="${esc(n)}" style="--k:${k}" class="${gekozen.includes(n) ? 'aan' : ''}">${DIEREN[i % DIEREN.length]} ${esc(n)}</button>`).join('')}</div>
      <div class="fs-kies">${[3, 5, 7].map(r => `<button data-r="${r}" style="--k:#ff5fa2" class="${r === rondes ? 'aan' : ''}">${r} spelletjes</button>`).join('')}</div>
      <button class="fs-go" ${gekozen.length < 2 ? 'disabled' : ''}>${gekozen.length < 2 ? 'Kies minstens 2 spelers' : 'Start!'}</button>`;
      ov.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const n = b.dataset.n; if (gekozen.includes(n)) gekozen = gekozen.filter(q => q !== n); else if (gekozen.length < 4) gekozen.push(n); teken(); });
      ov.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { rondes = +b.dataset.r; teken(); });
      $('.fs-go').onclick = () => { if (gekozen.length < 2) return; store.set(SPEL_ID + '_wie', gekozen); begin(); }; };
    teken(); }
  function begin() {
    sp = SPELERS.map(([n, k], i) => ({ n, k, e: DIEREN[i % DIEREN.length] })).filter(s => gekozen.includes(s.n)); totaal = sp.map(() => 0); ronde = 0;
    const pool = MINI.slice().sort(() => Math.random() - .5); volgorde = []; while (volgorde.length < rondes) volgorde.push(...pool.slice().sort(() => Math.random() - .5)); volgorde = volgorde.slice(0, rondes);
    for (let i = 1; i < volgorde.length; i++) if (volgorde[i] === volgorde[i - 1]) { const j = (i + 1) % volgorde.length; [volgorde[i], volgorde[j]] = [volgorde[j], volgorde[i]]; }
    knoppen.innerHTML = sp.map((s, i) => `<button class="fs-knop" data-i="${i}" style="--k:${s.k}"><span>${s.e}</span>${esc(s.n)}${matchMedia('(hover:hover)').matches ? ` <small>(${TOETSEN[i].toUpperCase()})</small>` : ''}</button>`).join('');
    knoppen.querySelectorAll('.fs-knop').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); druk(+b.dataset.i); }); b.addEventListener('contextmenu', e => e.preventDefault()); });
    knoppen.hidden = false; intro(); }
  function intro() { staat = 'intro'; const M = volgorde[ronde]; kop.hidden = false; $('.fs-mn').textContent = M.icoon + ' ' + M.naam; $('.fs-rd').textContent = `spel ${ronde + 1} van ${volgorde.length}`; veld.innerHTML = '';
    ov.hidden = false; ov.innerHTML = `<div class="fs-mini">${M.icoon}</div><div class="fs-titel">${M.naam}</div><div class="fs-tekst">${M.uitleg}</div><button class="fs-go">Klaar? Go!</button>`;
    $('.fs-go').onclick = () => { ov.hidden = true; aftellen(); }; }
  function aftellen() { staat = 'tel'; const M = volgorde[ronde]; mini = M.start(veld, sp, rang => uitslag(rang)); staat = 'tel'; telT = 3;
    const t = document.createElement('div'); t.className = 'fs-tel'; t.textContent = '3'; veld.appendChild(t); toon(440, .15);
    const stap = n => later(() => { if (n > 0) { t.textContent = n; toon(440, .15); stap(n - 1); } else { t.textContent = 'GO!'; toon(880, .3); staat = 'spel'; later(() => t.remove(), 500); } }, 700);
    stap(2); }
  function druk(i) { const b = knoppen.children[i]; if (b) { b.classList.add('in'); later(() => b.classList.remove('in'), 90); }
    if (staat !== 'spel' || !mini) return; const r = mini.druk(i); if (r === 1) toon(500 + i * 120, .06, 'square', .05); else if (r === -1) { toon(140, .2, 'sawtooth', .08); if (b) { b.classList.add('fout'); later(() => b.classList.remove('fout'), 400); } } }
  function uitslag(rang) { if (staat !== 'spel') return; staat = 'uitslag'; mini = null; const n = sp.length, plus = sp.map(() => 0);
    const PT = n === 2 ? [2, 0] : n === 3 ? [3, 1, 0] : [3, 2, 1, 0]; rang.forEach((p, plek) => { plus[p] = PT[plek] || 0; });
    sp.forEach((_, i) => totaal[i] += plus[i]); ronde++;
    [659, 784, 988].forEach((f, k) => later(() => toon(f, .18), k * 100));
    const laatste = ronde >= volgorde.length; const medal = ['🥇', '🥈', '🥉', ''];
    ov.hidden = false; ov.innerHTML = `<div class="fs-titel">${sp[rang[0]].e} ${esc(sp[rang[0]].n)} <b>wint!</b></div>
      <div class="fs-tabel">${rang.map((p, plek) => `<div class="fs-rij" style="--k:${sp[p].k}"><i>${medal[plek] || plek + 1 + '.'}</i><span class="fs-dot"></span><span class="fs-n">${sp[p].e} ${esc(sp[p].n)}</span><span class="fs-plus">+${plus[p]}</span></div>`).join('')}</div>
      <div class="fs-tekst">Tussenstand: ${sp.map((s, i) => `${s.e} ${totaal[i]}`).join(' · ')}</div>
      <button class="fs-go">${laatste ? 'Wie wint de kroon?' : 'Volgend spel'}</button>`;
    $('.fs-go').onclick = () => laatste ? eind() : intro(); }
  function eind() { staat = 'eind'; kop.hidden = true; knoppen.hidden = true; veld.innerHTML = '';
    const orde = sp.map((_, i) => i).sort((a, b) => totaal[b] - totaal[a]), top = totaal[orde[0]], winnaars = orde.filter(i => totaal[i] === top);
    const naam = winnaars.map(i => sp[i].n).join(' en ');
    ov.hidden = false; ov.innerHTML = `<div class="fs-mini">👑</div><div class="fs-titel">${esc(naam)} <b>${winnaars.length > 1 ? 'winnen' : 'wint'}!</b></div>
      <div class="fs-tabel">${orde.map((p, plek) => `<div class="fs-rij" style="--k:${sp[p].k}"><i>${['🥇', '🥈', '🥉', '4.'][plek]}</i><span class="fs-dot"></span><span class="fs-n">${sp[p].e} ${esc(sp[p].n)}</span><span>${totaal[p]} punten</span></div>`).join('')}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="fs-go" data-k="o">Nog een keer</button><button class="fs-go" data-k="m" style="background:rgba(255,255,255,.15);box-shadow:none;font-size:18px">Andere spelers</button></div>`;
    ov.querySelectorAll('[data-k]').forEach(b => b.onclick = () => b.dataset.k === 'o' ? begin() : menu());
    if (api.feest) later(() => api.feest(naam + (winnaars.length > 1 ? ' winnen!' : ' wint!'), top + ' punten'), 300); }

  const kd = e => { const i = TOETSEN.indexOf(e.key.toLowerCase()); if (i >= 0 && i < sp.length && !knoppen.hidden && !e.repeat) druk(i); };
  addEventListener('keydown', kd);
  let vorige = performance.now(), raf = 0, dood = false;
  function lus(t) { if (dood) return; const dt = Math.min(.05, (t - vorige) / 1000); vorige = t; if (staat === 'spel' && mini) try { mini.tik(dt); } catch (e) { console.error(e); } raf = requestAnimationFrame(lus); }
  menu(); raf = requestAnimationFrame(lus);
  stage._fs = { get staat() { return staat; }, druk, get totaal() { return totaal; }, get mini() { return volgorde[ronde] && volgorde[ronde].id; } };
  return () => { dood = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd); timers.forEach(clearTimeout); try { actx && actx.close().catch(() => { }); } catch (e) { } wrap.remove(); delete stage._fs; };
}
