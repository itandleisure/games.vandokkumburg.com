/* Gedeeld kader voor de puzzelspellen: menu met dagpuzzel en niveaus, timer, knoppen,
   winscherm met streak. Een spel levert maak() en bord(). */
import { maakStreak, streakHtml, zaadRng, vandaag } from './streak.js';
export const tijdTekst = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

export function puzzelKader(stage, api, spel) {
  const store = api.store, ID = spel.id, K = spel.kleur || {};
  const wrap = document.createElement('div'); wrap.className = 'pz';
  wrap.innerHTML = `<style>
.pz{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;overflow:hidden;background:radial-gradient(circle at 12% 18%,rgba(255,255,255,.75),rgba(255,255,255,0) 30%),radial-gradient(circle at 88% 85%,rgba(255,255,255,.55),rgba(255,255,255,0) 35%),radial-gradient(rgba(0,0,0,.06) 1.2px,transparent 1.7px) 0 0/22px 22px,${K.bg || 'linear-gradient(160deg,#eef6ff,#dcebff)'};color:#22263a;font-family:"Chakra Petch","Baloo 2",system-ui,sans-serif;user-select:none;-webkit-user-select:none}
.pz [hidden]{display:none!important}
.pz-kop{display:flex;align-items:center;gap:8px;width:100%;max-width:640px;padding:8px 12px 2px;font-weight:800;font-size:clamp(15px,2.8vw,20px);flex:none}
.pz-kop .pz-sp{flex:1}
.pz-chip{background:linear-gradient(#fff,#f1f3fa);border-radius:12px;padding:3px 10px;box-shadow:0 2px 0 rgba(0,0,0,.1);white-space:nowrap}
.pz-midden{flex:1;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:4px 10px}
.pz-bord{position:relative;touch-action:none;flex:none;filter:drop-shadow(0 10px 14px rgba(30,40,80,.2))}
.pz-onder{display:flex;flex-direction:column;align-items:center;gap:8px;width:100%;max-width:520px;flex:none}
.pz-pad{width:100%}
.pz-knoppen{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.pz-k{border:0;border-radius:14px;padding:9px 14px;font-weight:800;font-size:clamp(14px,2.5vw,17px);background:linear-gradient(#fff,#eef1f8);color:#22263a;box-shadow:0 4px 0 rgba(0,0,0,.14),0 6px 10px rgba(30,40,80,.1);min-height:44px;transition:transform .08s}.pz-k:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.14)}
.pz-k:disabled{opacity:.4}.pz-k.aan{background:${K.accent || '#2f7cf6'};color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.25),0 0 14px ${K.accent || '#2f7cf6'}66}
.pz-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:14px;text-align:center;background:${K.ov || 'rgba(238,246,255,.97)'};overflow:auto;z-index:4}
.pz-titel{font-size:clamp(30px,8vw,54px);font-weight:800;line-height:1;color:${K.titel || '#2f5fd0'};text-shadow:0 4px 0 rgba(0,0,0,.08)}.pz-titel b{color:${K.titel2 || '#e8590c'}}
.pz-tekst{max-width:540px;font-size:clamp(15px,2.4vw,18px);line-height:1.35;background:#fff;border-radius:14px;padding:8px 14px}
.pz-lv{display:flex;flex-direction:column;gap:8px;width:min(420px,100%)}
.pz-lv button{border:0;border-radius:16px;padding:10px 14px;background:linear-gradient(#fff,#f3f5fb);box-shadow:0 4px 0 rgba(0,0,0,.12);display:flex;align-items:center;gap:10px;font-weight:800;font-size:18px;color:#22263a;text-align:left}
.pz-lv button span{flex:1}.pz-lv button small{font-weight:600;color:#6a7088;font-size:14px}
.pz-lv .pz-kind{background:#e6f7ea}.pz-lv .pz-dag{background:linear-gradient(#ffe8a8,#ffd166)}
.pz-go{background:linear-gradient(#3fd36a,#22a94a);color:#fff;font-weight:800;font-size:clamp(20px,4vw,26px);border-radius:18px;padding:10px 30px;box-shadow:0 6px 0 #157a33;border:0}
.pz-melding{position:absolute;left:50%;top:56px;transform:translateX(-50%);background:#22263a;color:#fff;border-radius:12px;padding:6px 14px;font-weight:700;font-size:15px;z-index:3;pointer-events:none;max-width:90%;text-align:center}
@media (orientation:landscape) and (max-height:560px){.pz-kop{display:none}.pz-midden{flex-direction:row;gap:14px}.pz-onder{width:auto;max-width:300px;min-width:220px}
 .pz-zijinfo{display:flex!important}
 .pz-ov{gap:6px;padding:8px}.pz-titel{font-size:30px}.pz-tekst{font-size:14px;padding:5px 10px}.pz-lv{flex-direction:row;flex-wrap:wrap;justify-content:center;width:100%;max-width:760px}.pz-lv button{padding:7px 10px;font-size:15px}}
.pz-zijinfo{display:none;gap:8px;justify-content:center;font-weight:800}
${spel.css || ''}
</style>
<div class="pz-kop"><span class="pz-chip pz-niv"></span><span class="pz-sp"></span><span class="pz-chip pz-tijd">0:00</span></div>
<div class="pz-midden"><div class="pz-bord"></div><div class="pz-onder"><div class="pz-zijinfo"><span class="pz-chip pz-niv"></span><span class="pz-chip pz-tijd">0:00</span></div><div class="pz-pad"></div>
<div class="pz-knoppen"><button class="pz-k" data-a="terug">↶ Terug</button><button class="pz-k" data-a="hint">💡 Hint</button><button class="pz-k" data-a="wis">Wissen</button><button class="pz-k" data-a="menu">☰</button></div></div></div>
<div class="pz-melding" hidden></div><div class="pz-ov"></div>`;
  stage.appendChild(wrap);
  const $ = s => wrap.querySelector(s), $$ = s => [...wrap.querySelectorAll(s)];
  const bordEl = $('.pz-bord'), ov = $('.pz-ov'), pad = $('.pz-pad'), midden = $('.pz-midden'), onder = $('.pz-onder'), melding = $('.pz-melding');
  const streak = maakStreak(store, ID, api.speler && api.speler());
  let P = null, spelObj = null, niv = 0, dag = false, tijd = 0, loopt = false, hints = 0, klaarVlag = false, dood = false;
  let ac = null; const tik = (f, d = .06, v = .05) => { if (!api.geluid()) return; try { const a = ac || (ac = new (window.AudioContext || window.webkitAudioContext)()); if (a.state === 'suspended') a.resume(); const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; o.type = 'triangle'; g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + d); o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + d + .02); } catch (e) { } };
  let mt = 0; const meld = t => { melding.textContent = t; melding.hidden = false; clearTimeout(mt); mt = setTimeout(() => melding.hidden = true, 1800); };

  function maat() { if (!P) return; const r = midden.getBoundingClientRect(), liggend = getComputedStyle(midden).flexDirection === 'row';
    const o = onder.getBoundingClientRect(); const s = liggend ? Math.min(r.width - o.width - 40, r.height - 12) : Math.min(r.width - 20, r.height - o.height - 20);
    const z = Math.max(150, Math.min(s, 600)); bordEl.style.width = bordEl.style.height = z + 'px'; spelObj && spelObj.maat && spelObj.maat(z); }
  const ctx = { tik, meld, klaar: () => controleer(true), knoppen: () => ($$('[data-a="terug"]').forEach(b => b.disabled = !(spelObj && spelObj.kanTerug && spelObj.kanTerug()))), pad, get dood() { return dood; } };
  function nieuw(i, isDag = false) { dag = isDag; niv = i; const N = spel.niveaus[i]; P = spel.maak(N, isDag ? zaadRng(ID + '-' + vandaag()) : Math.random);
    tijd = 0; loopt = true; hints = 0; klaarVlag = false; bordEl.innerHTML = ''; pad.innerHTML = ''; if (spelObj && spelObj.stop) spelObj.stop();
    spelObj = spel.bord(bordEl, P, ctx); $$('.pz-niv').forEach(e => e.textContent = (isDag ? '📅 Dagpuzzel' : N.n)); ov.hidden = true; if (!isDag) store.set(ID + '_niv', i); ctx.knoppen(); requestAnimationFrame(maat); }
  function controleer() { if (klaarVlag || !spelObj.opgelost()) return; klaarVlag = true; loopt = false; const s = Math.round(tijd), N = spel.niveaus[niv];
    const st = dag ? streak.klaar(s) : null; const rk = ID + '_rec' + N.n; const rec = store.get(rk, 0), nieuwRec = !hints && !dag && (!rec || s < rec); if (nieuwRec) store.set(rk, s);
    if (api.addScore && !hints && !dag) api.addScore(ID, s);
    [523, 659, 784].forEach((f, k) => setTimeout(() => tik(f, .18, .1), k * 110));
    setTimeout(() => { if (dood) return; ov.hidden = false; ov.innerHTML = `<div class="pz-titel">Gelukt!</div>${st ? streakHtml(st) : ''}<div class="pz-tekst">${dag ? 'Dagpuzzel' : N.n} opgelost in ${tijdTekst(s)}${hints ? ` met ${hints} hint${hints > 1 ? 's' : ''}` : ''}.${nieuwRec ? '<br>🏆 Nieuw record!' : rec && !dag ? `<br>Record: ${tijdTekst(rec)}` : ''}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="pz-go" data-k="n">${dag ? 'Nog een puzzel' : 'Nieuwe puzzel'}</button><button class="pz-k" data-k="m">Ander niveau</button></div>`;
      ov.querySelectorAll('[data-k]').forEach(b => b.onclick = () => b.dataset.k === 'n' ? nieuw(dag ? spel.dagNiv : niv) : menu());
      if (api.feest) api.feest(st ? '🔥 ' + st.reeks + (st.reeks === 1 ? ' dag' : ' dagen') + ' op rij!' : 'Gelukt!', (dag ? 'Dagpuzzel' : N.n) + ' in ' + tijdTekst(s)); }, 500); }
  function menu() { loopt = false; ov.hidden = false; const laatst = store.get(ID + '_niv', 0), st = streak.get();
    ov.innerHTML = `<div class="pz-titel">${spel.titel}</div><div class="pz-tekst">${spel.uitleg}</div>${streakHtml(st)}
      <div class="pz-lv"><button data-dag="1" class="pz-dag"><span>📅 Dagpuzzel</span><small>${st.vandaagKlaar ? '✅ vandaag gedaan in ' + tijdTekst(st.tijdVandaag || 0) : 'iedere dag een nieuwe'}</small></button>
      ${spel.niveaus.map((N, i) => { const r = store.get(ID + '_rec' + N.n, 0); return `<button data-i="${i}" class="${N.kind ? 'pz-kind' : ''}"><span>${N.n}</span><small>${N.sub || ''}${r ? ' · 🏆 ' + tijdTekst(r) : ''}</small>${i === laatst ? '▶' : ''}</button>`; }).join('')}</div>`;
    ov.querySelectorAll('[data-i]').forEach(b => b.onclick = () => nieuw(+b.dataset.i)); ov.querySelector('[data-dag]').onclick = () => nieuw(spel.dagNiv, true); }
  wrap.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'menu') return menu(); if (!spelObj || klaarVlag) return;
    if (a === 'hint') { if (spelObj.hint()) { hints++; tijd += 10; tik(660, .15, .08); } }
    else if (a === 'terug') spelObj.terug(); else if (a === 'wis') spelObj.wis(); ctx.knoppen(); controleer(); });
  const kd = e => { if (spelObj && spelObj.toets && ov.hidden && !klaarVlag) { spelObj.toets(e); ctx.knoppen(); controleer(); } }; addEventListener('keydown', kd);
  let raf = 0, vorige = performance.now(), ls = -1;
  function lus(t) { if (dood) return; const dt = Math.min(.1, (t - vorige) / 1000); vorige = t; if (loopt && ov.hidden) { tijd += dt; const s = Math.floor(tijd); if (s !== ls) { ls = s; $$('.pz-tijd').forEach(e => e.textContent = tijdTekst(s)); } } raf = requestAnimationFrame(lus); }
  const ro = new ResizeObserver(maat); ro.observe(stage); menu(); raf = requestAnimationFrame(lus);
  stage['_' + ID] = { get P() { return P; }, get spel() { return spelObj; }, nieuw, get klaar() { return klaarVlag; }, actie: a => wrap.querySelector(`[data-a="${a}"]`).click() };
  return () => { dood = true; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', kd); spelObj && spelObj.stop && spelObj.stop(); try { ac && ac.close().catch(() => { }); } catch (e) { } wrap.remove(); delete stage['_' + ID]; };
}
