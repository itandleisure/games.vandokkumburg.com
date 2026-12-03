/* Dagpuzzel en streak: iedere dag dezelfde puzzel voor het hele gezin, en per speler bijhouden
   hoeveel dagen op rij die is opgelost. */
export function vandaag(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function gisteren() { const d = new Date(); d.setDate(d.getDate() - 1); return vandaag(d); }
// vaste willekeur uit een tekst (mulberry32)
export function zaadRng(tekst) { let h = 1779033703 ^ tekst.length; for (let i = 0; i < tekst.length; i++) { h = Math.imul(h ^ tekst.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  let a = h >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function maakStreak(store, spel, speler) {
  const key = 'streak_' + spel + '_' + (speler || 'gast');
  const lees = () => store.get(key, { laatste: '', reeks: 0, beste: 0, tijden: {} });
  return {
    get() { const s = lees(); const actief = s.laatste === vandaag() || s.laatste === gisteren(); return { reeks: actief ? s.reeks : 0, beste: s.beste, vandaagKlaar: s.laatste === vandaag(), tijdVandaag: s.tijden[vandaag()] }; },
    klaar(sec) { const s = lees(); if (s.laatste === vandaag()) return { ...this.get(), nieuw: false };
      s.reeks = s.laatste === gisteren() ? s.reeks + 1 : 1; s.laatste = vandaag(); s.beste = Math.max(s.beste, s.reeks); s.tijden[vandaag()] = sec;
      const ks = Object.keys(s.tijden).sort(); while (ks.length > 60) delete s.tijden[ks.shift()]; store.set(key, s); return { ...this.get(), nieuw: true }; },
  };
}
export function streakHtml(st) { return `<div style="display:inline-flex;align-items:center;gap:8px;background:#fff;border-radius:999px;padding:6px 14px;font-weight:800;box-shadow:0 3px 0 rgba(0,0,0,.12);color:#3a2a1a">
  <span style="font-size:1.4em">${st.reeks ? '🔥' : '🌱'}</span><span>${st.reeks ? st.reeks + (st.reeks === 1 ? ' dag' : ' dagen') + ' op rij' : 'Begin je reeks vandaag!'}</span>${st.beste > 1 ? `<small style="font-weight:600;color:#8a6a4a">record ${st.beste}</small>` : ''}</div>`; }
