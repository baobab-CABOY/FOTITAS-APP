'use strict';
/* ---------- 12. MORPH: a photo turning into something else, one frame at a time ---------- */
function stickerSheet2(list, o){
  const pdf = o.out === 'pdf', W = pdf ? 2480 : 384, k = W / 384, gap = Math.round(o.gap * k), cols = Math.max(1, o.cols);
  const cell = Math.max(8, Math.floor((W - gap * (cols + 1)) / cols));
  let rows = o.rows > 0 ? o.rows : Math.max(1, Math.ceil(list.length / cols));
  if(pdf && o.rows === 0 && o.fill) rows = Math.max(1, Math.floor((3508 - gap) / (cell + gap)));
  const n = o.fill ? rows * cols : Math.min(list.length, rows * cols), H = rows * (cell + gap) + gap;
  const c = mk(W, H), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  const used = cols * cell + (cols - 1) * gap, mx = Math.floor((W - used) / 2);
  for(let i = 0; i < n; i++){
    const im = list[i % list.length], col = i % cols, row = Math.floor(i / cols), px = mx + col * (cell + gap), py = gap + row * (cell + gap);
    x.save(); be_shapePath(x, o.shape, px, py, cell); x.clip(); cover(x, im, px, py, cell, cell); x.restore();
    be_shapePath(x, o.shape, px, py, cell); x.lineWidth = Math.max(2, 3 * k); x.strokeStyle = '#000'; x.stroke();
    if(o.cut && gap >= 6 * k){ const off = Math.min(gap / 2 - 1, 7 * k); x.save(); x.setLineDash([5 * k, 4 * k]); x.lineWidth = 1.5 * k; be_shapePath(x, o.shape, px - off, py - off, cell + off * 2); x.stroke(); x.restore(); }
  }
  c.cellMm = pdf ? cell / W * 210 : cell / 8; c.cells = n; return c;
}
function stkOpts(){ return {layout: $('stkLayout').value, shape: $('stkShape').value, cols: +$('stkCols').value, rows: +$('stkRows').value, gap: +$('stkGap').value, cut: $('stkCut').checked, fill: $('stkFill').checked, out: $('stkOut').value}; }
function stkList(){ if(B.stk.length) return B.stk; const cur = src ? current(1000) : null; return cur ? [cur] : []; }
function stkRebuild(){
  thumbs(B.stk, 'stkThumbs', i => { B.stk.splice(i, 1); stkRebuild(); });
  $('stkGapV').textContent = $('stkGap').value; const o = stkOpts(), isGrid = o.layout === 'stickers';
  ['stkShape', 'stkCols', 'stkRows', 'stkCut', 'stkFill'].forEach(id => { const l = $(id).closest('label'); if(l) l.style.opacity = isGrid ? '' : '.45'; });
  $('btnStkPdf').hidden = o.out !== 'pdf';
  if(o.out !== 'pdf' && !(window.fotQuiet && Date.now() < window.fotQuiet) && !(src && src.mod === 'beta' && src.bm === 'sticker') && STK.step('sticker-sheet')) return;   /* V2.0: a step, made from the picture on the stage + the photos added here */
  const list = stkList(); if(!list.length){ $('stkSizeInfo').textContent = 'Add photos (or load one on the stage).'; return; }
  if(o.out === 'pdf'){ const a4 = stkA4(list, o), pv = mk(1240, 1754); pv.getContext('2d').drawImage(a4, 0, 0, 1240, 1754); send(pv, 'A4 sheet', true); $('stkSizeInfo').textContent = 'A4 sheet (210 × 297 mm), exactly what the PDF exports.' + (isGrid ? ' Each sticker ' + a4.cellMm.toFixed(1) + ' mm.' : ''); return; }   /* V1.8.1: the stage shows the A4 page */
  if(!isGrid){ send(collage(list, o.layout, Math.max(0, o.gap), 'white', '54'), 'Collage', true); $('stkSizeInfo').textContent = 'Collage: 48 mm wide on the thermal roll.'; return; }
  const th = stickerSheet2(list, Object.assign({}, o, {out: 'thermal'})), pd = stickerSheet2(list, Object.assign({}, o, {out: 'pdf'}));
  $('stkSizeInfo').textContent = 'Each sticker: ' + th.cellMm.toFixed(1) + ' mm on the thermal roll (' + th.cells + ' stickers, ' + (th.height / 8).toFixed(0) + ' mm of paper) · ' + pd.cellMm.toFixed(1) + ' mm on an A4 PDF (' + pd.cells + ' per page).';
  send(th, 'Sticker sheet', true);
}
function stkA4(list, o){
  const P = mk(2480, 3508), x = P.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 2480, 3508); let cellMm = 0;
  if(o.layout === 'stickers'){ const c = stickerSheet2(list, Object.assign({}, o, {out: 'pdf'})); x.drawImage(c, 0, 0, 2480, Math.min(3508, c.height), 0, 0, 2480, Math.min(3508, c.height)); cellMm = c.cellMm; }
  else { const c = collage(list, o.layout, Math.max(0, o.gap), 'white', '54'), m = 140, s = Math.min((2480 - m * 2) / c.width, (3508 - m * 2) / c.height); x.imageSmoothingQuality = 'high'; x.drawImage(c, (2480 - c.width * s) / 2, m, c.width * s, c.height * s); }
  P.cellMm = cellMm; return P;
}
function stkPdf(){
  const list = stkList(); if(!list.length) return; const c = stkA4(list, stkOpts()), url = c.toDataURL('image/png'), w = window.open('', '_blank');
  if(!w){ msg('Allow pop-ups to open the PDF.'); return; }
  w.document.write('<!doctype html><html><head><title>FOTITAS sticker sheet</title><style>@page{size:A4;margin:0}html,body{margin:0}img{width:210mm;display:block}</style></head><body><img src="' + url + '"><script>window.onload=()=>setTimeout(()=>window.print(),350)<\/script></body></html>');
  w.document.close();
}
/* HD: drawn again, bigger (src/core/hd-canvas.js) */
stickerSheet2 = hdFn(stickerSheet2);

/* V2.0: TRANSFORM: the picture of the step before, then the photos you added */
function stkStep(el){ const o = stkOpts(), list = [scaleTo(el, 1000), ...B.stk]; if(o.layout !== 'stickers'){ $('stkSizeInfo').textContent = 'Collage: 48 mm wide on the thermal roll.'; return collage(list, o.layout, Math.max(0, o.gap), 'white', '54'); }
  const th = stickerSheet2(list, Object.assign({}, o, {out: 'thermal'})); $('stkSizeInfo').textContent = 'Each sticker: ' + th.cellMm.toFixed(1) + ' mm on the thermal roll (' + th.cells + ' stickers, ' + (th.height / 8).toFixed(0) + ' mm of paper)'; return th; }
