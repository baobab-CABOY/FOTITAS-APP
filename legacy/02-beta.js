
/* ================= BETA LAB: experimental modules (own script, errors never touch the main app) ================= */
(function(){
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
  const d = mk(maxW, c.height * maxW / c.width); const x = d.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, d.width, d.height); return d;
}
function send(cv, note, quiet){   /* quiet = live re-render: no scroll, no log line */
  if(window.fotQuiet && Date.now() < window.fotQuiet) return;   /* V1.8.4: no mod comes back on during Reset */
  if(!quiet && (stream || slitActive)) stopCam();
  const keep = src && src.mod === 'beta' && quiet ? {zoom: currentZoom} : null;
  src = {el: cv, w: cv.width, h: cv.height, mod: 'beta', bm: $('betaMod').value}; B.outSrc = src; rot = 0; mirror = false; sidewaysBanner = false;
  draw(); if(quiet) return; void keep; scrollToStage();
  log('β ' + note + ' (' + cv.width + '×' + cv.height + ')', 'ok'); msg(note + ' → stage');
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
    const vd = viewDims(), R = src.pano ? {x: 0, y: 0, w: vd.vw, h: vd.vh} : cropRect();
    const k = Math.min(1, 1600 / Math.max(R.w, R.h));
    cv = drawRegionColor(Math.max(1, Math.round(R.w * k)), Math.max(1, Math.round(R.h * k)), R);
  } finally { rot = sr; sidewaysBanner = sb; }
  B.photo = cv; return scaleTo(cv, maxW || 1600);
}
async function fileToCanvas(f){
  const url = URL.createObjectURL(f);
  try{
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = mk(im.naturalWidth * k, im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 3000); }
}
function pick(multi, cb){
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = !!multi;
  i.onchange = async () => { const out = []; for(const f of i.files){ try{ out.push(await fileToCanvas(f)); }catch(e){ log('β image load failed', 'err'); } } if(out.length) cb(out); };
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
function shapePath(ctx, shape, x, y, s){
  ctx.beginPath();
  if(shape === 'circle') ctx.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2);
  else if(shape === 'round'){ const r = s * .22; ctx.moveTo(x + r, y); ctx.arcTo(x + s, y, x + s, y + s, r); ctx.arcTo(x + s, y + s, x, y + s, r); ctx.arcTo(x, y + s, x, y, r); ctx.arcTo(x, y, x + s, y, r); ctx.closePath(); }
  else if(shape === 'heart'){ const cx = x + s / 2; ctx.moveTo(cx, y + s * .92); ctx.bezierCurveTo(x - s * .1, y + s * .55, x + s * .05, y + s * .02, cx, y + s * .3); ctx.bezierCurveTo(x + s * .95, y + s * .02, x + s * 1.1, y + s * .55, cx, y + s * .92); ctx.closePath(); }
  else if(shape === 'star'){ const cx = x + s / 2, cy = y + s / 2, R = s / 2, r = s * .22; for(let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; ctx[i ? 'lineTo' : 'moveTo'](cx + rr * Math.cos(a), cy + rr * Math.sin(a)); } ctx.closePath(); }
  else ctx.rect(x, y, s, s);
}
function heart(ctx, cx, cy, s){ shapePath(ctx, 'heart', cx - s / 2, cy - s / 2, s); ctx.fill(); }
function star(ctx, cx, cy, s){ shapePath(ctx, 'star', cx - s / 2, cy - s / 2, s); ctx.fill(); }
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
/* ---------- 1. Sticker sheet ---------- */
function stickerSheet(list, cell, shape, cut){
  const gap = 16, cols = Math.max(1, Math.floor((384 - gap) / (cell + gap))), rows = Math.ceil(list.length / cols);
  const used = cols * cell + (cols - 1) * gap, mx = Math.floor((384 - used) / 2);
  const H = rows * (cell + gap) + gap, c = mk(384, H), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 384, H);
  list.forEach((im, i) => {
    const col = i % cols, row = Math.floor(i / cols), px = mx + col * (cell + gap), py = gap + row * (cell + gap);
    x.save(); shapePath(x, shape, px, py, cell); x.clip(); cover(x, im, px, py, cell, cell); x.restore();
    shapePath(x, shape, px, py, cell); x.lineWidth = 3; x.strokeStyle = '#000'; x.stroke();
    if(cut){ x.save(); x.setLineDash([5, 4]); x.lineWidth = 1.5; shapePath(x, shape, px - 7, py - 7, cell + 14); x.stroke(); x.restore(); }
  });
  return c;
}
/* ---------- 2. Receipt zine ---------- */
function receipt(o){
  const Wd = 384, pad = 16, c = mk(Wd, 3200), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, Wd, 3200); x.fillStyle = '#000'; x.strokeStyle = '#000'; x.textBaseline = 'top';
  let y = 14;
  const center = (t, font, lh) => { x.font = font; x.textAlign = 'center'; x.fillText(t, Wd / 2, y); y += lh; };
  const dash = () => { x.font = 'bold 15px ' + FM; x.textAlign = 'center'; x.fillText('- '.repeat(21).trim(), Wd / 2, y); y += 20; };
  center((o.title || 'FOTITAS').toUpperCase().slice(0, 18), 'bold 30px ' + FM, 38);
  if(o.date) center(new Date().toISOString().slice(0, 16).replace('T', '  '), '14px ' + FM, 20);
  y += 4; dash();
  let total = 0, hasPrice = false;
  for(const raw of (o.lines || '').split('\n')){
    const ln = raw.trim(); if(!ln){ y += 10; continue; }
    const bar = ln.indexOf('|'), n = bar < 0 ? ln : ln.slice(0, bar).trim(), p = bar < 0 ? undefined : ln.slice(bar + 1).trim();
    x.font = 'bold 16px ' + FM; x.textAlign = 'left'; x.fillText(n.toUpperCase().slice(0, 26), pad, y);
    if(p !== undefined){ x.textAlign = 'right'; x.fillText(p, Wd - pad, y); const v = parseFloat(p.replace(/[^0-9.\-]/g, '')); if(!isNaN(v)){ total += v; hasPrice = true; } }
    y += 24;
  }
  dash();
  if(hasPrice){ x.font = 'bold 22px ' + FM; x.textAlign = 'left'; x.fillText('TOTAL', pad, y); x.textAlign = 'right'; x.fillText(total.toFixed(2), Wd - pad, y); y += 34; }
  if(o.photo){
    const pw = Wd - pad * 2, ph = Math.min(320, Math.round(pw * o.photo.height / o.photo.width));
    cover(x, o.photo, pad, y, pw, ph); x.lineWidth = 3; x.strokeRect(pad, y, pw, ph); y += ph + 18;
  }
  if(o.barcode){
    const r = rnd(Array.from((o.title || '') + (o.lines || '')).reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7));
    let bx = pad + 20; const end = Wd - pad - 20; let black = true;
    while(bx < end){ const w = 1 + Math.floor(r() * 4); if(black) x.fillRect(bx, y, Math.min(w, end - bx), 54); bx += w; black = !black; }
    y += 58; x.font = '13px ' + FM; x.textAlign = 'center'; x.fillText(Array.from({length: 12}, () => Math.floor(r() * 10)).join(' '), Wd / 2, y); y += 24;
  }
  center((o.footer || 'THANK YOU').toUpperCase().slice(0, 22), 'bold 24px ' + FM, 34);
  y += 6;
  x.lineWidth = 2; x.beginPath(); for(let i = 0; i <= Wd; i += 12){ x.lineTo(i, y + (i / 12 % 2 ? 9 : 0)); } x.stroke(); y += 14;
  const out = mk(Wd, y), ox = out.getContext('2d'); ox.drawImage(c, 0, 0, Wd, y, 0, 0, Wd, y); return out;
}

/* ---------- 3. Photo strip booth 2.0 ---------- */
function photoStrip(frames, theme, caption, stamp, ratio){
  const Wd = 384, film = theme === 'film', m = film ? 38 : 22, pw = Wd - m * 2, ph = Math.round(pw * (ratio === 'sq' ? 1 : .75)), gap = 14, top = 22, bot = 84;
  const n = frames.length, H = top + n * ph + (n - 1) * gap + bot, c = mk(Wd, H), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, Wd, H); x.fillStyle = '#000'; x.strokeStyle = '#000';
  if(film){
    x.fillRect(0, 0, 32, H); x.fillRect(Wd - 32, 0, 32, H); x.fillStyle = '#fff';
    for(let yy = 10; yy < H - 14; yy += 24){ x.fillRect(9, yy, 14, 14); x.fillRect(Wd - 23, yy, 14, 14); }
    x.fillStyle = '#000';
  }
  frames.forEach((f, i) => {
    const py = top + i * (ph + gap);
    cover(x, f, m, py, pw, ph); x.lineWidth = 3; x.strokeRect(m, py, pw, ph);
    if(theme === 'hearts' || theme === 'stars'){
      for(let yy = py + 8; yy < py + ph; yy += 26){ (theme === 'hearts' ? heart : star)(x, m / 2, yy, 11); (theme === 'hearts' ? heart : star)(x, Wd - m / 2, yy, 11); }
    }
  });
  if(theme === 'classic'){ x.lineWidth = 8; x.strokeRect(4, 4, Wd - 8, H - 8); }
  const by = top + n * ph + (n - 1) * gap + 14;
  x.textAlign = 'center'; x.textBaseline = 'top';
  if(theme === 'hearts' || theme === 'stars') for(let i = 0; i < 7; i++) (theme === 'hearts' ? heart : star)(x, Wd / 2 - 90 + i * 30, by + 4, 14);
  else if(caption) { /* caption below */ }
  if(caption){ x.fillStyle = film ? '#000' : '#000'; x.font = 'italic bold 22px ' + FS; x.fillText(caption.slice(0, 26), Wd / 2, by + (theme === 'hearts' || theme === 'stars' ? 18 : 0)); }
  if(stamp){ x.font = '13px ' + FM; x.fillText(new Date().toISOString().slice(0, 10).replace(/-/g, '.'), Wd / 2, by + (caption ? 34 : 6) + (theme === 'hearts' || theme === 'stars' ? 22 : 0)); }
  return c;
}

/* ---------- 4. Time smear: record once, then re-render any effect from the same recording ---------- */
const SM = {frames: null};
const SM_LABEL = {strobe: 'Strobe', trailsD: 'Dark trails', trailsL: 'Light trails', finish: 'Photo-finish', melt: 'Melt', wave: 'Wave melt', longexp: 'Long exposure', slices: 'Time slices', radial: 'Time ripple'};
function smPix(f){ return f.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, f.width, f.height).data; }
function smBg(frames){
  const n = Math.min(9, frames.length), N = frames[0].width * frames[0].height * 4, ds = [];
  for(let i = 0; i < n; i++) ds.push(smPix(frames[Math.round(i * (frames.length - 1) / Math.max(1, n - 1))]));
  const out = new Uint8ClampedArray(N), a = new Array(n);
  for(let p = 0; p < N; p++){ if((p & 3) === 3){ out[p] = 255; continue; } for(let i = 0; i < n; i++) a[i] = ds[i][p]; a.sort((x, y) => x - y); out[p] = a[n >> 1]; }
  return out;
}
/* strobe: the still background (median of the clip) + the moving things stamped at 7 moments */
function smStrobe(frames, thr){
  const Wd = frames[0].width, Ht = frames[0].height, bg = smBg(frames), out = new Uint8ClampedArray(bg), G = 7, F = frames.length;
  for(let g = 0; g < G; g++){
    const d = smPix(frames[Math.round(g * (F - 1) / (G - 1))]);
    for(let p = 0; p < out.length; p += 4){
      const df = Math.max(Math.abs(d[p] - bg[p]), Math.abs(d[p + 1] - bg[p + 1]), Math.abs(d[p + 2] - bg[p + 2]));
      if(df > thr){ const al = Math.min(1, (df - thr) / thr); for(let k = 0; k < 3; k++) out[p + k] = out[p + k] * (1 - al) + d[p + k] * al; }
    }
  }
  const c = mk(Wd, Ht); const id = c.getContext('2d').createImageData(Wd, Ht); id.data.set(out); c.getContext('2d').putImageData(id, 0, 0); return c;
}
/* trails: keep the darkest (or lightest) value each pixel ever had */
function smTrails(frames, dark){
  const c = mk(frames[0].width, frames[0].height), x = c.getContext('2d'); x.drawImage(frames[0], 0, 0);
  x.globalCompositeOperation = dark ? 'darken' : 'lighten'; frames.forEach(f => x.drawImage(f, 0, 0)); return c;
}
/* photo-finish: only the centre column of each frame, laid side by side = time runs left to right */
function smFinish(frames){
  const Wd = frames[0].width, Ht = frames[0].height, c = mk(384, Ht), x = c.getContext('2d'), F = frames.length, cx = Math.floor(Wd / 2);
  for(let px = 0; px < 384; px++) x.drawImage(frames[Math.min(F - 1, Math.floor(px * F / 384))], cx, 0, 1, Ht, px, 0, 1, Ht);
  return c;
}
function smear(frames, mode){
  const F = frames.length, Wd = frames[0].width, Ht = frames[0].height, c = mk(Wd, Ht), x = c.getContext('2d');
  for(let py = 0; py < Ht; py++){
    let t = py / (Ht - 1); if(mode === 'wave') t = .5 + .5 * Math.sin(t * Math.PI * 4);
    x.drawImage(frames[Math.max(0, Math.min(F - 1, Math.round(t * (F - 1))))], 0, py, Wd, 1, 0, py, Wd, 1);
  }
  return c;
}
function smRender(){
  if(!SM.frames || SM.frames.length < 2){ msg('Record a clip first.'); return; }
  const m = $('ssMode').value, f = SM.frames; let c;
  if(m === 'strobe') c = smStrobe(f, +$('ssSens').value);
  else if(m === 'trailsD') c = smTrails(f, true); else if(m === 'trailsL') c = smTrails(f, false);
  else if(m === 'finish') c = smFinish(f); else if(m === 'longexp') c = smLong(f); else if(m === 'slices') c = smSlices(f); else if(m === 'radial') c = smRadial(f); else c = smear(f, m);
  const o = mk(384, Math.round(c.height * 384 / c.width)), ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(c, 0, 0, o.width, o.height);
  send(o, 'Time smear · ' + SM_LABEL[m]);
}
const slitRun = guard('Time smear', async () => {
  const dur = +$('ssDur').value, F = Math.min(96, Math.round(dur * 12)), frames = [];
  await runCam(async () => {
    if(!(await countdown(3, 'get ready'))) return;
    const t0 = performance.now();
    for(let i = 0; i < F; i++){
      if(!stream || B.abort) return;
      setLiveCountdown('● ' + Math.max(0, dur - (performance.now() - t0) / 1000).toFixed(1) + 's');
      const c = grabFrameCanvas(false); if(c){ const d = mk(320, 240); cover(d.getContext('2d'), c, 0, 0, 320, 240); frames.push(d); }
      await sleep(Math.max(0, t0 + (i + 1) * dur * 1000 / F - performance.now()));
    }
    setLiveCountdown(null);
    if(frames.length > 1){ SM.frames = frames; smRender(); msg('Recorded ' + frames.length + ' frames. Change the effect below: no need to record again.'); }
  });
});
/* ---------- 6. Collage grid ---------- */
const LAYOUTS = {
  v2: [[0, 0, 1, .5], [0, .5, 1, .5]], v3: [[0, 0, 1, 1 / 3], [0, 1 / 3, 1, 1 / 3], [0, 2 / 3, 1, 1 / 3]],
  h2: [[0, 0, .5, 1], [.5, 0, .5, 1]], g22: [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]],
  l12: [[0, 0, 1, .55], [0, .55, .5, .45], [.5, .55, .5, .45]], l21: [[0, 0, .5, .45], [.5, 0, .5, .45], [0, .45, 1, .55]],
  big: [[0, 0, 1, .62], [0, .62, 1 / 3, .38], [1 / 3, .62, 1 / 3, .38], [2 / 3, .62, 1 / 3, .38]]
};
function collage(list, layout, gap, bg, tall){
  const Wd = 384, Ht = Math.round(Wd * (tall === 'tall' ? 1.5 : tall === 'sq' ? 1 : 1.25)), c = mk(Wd, Ht), x = c.getContext('2d');
  x.fillStyle = bg === 'black' ? '#000' : '#fff'; x.fillRect(0, 0, Wd, Ht);
  if(layout === 'pile'){
    const r = rnd(7), n = Math.min(5, list.length), cw = 200, ch = 236, spread = 30 + gap * 2.5;   /* V1.8.1: spacing spreads the pile */
    for(let i = 0; i < n; i++){
      const cx = 192 + (i - (n - 1) / 2) * (n > 1 ? Math.min(spread, 160 / Math.max(1, (n - 1) / 2)) : 0), cy = Ht / 2 + (r() - .5) * 80, a = (r() - .5) * .5;
      x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = '#fff'; x.fillRect(-cw / 2, -ch / 2, cw, ch);
      cover(x, list[i], -cw / 2 + 10, -ch / 2 + 10, cw - 20, cw - 20); x.lineWidth = 4; x.strokeStyle = '#000'; x.strokeRect(-cw / 2, -ch / 2, cw, ch); x.lineWidth = 2; x.strokeRect(-cw / 2 + 10, -ch / 2 + 10, cw - 20, cw - 20); x.restore();
    }
    return c;
  }
  const cells = LAYOUTS[layout] || LAYOUTS.g22;
  cells.forEach((q, i) => {
    const iw = Wd - gap, ih = Ht - gap, px = Math.round(gap + q[0] * iw), py = Math.round(gap + q[1] * ih), pw = Math.round(q[2] * iw - gap), ph = Math.round(q[3] * ih - gap);   /* V1.8.1: same gap between photos and at the edges */
    cover(x, list[i % list.length], px, py, pw, ph); if(gap >= 6){ x.lineWidth = 2; x.strokeStyle = bg === 'black' ? '#fff' : '#000'; x.strokeRect(px, py, pw, ph); }
  });
  return c;
}

/* ---------- 8. ASCII 2.0 ---------- */
const RAMPS = {classic: '@%#*+=-:. ', blocks: '█▓▒░ ', binary: '01 ', dots: '●◉○·  '};
function asciiArt(photo, set, cell, custom, invert){
  const Wd = 384, cw = cell * .6, cols = Math.floor(Wd / cw), rows = Math.max(2, Math.round(cols * (photo.height / photo.width) * (cw / cell)));
  const sm = mk(cols, rows), sx = sm.getContext('2d', {willReadFrequently: true}); sx.fillStyle = '#fff'; sx.fillRect(0, 0, cols, rows); sx.imageSmoothingQuality = 'high'; sx.drawImage(photo, 0, 0, cols, rows);
  const d = sx.getImageData(0, 0, cols, rows).data;
  const c = mk(Wd, rows * cell), x = c.getContext('2d');
  x.fillStyle = invert ? '#000' : '#fff'; x.fillRect(0, 0, Wd, c.height); x.fillStyle = invert ? '#fff' : '#000'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const ramp = RAMPS[set] || RAMPS.classic, text = (custom || 'FOTITAS ').replace(/\s+/g, ' ');
  let k = 0;
  for(let j = 0; j < rows; j++) for(let i = 0; i < cols; i++){
    let lum = (0.299 * d[(j * cols + i) * 4] + 0.587 * d[(j * cols + i) * 4 + 1] + 0.114 * d[(j * cols + i) * 4 + 2]) / 255;
    if(invert) lum = 1 - lum;
    const px = (i + .5) * cw, py = (j + .5) * cell;
    if(set === 'words'){
      const ch = text[k++ % text.length]; if(ch === ' ' || lum > .94) continue;
      const s = .4 + (1 - lum) * .9; x.font = '900 ' + Math.round(cell * s) + 'px ' + FM; x.fillText(ch, px, py);
    } else {
      const ch = ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))]; if(ch === ' ') continue;
      x.font = 'bold ' + cell + 'px ' + FM; x.fillText(ch, px, py);
    }
  }
  return c;
}

/* ---------- 10. Sketch / edge mode ---------- */
function boxBlur(g, w, h, r){
  const tmp = new Float32Array(g.length), out = new Float32Array(g.length), k = 2 * r + 1;
  for(let y = 0; y < h; y++){ let s = 0; for(let i = -r; i <= r; i++) s += g[y * w + Math.min(w - 1, Math.max(0, i))]; for(let x = 0; x < w; x++){ tmp[y * w + x] = s / k; s += g[y * w + Math.min(w - 1, x + r + 1)] - g[y * w + Math.max(0, x - r)]; } }
  for(let x = 0; x < w; x++){ let s = 0; for(let i = -r; i <= r; i++) s += tmp[Math.min(h - 1, Math.max(0, i)) * w + x]; for(let y = 0; y < h; y++){ out[y * w + x] = s / k; s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
  return out;
}
function sketch(photo, mode, r, gain, thick, shade){
  const Wd = 384, Ht = Math.round(Wd * photo.height / photo.width), sm = mk(Wd, Ht), sx = sm.getContext('2d', {willReadFrequently: true});
  sx.fillStyle = '#fff'; sx.fillRect(0, 0, Wd, Ht); sx.imageSmoothingQuality = 'high'; sx.drawImage(photo, 0, 0, Wd, Ht);
  const d = sx.getImageData(0, 0, Wd, Ht).data, g = new Float32Array(Wd * Ht);
  for(let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = .299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2];
  const b1 = boxBlur(g, Wd, Ht, r), b2 = boxBlur(boxBlur(g, Wd, Ht, r * 2 + 1), Wd, Ht, r * 2 + 1);
  const v = new Float32Array(g.length);
  for(let i = 0; i < v.length; i++){
    const e = (b2[i] - b1[i]) * gain;
    v[i] = mode === 'line' ? (e > 6 ? 0 : 255) : Math.max(0, Math.min(255, 255 - e * 4)) * (1 - shade) + g[i] * shade;
  }
  let out = v;
  if(thick > 0 && mode === 'line'){ out = new Float32Array(v.length).fill(255); for(let y = 1; y < Ht - 1; y++) for(let x = 1; x < Wd - 1; x++) if(v[y * Wd + x] === 0 || v[y * Wd + x - 1] === 0 || v[y * Wd + x + 1] === 0 || (thick > 1 && (v[(y - 1) * Wd + x] === 0 || v[(y + 1) * Wd + x] === 0))) out[y * Wd + x] = 0; }
  const c = mk(Wd, Ht), cx = c.getContext('2d'), id = cx.createImageData(Wd, Ht);
  for(let i = 0, j = 0; i < out.length; i++, j += 4){ const q = Math.round(out[i]); id.data[j] = id.data[j + 1] = id.data[j + 2] = q; id.data[j + 3] = 255; }
  cx.putImageData(id, 0, 0); return c;
}
/* ---------- 11. HAIKU: 150 classic haiku (Japanese originals are public domain; the English wordings are our own, short and plain) ---------- */
const HK50 = [{"by": "Bashō", "s": "spring", "l": ["The old pond—", "a frog jumps in,", "sound of water."]}, {"by": "Bashō", "s": "summer", "l": ["Summer grasses—", "all that remains", "of warriors' dreams."]}, {"by": "Bashō", "s": "summer", "l": ["Stillness—", "the cicadas' cry", "sinks into the rocks."]}, {"by": "Bashō", "s": "autumn", "l": ["On a bare branch", "a crow has settled—", "autumn evening."]}, {"by": "Bashō", "s": "winter", "l": ["First winter rain—", "even the monkey seems to want", "a little straw coat."]}, {"by": "Bashō", "s": "summer", "l": ["Even in Kyoto,", "hearing the cuckoo's song,", "I long for Kyoto."]}, {"by": "Bashō", "s": "winter", "l": ["Sick on a journey,", "my dreams go wandering", "over withered fields."]}, {"by": "Bashō", "s": "autumn", "l": ["Autumn deepens—", "what does he do for a living,", "my neighbor?"]}, {"by": "Bashō", "s": "spring", "l": ["Spring is leaving—", "birds cry out, and the fishes'", "eyes fill with tears."]}, {"by": "Bashō", "s": "autumn", "l": ["Along this road", "no one is walking—", "autumn dusk."]}, {"by": "Bashō", "s": "spring", "l": ["Plum blossom scent—", "suddenly the sun rises", "on the mountain path."]}, {"by": "Bashō", "s": "autumn", "l": ["The sea is wild—", "over Sado stretches", "the Milky Way."]}, {"by": "Bashō", "s": "spring", "l": ["Look closely:", "shepherd's purse in bloom", "beneath the hedge."]}, {"by": "Bashō", "s": "winter", "l": ["First snow—", "just enough to bend", "the daffodil leaves."]}, {"by": "Bashō", "s": "summer", "l": ["Nothing in the cicada's cry", "tells us how soon", "it will die."]}, {"by": "Bashō", "s": "winter", "l": ["Come, let's go out", "to see the snow—until", "we slip and fall!"]}, {"by": "Bashō", "s": "spring", "l": ["The bell fades—", "the scent of blossoms", "rings on at dusk."]}, {"by": "Bashō", "s": "autumn", "l": ["Clouds drift by now and then,", "giving the moon-watchers", "a little rest."]}, {"by": "Buson", "s": "spring", "l": ["Rape blossoms—", "the moon in the east,", "the sun in the west."]}, {"by": "Buson", "s": "spring", "l": ["Spring sea—", "rising and falling,", "rising and falling all day."]}, {"by": "Buson", "s": "summer", "l": ["Crossing a summer river,", "how happy I am,", "sandals in my hand."]}, {"by": "Buson", "s": "spring", "l": ["On the temple bell", "a butterfly sleeps,", "perfectly still."]}, {"by": "Buson", "s": "summer", "l": ["Evening breeze—", "the water laps", "at the heron's legs."]}, {"by": "Buson", "s": "summer", "l": ["The peony scatters—", "two or three petals", "lie one upon another."]}, {"by": "Buson", "s": "spring", "l": ["White plum blossoms—", "the night is just about", "to turn to dawn."]}, {"by": "Buson", "s": "autumn", "l": ["The moon at the zenith,", "passing through", "a poor town."]}, {"by": "Issa", "s": "spring", "l": ["Little sparrow,", "get out of the way—", "the horse is coming."]}, {"by": "Issa", "s": "summer", "l": ["Don't swat the fly!", "It wrings its hands,", "it wrings its feet."]}, {"by": "Issa", "s": "spring", "l": ["The snow melts—", "the village overflows", "with children."]}, {"by": "Issa", "s": "summer", "l": ["Slowly, slowly,", "climb Mount Fuji,", "O snail."]}, {"by": "Issa", "s": "autumn", "l": ["This dewdrop world", "is a dewdrop world,", "and yet… and yet…"]}, {"by": "Issa", "s": "spring", "l": ["Out of the Great Buddha's nose", "a swallow", "comes flying."]}, {"by": "Issa", "s": "spring", "l": ["We walk on the roof of hell,", "gazing at", "flowers."]}, {"by": "Issa", "s": "autumn", "l": ["\"Get me the moon!\"", "cries the child."]}, {"by": "Issa", "s": "spring", "l": ["Come and play with me,", "motherless", "sparrow."]}, {"by": "Shiki", "s": "autumn", "l": ["I eat a persimmon—", "and the bell of Hōryū-ji", "begins to ring."]}, {"by": "Shiki", "s": "winter", "l": ["Over and over", "I ask how deep", "the snow has fallen."]}, {"by": "Chiyo-ni", "s": "summer", "l": ["Morning glory!", "the bucket's taken it—", "I borrow water."]}, {"by": "Chiyo-ni", "s": "summer", "l": ["Dragonfly catcher,", "how far has he gone", "today?"]}, {"by": "Ryōkan", "s": "autumn", "l": ["The thief left it behind—", "the moon", "at the window."]}, {"by": "Moritake", "s": "spring", "l": ["Fallen blossoms", "return to the branch—", "no, a butterfly."]}, {"by": "Sōkan", "s": "summer", "l": ["If only the moon", "had a handle—", "what a fan!"]}, {"by": "Kikaku", "s": "autumn", "l": ["Pull off its wings", "and the red dragonfly", "is a pepper pod."]}, {"by": "Ransetsu", "s": "spring", "l": ["One plum blossom,", "one blossom's worth", "of warmth."]}, {"by": "Bashō", "s": "winter", "l": ["The water jar cracks", "in the icy night—", "I wake."]}, {"by": "Bashō", "s": "autumn", "l": ["How admirable,", "one who sees lightning", "and isn't moved!"]}, {"by": "Bashō", "s": "winter", "l": ["\"Traveler\"—", "that will be my name:", "first winter rain."]}, {"by": "Bashō", "s": "summer", "l": ["Out of the peony's depths", "a bee crawls free,", "reluctantly."]}, {"by": "Buson", "s": "spring", "l": ["A kite hangs", "in the very place", "it hung yesterday."]}, {"by": "Bashō", "s": "autumn", "l": ["Chrysanthemum scent—", "in Nara, the old", "Buddhas."]}];
/* Dec 9: 100 more classics (pre-1900 Japanese poets, public domain; English versions written for FOTITAS) */
HK50.push(...[{"by": "Bashō", "s": "autumn", "l": ["Make me lonelier,", "cuckoo of the hills—", "I who am already sad."]}, {"by": "Bashō", "s": "summer", "l": ["A cuckoo's cry", "stretches out level", "across the water."]}, {"by": "Bashō", "s": "summer", "l": ["Cloud peaks—", "how many have crumbled", "into the moon's mountain?"]}, {"by": "Bashō", "s": "summer", "l": ["Gathering the rains", "of early summer, how swift", "the Mogami River."]}, {"by": "Bashō", "s": "autumn", "l": ["By the roadside", "the rose of Sharon—", "eaten by my horse."]}, {"by": "Bashō", "s": "autumn", "l": ["Whiter than the stones", "of Stone Mountain—", "the autumn wind."]}, {"by": "Bashō", "s": "summer", "l": ["Fleas, lice—", "and the horse pissing", "by my pillow."]}, {"by": "Bashō", "s": "autumn", "l": ["Under one roof", "courtesans asleep too—", "bush clover and moon."]}, {"by": "Bashō", "s": "autumn", "l": ["Harvest moon—", "walking round the pond", "all night long."]}, {"by": "Bashō", "s": "summer", "l": ["Octopus traps—", "fleeting dreams", "under the summer moon."]}, {"by": "Bashō", "s": "summer", "l": ["How cool it is—", "feet up against the wall,", "a midday nap."]}, {"by": "Bashō", "s": "winter", "l": ["Winter wind—", "a face with cheeks", "swollen and sore."]}, {"by": "Bashō", "s": "winter", "l": ["My old home—", "I weep over my birth cord", "at the year's end."]}, {"by": "Bashō", "s": "spring", "l": ["A cloud of blossoms—", "is that bell from Ueno", "or Asakusa?"]}, {"by": "Bashō", "s": "autumn", "l": ["When I speak", "my lips feel cold—", "autumn wind."]}, {"by": "Bashō", "s": "autumn", "l": ["Like a clam", "torn from its shell, I go—", "and autumn goes too."]}, {"by": "Bashō", "s": "spring", "l": ["A warbler—", "dropping on the rice cakes", "at the veranda's edge."]}, {"by": "Bashō", "s": "spring", "l": ["Even this grass hut", "will change owners—", "a house for dolls."]}, {"by": "Bashō", "s": "summer", "l": ["How holy—", "green leaves, young leaves", "in the light of the sun."]}, {"by": "Bashō", "s": "autumn", "l": ["White chrysanthemum—", "however close I look,", "not a speck of dust."]}, {"by": "Bashō", "s": "winter", "l": ["Drinking sake", "I only lie more awake—", "night snow."]}, {"by": "Bashō", "s": "summer", "l": ["Falling from", "a blade of grass, it flies—", "a firefly."]}, {"by": "Bashō", "s": "summer", "l": ["For a while", "hidden behind a waterfall—", "summer has begun."]}, {"by": "Bashō", "s": "spring", "l": ["Plum blossoms, young greens,", "and at Mariko inn", "yam soup."]}, {"by": "Bashō", "s": "summer", "l": ["Clear cascade—", "into the waves fall", "green pine needles."]}, {"by": "Bashō", "s": "autumn", "l": ["Autumn wind—", "thickets and fields", "at the old Fuwa barrier."]}, {"by": "Bashō", "s": "autumn", "l": ["Morning glories—", "by day the gate fence", "stays locked."]}, {"by": "Bashō", "s": "summer", "l": ["Where the cuckoo", "fades away—", "a single island."]}, {"by": "Bashō", "s": "summer", "l": ["The path of the sun—", "hollyhocks lean toward it", "in the early summer rain."]}, {"by": "Bashō", "s": "winter", "l": ["Another year gone—", "a hat in my hand,", "sandals on my feet."]}, {"by": "Bashō", "s": "autumn", "l": ["Bleached bones", "on my mind, the wind", "cuts through my body."]}, {"by": "Bashō", "s": "spring", "l": ["Along the mountain path,", "somehow so moving—", "wild violets."]}, {"by": "Bashō", "s": "spring", "l": ["The pine of Karasaki—", "even hazier", "than the blossoms."]}, {"by": "Bashō", "s": "autumn", "l": ["Not dead yet", "at the end of my journey—", "autumn evening."]}, {"by": "Bashō", "s": "autumn", "l": ["Chrysanthemums", "bloom among the stones", "of the stonecutter's yard."]}, {"by": "Bashō", "s": "autumn", "l": ["This autumn—", "why do I feel so old?", "Birds vanish in the clouds."]}, {"by": "Bashō", "s": "summer", "l": ["Autumn is near—", "hearts drawn together", "in a tiny room."]}, {"by": "Bashō", "s": "spring", "l": ["Unseen by anyone—", "spring, plum blossoms", "on the back of a mirror."]}, {"by": "Bashō", "s": "spring", "l": ["Dry grass—", "heat shimmer rising", "an inch or two."]}, {"by": "Bashō", "s": "winter", "l": ["Salted sea bream—", "even their gums look cold", "on the fish stall."]}, {"by": "Bashō", "s": "autumn", "l": ["A fisherman's hut—", "mixed in with the little shrimp,", "crickets."]}, {"by": "Bashō", "s": "spring", "l": ["A warbler—", "behind the willow,", "in front of the thicket."]}, {"by": "Buson", "s": "spring", "l": ["Spring is going—", "the lute feels heavy", "in my arms."]}, {"by": "Buson", "s": "summer", "l": ["Summer rains—", "two houses facing", "the great river."]}, {"by": "Buson", "s": "winter", "l": ["Winter wind—", "blowing pebbles", "against the temple bell."]}, {"by": "Buson", "s": "autumn", "l": ["Morning glory—", "one blossom, the colour", "of a deep pool."]}, {"by": "Buson", "s": "autumn", "l": ["Lightning—", "the islands of Japan", "held in by waves."]}, {"by": "Buson", "s": "summer", "l": ["Short summer night—", "on the hairy caterpillar", "beads of dew."]}, {"by": "Buson", "s": "autumn", "l": ["Before the white chrysanthemum", "the scissors", "hesitate a moment."]}, {"by": "Buson", "s": "spring", "l": ["Spring rain—", "chatting as they walk,", "a straw coat and an umbrella."]}, {"by": "Buson", "s": "autumn", "l": ["Willow leaves fallen,", "the spring dried up,", "stones here and there."]}, {"by": "Buson", "s": "summer", "l": ["A cuckoo", "flying slantwise", "across the capital."]}, {"by": "Buson", "s": "spring", "l": ["Cherry petals fall", "on the rice-seedling water—", "a starlit night."]}, {"by": "Buson", "s": "summer", "l": ["He brought me sweetfish,", "then went on without stopping—", "the gate at midnight."]}, {"by": "Buson", "s": "spring", "l": ["Slow days", "piling up—", "how far away the past."]}, {"by": "Buson", "s": "winter", "l": ["Winter grove—", "moonlight soaking", "into my bones."]}, {"by": "Buson", "s": "winter", "l": ["Winter moon—", "among the bare trees", "three stalks of bamboo."]}, {"by": "Buson", "s": "autumn", "l": ["A chill goes through me—", "in our bedroom I step on", "my late wife's comb."]}, {"by": "Buson", "s": "spring", "l": ["Spring water", "flowing through a land", "without mountains."]}, {"by": "Buson", "s": "spring", "l": ["Fields of rape blossom—", "no whales come near,", "the sea grows dark."]}, {"by": "Buson", "s": "spring", "l": ["Spring evening—", "only people", "far from home."]}, {"by": "Buson", "s": "spring", "l": ["Hardly real—", "the butterfly", "between my fingers."]}, {"by": "Buson", "s": "summer", "l": ["Sudden shower—", "clutching the grass blades,", "a flock of sparrows."]}, {"by": "Issa", "s": "spring", "l": ["Skinny frog,", "don't give up—", "Issa is here!"]}, {"by": "Issa", "s": "spring", "l": ["Spring breeze—", "led along by an ox", "to Zenkōji temple."]}, {"by": "Issa", "s": "spring", "l": ["My happiness", "is only so-so—", "this spring of mine."]}, {"by": "Issa", "s": "winter", "l": ["So this is it—", "my final home?", "Five feet of snow."]}, {"by": "Issa", "s": "summer", "l": ["The ants' road—", "it must run all the way", "from the cloud peaks."]}, {"by": "Issa", "s": "autumn", "l": ["How beautiful—", "through a hole in the paper door,", "the Milky Way."]}, {"by": "Issa", "s": "summer", "l": ["A big firefly", "wobbling, wobbling,", "drifts by."]}, {"by": "Issa", "s": "autumn", "l": ["Don't cry, wild geese—", "it's the same everywhere,", "this floating world."]}, {"by": "Issa", "s": "winter", "l": ["Surviving,", "still surviving—", "this cold."]}, {"by": "Issa", "s": "spring", "l": ["In the shade of blossoms", "there are no", "strangers."]}, {"by": "Issa", "s": "spring", "l": ["Moon, blossoms—", "forty-nine years", "of wandering for nothing."]}, {"by": "Issa", "s": "summer", "l": ["My old home—", "everything I touch", "is a thorny rose."]}, {"by": "Issa", "s": "autumn", "l": ["My star—", "where is it sleeping tonight", "in the Milky Way?"]}, {"by": "Issa", "s": "autumn", "l": ["Distant mountains", "reflected in its eyes—", "a dragonfly."]}, {"by": "Issa", "s": "autumn", "l": ["Autumn wind—", "the red flowers", "she loved to pick."]}, {"by": "Shiki", "s": "autumn", "l": ["Cockscombs—", "there must be", "fourteen or fifteen."]}, {"by": "Shiki", "s": "autumn", "l": ["The gourd vine blooms—", "my throat full of phlegm,", "I am a Buddha now."]}, {"by": "Shiki", "s": "summer", "l": ["Summer grass—", "the baseball players", "far away."]}, {"by": "Shiki", "s": "spring", "l": ["Spring rain—", "umbrella in hand, I browse", "the picture-book shop."]}, {"by": "Shiki", "s": "winter", "l": ["In a house of snow", "all I can think is", "that I am lying here."]}, {"by": "Chiyo-ni", "s": "autumn", "l": ["I have seen the moon too—", "and so I bid this world", "farewell."]}, {"by": "Chiyo-ni", "s": "summer", "l": ["Awake, I look;", "asleep, I look—", "how wide the mosquito net."]}, {"by": "Chiyo-ni", "s": "summer", "l": ["Cuckoo,", "cuckoo— and so", "the night turned to dawn."]}, {"by": "Chiyo-ni", "s": "summer", "l": ["Moonflowers—", "a glimpse", "of a woman's skin."]}, {"by": "Kikaku", "s": "autumn", "l": ["Harvest moon—", "on the tatami", "shadows of the pine."]}, {"by": "Kikaku", "s": "winter", "l": ["Its voice gone hoarse,", "the monkey's teeth are white—", "moon over the peak."]}, {"by": "Kikaku", "s": "summer", "l": ["Was I really cut down", "in my dream?—", "flea bites."]}, {"by": "Ryōkan", "s": "autumn", "l": ["Showing its back,", "then showing its front—", "a maple leaf falls."]}, {"by": "Ryōkan", "s": "autumn", "l": ["The wind brings", "just enough fallen leaves", "to make a fire."]}, {"by": "Onitsura", "s": "spring", "l": ["In the garden", "a white camellia", "has bloomed."]}, {"by": "Onitsura", "s": "autumn", "l": ["No place to throw", "my bathwater—", "insect voices."]}, {"by": "Den Sutejo", "s": "winter", "l": ["Snowy morning—", "the figure two, the figure two,", "wooden clog prints."]}, {"by": "Ryōta", "s": "autumn", "l": ["Nobody speaks—", "the guest, the host,", "and the white chrysanthemum."]}, {"by": "Sodō", "s": "summer", "l": ["For the eyes, green leaves;", "the mountain cuckoo;", "the first bonito."]}, {"by": "Kyorai", "s": "autumn", "l": ["On a rocky crag", "here too, one more", "guest of the moon."]}, {"by": "Bonchō", "s": "winter", "l": ["The lower town—", "on the piled-up snow", "night rain."]}, {"by": "Bashō", "s": "spring", "l": ["With the people of Ōmi", "I mourned", "the passing spring."]}]);
let hkBag = [];   /* Dec 9: shuffle bag: every haiku once before any repeats */
function haikuPick(season, avoid){
  const pool = HK50.filter(h => season === 'any' || h.s === season);
  hkBag = hkBag.filter(h => pool.includes(h) && h !== avoid);
  if(!hkBag.length){ hkBag = pool.filter(h => h !== avoid); for(let i = hkBag.length - 1; i > 0; i--){ const k = Math.floor(Math.random() * (i + 1)); [hkBag[i], hkBag[k]] = [hkBag[k], hkBag[i]]; } }
  return hkBag.pop() || pool[0];
}
function hkFS(){ const e = document.getElementById('hkFont'); return e && e.value && e.value !== 'classic' && typeof fontFam9 === 'function' ? (fontFam9(e.value) || FS) : FS; }
function haikuCard(photo, h, shape){
  const Wd = 384, hasP = !!photo && shape !== 'none', c = mk(Wd, hasP ? 640 : 300), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, Wd, c.height); x.fillStyle = '#000'; x.strokeStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'top';
  let y = 22;
  if(hasP && shape === 'circle'){
    const D = 290, cx = Wd / 2, cy = y + D / 2 + 8;
    x.save(); x.beginPath(); x.arc(cx, cy, D / 2 - 10, 0, Math.PI * 2); x.clip(); cover(x, photo, cx - D / 2, cy - D / 2, D, D); x.restore();
    x.lineCap = 'round'; for(let k = 0; k < 3; k++){ x.lineWidth = 9 - k * 3; x.beginPath(); x.arc(cx, cy, D / 2 - 2 + k * .6, Math.PI * (.12 + k * .02), Math.PI * (1.88 + k * .03)); x.stroke(); }
    y = cy + D / 2 + 26;
  } else if(hasP){
    const pw = 330, ph = 250; cover(x, photo, (Wd - pw) / 2, y, pw, ph); x.lineWidth = 4; x.strokeRect((Wd - pw) / 2, y, pw, ph); y += ph + 28;
  } else y = 40;
  let fs = 25; const fit = t => { while(fs > 13){ x.font = 'italic ' + fs + 'px ' + hkFS(); if(x.measureText(t).width <= Wd - 36) break; fs--; } };
  h.l.forEach(t => fit(t)); x.font = 'italic ' + fs + 'px ' + hkFS();
  h.l.forEach(t => { x.fillText(t, Wd / 2, y); y += fs + 12; });
  if(h.by && h.by.trim()){ y += 8; x.lineWidth = 2; x.beginPath(); x.moveTo(Wd / 2 - 24, y); x.lineTo(Wd / 2 + 24, y); x.stroke(); y += 12;
    x.font = '15px ' + hkFS(); x.fillText('— ' + h.by, Wd / 2, y); y += 26; }   /* Dec 9: no name = no line, no date */
  const out = mk(Wd, y + 28), ox = out.getContext('2d'); ox.drawImage(c, 0, 0, Wd, y + 28, 0, 0, Wd, y + 28); return out;
}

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
    x.save(); shapePath(x, o.shape, px, py, cell); x.clip(); cover(x, im, px, py, cell, cell); x.restore();
    shapePath(x, o.shape, px, py, cell); x.lineWidth = Math.max(2, 3 * k); x.strokeStyle = '#000'; x.stroke();
    if(o.cut && gap >= 6 * k){ const off = Math.min(gap / 2 - 1, 7 * k); x.save(); x.setLineDash([5 * k, 4 * k]); x.lineWidth = 1.5 * k; shapePath(x, o.shape, px - off, py - off, cell + off * 2); x.stroke(); x.restore(); }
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

/* ---------- Receipts: qty – text – price lines, presets, a till ---------- */
const RC_PRESETS = [['☕', 'COFFEE', 3], ['🥐', 'CROISSANT', 2.5], ['🍵', 'TEA', 2.75], ['💐', 'FLOWERS', 5], ['📸', 'PHOTO', 1], ['🫶', 'HUG', 0], ['✨', 'GOOD VIBES', 4.2], ['🍪', 'COOKIE', 1.5]];
function rcLoad(){ try{ B.rc = JSON.parse(localStorage.getItem('fotitasRcLines') || 'null') || [{q: 1, t: 'HAPPY MORNING', p: 3}, {q: 2, t: 'GOOD VIBES', p: 4.25}]; }catch(_){ B.rc = []; } }
function rcSave(){ try{ localStorage.setItem('fotitasRcLines', JSON.stringify(B.rc)); }catch(_){} }
function rcTill(){ try{ return JSON.parse(localStorage.getItem('fotitasTill') || '[]'); }catch(_){ return []; } }
function rcTotal(){ return B.rc.reduce((a, l) => a + l.q * l.p, 0); }
function rcText(){ return B.rc.map(l => (l.q > 1 ? l.q + ' x ' : '') + l.t + ' | ' + (l.q * l.p).toFixed(2)).join('\n'); }
function rcAddLine(q, t, p){ t = String(t || '').trim().toUpperCase().slice(0, 24); if(!t) return; const ex = B.rc.find(l => l.t === t && l.p === p); if(ex) ex.q = Math.min(99, ex.q + q); else B.rc.push({q, t, p}); rcSave(); rcUi(); }
function rcUi(){
  const box = $('rcList'); box.innerHTML = '';
  B.rc.forEach((l, i) => {
    const r = document.createElement('div'); r.className = 'rc-line';
    const m = pillBtn('−'), q = document.createElement('b'), pl = pillBtn('+'), t = document.createElement('span'), p = document.createElement('span'), x = pillBtn('✕');
    q.textContent = l.q; t.textContent = l.t; p.textContent = (l.q * l.p).toFixed(2); p.className = 'rc-p';
    m.addEventListener('click', () => { l.q--; if(l.q < 1) B.rc.splice(i, 1); rcSave(); rcUi(); });
    pl.addEventListener('click', () => { l.q = Math.min(99, l.q + 1); rcSave(); rcUi(); });
    x.addEventListener('click', () => { B.rc.splice(i, 1); rcSave(); rcUi(); });
    r.append(m, q, pl, t, p, x); box.appendChild(r);
  });
  const tot = document.createElement('div'); tot.className = 'rc-line rc-tot'; tot.innerHTML = '<span>TOTAL</span><span class="rc-p"></span>'; tot.querySelector('.rc-p').textContent = rcTotal().toFixed(2); box.appendChild(tot);
  const till = rcTill(); $('rcTillInfo').textContent = till.length ? till.length + ' receipt' + (till.length > 1 ? 's' : '') + ' in the till · total ' + till.reduce((a, r) => a + r.total, 0).toFixed(2) : 'The till is empty.';
  rcLive();
}
function rcLive(){ if($('betaMod').value !== 'receipt') return; const photo = $('rcPhoto').checked ? current(900) : null;
  send(receipt({title: $('rcTitle').value, lines: rcText(), footer: $('rcFooter').value, photo, barcode: $('rcBarcode').checked, date: $('rcDate').checked}), 'Receipt', true); }

/* ---------- Time smear: 3 more effects ---------- */
function smLong(frames){ const Wd = frames[0].width, Ht = frames[0].height, acc = new Float32Array(Wd * Ht * 4); frames.forEach(f => { const d = smPix(f); for(let p = 0; p < d.length; p++) acc[p] += d[p]; });
  const c = mk(Wd, Ht), x = c.getContext('2d'), id = x.createImageData(Wd, Ht); for(let p = 0; p < acc.length; p++) id.data[p] = (p & 3) === 3 ? 255 : acc[p] / frames.length; x.putImageData(id, 0, 0); return c; }
function smSlices(frames){ const Wd = frames[0].width, Ht = frames[0].height, n = 16, c = mk(Wd, Ht), x = c.getContext('2d'), sw = Wd / n;
  for(let k = 0; k < n; k++) x.drawImage(frames[Math.round(k * (frames.length - 1) / (n - 1))], Math.floor(k * sw), 0, Math.ceil(sw), Ht, Math.floor(k * sw), 0, Math.ceil(sw), Ht); return c; }
function smRadial(frames){ const Wd = frames[0].width, Ht = frames[0].height, F = frames.length, ds = frames.map(smPix), c = mk(Wd, Ht), x = c.getContext('2d'), id = x.createImageData(Wd, Ht), R = Math.hypot(Wd / 2, Ht / 2);
  for(let y = 0; y < Ht; y++) for(let xx = 0; xx < Wd; xx++){ const f = Math.min(F - 1, Math.floor(Math.hypot(xx - Wd / 2, y - Ht / 2) / R * F)), p = (y * Wd + xx) * 4, d = ds[f]; id.data[p] = d[p]; id.data[p + 1] = d[p + 1]; id.data[p + 2] = d[p + 2]; id.data[p + 3] = 255; }
  x.putImageData(id, 0, 0); return c; }

/* ---------- ASCII 2.0 ---------- */
const RAMPS2 = {classic: '@%#*+=-:. ', blocks: '█▓▒░ ', binary: '01 ', dots: '●◉○·  ', hatch: '#X%x/\\|-. ', letters: 'MWBNQOHDGKAERSUZXCVTYJFLPI '};
/* ---------- Sketch 2: thickness for every style, more styles ---------- */
function minF(v, W, H, n){ let a = v; for(let t = 0; t < n; t++){ const o = new Float32Array(a.length); for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){ let m = 255; for(let dy = -1; dy <= 1; dy++){ const yy = Math.min(H - 1, Math.max(0, y + dy)); for(let dx = -1; dx <= 1; dx++){ const vv = a[yy * W + Math.min(W - 1, Math.max(0, x + dx))]; if(vv < m) m = vv; } } o[y * W + x] = m; } a = o; } return a; }
function despeck(v, W, H, n){ if(!n) return v; const o = new Float32Array(v); for(let y = 1; y < H - 1; y++) for(let x = 1; x < W - 1; x++){ const i = y * W + x; if(v[i] > 127) continue; let c = 0; for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++) if(v[i + dy * W + dx] <= 127) c++; if(c - 1 < n) o[i] = 255; } return o; }
function sketch2(photo, o){
  const Wd = 384, Ht = Math.max(2, Math.round(Wd * photo.height / photo.width)), sm = mk(Wd, Ht), sx = sm.getContext('2d', {willReadFrequently: true});
  sx.fillStyle = '#fff'; sx.fillRect(0, 0, Wd, Ht); sx.imageSmoothingQuality = 'high'; sx.drawImage(photo, 0, 0, Wd, Ht);
  const d = sx.getImageData(0, 0, Wd, Ht).data, g = new Float32Array(Wd * Ht);
  for(let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = .299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2];
  const r = o.r, b1 = boxBlur(g, Wd, Ht, r), b2 = boxBlur(boxBlur(g, Wd, Ht, r * 2 + 1), Wd, Ht, r * 2 + 1), sh = o.shade, v = new Float32Array(g.length);
  for(let i = 0; i < v.length; i++){
    const e = (b2[i] - b1[i]) * o.gain, y = Math.floor(i / Wd), x = i % Wd, gi = b1[i];
    if(o.mode === 'line' || o.mode === 'contour') v[i] = e > (o.mode === 'contour' ? 3 : 6) ? 0 : 255;
    else if(o.mode === 'comic') v[i] = e > 6 || gi < 60 + sh ? 0 : 255;
    else if(o.mode === 'hatch'){ const t = gi / 255; let ink = e > 6; if(t < .75 && (x + y) % 7 === 0) ink = true; if(t < .5 && (x - y + 700) % 7 === 0) ink = true; if(t < .28 && x % 4 === 0) ink = true; v[i] = ink ? 0 : 255; }
    else if(o.mode === 'charcoal') v[i] = Math.max(0, Math.min(255, 255 - e * 7)) * (1 - sh) + Math.min(255, gi * 1.1) * sh;
    else v[i] = Math.max(0, Math.min(255, 255 - e * 4)) * (1 - sh) + g[i] * sh;
  }
  let out = (o.mode === 'line' || o.mode === 'comic' || o.mode === 'hatch' || o.mode === 'contour') ? despeck(v, Wd, Ht, o.clean) : v;
  if(o.thick > 0) out = minF(out, Wd, Ht, o.thick);
  const c = mk(Wd, Ht), cx = c.getContext('2d'), id = cx.createImageData(Wd, Ht);
  for(let i = 0, j = 0; i < out.length; i++, j += 4){ const q = Math.round(out[i]); id.data[j] = id.data[j + 1] = id.data[j + 2] = q; id.data[j + 3] = 255; }
  cx.putImageData(id, 0, 0); return c;
}

/* ---------- Haiku 2: your own words, 8 layouts ---------- */
function haikuCard2(photo, h, shape){
  const Wd = 384, lines = h.l.filter(t => t && t.trim()), by = (h.by || '').trim(), where = (h.where || '').trim();
  if(shape === 'circle' || shape === 'rect' || shape === 'none'){ const c = haikuCard(shape === 'none' ? null : photo, {l: lines.length ? lines : [' '], by: by}, photo ? shape : 'none'); if(where){ const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, c.height - 26, Wd, 26); x.fillStyle = '#000'; x.font = '11px ' + FM; x.textAlign = 'center'; x.textBaseline = 'top'; x.fillText(where, Wd / 2, c.height - 22); } return c; }
  const c = mk(Wd, 900), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, Wd, 900); x.fillStyle = '#000'; x.strokeStyle = '#000'; x.textBaseline = 'top';
  let y = 24;
  const pic = (pw, ph) => { if(!photo) return; cover(x, photo, (Wd - pw) / 2, y, pw, ph); x.lineWidth = 3; x.strokeRect((Wd - pw) / 2, y, pw, ph); y += ph + 22; };
  const fit = (t, f, max, minS) => { let s = max; while(s > minS){ x.font = f.replace('#', s); if(x.measureText(t).width <= Wd - 40) break; s--; } return s; };
  if(shape === 'vertical'){
    const H0 = photo ? 470 : 380; if(photo){ cover(x, photo, 20, y, 200, H0 - 40); x.lineWidth = 3; x.strokeRect(20, y, 200, H0 - 40); }
    const fs = 22; x.font = fs + 'px ' + hkFS(); x.textAlign = 'center';
    lines.forEach((t, i) => { const cx0 = Wd - 40 - i * 40, ch = Array.from(t.replace(/\s+/g, ' ')); const step = Math.min(fs + 4, (H0 - 40) / Math.max(1, ch.length)); ch.forEach((k, j) => x.fillText(k, cx0, y + j * step)); });
    y += H0; x.fillStyle = '#c00'; x.fillStyle = '#000';
  } else if(shape === 'big'){
    pic(330, 220); const s1 = fit(lines[0] || '', '900 #px ' + hkFS(), 46, 18); x.font = '900 ' + s1 + 'px ' + hkFS(); x.textAlign = 'center'; x.fillText(lines[0] || '', Wd / 2, y); y += s1 + 14;
    x.font = 'italic 20px ' + hkFS(); lines.slice(1).forEach(t => { fit(t, 'italic #px ' + hkFS(), 20, 12); x.fillText(t, Wd / 2, y); y += 28; });
  } else if(shape === 'scroll'){
    x.fillRect(30, y, Wd - 60, 12); y += 26; pic(260, 300); x.textAlign = 'center';
    lines.forEach(t => { const s = fit(t, '#px ' + hkFS(), 22, 12); x.font = s + 'px ' + hkFS(); x.fillText(t, Wd / 2, y); y += s + 12; }); y += 10; x.fillRect(30, y, Wd - 60, 12); y += 24;
  } else if(shape === 'stamp'){
    pic(330, 250); x.textAlign = 'left'; lines.forEach(t => { const s = fit(t, 'italic #px ' + hkFS(), 22, 12); x.font = 'italic ' + s + 'px ' + hkFS(); x.fillText(t, 24, y); y += s + 12; });
    const S = 74, sx0 = Wd - S - 22, sy0 = y - 10; x.lineWidth = 5; x.strokeRect(sx0, sy0, S, S); x.lineWidth = 2; x.strokeRect(sx0 + 6, sy0 + 6, S - 12, S - 12);
    x.font = '900 20px ' + hkFS(); x.textAlign = 'center'; const nm = (by || 'HAIKU').toUpperCase().slice(0, 8); x.fillText(nm.slice(0, 4), sx0 + S / 2, sy0 + 14); x.fillText(nm.slice(4, 8), sx0 + S / 2, sy0 + 38); y = sy0 + S + 14;
  } else { /* typewriter */
    pic(330, 230); x.textAlign = 'left'; x.font = '16px ' + FM; lines.forEach((t, i) => { x.fillText((i + 1) + '  ' + t, 22, y); y += 28; }); y += 6; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(22, y); x.lineTo(Wd - 22, y); x.stroke(); x.setLineDash([]); y += 12;
  }
  x.textAlign = 'center'; x.fillStyle = '#000';
  if(by && shape !== 'stamp'){ x.font = '15px ' + hkFS(); x.fillText('— ' + by, Wd / 2, y); y += 24; }
  if(where){ x.font = '11px ' + FM; x.fillText(where, Wd / 2, y); y += 20; }
  const out = mk(Wd, y + 18), ox = out.getContext('2d'); ox.drawImage(c, 0, 0, Wd, y + 18, 0, 0, Wd, y + 18); return out;
}

/* ---------- Funny Mirror ---------- */
const FM_MODES = [['bulge', '🎈 Big head'], ['pinch', '🤏 Tiny head'], ['tall', '🦒 Tall'], ['wide', '🐸 Wide'], ['wave', '〰 Wobbly'], ['splitL', '◧ Left twin'], ['splitR', '◨ Right twin'], ['splitT', '⬒ Top twin'], ['quad', '❖ Kaleido 4'],
  ['k3', '△ Kaleido 3'], ['k5', '⬠ Kaleido 5'], ['k6', '✳ Kaleido 6'], ['k8', '❋ Kaleido 8'], ['k12', '✺ Kaleido 12'], ['k16', '✹ Kaleido 16'], ['k24', '❂ Kaleido 24'], ['tunnel', '▣ Tunnel'], ['tunnelO', '◎ Round tunnel'], ['diag', '⟍ Diagonal twin'],
  ['swirl', '🌀 Swirl'], ['fisheye', '🐟 Fisheye'], ['ripple', '💧 Ripple'], ['slices', '▥ Slices'], ['melt', '🫠 Melt']];
const FM_USES = {bulge: 'ap', pinch: 'ap', tall: 'ap', wide: 'ap', wave: 'a', tunnel: 'aflr', tunnelO: 'aflr', k3: 'pxs', k5: 'pxs', k6: 'pxs', k8: 'pxs', k12: 'pxs', k16: 'pxs', k24: 'pxs', swirl: 'aps', fisheye: 'ap', ripple: 'ap', slices: 'afl', melt: 'ap'};   /* a strength, p position, x centre, f fade, l white line, r layers, s spin; zoom for all */   /* a = strength slider, p = position slider */
let FM_X = 50;
function fmKaleido(a, W, H, n, cyf, cxf){
  const ad = a.getContext('2d').getImageData(0, 0, W, H).data, c = mk(W, H), x = c.getContext('2d'), od = x.createImageData(W, H), cx = W * (cxf || .5), cy = H * cyf, seg = Math.PI * 2 / n, spin = +(($('fmSpin') || {}).value || 0) * Math.PI / 180;
  for(let y = 0; y < H; y++) for(let xx = 0; xx < W; xx++){
    const dx = xx - cx, dy = y - cy, r = Math.hypot(dx, dy); let t = Math.atan2(dy, dx) - Math.PI / 2 + spin; t = ((t % seg) + seg) % seg; if(t > seg / 2) t = seg - t;
    const sx = Math.min(W - 1, Math.max(0, Math.round(cx + Math.sin(t) * r))), sy = Math.min(H - 1, Math.max(0, Math.round(cy - Math.cos(t) * r))), q = (sy * W + sx) * 4, p = (y * W + xx) * 4;
    od.data[p] = ad[q]; od.data[p + 1] = ad[q + 1]; od.data[p + 2] = ad[q + 2]; od.data[p + 3] = 255; }
  x.putImageData(od, 0, 0); return c;
}
/* V1.8.1 tunnels, pixel by pixel: optional white line, fade between layers, layer count */
function fmTunnel(a, W, H, round, k){
  const ad = a.getContext('2d').getImageData(0, 0, W, H).data, c = mk(W, H), x = c.getContext('2d'), od = x.createImageData(W, H), cx = W / 2, cy = H / 2;
  const lay = +(($('fmLayers') || {}).value || 0), n = lay || 3 + Math.round(k * 6), f = round ? .74 : .72, lf = Math.log(f), fade = +(($('fmFade') || {}).value || 0) / 100, line = !!($('fmLine') || {}).checked;
  const smp = (xx, y, sc) => { const sx = Math.min(W - 1, Math.max(0, Math.round(cx + (xx - cx) / sc))), sy = Math.min(H - 1, Math.max(0, Math.round(cy + (y - cy) / sc))); return (sy * W + sx) * 4; };
  for(let y = 0; y < H; y++) for(let xx = 0; xx < W; xx++){
    const nx = (xx - cx) / (W / 2), ny = (y - cy) / (H / 2), d = round ? Math.hypot(nx, ny) : Math.max(Math.abs(nx), Math.abs(ny)), p = (y * W + xx) * 4;
    let i = 0, u = 1; if(d < 1 && d > 0){ const L = Math.log(d) / lf; i = Math.min(n - 1, Math.floor(L)); u = L - i; if(i >= n - 1) u = 1; }
    const q = smp(xx, y, Math.pow(f, i)); let r = ad[q], g = ad[q + 1], b = ad[q + 2];
    if(i > 0 && fade > 0 && u < fade){ const w = 1 - u / fade, ws = w * w * (3 - 2 * w), q2 = smp(xx, y, Math.pow(f, i - 1)); r += (ad[q2] - r) * ws; g += (ad[q2 + 1] - g) * ws; b += (ad[q2 + 2] - b) * ws; }
    if(line && i > 0 && u * -lf * d * Math.min(W, H) / 2 < 2.2){ r = g = b = 255; }
    od.data[p] = r; od.data[p + 1] = g; od.data[p + 2] = b; od.data[p + 3] = 255; }
  x.putImageData(od, 0, 0); return c;
}
/* slices: vertical stripes, every other one mirrored; fade softens the seams, the line marks them */
function fmSlices(a, W, H, k){
  const ad = a.getContext('2d').getImageData(0, 0, W, H).data, c = mk(W, H), x = c.getContext('2d'), od = x.createImageData(W, H), sw = Math.max(6, Math.round(W / (3 + k * 14))), fade = +(($('fmFade') || {}).value || 0) / 100, line = !!($('fmLine') || {}).checked;
  for(let y = 0; y < H; y++) for(let xx = 0; xx < W; xx++){ const s0 = Math.floor(xx / sw), lx = xx - s0 * sw, sx = s0 % 2 ? s0 * sw + (sw - 1 - lx) : xx, p = (y * W + xx) * 4, q = (y * W + Math.min(W - 1, sx)) * 4;
    let r = ad[q], g = ad[q + 1], b = ad[q + 2]; const e = Math.min(lx, sw - 1 - lx) / (sw / 2);
    if(fade > 0 && e < fade){ const w = (1 - e / fade) * .5, q2 = p; r += (ad[q2] - r) * w; g += (ad[q2 + 1] - g) * w; b += (ad[q2 + 2] - b) * w; }
    if(line && (lx === 0) && xx) r = g = b = 255; od.data[p] = r; od.data[p + 1] = g; od.data[p + 2] = b; od.data[p + 3] = 255; }
  x.putImageData(od, 0, 0); return c;
}
function funnyMirror(src0, mode, amt, pos){
  const W = Math.min(640, src0.width), H = Math.max(2, Math.round(W * src0.height / src0.width)), a = mk(W, H); a.getContext('2d').drawImage(src0, 0, 0, W, H);
  { const z = +(($('fmZoom') || {}).value || 100) / 100; if(z > 1.001){ const t = mk(W, H); t.getContext('2d').drawImage(a, W * (1 - 1 / z) / 2, H * (1 - 1 / z) / 2, W / z, H / z, 0, 0, W, H); a.getContext('2d').drawImage(t, 0, 0); } }   /* V1.8.1 zoom in */
  const c = mk(W, H), x = c.getContext('2d'), k = amt / 100;
  if(mode === 'tunnel' || mode === 'tunnelO') return fmTunnel(a, W, H, mode === 'tunnelO', k);
  if(mode === 'slices') return fmSlices(a, W, H, k);
  if(/^k\d+$/.test(mode)) return fmKaleido(a, W, H, +mode.slice(1), Math.max(.05, Math.min(.95, pos / 100)), Math.max(.05, Math.min(.95, (typeof FM_X === 'number' ? FM_X : 50) / 100)));
  if(mode === 'diag'){   /* Dec 9b: a true mirror along the diagonal (top-left → bottom-right) */
    const ad = a.getContext('2d').getImageData(0, 0, W, H).data, od = x.createImageData(W, H);
    for(let y = 0; y < H; y++) for(let xx = 0; xx < W; xx++){ let sx = xx, sy = y; if(y / H > xx / W){ sx = Math.min(W - 1, Math.round(y / H * W)); sy = Math.min(H - 1, Math.round(xx / W * H)); } const p = (y * W + xx) * 4, q = (sy * W + sx) * 4; od.data[p] = ad[q]; od.data[p + 1] = ad[q + 1]; od.data[p + 2] = ad[q + 2]; od.data[p + 3] = 255; }
    x.putImageData(od, 0, 0); return c; }
  if(mode === 'tunnelO'){ const n = 3 + Math.round(k * 6); x.drawImage(a, 0, 0); for(let i = 1; i < n; i++){ const f = Math.pow(.74, i); x.save(); x.beginPath(); x.ellipse(W / 2, H / 2, W * f / 2, H * f / 2, 0, 0, Math.PI * 2); x.clip(); x.drawImage(a, W * (1 - f) / 2, H * (1 - f) / 2, W * f, H * f); x.restore(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.ellipse(W / 2, H / 2, W * f / 2, H * f / 2, 0, 0, Math.PI * 2); x.stroke(); } return c; }
  if(mode === 'tunnel'){ const n = 3 + Math.round(k * 6); for(let i = 0; i < n; i++){ const f = Math.pow(.72, i); x.drawImage(a, W * (1 - f) / 2, H * (1 - f) / 2, W * f, H * f); if(i){ x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(W * (1 - f) / 2, H * (1 - f) / 2, W * f, H * f); } } return c; }
  if(mode.startsWith('split') || mode === 'quad'){
    x.drawImage(a, 0, 0);
    if(mode === 'splitL' || mode === 'quad'){ x.save(); x.translate(W, 0); x.scale(-1, 1); x.drawImage(a, 0, 0, W / 2, H, 0, 0, W / 2, H); x.restore(); }
    if(mode === 'splitR'){ x.save(); x.translate(W, 0); x.scale(-1, 1); x.drawImage(a, W / 2, 0, W / 2, H, W / 2, 0, W / 2, H); x.restore(); }
    if(mode === 'splitT' || mode === 'quad'){ const t = mk(W, H); t.getContext('2d').drawImage(c, 0, 0); x.save(); x.translate(0, H); x.scale(1, -1); x.drawImage(t, 0, 0, W, H / 2, 0, 0, W, H / 2); x.restore(); }
    return c;
  }
  const ad = a.getContext('2d').getImageData(0, 0, W, H), od = x.createImageData(W, H), cy = H * pos / 100, cx = W / 2, R = Math.min(W, H) * .55;
  for(let y = 0; y < H; y++) for(let xx = 0; xx < W; xx++){
    let sx = xx, sy = y;
    if(mode === 'bulge' || mode === 'pinch'){ const dx = xx - cx, dy = y - cy, r = Math.hypot(dx, dy) / R; if(r < 1){ const f = mode === 'bulge' ? Math.pow(r, 1 + k * 1.2) / Math.max(r, 1e-6) : Math.pow(r, 1 / (1 + k * .55)) / Math.max(r, 1e-6); sx = cx + dx * f; sy = cy + dy * f; } }
    else if(mode === 'tall'){ const f = 1 - k * .5; sx = cx + (xx - cx) / f * 1; sx = cx + (xx - cx) * (1 + k * .35); sy = cy + (y - cy) * (1 - k * .15); }   /* Dec 9b: softer */
    else if(mode === 'wide'){ sx = cx + (xx - cx) * (1 - k * .2); sy = cy + (y - cy) * (1 + k * .25); }
    else if(mode === 'wave'){ sx = xx + Math.sin(y / 18) * 14 * k; sy = y + Math.sin(xx / 22) * 10 * k; }
    else if(mode === 'swirl'){ const dx = xx - cx, dy = y - cy, r = Math.hypot(dx, dy) / R; if(r < 1){ const an = (k * 5 + (+(($('fmSpin') || {}).value || 0)) / 45) * (1 - r) * (1 - r), cs = Math.cos(an), sn = Math.sin(an); sx = cx + dx * cs - dy * sn; sy = cy + dx * sn + dy * cs; } }
    else if(mode === 'fisheye'){ const R2 = Math.hypot(W, H) / 2, dx = xx - cx, dy = y - cy, r = Math.hypot(dx, dy) / R2; if(r > 0 && r < 1){ const f = Math.pow(r, 1 + k * 1.5) / r; sx = cx + dx * f; sy = cy + dy * f; } }
    else if(mode === 'ripple'){ const dx = xx - cx, dy = y - cy, r = Math.hypot(dx, dy); if(r > 0){ const o = Math.sin(r / 7) * 9 * k; sx = xx + dx / r * o; sy = y + dy / r * o; } }
    else if(mode === 'melt'){ const t = Math.max(0, (y - cy) / Math.max(1, H - cy)); sy = y - t * t * H * 0.35 * k * (0.6 + 0.4 * Math.sin(xx / 13) * Math.sin(xx / 31)); }
    sx = Math.min(W - 1, Math.max(0, Math.round(sx))); sy = Math.min(H - 1, Math.max(0, Math.round(sy)));
    const p = (y * W + xx) * 4, q = (sy * W + sx) * 4; od.data[p] = ad.data[q]; od.data[p + 1] = ad.data[q + 1]; od.data[p + 2] = ad.data[q + 2]; od.data[p + 3] = 255;
  }
  x.putImageData(od, 0, 0); return c;
}

/* ---------- Doodle 2: draw on the main picture (overlay on the stage) ---------- */
const DP2 = {undo: [], redo: [], tool: 'pen', drawing: false, pts: [], start: null, base: null};
const DP_TOOLS = [['pen', '🖊 Ink'], ['pencil', '✏️ Pencil'], ['marker', '🖍 Marker'], ['spray', '💨 Spray'], ['white', '⚪ White'], ['eraser', '🧽 Eraser']];
function dpOverlay(){
  let ov = $('dpStage'); if(ov) return ov;
  ov = document.createElement('canvas'); ov.id = 'dpStage'; ov.className = 'dp-stage'; $('paperSheet').appendChild(ov); dpWire2(ov); return ov;
}
function dpShow(on){
  const ov = dpOverlay(), v = $('view');
  if(!on){ if(!ov.hidden && !DP2.noKeep) dpKeep(ov); DP2.noKeep = false; ov.hidden = true; document.body.classList.remove('doodling'); try{ undoSync(); }catch(_){} dpZoom(1); const zs = $('zoomSlider'); if(zs){ zs.value = 100; } return; }
  if(!src){ const c = mk(384, +$('dpH').value); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); src = {el: c, w: c.width, h: c.height}; rot = 0; mirror = false; draw(); }
  let layer = null;
  if(!document.body.classList.contains('doodling')){ if(src && src.doodled && src.base){ layer = src.dpLayer || null; DP2.base = src.base; src = src.base; src.keepView = true; draw(); } else DP2.base = src; }
  ov.width = v.width; ov.height = v.height; ov.hidden = false; document.body.classList.add('doodling'); DP2.undo = []; DP2.redo = [];
  if(layer){ ov.getContext('2d').drawImage(layer, 0, 0, ov.width, ov.height); }   /* V1.8.2: carry on where you left off */
  try{ undoSync(); }catch(_){}
  dpSync(); scrollToStage();
}
/* V1.8.1: while doodling the side slider only magnifies the view (it used to crop and re-render: blurry, overlay out of place) */
function dpZoom(z){ const ps = $('paperSheet'); if(!ps) return; z = Math.max(1, +z || 1); ps.style.transformOrigin = '50% 0'; ps.style.transform = z > 1.001 ? 'scale(' + z + ')' : ''; const host = ps.parentElement; if(host) host.classList.toggle('dp-zoomed', z > 1.001); const zv = $('zoomVal'); if(zv) zv.textContent = Math.round(z * 100) + '%'; }
window.DP2 = DP2; window.dpShow = dpShow; window.dpZoom = dpZoom; window.DP2_noKeep = () => { DP2.noKeep = true; };
window.addEventListener('input', e => { if(e.target && e.target.id === 'zoomSlider' && document.body.classList.contains('doodling')){ e.stopImmediatePropagation(); dpZoom(+e.target.value / 100); } }, true);
function dpSync(){ const ov = $('dpStage'), v = $('view'); if(!ov || ov.hidden) return; ov.style.left = v.offsetLeft + 'px'; ov.style.top = v.offsetTop + 'px'; ov.style.width = v.offsetWidth + 'px'; ov.style.height = v.offsetHeight + 'px';
  { const k = v.offsetWidth / Math.max(1, v.width), g = (+$('dpGs').value || 16) * k; ov.style.backgroundSize = g + 'px ' + g + 'px'; ov.style.backgroundPosition = ((+$('dpGx').value || 0) % (+$('dpGs').value || 16)) * k + 'px ' + ((+$('dpGy').value || 0) % (+$('dpGs').value || 16)) * k + 'px'; }
  if(ov.width !== v.width || ov.height !== v.height){ const t = mk(ov.width, ov.height); t.getContext('2d').drawImage(ov, 0, 0); ov.width = v.width; ov.height = v.height; ov.getContext('2d').drawImage(t, 0, 0, ov.width, ov.height); } }
window.addEventListener('resize', () => { try{ dpSync(); }catch(_){} }); setInterval(() => { try{ dpSync(); }catch(_){} }, 700);
function dpPt(ov, e){ const r = ov.getBoundingClientRect(); let px = (e.clientX - r.left) * ov.width / r.width, py = (e.clientY - r.top) * ov.height / r.height;
  if($('dpGuide').value === 'grid'){ const g = +$('dpGs').value || 16, gx = (+$('dpGx').value || 0) % g, gy = (+$('dpGy').value || 0) % g; px = Math.round((px - gx) / g) * g + gx; py = Math.round((py - gy) / g) * g + gy; } return [px, py]; }   /* V1.8.2: snaps to exactly the drawn grid */
function dpDot(x, p, sz){ const t = DP2.tool;
  if(t === 'spray'){ for(let i = 0; i < sz * 2; i++){ const a = Math.random() * 6.283, r = Math.random() * sz * 1.6; x.fillRect(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, 1.2, 1.2); } return; }
  if(t === 'pencil'){ for(let i = 0; i < sz * 1.5; i++){ if(Math.random() < .55) x.fillRect(p[0] + (Math.random() - .5) * sz, p[1] + (Math.random() - .5) * sz, 1, 1); } return; }
  if(t === 'marker'){ x.fillRect(p[0] - sz, p[1] - sz * .45, sz * 2, sz * .9); return; }
  x.beginPath(); x.arc(p[0], p[1], (t === 'eraser' ? sz * 1.6 : sz / 2), 0, 6.283); x.fill(); }
function dpSeg(ov, a, b){
  const x = ov.getContext('2d'), sz = +$('dpSize').value, t = DP2.tool; x.globalCompositeOperation = t === 'eraser' ? 'destination-out' : 'source-over'; x.fillStyle = t === 'white' ? '#fff' : '#000';
  const pts = [[a, b]], g = $('dpGuide').value, W = ov.width, H = ov.height;
  if(g === 'sym' || g === 'quad') pts.push([[W - a[0], a[1]], [W - b[0], b[1]]]);
  if(g === 'quad'){ pts.push([[a[0], H - a[1]], [b[0], H - b[1]]]); pts.push([[W - a[0], H - a[1]], [W - b[0], H - b[1]]]); }
  pts.forEach(([p, q]) => { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / Math.max(1, sz / 4))); for(let i = 0; i <= n; i++) dpDot(x, [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n], sz); });
  x.globalCompositeOperation = 'source-over';
}
function dpWire2(ov){
  ov.addEventListener('pointerdown', e => { e.preventDefault(); ov.setPointerCapture(e.pointerId); const x = ov.getContext('2d'); DP2.undo.push(x.getImageData(0, 0, ov.width, ov.height)); if(DP2.undo.length > 30) DP2.undo.shift(); DP2.redo = [];
    DP2.drawing = true; DP2.start = dpPt(ov, e); DP2.last = DP2.start; DP2.sm = DP2.start; DP2.lz = DP2.start; DP2.base = DP2.undo[DP2.undo.length - 1]; dpSeg(ov, DP2.start, DP2.start); });
  ov.addEventListener('pointermove', e => { if(!DP2.drawing) return; e.preventDefault(); const p = dpPt(ov, e);
    if($('dpGuide').value === 'line'){ ov.getContext('2d').putImageData(DP2.base, 0, 0); dpSeg(ov, DP2.start, p); return; }
    let tp = p; const R = (+$('dpStab').value || 0) * ov.width / 384; if(R > 0){ DP2.lz = DP2.lz || DP2.sm; const dx = p[0] - DP2.lz[0], dy = p[1] - DP2.lz[1], d = Math.hypot(dx, dy); if(d <= R) return; DP2.lz = [DP2.lz[0] + dx * (1 - R / d), DP2.lz[1] + dy * (1 - R / d)]; tp = DP2.lz; }   /* V1.8.2 stabilizer: the brush follows on a string */
    const s = +$('dpSmooth').value, k = 1 / (1 + s), q = [DP2.sm[0] + (tp[0] - DP2.sm[0]) * k, DP2.sm[1] + (tp[1] - DP2.sm[1]) * k]; dpSeg(ov, DP2.sm, q); DP2.sm = q; });
  const end = () => { DP2.drawing = false; }; ov.addEventListener('pointerup', end); ov.addEventListener('pointercancel', end);
}
/* V1.8.2: leaving Doodle bakes the strokes into the picture and keeps the layer, so reopening lets you edit them */
function dpKeep(ov){ const x = ov.getContext('2d'); let ink = false; try{ const d = x.getImageData(0, 0, ov.width, ov.height).data; for(let i = 3; i < d.length; i += 16) if(d[i]){ ink = true; break; } }catch(_){}
  if(!ink) return; const layer = mk(ov.width, ov.height); layer.getContext('2d').drawImage(ov, 0, 0); const base = DP2.base; dpBake(); if(src && src.doodled){ src.base = base || src.base; src.dpLayer = layer; } }
function dpBake(){
  const ov = $('dpStage'); if(!ov || ov.hidden) return;
  const base = (src && src.mod === 'beta') ? src.el : current(1600); if(!base){ return; }
  const c = mk(base.width, base.height), x = c.getContext('2d'); x.drawImage(base, 0, 0); x.drawImage(ov, 0, 0, c.width, c.height);
  ov.getContext('2d').clearRect(0, 0, ov.width, ov.height); DP2.undo = []; send(c, 'Doodle'); if(src && src.el === c || (src && src.w === c.width && src.h === c.height)){ src.doodled = true; src.base = DP2.base || null; }
}

/* ---------- wiring ---------- */
function showMod(){
  const m = $('betaMod').value;
  if(m !== 'ascii' && m !== 'none' && betaFx){ betaFx = null; if(src) draw(); }
  if(m !== 'ascii'){ const px = $('panX'); if(px && currentZoom <= 1.001) px.disabled = true; }
  document.querySelectorAll('.bpanel').forEach(p => { p.hidden = p.dataset.bm !== m; });
  msg('');
  try{ dpShow(m === 'doodle'); }catch(_){}
  if(m === 'sketch' && skApplyRef) skApplyRef();
  if(m === 'haiku' && hkAuto) hkAuto();
  if(m === 'receipt') rcLive();
  if(m === 'sticker') stkRebuild();
}
const on = (id, ev, fn) => $(id).addEventListener(ev, fn);
let hkAuto = null, skApplyRef = null;
function init(){
  on('betaMod', 'change', showMod);
  on('btnBetaStop', 'click', () => { B.abort = true; if(betaFx){ betaFx = null; if(src) draw(); } if(stream || slitActive) stopCam(); try{ setLiveCountdown(null); }catch(_){} B.busy = false; msg('Stopped.'); });
  /* 1 Sticker Sheet (collage grid fused in): always live */
  on('btnStkLib', 'click', () => pick(true, l => { B.stk.push(...l); stkRebuild(); }));
  on('btnStkCur', 'click', guard('Sticker', async () => { const c = current(900); if(c){ B.stk.push(c); stkRebuild(); } }));
  on('btnStkSnap', 'click', guard('Sticker', async () => { const c = await snap(); if(c){ B.stk.push(c); stkRebuild(); stopCam(); } }));
  on('btnStkClear', 'click', () => { B.stk = []; stkRebuild(); });
  ['stkLayout', 'stkShape', 'stkCols', 'stkRows', 'stkCut', 'stkFill', 'stkOut'].forEach(i => on(i, 'change', stkRebuild)); on('stkGap', 'input', stkRebuild);
  on('stkFilter', 'change', () => { viewRaw = !$('stkFilter').checked; try{ liveFxSync(); }catch(_){} draw(); });
  on('btnStkPdf', 'click', stkPdf);
  thumbs(B.stk, 'stkThumbs', () => {});
  /* 2 Receipts: always live */
  rcLoad();
  RC_PRESETS.forEach(([ic, t, p]) => { const b = pillBtn(ic + ' ' + t.toLowerCase()); b.title = p.toFixed(2); b.addEventListener('click', () => rcAddLine(1, t, p)); $('rcPresets').appendChild(b); });
  const rcAdd = () => { const p = parseFloat(String($('rcPrice').value).replace(',', '.')) || 0, q = Math.max(1, Math.min(99, +$('rcQty').value || 1)); rcAddLine(q, $('rcText').value, Math.round(p * 100) / 100); $('rcText').value = ''; $('rcPrice').value = ''; $('rcQty').value = 1; $('rcText').focus(); };
  on('btnRcAdd', 'click', rcAdd); ['rcText', 'rcPrice', 'rcQty'].forEach(i => on(i, 'keydown', e => { if(e.key === 'Enter') rcAdd(); }));
  ['rcTitle', 'rcFooter'].forEach(i => on(i, 'input', rcLive)); ['rcPhoto', 'rcBarcode', 'rcDate'].forEach(i => on(i, 'change', rcLive));
  on('btnRcKeep', 'click', () => { if(!B.rc.length){ msg('Add something first.'); return; } const t = rcTill(); t.push({title: $('rcTitle').value, total: Math.round(rcTotal() * 100) / 100, n: B.rc.reduce((a, l) => a + l.q, 0), at: new Date().toISOString()}); try{ localStorage.setItem('fotitasTill', JSON.stringify(t)); }catch(_){} B.rc = []; rcSave(); rcUi(); msg('Kept in the till. New receipt ready.'); });
  on('btnRcTotal', 'click', () => { const t = rcTill(); if(!t.length){ msg('The till is empty.'); return; } const tot = t.reduce((a, r) => a + r.total, 0);
    send(receipt({title: 'TILL TOTAL', lines: t.map((r, i) => '#' + (i + 1) + ' ' + r.at.slice(5, 16).replace('T', ' ') + ' | ' + r.total.toFixed(2)).join('\n'), footer: t.length + ' RECEIPTS', barcode: false, date: true}), 'Till total ' + tot.toFixed(2)); });
  armed($('btnRcEmpty'), 'Empty?', () => { try{ localStorage.removeItem('fotitasTill'); }catch(_){} rcUi(); msg('Till emptied.'); });
  rcUi();
  /* 4 Time smear */
  on('btnSsGo', 'click', slitRun); on('ssMode', 'change', () => { if(SM.frames) smRender(); }); let smT = 0; on('ssSens', 'input', () => { if(SM.frames && $('ssMode').value === 'strobe'){ clearTimeout(smT); smT = setTimeout(smRender, 250); } });
  /* 7 Doodle on the stage */
  DP_TOOLS.forEach(([k, t]) => { const b = pillBtn(t); b.dataset.tool = k; b.classList.toggle('active', k === DP2.tool); b.addEventListener('click', () => { DP2.tool = k; document.querySelectorAll('#dpTools [data-tool]').forEach(x => x.classList.toggle('active', x.dataset.tool === k)); }); $('dpTools').appendChild(b); });
  on('dpSize', 'input', () => { $('dpSizeV').textContent = $('dpSize').value; }); on('dpSmooth', 'input', () => { $('dpSmoothV').textContent = $('dpSmooth').value; });
  on('dpGuide', 'change', () => { const ov = $('dpStage'), gr = $('dpGuide').value === 'grid'; if(ov) ov.classList.toggle('dp-grid', gr); $('dpGridRow').hidden = !gr; try{ dpSync(); }catch(_){} });
  on('dpUndo', 'click', () => { const ov = $('dpStage'); if(!ov || !DP2.undo.length) return; const x = ov.getContext('2d'); DP2.redo.push(x.getImageData(0, 0, ov.width, ov.height)); x.putImageData(DP2.undo.pop(), 0, 0); });
  on('dpRedo', 'click', () => { const ov = $('dpStage'); if(!ov || !DP2.redo.length) return; const x = ov.getContext('2d'); DP2.undo.push(x.getImageData(0, 0, ov.width, ov.height)); x.putImageData(DP2.redo.pop(), 0, 0); });
  on('dpClear', 'click', () => { const ov = $('dpStage'); if(!ov) return; const x = ov.getContext('2d'); DP2.undo.push(x.getImageData(0, 0, ov.width, ov.height)); x.clearRect(0, 0, ov.width, ov.height); });
  on('dpBlank', 'click', () => { const c = mk(384, +$('dpH').value), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); src = {el: c, w: c.width, h: c.height}; rot = 0; mirror = false; draw(); dpShow(true); });
  on('dpH', 'change', () => { const ov = $('dpStage'), H = +$('dpH').value, old = src && src.el; if(!old){ $('dpBlank').click(); return; }   /* V1.8.2: changing the page keeps the picture and the drawing */
    const layer = ov && !ov.hidden ? (() => { const l = mk(ov.width, ov.height); l.getContext('2d').drawImage(ov, 0, 0); return l; })() : null;
    const c = mk(384, H), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 384, H); const s0 = 384 / old.width, h0 = old.height * s0; x.drawImage(old, 0, 0, 384, h0);
    if(layer) x.drawImage(layer, 0, 0, 384, h0); src = {el: c, w: 384, h: H}; DP2.base = src; rot = 0; mirror = false; draw(); if(ov) ov.getContext('2d').clearRect(0, 0, ov.width, ov.height); setTimeout(() => { try{ dpSync(); }catch(_){} }, 60); });
  on('dpStab', 'input', () => { $('dpStabV').textContent = $('dpStab').value; });
  ['dpGs', 'dpGx', 'dpGy'].forEach(i => on(i, 'input', () => { $(i + 'V').textContent = $(i).value; try{ dpSync(); }catch(_){} }));
  on('dpSend', 'click', guard('Doodle', async () => { dpBake(); dpShow(true); }));
  /* 10 Sketch: live */
  const skApply = () => {
    if($('betaMod').value !== 'sketch') return;
    $('skThickV').textContent = $('skThick').value; $('skRV').textContent = ['', 'fine', 'medium', 'soft', 'coarse', 'very coarse'][+$('skR').value];
    if(!src){ msg('Load or take a photo first: the sketch then updates live.'); return; }
    betaFx = cv => sketch2(cv, {mode: $('skMode').value, r: +$('skR').value, gain: +$('skGain').value, thick: +$('skThick').value, shade: +$('skShade').value / 100, clean: +$('skClean').value}); betaFx.mod = 'sketch'; draw();
  };
  on('skMode', 'change', skApply); ['skThick', 'skR', 'skGain', 'skShade', 'skClean'].forEach(i => on(i, 'input', skApply)); skApplyRef = skApply;
  /* 11 Haiku: your own words, live */
  const hkRender = () => { if($('betaMod').value !== 'haiku') return; const h = {l: [$('hkL1').value, $('hkL2').value, $('hkL3').value], by: $('hkName').value, where: $('hkWhere').value};
    const p = $('hkPic').checked && src ? current(800) : null; send(haikuCard2(p, h, $('hkShape').value), 'Haiku', true); };
  const hkNew = () => { B.hk = haikuPick('any', B.hk); $('hkL1').value = B.hk.l[0] || ''; $('hkL2').value = B.hk.l[1] || ''; $('hkL3').value = B.hk.l[2] || ''; $('hkName').value = B.hk.by; hkRender(); };
  hkAuto = () => { if(!$('hkL1').value && !$('hkL2').value && !$('hkL3').value) hkNew(); else hkRender(); };
  on('btnHkNew', 'click', hkNew); on('hkShape', 'change', hkRender); on('hkFont', 'change', hkRender); on('hkPic', 'change', hkRender); let hkT = 0; ['hkL1', 'hkL2', 'hkL3', 'hkName', 'hkWhere'].forEach(i => on(i, 'input', () => { clearTimeout(hkT); hkT = setTimeout(hkRender, 200); }));
  /* Funny Mirror: live on the photo */
  /* Dec 9: the mirror is a colour pre-filter: the look (dithering) comes after it, live on the camera and on photos */
  let fmMode = 'bulge';
  const fmMake = () => { const f = cv => funnyMirror(cv, fmMode, +$('fmAmt').value, +$('fmPos').value); f.mod = 'mirror'; return f; };
  const fmApply = () => { if(window.fotQuiet && Date.now() < window.fotQuiet) return;   /* V1.8.4: Reset / start-up re-fire sliders: they must not switch the mirror on */
    const u = FM_USES[fmMode] || ''; $('fmSpinRow').hidden = !u.includes('s'); $('fmFadeRow').hidden = !u.includes('f'); $('fmLayersRow').hidden = !u.includes('r'); $('fmLineRow').hidden = !u.includes('l'); $('fmAmtRow').hidden = !u.includes('a'); $('fmPosRow').hidden = !u.includes('p'); $('fmXRow').hidden = !u.includes('x'); $('fmPosL').textContent = u.includes('x') ? 'Centre ↑ ↓' : 'Where (up ↔ down)'; FM_X = +$('fmX').value; $('fmXV').textContent = $('fmX').value; $('fmAmtV').textContent = $('fmAmt').value; $('fmPosV').textContent = $('fmPos').value;
    preFx = fmMake(); if(betaFx && betaFx.mod === 'sketch'){} 
    if(src && src.mod === 'mirror' && src.base) src = src.base;
    if(src) draw(); if(stream){ liveFxStart(); }
  };
  FM_MODES.forEach(([k, t]) => { const b = pillBtn(t); b.dataset.fm = k; b.classList.toggle('active', k === fmMode); b.addEventListener('click', () => { if(/^k\d/.test(k) && !/^k\d/.test(fmMode)){ $('fmPos').value = 50; $('fmX').value = 50; } fmMode = k; document.querySelectorAll('#fmModes [data-fm]').forEach(x => x.classList.toggle('active', x.dataset.fm === k)); fmApply(); }); $('fmModes').appendChild(b); });
  let fmT = 0; ['fmAmt', 'fmPos', 'fmX', 'fmZoom', 'fmSpin', 'fmFade', 'fmLayers', 'fmLine'].forEach(i => on(i, i === 'fmLine' ? 'change' : 'input', () => { $('fmZoomV').textContent = $('fmZoom').value + '%'; $('fmSpinV').textContent = $('fmSpin').value + '°'; $('fmFadeV').textContent = $('fmFade').value; $('fmLayersV').textContent = +$('fmLayers').value ? $('fmLayers').value : 'auto'; FM_X = +$('fmX').value; $('fmXV').textContent = $('fmX').value; $('fmAmtV').textContent = $('fmAmt').value; $('fmPosV').textContent = $('fmPos').value; clearTimeout(fmT); fmT = setTimeout(fmApply, 120); }));
  on('btnFmLive', 'click', () => { if(!preFx) fmApply(); if(!stream) $('btnLive').click(); else liveFxStart(); });
  document.querySelector('#tabMirrorCard > .tab-toggle').addEventListener('click', () => { if($('tabMirrorCard').classList.contains('open') && !preFx){ backToPhoto(); fmApply(); } });
  /* a new mod starts from the photo, not from the previous mod's result (receipt, sheet…) */
  const backToPhoto = () => { if(src && src.mod === 'beta' && B.photo){ src = {el: B.photo, w: B.photo.width, h: B.photo.height}; rot = 0; mirror = false; } };
  /* each former Beta Lab module is its own card: opening it selects it, closing it switches it off */
  document.querySelectorAll('.tab-card[data-bm]').forEach(card => {
    card.querySelector(':scope > .tab-toggle').addEventListener('click', () => {
      if(card.classList.contains('open')){ if(card.dataset.bm !== 'doodle') backToPhoto(); card.querySelector('.tab-body').prepend($('betaStrip')); $('betaMod').value = card.dataset.bm; showMod(); }
      /* Dec 9: closing keeps the mod ON (switch in its bubble) */
    });
  });
  $('betaMod').value = 'none';
  showMod();
}
try{ init(); log('Mods ready: Sticker Sheet, Receipts, Time Smear, Sketch, Haiku, Funny Mirror · beta: Doodle', 'ok'); }catch(e){ log('BETA lab failed to start: ' + (e && e.message || e), 'err'); }
window.__beta = {B, SM, smRender, stickerSheet, stickerSheet2, receipt, photoStrip, smear, smStrobe, smTrails, smFinish, smLong, smSlices, smRadial, collage, asciiArt, sketch, sketch2, haikuPick, haikuCard, haikuCard2, HK50, funnyMirror, gridSheet, current, send, rcAddLine, rcTotal, dpShow, dpBake};
})();

