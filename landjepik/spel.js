/* Landjepik: trek een lijn buiten je eigen land en kom terug om het nieuwe stuk in te kleuren.
   Raakt iemand jouw lijn, dan ben je af. Tegen computerspelers in 4 niveaus, of online.
   Eigen ontwerp voor Van Dokkumburg Spellen. */
const SPEL_ID = 'landjepik';
const NIVEAUS = [
  { n: 'Makkelijk', react: .42, l1: [3, 6], l2: [3, 6], marge: .55, jacht: 0, maxSpoor: 22, kijk: .5, slim: 0 },
  { n: 'Normaal', react: .24, l1: [4, 8], l2: [4, 8], marge: 1, jacht: 5, maxSpoor: 32, kijk: .85, slim: .3 },
  { n: 'Moeilijk', react: .12, l1: [5, 11], l2: [5, 10], marge: 1.4, jacht: 9, maxSpoor: 44, kijk: 1, slim: .7 },
  { n: 'Expert', react: .06, l1: [6, 14], l2: [6, 13], marge: 1.8, jacht: 14, maxSpoor: 56, kijk: 1, slim: 1 },
];
const KLEUREN = ['#ff7a1a', '#2f7cf6', '#2fbf71', '#9b4dea', '#ff5fa2', '#f2b800', '#e8463c', '#18b6c9'];
const BOTNAMEN = ['Robo Rik', 'Pixel Pien', 'Turbo Tim', 'Kiwi', 'Bolle Bram', 'Lola Laser', 'Zoef', 'Stip'];
const SNELHEID = 6.2, DRAAI = 9, RONDE = 150, WINST = .6, HERSTART = 3;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const hoekVerschil = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
function licht(hex, f) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; } return `rgb(${r | 0},${g | 0},${b | 0})`; }
function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
/* kaart in een korte tekst: a120b3a14 (letter = waarde, getal = hoeveel achter elkaar) */
function inpakken(arr) { let s = '', v = arr[0], n = 0; for (let i = 0; i < arr.length; i++) { if (arr[i] === v) n++; else { s += String.fromCharCode(97 + v) + n; v = arr[i]; n = 1; } } return s + String.fromCharCode(97 + v) + n; }
function uitpakken(s, arr) { let i = 0; const re = /([a-z])(\d+)/g; let m; while ((m = re.exec(s))) { const v = m[1].charCodeAt(0) - 97, n = +m[2]; arr.fill(v, i, i + n); i += n; } }

export function start(stage, api) {
  const store = api.store, ik = () => api.speler ? api.speler() : 'Jij';
  const wrap = document.createElement('div'); wrap.className = 'lp';
  wrap.innerHTML = `<style>
.lp{position:absolute;inset:0;overflow:hidden;background:#1d3a8a;touch-action:none;user-select:none;-webkit-user-select:none;font-family:"Baloo 2","Chakra Petch",system-ui,sans-serif}
.lp canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.lp-msg{position:absolute;left:50%;top:22%;transform:translate(-50%,-50%);color:#fff;font-weight:800;font-size:clamp(22px,5vw,40px);text-shadow:0 3px 0 rgba(0,0,0,.35),0 0 18px rgba(0,0,0,.35);pointer-events:none;text-align:center;white-space:nowrap}
.lp-msg small{display:block;font-size:.55em;opacity:.9}
.lp-tip{position:absolute;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);background:rgba(16,32,90,.75);color:#fff;border-radius:14px;padding:6px 14px;font-size:clamp(13px,2.4vw,17px);font-weight:700;pointer-events:none;white-space:nowrap;transition:opacity .6s}
.lp-rank{display:flex;flex-direction:column;gap:6px;width:min(420px,88vw)}
.lp-rank div{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.1);border-radius:12px;padding:5px 10px;color:#fff;font-size:18px;font-weight:700;text-align:left}
.lp-rank i{width:18px;height:18px;border-radius:6px;flex:none;box-shadow:inset 0 -3px 0 rgba(0,0,0,.25)}
.lp-rank span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lp-sel{outline:3px solid #ffd23f;outline-offset:-1px}
.lp-rij{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center}
.lp-lab{font-size:16px!important;opacity:.85;margin:0!important}
@media (max-height:460px){.lp-rank div{font-size:15px;padding:2px 8px}.lp-lab{font-size:14px!important}}
</style><canvas></canvas><div class="lp-msg"></div><div class="lp-tip" hidden>Sleep met je vinger om te sturen</div>`;
  stage.appendChild(wrap);
  const cv = wrap.querySelector('canvas'), g = cv.getContext('2d'), msgEl = wrap.querySelector('.lp-msg'), tipEl = wrap.querySelector('.lp-tip');
  const mini = document.createElement('canvas'), mg = mini.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  const maat = () => { const r = stage.getBoundingClientRect(); W = r.width; H = r.height; DPR = Math.min(2, devicePixelRatio || 1); cv.width = W * DPR | 0; cv.height = H * DPR | 0; };
  maat(); const ro = new ResizeObserver(maat); ro.observe(stage);

  /* ---------- geluid ---------- */
  let actx = null;
  function piep(f = 440, d = .1, type = 'sine', vol = .12) {
    if (!api.geluid || !api.geluid() || fase === 'menu') return;
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), gn = actx.createGain(); o.type = type; o.frequency.value = f; gn.gain.setValueAtTime(vol, actx.currentTime); gn.gain.exponentialRampToValueAtTime(.001, actx.currentTime + d); o.connect(gn).connect(actx.destination); o.start(); o.stop(actx.currentTime + d); } catch (e) { }
  }
  const deuntje = (ns, t = 'triangle') => ns.forEach((n, i) => setTimeout(() => piep(n, .16, t), i * 110));

  /* ---------- spelstatus ---------- */
  let G = 56, land = new Uint8Array(G * G), spoor = new Uint8Array(G * G), spelers = [], tijd = 0, fase = 'menu', aftel = 0, mijnId = 0, cam = { x: G / 2, y: G / 2, z: 1 };
  let deeltjes = [], teksten = [], landVersie = 0, miniVersie = -1, eindeT = 0, ov = null;
  let niv = Math.min(3, Math.max(0, store.get('landjepik_niv', 1))), aantal = store.get('landjepik_aantal', 3);
  let net = null, lobby = null, rondeNr = 0, zendT = 0, gastInvoerT = 0, laatsteSnap = 0;

  const telLand = () => { const t = new Array(spelers.length + 1).fill(0); for (let i = 0; i < land.length; i++) t[land[i]]++; spelers.forEach((p, i) => p.cellen = t[i + 1]); };
  const pct = p => Math.round(p.cellen / (G * G) * 1000) / 10;

  function maakSpelers(lijst) {
    // lijst: [{naam, kleur, bot: niveau of -1, wie: 'lokaal'|'gast'|'bot', sleutel}]
    G = lijst.length <= 2 ? 44 : lijst.length <= 4 ? 54 : 62;
    land = new Uint8Array(G * G); spoor = new Uint8Array(G * G);
    spelers = lijst.map((s, i) => ({ ...s, k: i + 1, x: 0, y: 0, hoek: 0, doel: 0, levend: true, wacht: 0, pad: [], cellen: 0, cel: -1, plan: null, denkT: 0, modus: 'plan', kills: 0, best: 0, dx: 0, dy: 0 }));
    const n = spelers.length, a0 = Math.random() * Math.PI * 2;
    spelers.forEach((p, i) => { const a = a0 + i / n * Math.PI * 2, r = G * (n <= 2 ? .28 : .32); plaats(p, G / 2 + Math.cos(a) * r, G / 2 + Math.sin(a) * r); p.hoek = p.doel = a + Math.PI / 2; });
    telLand(); landVersie++;
  }
  function plaats(p, cx, cy) {
    cx = Math.max(4, Math.min(G - 5, Math.round(cx))); cy = Math.max(4, Math.min(G - 5, Math.round(cy)));
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { if (x * x + y * y > 11) continue; const c = (cy + y) * G + cx + x; if (spoor[c]) breekSpoor(spoor[c] - 1, null); land[c] = p.k; }
    p.x = cx + .5; p.y = cy + .5; p.cel = cy * G + cx; p.pad = []; p.levend = true; p.wacht = 0; p.plan = null; p.modus = 'plan'; p.best = Math.max(p.best, 0);
  }
  function vrijePlek() {
    let best = null, bs = -1;
    for (let t = 0; t < 40; t++) {
      const cx = ri(5, G - 6), cy = ri(5, G - 6); let s = 0;
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const c = (cy + y) * G + cx + x; if (!land[c] && !spoor[c]) s++; }
      let ver = 99; for (const q of spelers) if (q.levend) ver = Math.min(ver, Math.hypot(q.x - cx, q.y - cy)); s += Math.min(ver, 14) * 3;
      if (s > bs) { bs = s; best = [cx, cy]; }
    }
    return best;
  }

  /* ---------- regels ---------- */
  function breekSpoor(i, dader) {
    const p = spelers[i]; if (!p || !p.levend) return;
    af(p, dader);
  }
  function af(p, dader) {
    if (!p.levend) return;
    p.levend = false; p.wacht = HERSTART;
    for (const c of p.pad) if (spoor[c] === p.k) spoor[c] = 0;
    p.pad = [];
    for (let i = 0; i < land.length; i++) if (land[i] === p.k) land[i] = 0;
    landVersie++;
    if (dader && dader !== p) dader.kills++;
    gebeurtenis({ t: 'af', w: p.k, d: dader ? dader.k : 0, x: p.x, y: p.y });
  }
  function verover(p) {
    for (const c of p.pad) { spoor[c] = 0; land[c] = p.k; }
    p.pad = [];
    // alles wat niet vanaf de rand bereikbaar is zonder door het land van p te gaan, wordt van p
    const N = G * G, bereik = new Uint8Array(N), rij = new Int32Array(N); let kop = 0, staart = 0;
    const zaai = c => { if (!bereik[c] && land[c] !== p.k) { bereik[c] = 1; rij[staart++] = c; } };
    for (let i = 0; i < G; i++) { zaai(i); zaai((G - 1) * G + i); zaai(i * G); zaai(i * G + G - 1); }
    while (kop < staart) { const c = rij[kop++], x = c % G; if (x > 0) zaai(c - 1); if (x < G - 1) zaai(c + 1); if (c >= G) zaai(c - G); if (c < N - G) zaai(c + G); }
    let nieuw = 0; const geraakt = new Set();
    for (let c = 0; c < N; c++) if (!bereik[c] && land[c] !== p.k) { land[c] = p.k; nieuw++; if (spoor[c] && spoor[c] !== p.k) geraakt.add(spoor[c] - 1); }
    landVersie++;
    for (const i of geraakt) breekSpoor(i, p);
    // ingesloten koppen zonder spoor overleven; spelers die geen land meer hebben, zijn af
    telLand();
    for (const q of spelers) if (q !== p && q.levend && q.cellen === 0) af(q, p);
    gebeurtenis({ t: 'pak', w: p.k, n: nieuw, x: p.x, y: p.y });
  }
  function stapCel(p, c) {
    if (!p.levend) return;
    const s = spoor[c];
    if (s) {
      const q = spelers[s - 1];
      if (q === p) { if (p.pad.lastIndexOf(c) >= p.pad.length - 3) return; af(p, null); return; }
      af(q, p);
    }
    if (land[c] === p.k) { if (p.pad.length) verover(p); }
    else { spoor[c] = p.k; p.pad.push(c); }
  }
  function beweeg(p, dt) {
    if (!p.levend) return;
    const d = hoekVerschil(p.hoek, p.doel), m = DRAAI * dt;
    p.hoek += Math.abs(d) < m ? d : Math.sign(d) * m;
    let nx = p.x + Math.cos(p.hoek) * SNELHEID * dt, ny = p.y + Math.sin(p.hoek) * SNELHEID * dt;
    // tegen de rand: langs de rand glijden
    if (nx < .5 || nx > G - .5) { nx = Math.max(.5, Math.min(G - .5, nx)); const s = Math.sin(p.doel) || Math.sin(p.hoek) || 1; p.hoek = s >= 0 ? Math.PI / 2 : -Math.PI / 2; }
    if (ny < .5 || ny > G - .5) { ny = Math.max(.5, Math.min(G - .5, ny)); const s = Math.cos(p.doel) || Math.cos(p.hoek) || 1; p.hoek = s >= 0 ? 0 : Math.PI; }
    p.x = nx; p.y = ny;
    const cx = Math.floor(nx), cy = Math.floor(ny), ox = p.cel % G, oy = p.cel / G | 0;
    if (cx === ox && cy === oy) return;
    if (cx !== ox && cy !== oy) { stapCel(p, oy * G + cx); if (!p.levend) return; }
    p.cel = cy * G + cx; stapCel(p, p.cel);
  }

  /* ---------- computerspelers ---------- */
  const afstand = new Int16Array(64 * 64), vorige = new Int32Array(64 * 64), bfsRij = new Int32Array(64 * 64);
  function bfs(p) {
    const N = G * G; afstand.fill(-1, 0, N); let kop = 0, staart = 0; const s = p.cel; afstand[s] = 0; vorige[s] = -1; bfsRij[staart++] = s;
    while (kop < staart) {
      const c = bfsRij[kop++], x = c % G, d = afstand[c] + 1;
      const buur = n => { if (afstand[n] < 0 && spoor[n] !== p.k) { afstand[n] = d; vorige[n] = c; bfsRij[staart++] = n; } };
      if (x > 0) buur(c - 1); if (x < G - 1) buur(c + 1); if (c >= G) buur(c - G); if (c < N - G) buur(c + G);
    }
    return staart;
  }
  function padNaar(doel) { const pad = []; let c = doel; while (c >= 0 && pad.length < 400) { pad.push(c); c = vorige[c]; } return pad.reverse(); }
  function stuurNaarCel(p, c) { p.doel = Math.atan2((c / G | 0) + .5 - p.y, c % G + .5 - p.x); }
  function maakPlan(p) {
    const L = NIVEAUS[p.bot]; let best = null, bs = -1e9;
    for (let t = 0; t < 10; t++) {
      const a = (ri(0, 7)) * Math.PI / 4 + (L.slim < .5 ? rnd(-.3, .3) : 0), dx = Math.cos(a), dy = Math.sin(a);
      // stap naar de rand van het eigen land
      let x = p.x, y = p.y, k = 0; while (k < G && x > 1 && y > 1 && x < G - 1 && y < G - 1 && land[(y | 0) * G + (x | 0)] === p.k) { x += dx; y += dy; k++; }
      const l1 = ri(L.l1[0], L.l1[1]), l2 = ri(L.l2[0], L.l2[1]) * (Math.random() < .5 ? 1 : -1);
      const A = [x + dx * l1, y + dy * l1], B = [A[0] - dy * l2, A[1] + dx * l2], C = [B[0] - dx * (l1 + 2), B[1] - dy * (l1 + 2)];
      const binnen = q => q[0] > 1.5 && q[1] > 1.5 && q[0] < G - 1.5 && q[1] < G - 1.5;
      if (!binnen(A) || !binnen(B)) continue;
      let s = Math.random() * 4;
      if (L.slim) {
        // tel hoeveel nieuw land de lus oplevert, en bonus voor land van anderen
        const x0 = Math.min(x, A[0], B[0], C[0]) | 0, x1 = Math.max(x, A[0], B[0], C[0]) | 0, y0 = Math.min(y, A[1], B[1], C[1]) | 0, y1 = Math.max(y, A[1], B[1], C[1]) | 0;
        for (let yy = y0; yy <= y1; yy += 2) for (let xx = x0; xx <= x1; xx += 2) { const v = land[yy * G + xx]; if (v !== p.k) s += v ? 2 * L.slim : 1; else s -= 1; }
        for (const q of spelers) if (q !== p && q.levend) { const dq = Math.min(Math.hypot(q.x - A[0], q.y - A[1]), Math.hypot(q.x - B[0], q.y - B[1])); if (dq < 8) s -= (8 - dq) * 3 * L.slim; }
      }
      if (s > bs) { bs = s; best = [A, B, C]; }
    }
    p.plan = best ? { punten: best, i: 0 } : null;
  }
  function denk(p) {
    const L = NIVEAUS[p.bot];
    bfs(p);
    let thuis = -1, thuisD = 1e9;
    if (p.pad.length) {
      // dichtstbijzijnde eigen land via een veilige route
      for (let i = 0, N = G * G; i < N; i++) if (land[i] === p.k && afstand[i] >= 0 && afstand[i] < thuisD) { thuisD = afstand[i]; thuis = i; }
      if (thuis < 0) { p.modus = 'paniek'; return; }
      // gevaar: hoe snel kan een ander bij mijn lijn?
      if (Math.random() < L.kijk) {
        let dichtst = 1e9;
        for (const q of spelers) {
          if (q === p || !q.levend) continue;
          for (let j = 0; j < p.pad.length; j += 2) { const c = p.pad[j]; const dd = Math.abs(q.x - (c % G + .5)) + Math.abs(q.y - ((c / G | 0) + .5)); if (dd < dichtst) dichtst = dd; }
        }
        if (dichtst < (thuisD + 2) * L.marge) p.modus = 'terug';
      }
      if (p.pad.length > L.maxSpoor) p.modus = 'terug';
    }
    // jagen op de lijn van een ander
    if (L.jacht && p.modus !== 'terug') {
      let doel = -1, dd = 1e9;
      for (const q of spelers) {
        if (q === p || !q.levend || !q.pad.length) continue;
        const qThuis = Math.hypot(q.x - (q.pad[0] % G + .5), q.y - ((q.pad[0] / G | 0) + .5)) + 1;
        for (const c of q.pad) { const a = afstand[c]; if (a >= 0 && a < L.jacht && a < dd && a < qThuis * (1 + L.slim * .5) + 2) { dd = a; doel = c; } }
      }
      if (doel >= 0) { const pad = padNaar(doel); stuurNaarCel(p, pad[Math.min(1, pad.length - 1)]); p.modus = 'jacht'; return; }
      if (p.modus === 'jacht') p.modus = p.pad.length ? 'terug' : 'plan';
    }
    if (p.modus === 'terug' || p.modus === 'paniek') {
      if (!p.pad.length) { p.modus = 'plan'; p.plan = null; }
      else if (thuis >= 0) { const pad = padNaar(thuis); let st = pad[Math.min(1, pad.length - 1)]; if (pad.length > 2) { const c2 = pad[2]; let veilig = true; for (const n of [c2 - 1, c2 + 1, c2 - G, c2 + G]) if (spoor[n] === p.k) veilig = false; if (veilig) st = c2; } stuurNaarCel(p, st); return; }
    }
    if (!p.pad.length && (!p.plan || p.plan.i >= p.plan.punten.length)) { maakPlan(p); p.modus = 'plan'; }
    if (p.plan && p.plan.i < p.plan.punten.length) {
      const [wx, wy] = p.plan.punten[p.plan.i];
      if (Math.hypot(wx - p.x, wy - p.y) < 1) p.plan.i++;
      const q = p.plan.punten[Math.min(p.plan.i, p.plan.punten.length - 1)];
      p.doel = Math.atan2(q[1] - p.y, q[0] - p.x) + (L.slim < .5 ? rnd(-.15, .15) : 0);
    } else if (p.pad.length) { p.modus = 'terug'; }
  }
  function botStap(p, dt) {
    p.denkT -= dt;
    // vlak voor je eigen lijn? meteen opnieuw nadenken
    const vx = p.x + Math.cos(p.hoek) * 1.1, vy = p.y + Math.sin(p.hoek) * 1.1;
    const voor = vx >= 0 && vy >= 0 && vx < G && vy < G ? (vy | 0) * G + (vx | 0) : -1;
    if (voor >= 0 && voor !== p.cel && spoor[voor] === p.k) { p.modus = 'terug'; p.denkT = 0; }
    if (p.denkT <= 0) { p.denkT = NIVEAUS[p.bot].react * rnd(.7, 1.3); denk(p); }
  }

  /* ---------- gebeurtenissen (ook voor online gasten) ---------- */
  let gebeurtenissen = [];
  function gebeurtenis(e) { gebeurtenissen.push(e); toonGebeurtenis(e); }
  function toonGebeurtenis(e) {
    const p = spelers[e.w - 1]; if (!p) return;
    if (e.t === 'af') {
      for (let i = 0; i < 26; i++) { const a = Math.random() * 7, v = rnd(2, 7); deeltjes.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, k: p.kleur }); }
      const d = spelers[e.d - 1];
      if (e.w === mijnId) { toon(d ? `Geraakt door ${esc(d.naam)}!` : 'Over je eigen lijn!', 'Even wachten, je komt zo terug'); piep(160, .4, 'sawtooth', .1); }
      else if (e.d === mijnId) { toon(`Je hebt ${esc(p.naam)} geraakt!`, ''); deuntje([660, 880]); }
      else piep(220, .12, 'square', .04);
    }
    if (e.t === 'pak' && e.n > 0) {
      teksten.push({ x: e.x, y: e.y, t: '+' + Math.max(.1, Math.round(e.n / (G * G) * 1000) / 10) + '%', l: 1, k: p.kleur });
      if (e.w === mijnId) deuntje(e.n > 40 ? [523, 659, 784] : [587, 784]);
    }
  }
  let msgT = 0;
  function toon(a, b) { msgEl.innerHTML = a + (b ? `<small>${b}</small>` : ''); msgT = 2.2; }

  /* ---------- besturing ---------- */
  const keys = {}; let aanwijzer = null, invoerHoek = null;
  const zetHoek = a => { invoerHoek = a; const p = spelers[mijnId - 1]; if (p && (!net || net.host)) p.doel = a; };
  function toetsen() {
    const x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), y = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
    if (x || y) zetHoek(Math.atan2(y, x));
  }
  const kd = e => { if (/^(Arrow|Key[WASD])/.test(e.code)) { keys[e.code] = true; toetsen(); e.preventDefault(); } };
  const ku = e => { keys[e.code] = false; };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  cv.addEventListener('pointerdown', e => { e.preventDefault(); aanwijzer = { id: e.pointerId, x: e.clientX, y: e.clientY, nx: e.clientX, ny: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (_) { } tipEl.style.opacity = 0; });
  cv.addEventListener('pointermove', e => {
    if (!aanwijzer || e.pointerId !== aanwijzer.id) return;
    let dx = e.clientX - aanwijzer.x, dy = e.clientY - aanwijzer.y; const d = Math.hypot(dx, dy);
    aanwijzer.nx = e.clientX; aanwijzer.ny = e.clientY;
    if (d > 10) zetHoek(Math.atan2(dy, dx));
    if (d > 55) { aanwijzer.x = e.clientX - dx / d * 55; aanwijzer.y = e.clientY - dy / d * 55; }
  });
  // iPhone (staand): Safari trekt bij slepen anders de hele pagina mee naar beneden. Op het speelveld zelf nooit scrollen.
  cv.style.touchAction = 'none';
  const geenScroll = e => { if (e.cancelable) e.preventDefault(); };
  cv.addEventListener('touchstart', geenScroll, { passive: false }); cv.addEventListener('touchmove', geenScroll, { passive: false });
  const terug = () => { if (scrollY || document.scrollingElement.scrollTop) scrollTo(0, 0); }; addEventListener('scroll', terug);
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { if (aanwijzer && e.pointerId === aanwijzer.id) aanwijzer = null; });

  /* ---------- tekenen ---------- */
  function tekenMini() {
    if (miniVersie === landVersie && mini.width === G) return; miniVersie = landVersie;
    mini.width = mini.height = G; const im = mg.createImageData(G, G), kl = spelers.map(p => rgb(p.kleur));
    for (let i = 0; i < G * G; i++) { const v = land[i], o = i * 4; if (v) { const [r, gg, b] = kl[v - 1]; im.data[o] = r; im.data[o + 1] = gg; im.data[o + 2] = b; im.data[o + 3] = 255; } else { im.data[o] = 236; im.data[o + 1] = 243; im.data[o + 2] = 252; im.data[o + 3] = 255; } }
    mg.putImageData(im, 0, 0);
  }
  function teken(dt) {
    const ik_ = spelers[mijnId - 1];
    const cs = Math.max(14, Math.min(34, Math.min(W, H) / (W < 600 || H < 500 ? 17 : 22)));
    if (ik_ && ik_.levend) { cam.x += (ik_.x - cam.x) * Math.min(1, dt * 6); cam.y += (ik_.y - cam.y) * Math.min(1, dt * 6); }
    else if (fase !== 'spel') { cam.x += (G / 2 - cam.x) * Math.min(1, dt * 2); cam.y += (G / 2 - cam.y) * Math.min(1, dt * 2); }
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    // achtergrond buiten het veld
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2a4fb8'); bg.addColorStop(1, '#16307a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const ox = W / 2 - cam.x * cs, oy = H / 2 - cam.y * cs;
    g.fillStyle = 'rgba(255,255,255,.06)';
    for (let y = ((oy % 40) + 40) % 40 - 40; y < H; y += 40) for (let x = ((ox % 40) + 40) % 40 - 40; x < W; x += 40) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
    // veld met rand
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(ox - 6, oy + 2, G * cs + 12, G * cs + 12);
    g.fillStyle = '#fff'; g.fillRect(ox - 6, oy - 6, G * cs + 12, G * cs + 12);
    const x0 = Math.max(0, Math.floor(-ox / cs)), x1 = Math.min(G - 1, Math.ceil((W - ox) / cs)), y0 = Math.max(0, Math.floor(-oy / cs)), y1 = Math.min(G - 1, Math.ceil((H - oy) / cs));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { g.fillStyle = (x + y) & 1 ? '#eef4fc' : '#e5eefa'; g.fillRect(ox + x * cs, oy + y * cs, cs + .5, cs + .5); }
    // land: verhoogde tegels met een donkere zijkant
    const zij = cs * .28, kleur = spelers.map(p => p.kleur), donker = spelers.map(p => licht(p.kleur, -.28)), glans = spelers.map(p => licht(p.kleur, .18));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const v = land[y * G + x]; if (!v) continue;
      if (y === G - 1 || land[(y + 1) * G + x] !== v) { g.fillStyle = donker[v - 1]; g.fillRect(ox + x * cs, oy + (y + 1) * cs - zij * .2, cs + .5, zij); }
    }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const v = land[y * G + x]; if (!v) continue;
      g.fillStyle = kleur[v - 1]; g.fillRect(ox + x * cs, oy + y * cs - zij * .2, cs + .5, cs + .5);
      if (y === 0 || land[(y - 1) * G + x] !== v) { g.fillStyle = glans[v - 1]; g.fillRect(ox + x * cs, oy + y * cs - zij * .2, cs + .5, cs * .18); }
    }
    // lijnen
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const p of spelers) {
      if (!p.levend || !p.pad.length) continue;
      g.strokeStyle = p.kleur; g.globalAlpha = .55; g.lineWidth = cs * .62; g.beginPath();
      p.pad.forEach((c, i) => { const px = ox + (c % G + .5) * cs, py = oy + ((c / G | 0) + .5) * cs; i ? g.lineTo(px, py) : g.moveTo(px, py); });
      g.lineTo(ox + p.x * cs, oy + p.y * cs); g.stroke(); g.globalAlpha = 1;
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = cs * .14; g.setLineDash([cs * .3, cs * .35]); g.stroke(); g.setLineDash([]);
    }
    // spelers
    for (const p of spelers) {
      if (!p.levend) continue;
      const px = ox + p.x * cs, py = oy + p.y * cs, r = cs * .62;
      if (px < -50 || py < -50 || px > W + 50 || py > H + 50) continue;
      g.save(); g.translate(px, py);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, r * .55, r * .95, r * .45, 0, 0, 7); g.fill();
      g.rotate(p.hoek);
      const gr = g.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r * 1.1); gr.addColorStop(0, licht(p.kleur, .45)); gr.addColorStop(1, licht(p.kleur, -.15));
      g.fillStyle = gr; g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, cs * .1);
      g.beginPath(); g.roundRect ? g.roundRect(-r, -r, r * 2, r * 2, r * .45) : g.rect(-r, -r, r * 2, r * 2); g.fill(); g.stroke();
      // oogjes kijken vooruit
      for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(r * .3, s * r * .36, r * .27, 0, 7); g.fill(); g.fillStyle = '#1d2340'; g.beginPath(); g.arc(r * .4, s * r * .36, r * .13, 0, 7); g.fill(); }
      g.restore();
      // naam
      const naam = p.k === mijnId ? 'Jij' : p.naam; g.font = `800 ${Math.max(11, cs * .5)}px "Baloo 2",system-ui,sans-serif`; const tw = g.measureText(naam).width;
      g.fillStyle = 'rgba(16,32,90,.7)'; g.beginPath(); g.roundRect ? g.roundRect(px - tw / 2 - 6, py - r - cs * .95, tw + 12, cs * .7, 8) : g.rect(px - tw / 2 - 6, py - r - cs * .95, tw + 12, cs * .7); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(naam, px, py - r - cs * .6);
    }
    // deeltjes en teksten
    deeltjes = deeltjes.filter(d => (d.l -= dt * 1.2) > 0);
    for (const d of deeltjes) { d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= .96; d.vy *= .96; g.globalAlpha = d.l; g.fillStyle = d.k; g.fillRect(ox + d.x * cs - cs * .2, oy + d.y * cs - cs * .2, cs * .4, cs * .4); }
    teksten = teksten.filter(t => (t.l -= dt * .7) > 0);
    for (const t of teksten) { g.globalAlpha = Math.min(1, t.l * 2); g.font = `800 ${cs * .9}px "Baloo 2",system-ui,sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#fff'; const ty = oy + (t.y - (1 - t.l) * 2.5) * cs - cs; g.strokeText(t.t, ox + t.x * cs, ty); g.fillStyle = t.k; g.fillText(t.t, ox + t.x * cs, ty); }
    g.globalAlpha = 1;
    // stuurcirkel onder de vinger
    if (aanwijzer) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; g.beginPath(); g.arc(aanwijzer.x, aanwijzer.y, 55, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(aanwijzer.nx, aanwijzer.ny, 16, 0, 7); g.fill(); }
    // kaartje rechtsboven
    tekenMini();
    const ms = Math.min(130, Math.max(80, Math.min(W, H) * .24)), mx = W - ms - 10, my = 10;
    g.fillStyle = 'rgba(16,32,90,.55)'; g.fillRect(mx - 4, my - 4, ms + 8, ms + 8); g.imageSmoothingEnabled = false; g.drawImage(mini, mx, my, ms, ms); g.imageSmoothingEnabled = true;
    for (const p of spelers) if (p.levend) { g.fillStyle = p.k === mijnId ? '#fff' : '#1d2340'; g.beginPath(); g.arc(mx + p.x / G * ms, my + p.y / G * ms, p.k === mijnId ? 3.5 : 2.5, 0, 7); g.fill(); }
    // ranglijst linksboven
    const lijst = [...spelers].sort((a, b) => b.cellen - a.cellen).slice(0, Math.min(5, H < 420 ? 3 : 5));
    const fs = Math.max(12, Math.min(16, H / 32)), rh = fs + 8, bw = Math.min(170, Math.max(140, W * .3));
    lijst.forEach((p, i) => {
      const y = 10 + i * (rh + 3), w = Math.max(rh, bw * Math.min(1, pct(p) / 50 + .25));
      g.fillStyle = 'rgba(16,32,90,.55)'; g.fillRect(10, y, bw, rh);
      g.fillStyle = p.kleur; g.globalAlpha = p.levend ? 1 : .45; g.fillRect(10, y, w, rh); g.globalAlpha = 1;
      g.fillStyle = '#fff'; g.font = `800 ${fs}px "Baloo 2",system-ui,sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.save(); g.beginPath(); g.rect(10, y, bw - 48, rh); g.clip(); g.fillText(`${i + 1}. ${p.k === mijnId ? 'Jij' : p.naam}`, 16, y + rh / 2 + 1); g.restore(); g.textAlign = 'right'; g.fillText(pct(p) + '%', 10 + bw - 6, y + rh / 2 + 1);
    });
    // aftellen of wachten
    if (fase === 'aftel') { g.fillStyle = '#fff'; g.strokeStyle = 'rgba(16,32,90,.6)'; g.lineWidth = 8; g.font = `800 ${Math.min(W, H) * .25}px "Baloo 2",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = Math.ceil(aftel); g.strokeText(t, W / 2, H / 2); g.fillText(t, W / 2, H / 2); }
    if (ik_ && !ik_.levend && fase === 'spel') { g.fillStyle = 'rgba(255,255,255,.9)'; g.font = `800 ${Math.min(W, H) * .07}px "Baloo 2",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Terug over ' + Math.ceil(ik_.wacht), W / 2, H * .62); }
  }
  function hud() {
    const p = spelers[mijnId - 1]; if (!p || !api.info) return;
    const rest = Math.max(0, Math.ceil(RONDE - tijd)), mm = Math.floor(rest / 60), ss = String(rest % 60).padStart(2, '0');
    const s = `⏱ ${mm}:${ss}|Jij ${pct(p)}%`; if (s === hud.vorig) return; hud.vorig = s;
    api.info([['lp-t', `⏱ ${mm}:${ss}`], ['lp-p', `Jij ${pct(p)}%`]]);
  }

  /* ---------- spelverloop ---------- */
  function sim(dt) {
    tijd += dt;
    for (const p of spelers) {
      if (!p.levend) { p.wacht -= dt; if (p.wacht <= 0) { const plek = vrijePlek(); if (plek) { plaats(p, plek[0], plek[1]); telLand(); landVersie++; p.hoek = p.doel = Math.atan2(G / 2 - p.y, G / 2 - p.x); } } continue; }
      if (p.wie === 'bot') botStap(p, dt);
    }
    for (const p of spelers) beweeg(p, dt);
    if (Math.random() < .2) telLand();
    for (const p of spelers) p.best = Math.max(p.best, p.cellen);
    const top = spelers.reduce((a, b) => b.cellen > a.cellen ? b : a, spelers[0]);
    if (fase === 'spel' && (tijd >= RONDE || (top && top.cellen >= G * G * WINST))) einde();
  }
  let vorigeT = performance.now(), acc = 0, raf = 0;
  function lus(nu) {
    raf = requestAnimationFrame(lus);
    const dt = Math.min(.1, (nu - vorigeT) / 1000); vorigeT = nu;
    if (msgT > 0) { msgT -= dt; msgEl.style.opacity = Math.min(1, msgT * 2); }
    const baas = !net || net.host;
    if (fase === 'aftel') { aftel -= dt; if (aftel <= 0) { fase = 'spel'; deuntje([784, 1047]); } }
    if ((fase === 'spel' && baas) || (fase === 'menu' && !net && spelers.length && spelers.every(p => p.wie === 'bot'))) {
      acc += dt; while (acc >= 1 / 60) { sim(1 / 60); acc -= 1 / 60; if (fase !== 'spel') break; }
      if (net) { zendT -= dt; if (zendT <= 0) { zendT = 1 / 15; stuurStatus(); } }
    }
    if (net && !net.host) {
      // gast: koppen soepel naar de laatste stand laten schuiven
      const na = (performance.now() - laatsteSnap) / 1000;
      for (const p of spelers) { if (!p.levend) continue; const tx = p.sx + Math.cos(p.hoek) * SNELHEID * Math.min(na, .15), ty = p.sy + Math.sin(p.hoek) * SNELHEID * Math.min(na, .15); p.x += (tx - p.x) * Math.min(1, dt * 14); p.y += (ty - p.y) * Math.min(1, dt * 14); }
      if (fase === 'spel') { gastInvoerT -= dt; if (gastInvoerT <= 0 && invoerHoek != null) { gastInvoerT = 1 / 15; net.zend({ t: 'in', s: net.sleutel, a: Math.round(invoerHoek * 100) / 100 }); } }
    }
    if (fase === 'spel' || fase === 'aftel' || fase === 'eind') hud();
    teken(dt);
  }

  function begin(lijst, mijn) {
    maakSpelers(lijst); mijnId = mijn; tijd = 0; fase = 'aftel'; aftel = 3; deeltjes = []; teksten = []; invoerHoek = null; hud.vorig = '';
    const p = spelers[mijnId - 1]; if (p) { cam.x = p.x; cam.y = p.y; }
    tipEl.hidden = false; tipEl.style.opacity = 1; tipEl.textContent = matchMedia('(pointer:fine)').matches ? 'Stuur met de pijltjes of met de muis' : 'Sleep met je vinger om te sturen';
    setTimeout(() => tipEl.style.opacity = 0, 5000);
    deuntje([523, 659]);
  }
  function startTegenComputer() {
    const mijnKleur = (api.spelers || []).find(s => s[0] === ik())?.[1] || KLEUREN[0];
    const kleuren = KLEUREN.filter(k => k !== mijnKleur).sort(() => Math.random() - .5), namen = [...BOTNAMEN].sort(() => Math.random() - .5);
    const lijst = [{ naam: ik(), kleur: mijnKleur, bot: -1, wie: 'lokaal' }];
    for (let i = 0; i < aantal; i++) lijst.push({ naam: namen[i], kleur: kleuren[i], bot: niv, wie: 'bot' });
    begin(lijst, 1);
  }
  function einde() {
    if (fase === 'eind') return; fase = 'eind'; telLand();
    const rang = [...spelers].sort((a, b) => b.cellen - a.cellen).map(p => ({ k: p.k, naam: p.naam, kleur: p.kleur, pct: pct(p), best: Math.round(p.best / (G * G) * 1000) / 10, kills: p.kills }));
    if (net && net.host) { stuurStatus(); net.zend({ t: 'eind', rang }); }
    eindScherm(rang);
  }
  function eindScherm(rang) {
    fase = 'eind'; msgT = 0; msgEl.style.opacity = 0;
    const winnaar = rang[0], ikWin = winnaar.k === mijnId, mij = rang.find(r => r.k === mijnId);
    let extra = '';
    if (!net && mij) {
      const sleutel = 'landjepik:' + NIVEAUS[niv].n, rec = store.get('landjepik_rec', {}), oud = rec[sleutel] || 0;
      if (api.addScore) api.addScore(sleutel, mij.pct);
      if (mij.pct > oud) { rec[sleutel] = mij.pct; store.set('landjepik_rec', rec); extra = `<p>Nieuw record op ${NIVEAUS[niv].n}: <b>${mij.pct}%</b>!</p>`; }
      else extra = `<p style="font-size:16px;opacity:.85">Record op ${NIVEAUS[niv].n}: ${oud}%</p>`;
    }
    const titel = ikWin ? 'Jij wint!' : esc(winnaar.k === mijnId ? 'Jij' : winnaar.naam) + ' wint!';
    if (ikWin) deuntje([523, 659, 784, 1047]); else deuntje([392, 330, 262]);
    const knoppen = !net ? `<button class="big" data-o="weer">Nog een keer</button><button class="choice" data-o="menu" style="min-width:0">Menu</button>`
      : net.host ? `<button class="big" data-o="weer">Nog een potje</button><button class="choice" data-o="stop" style="min-width:0">Stoppen</button>`
        : `<p style="font-size:16px">Wachten tot ${esc(net.hostNaam || 'de ander')} een nieuw potje start…</p><button class="choice" data-o="stop" style="min-width:0">Stoppen</button>`;
    scherm(`<h3>${titel}</h3><div class="lp-rank">${rang.map((r, i) => `<div><b>${i + 1}</b><i style="background:${r.kleur}"></i><span>${esc(r.k === mijnId ? 'Jij' : r.naam)}</span>${r.pct}%</div>`).join('')}</div>${extra}<div class="lp-rij">${knoppen}</div>`);
    if (ikWin && api.feest && !net) setTimeout(() => api.feest('Jij wint!', mij.pct + '% van het veld is van jou'), 300);
    ov.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
      const o = b.dataset.o; weg();
      if (o === 'weer') { if (net) hostStart(); else startTegenComputer(); }
      else if (o === 'menu') menu();
      else if (o === 'stop') { verlaat(); menu(); }
    });
  }

  /* ---------- schermen ---------- */
  function weg() { if (ov) { try { ov.remove(); } catch (e) { } ov = null; } }
  function scherm(html) { weg(); ov = api.overlay(stage, html); return ov; }
  function menu() {
    fase = 'menu'; if (api.info) api.info([]);
    { maakSpelers([{ naam: 'Oranje', kleur: KLEUREN[0], bot: 1, wie: 'bot' }, { naam: 'Blauw', kleur: KLEUREN[1], bot: 1, wie: 'bot' }, { naam: 'Groen', kleur: KLEUREN[2], bot: 1, wie: 'bot' }, { naam: 'Paars', kleur: KLEUREN[3], bot: 1, wie: 'bot' }]); mijnId = 0; }
    const teken_ = () => {
      scherm(`<h3>Landjepik</h3><p>Ga met je blokje buiten je land en kom terug: alles binnen je lijn wordt van jou. Raakt iemand je lijn, dan ben je af!</p>
<p class="lp-lab">Computerspelers</p><div class="lp-rij">${NIVEAUS.map((l, i) => `<button class="choice${i === niv ? ' lp-sel' : ''}" data-n="${i}" style="min-width:0">${l.n}</button>`).join('')}</div>
<div class="lp-rij"><span class="lp-lab">Aantal:</span>${[1, 3, 5].map(a => `<button class="choice${a === aantal ? ' lp-sel' : ''}" data-a="${a}" style="min-width:0;padding:6px 16px">${a}</button>`).join('')}</div>
<div class="lp-rij"><button class="big" data-o="go" style="margin:0">Spelen</button><button class="choice" data-o="on" style="min-width:0">Online<small style="font-weight:500;font-size:14px;display:block">ieder op een eigen apparaat</small></button></div>`);
      ov.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { niv = +b.dataset.n; store.set('landjepik_niv', niv); piep(600, .04, 'triangle', .05); teken_(); });
      ov.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { aantal = +b.dataset.a; store.set('landjepik_aantal', aantal); piep(600, .04, 'triangle', .05); teken_(); });
      ov.querySelector('[data-o=go]').onclick = () => { weg(); startTegenComputer(); };
      ov.querySelector('[data-o=on]').onclick = () => { weg(); online(); };
    };
    teken_();
  }

  /* ---------- online (de maker van het spel rekent, de anderen kijken en sturen) ---------- */
  function stuurStatus() {
    if (!net) return;
    const p = spelers.map(q => [Math.round(q.x * 100) / 100, Math.round(q.y * 100) / 100, Math.round(q.hoek * 100) / 100, q.levend ? 1 : 0, Math.ceil(q.wacht * 10) / 10, q.kills, q.best]);
    const m = { t: 'st', n: rondeNr, p, tijd: Math.round(tijd * 10) / 10, sp: inpakken(spoor), e: gebeurtenissen };
    // de padvolgorde is nodig om de lijnen te tekenen
    m.pad = spelers.map(q => q.pad.length ? inpakkenPad(q.pad) : '');
    if (net.landV !== landVersie) { m.l = inpakken(land); net.landV = landVersie; }
    else if ((net.teller = (net.teller || 0) + 1) % 15 === 0) m.l = inpakken(land);
    gebeurtenissen = [];
    net.zend(m);
  }
  const inpakkenPad = pad => pad.join(',');
  function ontvangStatus(m) {
    if (m.n !== rondeNr || !spelers.length) return;
    laatsteSnap = performance.now();
    m.p.forEach((a, i) => { const q = spelers[i]; if (!q) return; const was = q.levend; q.sx = a[0]; q.sy = a[1]; q.hoek = a[2]; q.levend = !!a[3]; q.wacht = a[4]; q.kills = a[5]; q.best = a[6]; if ((!was && q.levend) || !q.gezien) { q.x = q.sx; q.y = q.sy; q.gezien = true; } });
    if (m.l) { uitpakken(m.l, land); landVersie++; telLand(); }
    uitpakken(m.sp, spoor);
    m.pad.forEach((s, i) => { if (spelers[i]) spelers[i].pad = s ? s.split(',').map(Number) : []; });
    tijd = m.tijd;
    if (fase === 'aftel' && tijd > 0) fase = 'spel';
    for (const e of m.e || []) toonGebeurtenis(e);
  }
  async function online() {
    scherm(`<h3>Online spelen</h3><p>Verbinden…</p>`);
    try {
      const sbc = await api.sb();
      lobby = sbc.channel('lobby-land', { config: { presence: { key: Math.random().toString(36).slice(2, 9) } } });
      const draw = () => {
        if (!lobby || net) return; const st = lobby.presenceState(), open = [];
        for (const k in st) for (const p of st[k]) if (p.room && p.room !== lobby.mine) open.push(p);
        scherm(`<h3>Landjepik online</h3><p>${open.length ? 'Tik op iemand om mee te spelen:' : 'Er wacht nog niemand. Start zelf een spel, dan ziet de ander jou hier staan.'}</p><div class="choices">${open.map(p => `<button class="choice" data-r="${esc(p.room)}" data-h="${esc(p.name)}" style="min-width:0">${esc(p.name)} wacht op jou</button>`).join('')}</div><button class="big" data-o="new">Zelf een spel starten</button><button class="choice" data-o="back" style="min-width:0">Terug</button>`);
        ov.querySelector('[data-o=new]').onclick = async () => { const room = Math.random().toString(36).slice(2, 8); lobby.mine = room; await lobby.track({ name: ik(), room }); join(room, true) };
        ov.querySelector('[data-o=back]').onclick = () => { verlaat(); menu(); };
        ov.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const r = b.dataset.r, h = b.dataset.h; try { lobby.unsubscribe(); } catch (e) { } lobby = null; join(r, false, h); });
      };
      lobby.on('presence', { event: 'sync' }, draw);
      lobby.subscribe(st => { if (st === 'SUBSCRIBED') draw(); else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') mislukt(); });
    } catch (e) { mislukt(); }
  }
  async function join(code, host, hostNaam) {
    scherm(`<h3>Verbinden…</h3>`);
    try {
      const sbc = await api.sb();
      const sleutel = (host ? 'h-' : 'g-') + Math.random().toString(36).slice(2, 8);
      const ch = sbc.channel('land-' + code, { config: { broadcast: { self: false }, presence: { key: sleutel } } });
      net = { code, host, sleutel, ch, hostNaam: host ? ik() : hostNaam, gasten: [], zend: m => ch.send({ type: 'broadcast', event: 'm', payload: m }) };
      ch.on('broadcast', { event: 'm' }, ({ payload: m }) => {
        if (!net) return;
        if (net.host) {
          if (m.t === 'in') { const p = spelers.find(q => q.sleutel === m.s); if (p && fase !== 'eind') p.doel = m.a; }
        } else {
          if (m.t === 'start') { weg(); rondeNr = m.n; const mijn = m.lijst.findIndex(s => s.sleutel === net.sleutel) + 1; if (!mijn) return; begin(m.lijst.map(s => ({ ...s, wie: s.sleutel === net.sleutel ? 'lokaal' : s.wie })), mijn); G = m.G; land = new Uint8Array(G * G); spoor = new Uint8Array(G * G); spelers.forEach(p => { p.sx = p.x; p.sy = p.y; }); }
          if (m.t === 'st') ontvangStatus(m);
          if (m.t === 'eind' && m.rang) { if (fase !== 'eind') eindScherm(m.rang); }
        }
      });
      ch.on('presence', { event: 'sync' }, () => {
        if (!net) return; const st = ch.presenceState();
        if (net.host) {
          net.gasten = []; for (const k in st) if (k.startsWith('g-')) for (const p of st[k]) net.gasten.push({ sleutel: k, naam: p.name });
          // een gast die weggaat, wordt een computerspeler
          for (const p of spelers) if (p.wie === 'gast' && !st[p.sleutel]) { p.wie = 'bot'; p.bot = 1; p.naam += ' (weg)'; }
          if (fase === 'menu' || fase === 'wacht') wachtScherm();
        } else {
          const hostEr = Object.keys(st).some(k => k.startsWith('h-'));
          if (hostEr) net.hostGezien = true;
          else if (net.hostGezien) { verlaat(); scherm(`<h3>Het spel is gestopt</h3><p>${esc(hostNaam || 'De ander')} is weggegaan.</p><button class="big">Terug</button>`); ov.querySelector('.big').onclick = () => { weg(); menu(); }; }
        }
      });
      ch.subscribe(async st => {
        if (st === 'SUBSCRIBED') { await ch.track({ name: ik() }); if (!net) return; if (net.host) { fase = 'wacht'; wachtScherm(); } else scherm(`<h3>Verbonden!</h3><p>Wachten tot ${esc(hostNaam || 'de ander')} het spel start…</p><button class="choice" data-o="stop" style="min-width:0">Stoppen</button>`), ov.querySelector('[data-o=stop]').onclick = () => { verlaat(); menu(); }; }
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') mislukt();
      });
    } catch (e) { mislukt(); }
  }
  function wachtScherm() {
    if (!net || !net.host) return;
    const gs = net.gasten;
    scherm(`<h3>Landjepik online</h3><p>${gs.length ? 'Klaar om te spelen met:' : 'Wachten op andere spelers… Zij zien jou nu bij Online staan.'}</p>
<div class="lp-rank">${[{ naam: ik() + ' (jij)' }, ...gs].map((s, i) => `<div><i style="background:${KLEUREN[i]}"></i><span>${esc(s.naam)}</span></div>`).join('')}</div>
<div class="lp-rij"><span class="lp-lab">Computers erbij:</span>${[0, 1, 2, 3].map(a => `<button class="choice${a === (net.bots ?? 2) ? ' lp-sel' : ''}" data-a="${a}" style="min-width:0;padding:6px 14px">${a}</button>`).join('')}</div>
<div class="lp-rij"><span class="lp-lab">Niveau:</span>${NIVEAUS.map((l, i) => `<button class="choice${i === niv ? ' lp-sel' : ''}" data-n="${i}" style="min-width:0;padding:6px 10px;font-size:15px">${l.n}</button>`).join('')}</div>
<div class="lp-rij"><button class="big" data-o="go" style="margin:0"${gs.length ? '' : ' disabled'}>Start!</button><button class="choice" data-o="stop" style="min-width:0">Stoppen</button></div>`);
    ov.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { net.bots = +b.dataset.a; wachtScherm(); });
    ov.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { niv = +b.dataset.n; store.set('landjepik_niv', niv); wachtScherm(); });
    const go = ov.querySelector('[data-o=go]'); if (!gs.length) go.style.opacity = .5;
    go.onclick = () => { if (net.gasten.length) { weg(); hostStart(); } };
    ov.querySelector('[data-o=stop]').onclick = () => { verlaat(); menu(); };
  }
  function hostStart() {
    if (!net) return;
    if (lobby) { try { lobby.untrack(); lobby.unsubscribe(); } catch (e) { } lobby = null; }
    rondeNr++;
    const namen = [...BOTNAMEN].sort(() => Math.random() - .5);
    const lijst = [{ naam: ik(), kleur: KLEUREN[0], bot: -1, wie: 'lokaal', sleutel: net.sleutel }];
    net.gasten.slice(0, 5).forEach((s, i) => lijst.push({ naam: s.naam, kleur: KLEUREN[i + 1], bot: -1, wie: 'gast', sleutel: s.sleutel }));
    const nb = net.bots ?? 2; for (let i = 0; i < nb; i++) lijst.push({ naam: namen[i], kleur: KLEUREN[lijst.length], bot: niv, wie: 'bot', sleutel: 'bot' + i });
    begin(lijst, 1);
    // gasten krijgen dezelfde lijst; de stand volgt via 'st'
    net.zend({ t: 'start', n: rondeNr, G, lijst: lijst.map(s => ({ naam: s.naam, kleur: s.kleur, bot: s.bot, wie: s.wie === 'lokaal' ? 'gast' : s.wie, sleutel: s.sleutel })) });
    net.landV = -1;
    // nog een paar keer de start sturen voor wie hem miste
    let n = 0; const t = setInterval(() => { if (!net || fase !== 'aftel' || ++n > 4) return clearInterval(t); stuurStatus(); }, 500);
  }
  function mislukt() { verlaat(); scherm(`<h3>Geen verbinding</h3><p>Online spelen lukt nu niet. Controleer het internet en probeer het opnieuw.</p><button class="big">Terug</button>`); ov.querySelector('.big').onclick = () => { weg(); menu(); }; }
  function verlaat() {
    if (net) { try { net.ch.unsubscribe(); } catch (e) { } net = null; }
    if (lobby) { try { lobby.unsubscribe(); } catch (e) { } lobby = null; }
    if (fase !== 'eind') fase = 'menu';
  }

  raf = requestAnimationFrame(lus);
  if (api.debug) api.debug({ sim, spelers: () => spelers, land: () => land, G: () => G, zet: (n, a) => { niv = n; aantal = a; }, start: startTegenComputer, fase: v => (v && (fase = v), fase) });
  if (api.autoOnline) online(); else menu();
  return () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('scroll', terug); verlaat(); weg(); wrap.remove(); if (api.info) api.info([]); try { actx && actx.close(); } catch (e) { } };
}
