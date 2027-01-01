'use strict';
/* ---------- V1.7.3 Pixel Art mod (round 2): on/off switch, edits on the stage, look forced Off while on ---------- */
/* Palettes from the Lospec community favourites (index 0 = the lightest = paper). */
const PX_PAL = {
  bw: ['#ffffff', '#000000'],
  gray4: ['#ffffff', '#aaaaaa', '#555555', '#000000'],
  gameboy: ['#e0f8d0', '#88c070', '#346856', '#081820'],
  icecream: ['#fff6d3', '#f9a875', '#eb6b6f', '#7c3f58'],
  cga: ['#ffffff', '#55ffff', '#ff55ff', '#000000'],
  oil6: ['#fbf5ef', '#f2d3ab', '#c69fa5', '#8b6d9c', '#494d7e', '#272744'],
  nyx8: ['#f6d6bd', '#c3a38a', '#997577', '#816271', '#4e495f', '#20394f', '#0f2a3f', '#08141e'],
  slso8: ['#ffecd6', '#ffd4a3', '#ffaa5e', '#d08159', '#8d697a', '#544e68', '#203c56', '#0d2b45'],
  pastel: ['#ffffff', '#ffb3ba', '#ffdfba', '#ffffba', '#baffc9', '#bae1ff', '#d7baff', '#2b2b2b'],
  pico8: ['#fff1e8', '#ffccaa', '#ffec27', '#ffa300', '#ff77a8', '#ff004d', '#c2c3c7', '#29adff', '#00e436', '#83769c', '#ab5236', '#008751', '#7e2553', '#5f574f', '#1d2b53', '#000000'],
  sweetie16: ['#f4f4f4', '#ffcd75', '#a7f070', '#73eff7', '#ef7d57', '#41a6f6', '#94b0c2', '#38b764', '#b13e53', '#3b5dc9', '#566c86', '#257179', '#5d275d', '#29366f', '#333c57', '#1a1c2c'],
  endesga32: ['#ffffff', '#ead4aa', '#fee761', '#e4a672', '#feae34', '#2ce8f5', '#c0cbdc', '#e8b796', '#f6757a', '#63c74d', '#d77643', '#f77622', '#0099db', '#8b9bb4', '#c28569', '#b86f50',
              '#e43b44', '#b55088', '#3e8948', '#be4a2f', '#5a6988', '#124e89', '#733e39', '#a22633', '#265c42', '#68386c', '#3a4466', '#193c3e', '#3e2731', '#262b44', '#ff0044', '#181425']
};
const PX = {cols: 192, rows: 192, d: new Int16Array(192 * 192), col: 1, tool: 'pen', mirror: false, grid: true, undo: [], redo: [], drawing: false, last: null, on: false, base: null, prevSrc: null, prevLook: null, pan: null};
function pxPal(){ return $('pxColor').checked ? (PX_PAL[$('pxPal').value] || PX_PAL.pico8) : PX_PAL.bw; }
function pxHex(h){ const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function pxLum(h){ const [r, g, b] = pxHex(h); return 0.299 * r + 0.587 * g + 0.114 * b; }
function pxDarkest(pal){ let k = 0; pal.forEach((h, i) => { if(pxLum(h) < pxLum(pal[k])) k = i; }); return k; }
function pxNearest(r, g, b, pal){ let best = 0, bd = 1e9; pal.forEach((h, i) => { const [R, G, B] = pxHex(h), d = (r - R) ** 2 * 0.3 + (g - G) ** 2 * 0.59 + (b - B) ** 2 * 0.11; if(d < bd){ bd = d; best = i; } }); return best; }
function pxPush(){ PX.undo.push(PX.d.slice()); if(PX.undo.length > 40) PX.undo.shift(); PX.redo = []; }
function pxCellPx(){ return Math.max(2, Math.min(24, Math.floor(1600 / Math.max(PX.cols, PX.rows)))); }
function pxRender(){
  const z = pxCellPx(), cv = $('pxCv'), pal = pxPal();
  if(cv.width !== PX.cols * z || cv.height !== PX.rows * z){ cv.width = PX.cols * z; cv.height = PX.rows * z; }
  const x = cv.getContext('2d');
  for(let i = 0; i < PX.d.length; i++){ x.fillStyle = pal[PX.d[i]] || pal[0]; x.fillRect((i % PX.cols) * z, Math.floor(i / PX.cols) * z, z, z); }
  if(PX.grid && z >= 6){
    x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = 1; x.beginPath();
    for(let c = 1; c < PX.cols; c++){ x.moveTo(c * z + .5, 0); x.lineTo(c * z + .5, cv.height); }
    for(let r = 1; r < PX.rows; r++){ x.moveTo(0, r * z + .5); x.lineTo(cv.width, r * z + .5); }
    x.stroke();
  }
  if(PX.mirror){ x.strokeStyle = 'rgba(230,40,90,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cv.width / 2, 0); x.lineTo(cv.width / 2, cv.height); x.stroke(); }
  $('pxInfo').textContent = PX.cols + ' × ' + PX.rows + ' pixels · each prints ' + Math.max(1, Math.floor(W / PX.cols)) + ' dots wide';
  pxView();
}
function pxSwatches(){
  const box = $('pxPalette'), pal = pxPal(); box.innerHTML = '';
  if(PX.col >= pal.length) PX.col = pxDarkest(pal);
  pal.forEach((h, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.style.background = h; b.title = i === 0 ? h + ' (paper)' : h; b.classList.toggle('active', i === PX.col); box.appendChild(b); });
  $('pxPalRow').hidden = !$('pxColor').checked;
  $('pxModeBW').classList.toggle('active', !$('pxColor').checked); $('pxModeCol').classList.toggle('active', $('pxColor').checked);
}
function pxCanvasOut(){
  const pal = pxPal(), k = Math.max(1, Math.floor(W / PX.cols)), c = document.createElement('canvas');
  c.width = PX.cols * k; c.height = PX.rows * k;
  const x = c.getContext('2d');
  for(let i = 0; i < PX.d.length; i++){ x.fillStyle = pal[PX.d[i]] || pal[0]; x.fillRect((i % PX.cols) * k, Math.floor(i / PX.cols) * k, k, k); }
  return hdRecipe(c, side => { const n = Math.max(1, Math.floor(side / Math.max(c.width, c.height))), o = document.createElement('canvas'); o.width = c.width * n; o.height = c.height * n; const y = o.getContext('2d'); y.imageSmoothingEnabled = false; y.drawImage(c, 0, 0, o.width, o.height); return o; });   /* HD = the same squares, bigger, never smoothed */
}
function pxSync(){
  if(!PX.on) return;
  const c = pxCanvasOut(); sidewaysBanner = false; rot = 0; mirror = false;
  src = {el: c, w: c.width, h: c.height, mod: 'pixel', keepView: true}; draw(); updTabDots();
}
function pxNew(cols, rows){ PX.cols = cols; PX.rows = rows; PX.d = new Int16Array(cols * rows); PX.undo = []; PX.redo = []; PX.painted = true; pxRender(); }
function pxGrabPhoto(){
  if(PX.live && PX.base) return PX.base;
  if(STK.mute) return PX.base; { const st = STK.input('pixel'); if(st) return PX.base = fitCanvas(st, 900); }
  const s0 = PX.on ? PX.prevSrc : src;
  if(s0 && s0.mod !== 'pixel' && !s0.pano){
    const keep = src; src = s0; const R = cropRect(), k = Math.min(1, 900 / Math.max(R.w, R.h));
    PX.base = drawRegionColor(Math.max(1, Math.round(R.w * k)), Math.max(1, Math.round(R.h * k)), R); src = keep;
  }
  return PX.base;
}
function pxFromPhoto(quiet){
  const base = pxGrabPhoto(); PX.painted = false;
  if(!base){ if(!quiet) log('Pixel Art: load or take a photo first.', 'err'); return false; }
  if(!PX.live) pxPush();
  const cols = +$('pxCols').value, rows = Math.max(4, Math.min(cols * 3, Math.round(cols * base.height / base.width)));
  const cv = document.createElement('canvas'); cv.width = cols; cv.height = rows;
  { const x = cv.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(base, 0, 0, cols, rows); }
  const src0 = cv.getContext('2d').getImageData(0, 0, cols, rows).data, pal = pxPal(), f = $('pxFilter').value;
  const br = +$('pxBr').value * 1.28, ct = 1 + (+$('pxCt').value) / 100, n = cols * rows;
  const rgb = new Float32Array(n * 3);
  for(let i = 0; i < n; i++) for(let c = 0; c < 3; c++){ let v = src0[i * 4 + c]; v = (v - 128) * ct + 128 + br; if(f === 'bold') v = (v - 128) * 1.6 + 128; rgb[i * 3 + c] = Math.max(0, Math.min(255, v)); }
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], two = pal.length === 2;
  const pick = (r, g, b) => two ? ((0.299 * r + 0.587 * g + 0.114 * b) < 128 ? 1 : 0) : pxNearest(r, g, b, pal);
  PX.cols = cols; PX.rows = rows; PX.d = new Int16Array(n);
  if(f === 'fs'){
    for(let y = 0; y < rows; y++) for(let x = 0; x < cols; x++){
      const i = y * cols + x, r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2], k = pick(r, g, b), [R, G, B] = pxHex(pal[k]);
      PX.d[i] = k; const e = [r - R, g - G, b - B];
      [[1, 0, 7], [-1, 1, 3], [0, 1, 5], [1, 1, 1]].forEach(([dx, dy, w]) => { const xx = x + dx, yy = y + dy; if(xx < 0 || xx >= cols || yy >= rows) return; const j = (yy * cols + xx) * 3; for(let c = 0; c < 3; c++) rgb[j + c] += e[c] * w / 16; });
    }
  } else if(f === 'outline'){
    const L = i => 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2], dk = pxDarkest(pal);
    for(let y = 0; y < rows; y++) for(let x = 0; x < cols; x++){
      const at = (a, b) => L(Math.max(0, Math.min(rows - 1, b)) * cols + Math.max(0, Math.min(cols - 1, a)));
      const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
      const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
      PX.d[y * cols + x] = Math.hypot(gx, gy) > 140 ? dk : 0;
    }
  } else {
    let seed = 1234567; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for(let i = 0; i < n; i++){
      let r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
      if(f === 'dither'){ const o = (BY[(Math.floor(i / cols) % 4) * 4 + (i % cols) % 4] / 16 - 0.47) * (two ? 200 : 64); r += o; g += o; b += o; }
      else if(f === 'noise'){ const o = (rnd() - 0.5) * (two ? 220 : 80); r += o; g += o; b += o; }
      else if(f === 'poster'){ const q = v => Math.round(v / 85) * 85; r = q(r); g = q(g); b = q(b); }
      PX.d[i] = pick(r, g, b);
    }
  }
  PX.col = pxDarkest(pal); pxSwatches(); pxRender(); pxSync();
  return true;
}
function pxCell(e){ const r = $('pxCv').getBoundingClientRect(); const c = Math.floor((e.clientX - r.left) / r.width * PX.cols), w = Math.floor((e.clientY - r.top) / r.height * PX.rows); return (c < 0 || w < 0 || c >= PX.cols || w >= PX.rows) ? null : [c, w]; }
function pxPaint(c, r){
  const put = (cc, rr) => { if(PX.tool === 'dither' && (cc + rr) % 2) return; PX.d[rr * PX.cols + cc] = PX.tool === 'eraser' ? 0 : PX.col; };
  put(c, r); if(PX.mirror) put(PX.cols - 1 - c, r);
}
function pxLine(a, b){ let [x0, y0] = a; const [x1, y1] = b, dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let er = dx + dy;
  for(;;){ pxPaint(x0, y0); if(x0 === x1 && y0 === y1) break; const e2 = 2 * er; if(e2 >= dy){ er += dy; x0 += sx; } if(e2 <= dx){ er += dx; y0 += sy; } } }
function pxFill(c, r){
  const t = PX.d[r * PX.cols + c], v = PX.col; if(t === v) return;
  const st = [[c, r]];
  while(st.length){ const [a, b] = st.pop(); if(a < 0 || b < 0 || a >= PX.cols || b >= PX.rows || PX.d[b * PX.cols + a] !== t) continue; PX.d[b * PX.cols + a] = v; st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
}
$('pxCv').addEventListener('pointerdown', e => {
  e.preventDefault();
  if(PX.tool === 'pan'){ PX.pan = {x: e.clientX, y: e.clientY, cx: cropCx, cy: cropCy}; try{ $('pxCv').setPointerCapture(e.pointerId); }catch(_){} return; }
  const p = pxCell(e); if(!p) return;
  if(PX.tool === 'pick'){ PX.col = PX.d[p[1] * PX.cols + p[0]]; PX.tool = 'pen'; pxTools(); pxSwatches(); return; }
  pxPush(); PX.painted = true;
  if(PX.tool === 'fill'){ pxFill(p[0], p[1]); if(PX.mirror) pxFill(PX.cols - 1 - p[0], p[1]); pxRender(); pxSync(); return; }
  PX.drawing = true; PX.last = p; pxPaint(p[0], p[1]); pxRender();
  try{ $('pxCv').setPointerCapture(e.pointerId); }catch(_){}
});
$('pxCv').addEventListener('pointermove', e => {
  if(PX.pan){ const q = $('pxCv').getBoundingClientRect(); cropCx = PX.pan.cx - (e.clientX - PX.pan.x) / q.width; cropCy = PX.pan.cy - (e.clientY - PX.pan.y) / q.height; clampCrop(); zoomChanged(); return; }
  if(!PX.drawing) return; const p = pxCell(e); if(!p) return; pxLine(PX.last, p); PX.last = p; pxRender();
});
['pointerup', 'pointercancel'].forEach(ev => $('pxCv').addEventListener(ev, () => { PX.pan = null; if(PX.drawing){ PX.drawing = false; pxSync(); } }));
function pxTools(){ $('pxTools').querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === PX.tool)); $('pxMirror').classList.toggle('active', PX.mirror); $('pxGrid').classList.toggle('active', PX.grid); }
$('pxTools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if(b){ PX.tool = b.dataset.tool; pxTools(); } });
$('pxMirror').addEventListener('click', () => { PX.mirror = !PX.mirror; pxTools(); pxRender(); });
$('pxGrid').addEventListener('click', () => { PX.grid = !PX.grid; pxTools(); pxRender(); });
$('pxUndo').addEventListener('click', () => { if(!PX.undo.length) return; PX.redo.push(PX.d.slice()); PX.d = PX.undo.pop(); pxRender(); pxSync(); });
$('pxRedo').addEventListener('click', () => { if(!PX.redo.length) return; PX.undo.push(PX.d.slice()); PX.d = PX.redo.pop(); pxRender(); pxSync(); });
$('pxPalette').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if(!b) return; PX.col = +b.dataset.i; if(PX.tool === 'eraser' || PX.tool === 'pick' || PX.tool === 'pan') PX.tool = 'pen'; pxTools(); pxSwatches(); });
function pxSetColour(on){
  $('pxColor').checked = on; const pal = pxPal();
  if(PX.base && PX.on) pxFromPhoto(true); else { PX.d = PX.d.map(v => v >= pal.length ? pxDarkest(pal) : v); PX.col = pxDarkest(pal); pxSwatches(); pxRender(); pxSync(); }
  pxSwatches();
}
$('pxModeBW').addEventListener('click', () => pxSetColour(false));
$('pxModeCol').addEventListener('click', () => pxSetColour(true));
$('pxPal').addEventListener('change', () => { if(PX.base) pxFromPhoto(true); else { pxSwatches(); pxRender(); pxSync(); } });
['pxBr', 'pxCt'].forEach(id => $(id).addEventListener('input', () => { $(id + 'V').textContent = $(id).value; }));
['pxBr', 'pxCt', 'pxFilter', 'pxCols'].forEach(id => $(id).addEventListener('change', () => { if(PX.live) return; if(pxGrabPhoto()) pxFromPhoto(true); }));
{ let pxT = 0; ['pxBr', 'pxCt'].forEach(id => $(id).addEventListener('input', () => { if(PX.live) return; clearTimeout(pxT); pxT = setTimeout(() => { if(pxGrabPhoto()) pxFromPhoto(true); }, 150); })); }   /* Dec 9: options apply while sliding; live picks them up every frame */
$('pxNew').addEventListener('click', () => { const n = +$('pxCols').value; PX.base = null; pxNew(n, n); if(!PX.on) pxPower(true); pxSync(); });
$('pxFromPhoto').addEventListener('click', () => { if(!PX.on){ PX.base = null; PX.d.fill(0); pxPower(true); } else pxFromPhoto(false); });
$('pxClear').addEventListener('click', () => { pxPush(); PX.d.fill(0); pxRender(); pxSync(); });
/* on / off: while on, the stage shows the pixel editor and the look is Off (so no second filter runs on the pixels) */
const pxHome = document.createComment('px canvas');
function pxPower(on){
  if(on === PX.on) return;
  PX.on = on; $('pxOn').checked = on; document.body.classList.toggle('px-on', on);
  $('pxOnLabel').textContent = on ? 'Pixel Art is ON (the stage is your canvas)' : 'Pixel Art is OFF';
  if(on){
    if(stream) stopCam();
    PX.prevSrc = src && src.mod !== 'pixel' ? src : null; PX.prevLook = currentLookKey;
    if(!STK.free && typeof applyLook === 'function') applyLook('off');   /* the chain: the Look is always last, no mod switches it off */
    $('pxWrap').parentNode.insertBefore(pxHome, $('pxWrap')); $('pxStageHost').prepend($('pxWrap'));
    if(!PX.d.some(v => v) && !pxFromPhoto(true)) pxRender();
    pxSync(); scrollToStage();
  } else {
    pxHome.parentNode.insertBefore($('pxWrap'), pxHome);
    if(!STK.free && PX.prevLook && typeof applyLook === 'function') applyLook(PX.prevLook);
    src = PX.prevSrc; PX.prevSrc = null; if(src) draw(); else { last = null; schedule(); } updTabDots();
  }
}
$('pxOn').addEventListener('change', () => pxPower($('pxOn').checked));
/* V1.7.3 Dec 8: on/off next to the title; first opening starts from the photo; closing the mod switches it off; live camera in pixels */
$('pxOn').closest('label').addEventListener('click', e => e.stopPropagation());
document.querySelector('[data-target="tabPixelBody"]').addEventListener('click', () => {
  const open = !$('tabPixelBody').hidden;
  if(open && !PX.on){ PX.everOn = true; pxPower(true); }   /* V1.8.4: every opening turns it on (was only the first: no way back after OFF) */
  if(!open && PX.live){ pxLiveStop(); if(stream) stopCam(); PX.base = null; }   /* Dec 9: closing keeps Pixel Art ON */
});
function pxLiveStop(){ PX.live = false; clearInterval(PX.liveT); PX.liveT = 0; PX.gap = 0; $('pxLive').classList.remove('on'); $('pxLive').textContent = '● Live'; $('pxLiveTools').hidden = true; }
$('pxLive').addEventListener('click', async () => {
  if(PX.live){ pxLiveStop(); if(stream) stopCam(); PX.base = null; return; }
  if(PX.starting) return; PX.starting = true;
  try{ if(!PX.on) pxPower(true);
  const ok = await startCam(false, false); if(!ok) return;
  } finally { PX.starting = false; }
  document.body.classList.add('px-on');
  PX.live = true; $('pxLive').classList.add('on'); $('pxLive').textContent = '■ Stop live'; $('pxLiveTools').hidden = false;
  /* Dec 9: a camera flip restarts the stream: wait for it instead of stopping live */
  PX.liveT = setInterval(() => { if(!stream || !vid.videoWidth){ if((PX.gap = (PX.gap || 0) + 1) > 25) pxLiveStop(); return; } PX.gap = 0; const c = grabFrameCanvas(false); if(!c) return; PX.base = c; pxFromPhoto(true); }, 160);
});
$('pxLiveFlip').addEventListener('click', async () => { if(!PX.live) return; facing = facing === 'user' ? 'environment' : 'user'; PX.gap = 0; await startCam(false, false); });
$('pxLiveShot').addEventListener('click', () => { if(!PX.live) return; triggerFlash && triggerFlash(); pxLiveStop(); if(stream) stopCam(); pxPush(); pxSync(); PX.base = null; log('👾 Got it: now draw on it, or tap Live again.', 'ok'); });
{ const _sc = stopCam; stopCam = function(){ const r = _sc.apply(this, arguments); if(PX.live && !PX.flipping) pxLiveStop(); return r; }; }
pxSwatches(); pxTools(); pxRender();

