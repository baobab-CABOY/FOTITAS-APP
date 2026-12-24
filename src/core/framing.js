'use strict';
/* FRAMING: which part of the picture is used. ONE set of rules for every mod (owner, 2026-12-24): zoom, move, ⬚ crop.
   State (in legacy/01-main.js, saved with every Roll picture): currentZoom 100–400 · cropCx / cropCy = centre 0–1 · canvasW / canvasH = share kept by ⬚ · canvasMode = the two move sliders set the crop size.
   Long prints (Mural, Banner, Optical, 3D card): zoom only looks closer (owner, V1.8.2), so it has its own centre lookX / lookY; ⬚ really crops, like everywhere.
   Only functions here, loaded before legacy/01-main.js. The sliders are in src/app/stage.js. */
let lookX = .5, lookY = .5;
function viewOnlyZoom(){ return !!(src && (src.pano || src.mod === 'fresco' || src.mod === 'banner' || src.mod === 'optic' || src.stereoCard)); }
function canvasAllowed(){ return !!src; }
function cvF(){ return canvasAllowed() ? {w: canvasW, h: canvasH} : {w: 1, h: 1}; }
/* half of what is kept, across and down (0.5 = all of it) */
function frameHalf(){ const z = viewOnlyZoom() ? 1 : currentZoom / 100, f = cvF(); return {x: .5 * f.w / z, y: .5 * f.h / (sidewaysBanner ? 1 : z)}; }   /* a sideways print: zoom shortens the length, never the height */
const frameClamp = (v, h) => Math.min(1 - h, Math.max(h, v));
function clampCrop(){ const h = frameHalf(), k = .5 / (currentZoom / 100); cropCx = frameClamp(cropCx, h.x); cropCy = frameClamp(cropCy, h.y); lookX = frameClamp(lookX, k); lookY = frameClamp(lookY, k);
  if(src && !src.mod && src === lastSrcRef) src.frame = {currentZoom, cropCx, cropCy, canvasW, canvasH, rot, mirror}; }
/* the kept part, in pixels of the picture as you see it (after turn and mirror) */
function cropRect(){ const {vw, vh} = viewDims(), h = frameHalf(); return {x: (cropCx - h.x) * vw, y: (cropCy - h.y) * vh, w: 2 * h.x * vw, h: 2 * h.y * vh}; }
/* what the two move sliders do now: 'size' (⬚ on) · 'look' (a zoomed long print) · 'crop' */
function frameMode(){ return canvasMode && canvasAllowed() ? 'size' : viewOnlyZoom() && currentZoom > 100 ? 'look' : 'crop'; }
/* one axis (0 = across, 1 = down) as {on, v}: can it move, and where is it, 0–1. In 'size', 1 = everything is kept. */
function frameAxis(a){ const m = frameMode();
  if(m === 'size') return {on: true, v: ((a ? canvasH : canvasW) - CANVAS_MIN) / (1 - CANVAS_MIN)};
  const h = m === 'look' ? .5 / (currentZoom / 100) : a ? frameHalf().y : frameHalf().x, on = h < .4999, c = m === 'look' ? (a ? lookY : lookX) : a ? cropCy : cropCx;
  return {on, v: on ? (c - h) / (1 - 2 * h) : .5}; }
function frameMove(a, v){ const m = frameMode(); v = Math.min(1, Math.max(0, v));
  if(m === 'size'){ const s = CANVAS_MIN + v * (1 - CANVAS_MIN); if(a) canvasH = s; else canvasW = s; }
  else { const h = m === 'look' ? .5 / (currentZoom / 100) : a ? frameHalf().y : frameHalf().x, c = h + v * (1 - 2 * h); if(m === 'look'){ if(a) lookY = c; else lookX = c; } else if(a) cropCy = c; else cropCx = c; }
  clampCrop(); zoomChanged(); }
function frameZoom(z){ currentZoom = Math.min(400, Math.max(100, z || 100)); applyZoom(); zoomChanged(); }
function frameReset(){ currentZoom = 100; cropCx = cropCy = lookX = lookY = .5; canvasW = canvasH = 1; }
/* Another picture came on the stage. Its frame:
   · a mod rebuilt its own picture (a slider in Double Exposure), or made it from the whole photo (src.base, like Funny Mirror): your crop stays;
   · a mod was switched off and your photo is back: the crop, turn and mirror the photo had come back with it (kept on the photo as src.frame);
   · anything else: whole. A mod that starts from the photo AS YOU SEE IT (crop and turn already inside) therefore starts whole too: never cropped twice. */
function frameNew(){ const was = lastSrcRef, undoing = typeof UNDO !== 'undefined' && UNDO.busy;
  if(undoing || (was && (src.base === was || was.base === src)) || (src.mod && was && was.mod === src.mod)) return;
  if(!src.mod && src.frame && was && was.mod){ ({currentZoom, cropCx, cropCy, canvasW, canvasH, rot, mirror} = src.frame); return; }
  if(!src.keepView) frameReset(); }
const frameChanged = () => currentZoom > 100.5 || (canvasAllowed() && (canvasW < .999 || canvasH < .999));

/* live camera: a digital zoom, the same for the preview, every live mod and the photo you take */
let liveZ = 1;
function liveRect(w, h){ const k = 1 / liveZ; return [w * (1 - k) / 2, h * (1 - k) / 2, w * k, h * k]; }

/* the picture always fits whole in its block */
function stageW(){ const b = $('stageBox'); return Math.max(80, (b ? b.clientWidth : 340) - 10); }
function stageMaxH(){ return Math.max(140, Math.round(window.innerHeight * 0.38) - 8); }
function fitView(){
  if(!view.width || !view.height) return;
  const s = Math.min(stageW() / view.width, stageMaxH() / view.height);
  view.style.width = Math.max(1, Math.round(view.width * s)) + 'px'; view.style.height = Math.max(1, Math.round(view.height * s)) + 'px';
  view.style.imageRendering = s > 1 ? 'pixelated' : 'auto'; }
function applyZoom(){
  clampCrop(); $('zoomVal').textContent = Math.round(currentZoom) + '%';
  const sc = document.querySelector('.stage-card'); if(sc) sc.classList.toggle('canvas-on', canvasMode && canvasAllowed());
  $('btnCanvas').classList.toggle('on', canvasMode);
  ['panX', 'panY'].forEach((id, a) => { const s = frameAxis(a); $(id).disabled = !s.on; $(id).value = Math.round((a && frameMode() === 'size' ? 1 - s.v : s.v) * 1000); });   /* up / down with ⬚: top = the whole height */
  if(labelPan()){ $('panX').disabled = false; $('panY').disabled = false; $('panX').value = Math.round(LBL.panX * 1000); $('panY').value = Math.round(LBL.panY * 1000); }
  $('stageBox').classList.add('centered'); fitView(); }
let zraf = 0;
function zoomChanged(){ if(frameMode() === 'look' && lastArgs){ cancelAnimationFrame(zraf); zraf = requestAnimationFrame(() => { if(lastArgs) renderBitmapToView(...lastArgs); }); } else schedule(); }
function pxView(){}   /* src/app/stage.js: shows the kept part of the pixel drawing */
