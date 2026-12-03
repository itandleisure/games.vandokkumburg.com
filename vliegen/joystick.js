/* Virtuele joystick: duim op de knop en schuiven. Geeft x en y tussen -1 en 1 (y omhoog = positief).
   Gebruik: const js = maakJoystick(ouder, {kant:'links'}); js.x, js.y; js.vast(bool) */
export function maakJoystick(ouder, opt = {}) {
  const el = document.createElement('div');
  el.className = 'joy';
  el.innerHTML = `<style>
.joy{position:absolute;left:max(14px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));width:var(--js);height:var(--js);--js:clamp(120px,30vmin,170px);touch-action:none;-webkit-tap-highlight-color:transparent}
.joy-zone{position:absolute;left:-30px;bottom:-30px;width:calc(var(--js) + 90px);height:calc(var(--js) + 90px);touch-action:none}
.joy-ring{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.12),rgba(255,255,255,.28));border:3px solid rgba(255,255,255,.7);box-shadow:0 4px 14px rgba(0,0,0,.25);pointer-events:none}
.joy-ring::before,.joy-ring::after{content:'';position:absolute;left:50%;top:50%;background:rgba(255,255,255,.35);transform:translate(-50%,-50%)}
.joy-ring::before{width:70%;height:3px}.joy-ring::after{width:3px;height:70%}
.joy-knop{position:absolute;left:50%;top:50%;width:46%;height:46%;margin:-23% 0 0 -23%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#d7e3f5 60%,#9fb3d1);box-shadow:0 5px 0 rgba(0,0,0,.25),0 6px 14px rgba(0,0,0,.3);pointer-events:none;transition:transform .12s}
.joy.aan .joy-knop{transition:none}
</style><div class="joy-zone"></div><div class="joy-ring"></div><div class="joy-knop"></div>`;
  ouder.appendChild(el);
  const knop = el.querySelector('.joy-knop'), zone = el.querySelector('.joy-zone');
  const js = { x: 0, y: 0, el, actief: false };
  let id = null;
  function zetUit(e) {
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, max = r.width * .38;
    let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy); if (d > max) { dx *= max / d; dy *= max / d; }
    knop.style.transform = `translate(${dx}px,${dy}px)`;
    let x = dx / max, y = -dy / max; const m = Math.hypot(x, y);
    if (m < .15) { x = 0; y = 0; } else { const k = (m - .15) / .85 / m; x *= k; y *= k; }
    js.x = x; js.y = y;
  }
  function los() { id = null; js.x = js.y = 0; js.actief = false; el.classList.remove('aan'); knop.style.transform = ''; }
  zone.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; js.actief = true; el.classList.add('aan'); try { zone.setPointerCapture(id); } catch (_) {} zetUit(e); opt.opStart && opt.opStart(); });
  zone.addEventListener('pointermove', e => { if (e.pointerId === id) zetUit(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(t, e => { if (e.pointerId === id) los(); });
  zone.addEventListener('contextmenu', e => e.preventDefault());
  js.toon = aan => { el.hidden = !aan; if (!aan) los(); };
  js.weg = () => el.remove();
  return js;
}
