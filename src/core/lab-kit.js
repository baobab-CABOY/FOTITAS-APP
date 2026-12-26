
/* ================= BETA LAB: experimental modules (own script, errors never touch the main app) ================= */

'use strict';
const B = {photo: null, busy: false, abort: false, stk: [], clg: [], mpB: null, mpA: null, seed: 1, rc: []};
const msg = t => { const e = $('betaMsg'); if(e) e.textContent = t || ''; };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const FM = 'ui-monospace,Menlo,Consolas,monospace', FS = 'Georgia,"Times New Roman",serif', FA = '"Helvetica Neue",Arial,sans-serif';
const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
const guard = (name, fn) => async (...a) => {
  try{ return await fn(...a); }
  catch(e){ log('β ' + name + ' failed: ' + (e && e.message || e), 'err'); msg(name + ' failed: ' + (e && e.message || e)); B.busy = false; try{ setLiveCountdown(null); }catch(_){} }
};
function cover(ctx, img, x, y, w, h){
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
}
function scaleTo(c, maxW){
  if(c.width <= maxW) return c;
  const d = mk(maxW, c.height * maxW / c.width); const x = d.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, d.width, d.height); return hdCopyOf(d, c);
}
function send(cv, note, quiet){   /* quiet = live re-render: no scroll, no log line */
  if(window.fotQuiet && Date.now() < window.fotQuiet) return;   /* V1.8.4: no mod comes back on during Reset */
  if(!quiet && (stream || slitActive)) stopCam();
  const keep = src && src.mod === 'beta' && quiet ? {zoom: currentZoom} : null;
  src = {el: cv, w: cv.width, h: cv.height, mod: 'beta', bm: $('betaMod').value}; B.outSrc = src; rot = 0; mirror = false; sidewaysBanner = false;
  draw(); if(quiet) return; void keep; scrollToStage();
  log(note + ' (' + cv.width + '×' + cv.height + ')', 'ok'); msg(note + ' → stage');
}
/* The photo currently on the stage (cropped and rotated as you see it), as a colour canvas */
function current(maxW){
  if(!src){ msg('Load or take a photo first (Camera / Library / Live).'); return null; }
  if(src.mod === 'beta' && src === B.outSrc && B.photo) return scaleTo(B.photo, maxW || 1600);
  if(src.mod === 'beta') return scaleTo(src.el, maxW || 1600);
  const sr = rot, sb = sidewaysBanner; let cv;
  try{
    if(src.pano && rot === 3) rot = 0;
    sidewaysBanner = false;
    const R = cropRect();
    const k = Math.min(1, 1600 / Math.max(R.w, R.h));
    cv = drawRegionColor(Math.max(1, Math.round(R.w * k)), Math.max(1, Math.round(R.h * k)), R);
    if(k < 1 || hdOf(src.el)){ const s0 = src, r0 = rot, m0 = mirror; hdRecipe(cv, side => hdRegion(s0, r0, m0, R, side)); }
  } finally { rot = sr; sidewaysBanner = sb; }
  B.photo = cv; return scaleTo(cv, maxW || 1600);
}
async function fileToCanvas(f){
  const url = URL.createObjectURL(f);
  try{
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = mk(im.naturalWidth * k, im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return hdCopyOf(c, im);
  } finally { setTimeout(() => URL.revokeObjectURL(url), 3000); }
}
function pick(multi, cb){
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = !!multi;
  i.onchange = async () => { const out = []; for(const f of i.files){ try{ out.push(await fileToCanvas(f)); }catch(e){ log('This picture could not be opened', 'err'); } } if(out.length) cb(out); };
  i.click();
}
async function snap(){
  if(!stream){ const ok = await startCam(false, false); if(!ok) return null; await sleep(700); }
  triggerFlash();
  const c = grabFrameCanvas(false); if(!c) return null;
  return scaleTo(c, 1600);
}
async function countdown(sec, tag){
  for(let s = sec; s > 0; s--){
    if(!stream || B.abort) return false;
    setLiveCountdown((tag ? tag + ' · ' : '') + s); await sleep(1000);
  }
  setLiveCountdown(null); return !!stream && !B.abort;
}
async function runCam(fn){
  if(B.busy){ msg('Busy: press ■ Stop first.'); return; }
  B.busy = true; B.abort = false;
  try{
    const ok = await startCam(false, false); if(!ok) return;
    scrollToStage(); await fn();
  } finally { B.busy = false; try{ setLiveCountdown(null); }catch(_){} }
}
function thumbs(list, boxId, onDel){
  const box = $(boxId); box.innerHTML = '';
  list.forEach((c, i) => {
    const w = document.createElement('span'); w.className = 'bthumb';
    const t = mk(48, 48); cover(t.getContext('2d'), c, 0, 0, 48, 48); w.appendChild(t);
    const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.addEventListener('click', () => onDel(i)); w.appendChild(x);
    box.appendChild(w);
  });
  if(!list.length) box.textContent = 'No photos yet.';
}
/* ---------- shapes ---------- */
function be_shapePath(ctx, shape, x, y, s){
  ctx.beginPath();
  if(shape === 'circle') ctx.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2);
  else if(shape === 'round'){ const r = s * .22; ctx.moveTo(x + r, y); ctx.arcTo(x + s, y, x + s, y + s, r); ctx.arcTo(x + s, y + s, x, y + s, r); ctx.arcTo(x, y + s, x, y, r); ctx.arcTo(x, y, x + s, y, r); ctx.closePath(); }
  else if(shape === 'heart'){ const cx = x + s / 2; ctx.moveTo(cx, y + s * .92); ctx.bezierCurveTo(x - s * .1, y + s * .55, x + s * .05, y + s * .02, cx, y + s * .3); ctx.bezierCurveTo(x + s * .95, y + s * .02, x + s * 1.1, y + s * .55, cx, y + s * .92); ctx.closePath(); }
  else if(shape === 'star'){ const cx = x + s / 2, cy = y + s / 2, R = s / 2, r = s * .22; for(let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; ctx[i ? 'lineTo' : 'moveTo'](cx + rr * Math.cos(a), cy + rr * Math.sin(a)); } ctx.closePath(); }
  else ctx.rect(x, y, s, s);
}
function heart(ctx, cx, cy, s){ be_shapePath(ctx, 'heart', cx - s / 2, cy - s / 2, s); ctx.fill(); }
function star(ctx, cx, cy, s){ be_shapePath(ctx, 'star', cx - s / 2, cy - s / 2, s); ctx.fill(); }
/* grid of frames with optional labels (time-lapse, morph) */
function gridSheet(frames, cols, labels){
  const Wd = 384, pad = 12, gap = 8, cw = Math.floor((Wd - pad * 2 - gap * (cols - 1)) / cols);
  const ar = frames[0].height / frames[0].width, ch = Math.round(cw * ar), rows = Math.ceil(frames.length / cols);
  const c = mk(Wd, pad * 2 + rows * ch + (rows - 1) * gap), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  frames.forEach((f, i) => {
    const col = i % cols, row = Math.floor(i / cols), px = pad + col * (cw + gap), py = pad + row * (ch + gap);
    x.drawImage(f, 0, 0, f.width, f.height, px, py, cw, ch);
    x.lineWidth = 3; x.strokeStyle = '#000'; x.strokeRect(px, py, cw, ch);
    if(labels && labels[i]){
      x.font = 'bold ' + Math.max(10, Math.round(cw / 9)) + 'px ' + FM; const tw = x.measureText(labels[i]).width + 8, th = Math.max(14, Math.round(cw / 7));
      x.fillStyle = '#fff'; x.fillRect(px + 3, py + ch - th - 3, tw, th); x.fillStyle = '#000'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(labels[i], px + 7, py + ch - th / 2 - 3);
    }
  });
  return c;
}
/* HD: drawn again, bigger (src/core/hd-canvas.js) */
gridSheet = hdFn(gridSheet);
