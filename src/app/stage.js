'use strict';
/* THE PICTURE'S OWN CONTROLS, the same for every mod (owner, 2026-12-24). A mod never has its own zoom, size, crop, turn or mirror.
   · #btnAdj opens three sliders around the picture: ↕ on its left, zoom on its right (both beside it, they cover nothing), ↔ on its lower edge (see-through). Coloured = zoomed, moved or cropped.
   · ⬚ makes ↕ and ↔ set the height and the width instead (src/core/framing.js).
   · The grip under the picture makes the whole block taller or smaller; two taps = normal size.
   Four places give the same controls their own meaning, below in special(): the live camera, a 3D card's two eyes, and a zine page (looks closer). Everything else is framing.js. Plain script, needs legacy/ and blocks.js. */
{ const T = t => (window.__i18n ? window.__i18n.tr(t) : t), body = document.body, root = document.documentElement;
  const zs = $('zoomSlider'), pX = $('panX'), pY = $('panY'), adj = $('stageAdj'), send = (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); };
  const doodling = () => body.classList.contains('doodling'), inZine = () => body.classList.contains('z8-on') && !body.classList.contains('z8-photo');
  let z8mag = 1, own = false;
  /* 🔍 LOOK CLOSER (owner, 2026-12-25): the same three sliders, or two fingers, make the picture bigger on the screen only. Nothing is cropped, the print does not change. */
  const loupe = {on: false, z: 1, x: .5, y: .5}, sheet = $('paperSheet'); let shown = null;
  /* how far the bigger picture sticks out of its block, left-right and up-down, and where its middle is without zoom: so both ends of both sliders show the real edge */
  function room(z){ const t = sheet.style.transform; sheet.style.transform = ''; const b = $('stageBox').getBoundingClientRect(), v = view.getBoundingClientRect(), s = sheet.getBoundingClientRect(); sheet.style.transform = t;
    const ax = (o, d, S, p) => { const mid = s[o] + s[d] / 2, a = mid + (v[o] - mid) * z, e = a + v[d] * z, lo = b[o] + b[d] - 8 - e, hi = b[o] + 8 - a; return hi > lo ? [hi, lo] : [(hi + lo) / 2, (hi + lo) / 2]; };   /* [slider at 0: the first edge, slider at 1: the last edge] */
    return {x: ax('left', 'width'), y: ax('top', 'height')}; }
  function look(){ const z = loupe.on && !stream && !inZine() && !doodling() ? loupe.z : 1;
    if(z > 1.001){ const r = loupe.room = room(z), at = (q, t) => q[0] + (q[1] - q[0]) * t; sheet.style.transformOrigin = '50% 50%'; sheet.style.transform = 'translate(' + at(r.x, loupe.x).toFixed(1) + 'px,' + at(r.y, loupe.y).toFixed(1) + 'px) scale(' + z + ')'; }
    else if(!doodling()) sheet.style.transform = '';
    $('stageBox').classList.toggle('louped', z > 1.001); $('btnLoupe').setAttribute('aria-pressed', String(loupe.on)); $('btnLoupe').classList.toggle('on', loupe.on); }
  function loupeSet(v){ loupe.on = v; if(!v || loupe.z < 1.01) Object.assign(loupe, {z: v ? 2 : 1, x: .5, y: .5}); applyZoom(); }
  $('btnLoupe').addEventListener('click', () => loupeSet(!loupe.on));
  function special(){
    if(inZine()){ const w = $('z8PageWrap'), rx = w.scrollWidth - w.clientWidth, ry = w.scrollHeight - w.clientHeight;
      return {max: 400, zoom: z8mag * 100, set: v => { z8mag = v / 100; root.style.setProperty('--z8mag', z8mag); }, can: [rx > 2, ry > 2], pan: [w.scrollLeft / Math.max(1, rx), w.scrollTop / Math.max(1, ry)], move: (a, v) => { if(a) w.scrollTop = v * ry; else w.scrollLeft = v * rx; }}; }
    if(stream) return {max: 400, zoom: liveZ * 100, set: v => { liveZ = Math.max(1, v / 100); vid.style.scale = liveZ > 1 ? String(liveZ) : ''; }, can: [false, false], pan: [.5, .5]};
    if(src && src.stereoCard && stereoL && stereoR) return {max: 300, zoom: +$('stZoom').value, set: v => send('stZoom', v), can: [true, true], pan: [(+$('stPanX').value + 100) / 200, (+$('stPanY').value + 100) / 200], move: (a, v) => send(a ? 'stPanY' : 'stPanX', Math.round(v * 200 - 100)), moved: +$('stPanX').value !== 0 || +$('stPanY').value !== 0};
    if(loupe.on && src && !doodling()) return {max: 800, zoom: loupe.z * 100, set: v => { loupe.z = Math.max(1, v / 100); look(); }, can: [loupe.z > 1.01, loupe.z > 1.01], pan: [loupe.x, loupe.y], move: (a, v) => { loupe[a ? 'y' : 'x'] = v; look(); }, loupe: true};
    return null; }
  const oldMirrorZoom = () => MOD_ON.tabMirrorCard() ? Math.max(1, +$('fmZoom').value / 100) : 1;   /* Roll pictures from before V1.9.6 */
  function sync(){
    const m = special(), sizing = frameMode() === 'size' && !(m && (stream || inZine() || m.loupe));
    if(m){ own = true; zs.min = 100; zs.max = m.max; zs.value = m.zoom; $('zoomVal').textContent = Math.round(m.zoom) + '%';
      if(!sizing) [pX, pY].forEach((p, i) => { p.disabled = !m.can[i]; p.value = m.can[i] ? Math.round(m.pan[i] * 1000) : 500; }); }
    else if(own){ own = false; zs.min = 100; zs.max = 400; zs.value = currentZoom; applyZoom(); return; }
    else if(!doodling() && !labelPan()){ const z = currentZoom * oldMirrorZoom(); zs.value = z; $('zoomVal').textContent = Math.round(z) + '%'; }
    const crop = !!src && (canvasW < .999 || canvasH < .999), page = inZine();
    const ch = m ? m.zoom > 100.5 || !!m.moved || (crop && !page && !stream) : labelPan() ? Math.abs((+LBL.zoom || 1) - 1) > .005 || LBL.panX !== .5 || LBL.panY !== .5 : currentZoom * oldMirrorZoom() > 100.5 || crop;
    $('btnAdj').classList.toggle('changed', ch); $('btnCanvas').classList.toggle('changed', crop && !page);
    $('btnRot').classList.toggle('changed', !page && !!src && rot !== 0); $('btnFlip').classList.toggle('changed', !page && !!src && !!mirror);
    mfView(); if(shown !== src && src && shown && (src.w !== shown.w || src.h !== shown.h)) Object.assign(loupe, {on: false, z: 1, x: .5, y: .5}); shown = src; look(); grip.setAttribute('aria-valuenow', String(Math.round(stageSize.get() * 100))); }
  window.stageSync = sync;
  { const az = applyZoom; applyZoom = function(){ const r = az.apply(this, arguments); sync(); return r; }; }
  { const sc = stopCam; stopCam = function(){ const r = sc.apply(this, arguments); liveZ = 1; vid.style.scale = ''; return r; }; }

  adj.addEventListener('input', e => { const t = e.target, m = special(), a = t === pY ? 1 : 0;
    if(t === zs){
      if(m) m.set(+zs.value); else if(labelPan() || doodling()) return;   /* labels and Doodle listen to the slider themselves */
      else { if(oldMirrorZoom() > 1) send('fmZoom', 100); frameZoom(+zs.value); }
      sync(); return; }
    const v = +t.value / 1000;
    if(m && (m.loupe || !(frameMode() === 'size' && !stream && !inZine()))) m.move && m.move(a, v);
    else if(labelPan()){ if(a) LBL.panY = v; else LBL.panX = v; lblSave(); if(lastArgs) renderBitmapToView(...lastArgs); }
    else frameMove(a, a && frameMode() === 'size' ? 1 - v : v);
    sync(); }, true);
  /* two fingers on the picture = look closer */
  { const pts = new Map(); let d0 = 0, z0 = 1; const box = $('stageBox'), far = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    box.addEventListener('pointerdown', e => { if(e.pointerType !== 'touch' || stream || !src || doodling() || inZine()) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if(pts.size === 2){ d0 = far(); z0 = loupe.on ? loupe.z : 1; } });
    box.addEventListener('pointermove', e => { if(!pts.has(e.pointerId)) return; const was = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if(pts.size === 2 && d0 > 10){ e.preventDefault(); loupe.on = true; loupe.z = Math.min(8, Math.max(1, z0 * far() / d0)); look(); }
      else if(pts.size === 1 && loupe.on && loupe.z > 1.01){ const go = (q, v, d) => { const w = q[0] - q[1]; return w > 1 ? Math.min(1, Math.max(0, v - d / w)) : v; }, r = loupe.room; if(r){ loupe.x = go(r.x, loupe.x, e.clientX - was[0]); loupe.y = go(r.y, loupe.y, e.clientY - was[1]); look(); } } });
    ['pointerup', 'pointercancel'].forEach(ev => box.addEventListener(ev, e => { pts.delete(e.pointerId); if(loupe.on && loupe.z < 1.05) loupeSet(false); else if(loupe.on) sync(); })); }
  function show(v){ adj.hidden = !v; body.classList.toggle('adj-open', v); $('btnAdj').setAttribute('aria-expanded', String(v)); stageSize.set(stageSize.get()); }
  $('btnAdj').addEventListener('click', () => show(adj.hidden));
  $('btnAdjReset').addEventListener('click', () => { if(loupe.on){ loupeSet(false); return; } const m = special();
    if(m){ m.set(100); if(m.moved !== undefined){ m.move(0, .5); m.move(1, .5); } }
    if(!m || m.moved !== undefined){ if(oldMirrorZoom() > 1) send('fmZoom', 100); if(labelPan()){ LBL.zoom = 1; LBL.panX = LBL.panY = .5; lblSave(); } frameReset(); if(src) draw(); }
    applyZoom(); });

  /* ⬚ ↻ ⇄ ◐ work on a photo. On a zine page they first show the photo you are about to cook; "Back to the zine page" returns. Pixel Art turns and mirrors its own dots. */
  const toPhoto = e => { if(!inZine()) return false; if(src) $('z8ViewPhoto').click(); else { e.stopImmediatePropagation(); toast(T('Load or take a photo first')); return true; } return false; };
  function pxTurn(flip){ const c = PX.cols, r = PX.rows, n = new Int16Array(c * r);
    for(let y = 0; y < r; y++) for(let x = 0; x < c; x++) n[flip ? y * c + (c - 1 - x) : x * r + (r - 1 - y)] = PX.d[y * c + x];
    if(PX.base){ const b = PX.base, k = document.createElement('canvas'), q = k.getContext('2d'); k.width = flip ? b.width : b.height; k.height = flip ? b.height : b.width; if(flip){ q.translate(b.width, 0); q.scale(-1, 1); } else { q.translate(b.height, 0); q.rotate(Math.PI / 2); } q.drawImage(b, 0, 0); PX.base = k; }
    PX.d = n; if(!flip){ PX.cols = r; PX.rows = c; } pxRender(); pxSync(); }
  ['btnCanvas', 'btnRot', 'btnFlip', 'btnLiveFx'].forEach(id => $(id).addEventListener('click', e => { if(toPhoto(e) || body.classList.contains('z8-on') || !(PX.on || painting())) return;
    if(PX.on && (id === 'btnRot' || id === 'btnFlip')){ e.stopImmediatePropagation(); pxTurn(id === 'btnFlip'); undoPush(); }
    else if(id === 'btnLiveFx'){ e.stopImmediatePropagation(); const p = body.classList.toggle('st-print'); $('btnLiveFx').classList.toggle('on', p); if(p) draw(); } }, true));   /* ◐ while you paint: your picture, or the dots that print */
  $('btnCanvas').addEventListener('click', () => { canvasMode = !canvasMode; if(canvasMode) show(true); if(canvasMode && !src) toast(T('Load or take a photo first')); applyZoom(); });

  /* PAINTING ON THE BIG PICTURE (Pixel Art, Mask & Fawn): the mod's own canvas lies on the stage and shows exactly the part that is kept, turned and mirrored like the print. */
  function lay(host, wrap, cv, w, h){ const W0 = Math.max(60, host.clientWidth || 300), H0 = Math.max(60, host.clientHeight || 240), f = frameHalf(), o = rot % 2 === 1, vw = o ? h : w, vh = o ? w : h, s = Math.min(W0 / (vw * 2 * f.x), H0 / (vh * 2 * f.y));
    wrap.style.cssText = 'position:relative;width:' + vw * 2 * f.x * s + 'px;height:' + vh * 2 * f.y * s + 'px';
    cv.style.cssText = 'position:absolute;touch-action:none;width:' + w * s + 'px;height:' + h * s + 'px;left:' + ((.5 - cropCx + f.x) * vw * s - w * s / 2) + 'px;top:' + ((.5 - cropCy + f.y) * vh * s - h * s / 2) + 'px;transform:' + (mirror ? 'scaleX(-1) ' : '') + 'rotate(' + rot * 90 + 'deg)'; }
  pxView = function(){ if(PX.on) lay($('pxStageHost'), $('pxWrap'), $('pxCv'), PX.cols, PX.rows); else { $('pxWrap').style.cssText = $('pxCv').style.cssText = ''; } };
  const mfHost = document.createElement('div'), mfWrap = $('mfCv').parentElement, mfHome = mfWrap.parentElement; mfHost.id = 'mfStageHost'; document.querySelector('.stage-col').prepend(mfHost);
  const painting = () => !!(src && src.mod === 'maskfawn' && MF.base && !stream && $('tabMaskCard').classList.contains('open') && !body.classList.contains('z8-on'));
  function mfView(){ const on = painting(); if(on !== body.classList.contains('mf-on')){ body.classList.toggle('mf-on', on); if(on) mfHost.append(mfWrap); else { mfHome.append(mfWrap); mfWrap.style.cssText = $('mfCv').style.cssText = ''; body.classList.remove('st-print'); } } if(on) lay(mfHost, mfWrap, $('mfCv'), MF.w, MF.h); }
  { const az = applyZoom; applyZoom = function(){ const r = az.apply(this, arguments); if(PX.on) pxView(); mfView(); return r; }; }

  /* the grip: drag it to make the picture block taller or smaller */
  const grip = document.createElement('div'); grip.id = 'stageGrip'; grip.tabIndex = 0; grip.title = T('Drag: size of the picture. Two taps: normal size'); grip.setAttribute('role', 'slider'); grip.setAttribute('aria-label', T('Size of the picture on the screen')); grip.setAttribute('aria-valuemin', '50'); grip.setAttribute('aria-valuemax', '140');
  document.querySelector('.stage-card').append(grip); let from = null, tap = 0;
  grip.addEventListener('pointerdown', e => { e.preventDefault(); from = {p: stageSize.side() ? e.clientX : e.clientY, s: stageSize.get(), moved: false}; try{ grip.setPointerCapture(e.pointerId); }catch(_){} });
  grip.addEventListener('pointermove', e => { if(!from) return; const d = (stageSize.side() ? e.clientX : e.clientY) - from.p; if(Math.abs(d) > 3) from.moved = true; if(from.moved) stageSize.set(from.s + d / stageSize.unit()); });
  ['pointerup', 'pointercancel'].forEach(ev => grip.addEventListener(ev, () => { if(from && !from.moved){ const n = Date.now(); if(n - tap < 400) stageSize.set(1); tap = n; } from = null; }));
  grip.addEventListener('keydown', e => { const d = {ArrowUp: -.05, ArrowLeft: -.05, ArrowDown: .05, ArrowRight: .05}[e.key]; if(d){ e.preventDefault(); stageSize.set(stageSize.get() + d); } });
  stageSize.set(stageSize.get());
}
