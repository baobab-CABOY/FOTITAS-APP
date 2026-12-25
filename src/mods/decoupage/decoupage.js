'use strict';
/* ---------- Collage: subject cut-out with a thick outline (no AI model: background = colours touching the border) ---------- */
let cutOriginal = null, cutExprSel = ['heart'], cutEdits = null, cutLast = null, cutTool = 'erase', cutUndo = [];
/* Chamfer distance to the nearest "on" pixel (0 on it). */
function cutChamfer(on, w, h){
  const INF = 1e9, dist = new Float32Array(w * h), a = 1, b2 = 1.414;
  for(let i = 0; i < w * h; i++) dist[i] = on[i] ? 0 : INF;
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const i = y * w + x; let v = dist[i];
    if(x > 0) v = Math.min(v, dist[i-1] + a); if(y > 0){ v = Math.min(v, dist[i-w] + a); if(x > 0) v = Math.min(v, dist[i-w-1] + b2); if(x < w - 1) v = Math.min(v, dist[i-w+1] + b2); } dist[i] = v; }
  for(let y = h - 1; y >= 0; y--) for(let x = w - 1; x >= 0; x--){ const i = y * w + x; let v = dist[i];
    if(x < w - 1) v = Math.min(v, dist[i+1] + a); if(y < h - 1){ v = Math.min(v, dist[i+w] + a); if(x < w - 1) v = Math.min(v, dist[i+w+1] + b2); if(x > 0) v = Math.min(v, dist[i+w-1] + b2); } dist[i] = v; }
  return dist;
}
/* 3×3 binary erode / dilate, n passes */
function cutMorph(m, w, h, n, grow){
  let cur = m;
  for(let k = 0; k < n; k++){
    const nx = new Uint8Array(w * h);
    for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){
      let v = grow ? 0 : 1;
      for(let dy = -1; dy <= 1 && (grow ? !v : v); dy++) for(let dx = -1; dx <= 1; dx++){
        const xx = x + dx, yy = y + dy, q = (xx < 0 || yy < 0 || xx >= w || yy >= h) ? (grow ? 0 : cur[y * w + x]) : cur[yy * w + xx];
        if(grow && q){ v = 1; break; } if(!grow && !q){ v = 0; break; }
      }
      nx[y * w + x] = v;
    }
    cur = nx;
  }
  return cur;
}
/* V1.6.0 subject finder (no AI): background colours come from the top / left / right edges; the background is flooded
   from those edges but stops at strong edges (Sobel) and at colours far from the background. Then holes are filled,
   specks removed, the edge smoothed. "Find edges" 0 = gentle … 100 = strong. */
function cutAutoMask(el, sens, ww){
  const sw = el.videoWidth || el.naturalWidth || el.width, sh = el.videoHeight || el.naturalHeight || el.height;
  const wh = Math.max(16, Math.round(sh * ww / sw)), N = ww * wh;
  const wc = document.createElement('canvas'); wc.width = ww; wc.height = wh;
  const wx = wc.getContext('2d', {willReadFrequently: true}); wx.imageSmoothingQuality = 'high'; wx.drawImage(el, 0, 0, ww, wh);
  const raw = wx.getImageData(0, 0, ww, wh).data;
  /* light 3×3 blur: camera noise must not look like edges */
  const d = new Float32Array(N * 3);
  for(let y = 0; y < wh; y++) for(let x = 0; x < ww; x++){
    let r = 0, g = 0, b = 0, n = 0;
    for(let dy = -1; dy <= 1; dy++){ const yy = y + dy; if(yy < 0 || yy >= wh) continue;
      for(let dx = -1; dx <= 1; dx++){ const xx = x + dx; if(xx < 0 || xx >= ww) continue; const j = (yy * ww + xx) * 4; r += raw[j]; g += raw[j+1]; b += raw[j+2]; n++; } }
    const i = (y * ww + x) * 3; d[i] = r / n; d[i+1] = g / n; d[i+2] = b / n;
  }
  const L = new Float32Array(N); for(let i = 0; i < N; i++) L[i] = 0.299 * d[i*3] + 0.587 * d[i*3+1] + 0.114 * d[i*3+2];
  const G = new Float32Array(N);
  for(let y = 1; y < wh - 1; y++) for(let x = 1; x < ww - 1; x++){
    const i = y * ww + x;
    const gx = (L[i-ww+1] + 2 * L[i+1] + L[i+ww+1]) - (L[i-ww-1] + 2 * L[i-1] + L[i+ww-1]);
    const gy = (L[i+ww-1] + 2 * L[i+ww] + L[i+ww+1]) - (L[i-ww-1] + 2 * L[i-ww] + L[i-ww+1]);
    G[i] = Math.sqrt(gx * gx + gy * gy) / 4;
  }
  const border = [];
  for(let x = 0; x < ww; x++) border.push(x);
  for(let y = 1; y < wh; y++){ border.push(y * ww, y * ww + ww - 1); }
  const bins = new Map();
  for(const i of border){ const k = (d[i*3] >> 5) << 6 | (d[i*3+1] >> 5) << 3 | (d[i*3+2] >> 5); const q = bins.get(k) || [0, 0, 0, 0]; q[0] += d[i*3]; q[1] += d[i*3+1]; q[2] += d[i*3+2]; q[3]++; bins.set(k, q); }
  const bg = [...bins.values()].filter(q => q[3] >= border.length * 0.03).map(q => [q[0] / q[3], q[1] / q[3], q[2] / q[3]]);
  const s = Math.max(0, Math.min(100, sens)) / 100;
  const tc = 10 + s * 50, tc2 = tc * tc, step2 = Math.pow(4 + s * 10, 2), edgeStop = 70 - s * 45;
  const cd2 = (i, c) => { const dr = d[i*3] - c[0], dg = d[i*3+1] - c[1], db = d[i*3+2] - c[2]; return 2 * dr * dr + 4 * dg * dg + 3 * db * db; };
  const isBg = i => { for(const c of bg) if(cd2(i, c) < tc2 * 3) return true; return false; };
  const back = new Uint8Array(N), q = new Int32Array(N); let qh = 0, qt = 0;
  for(const i of border) if(!back[i] && isBg(i)){ back[i] = 1; q[qt++] = i; }
  while(qh < qt){
    const i = q[qh++], x = i % ww, y = (i / ww) | 0;
    const nb = [x > 0 ? i - 1 : -1, x < ww - 1 ? i + 1 : -1, y > 0 ? i - ww : -1, y < wh - 1 ? i + ww : -1];
    for(const n of nb) if(n >= 0 && !back[n] && G[n] < edgeStop){
      const dr = d[n*3] - d[i*3], dg = d[n*3+1] - d[i*3+1], db = d[n*3+2] - d[i*3+2];
      if((dr*dr + dg*dg + db*db < step2 && isBg(n)) || dr*dr + dg*dg + db*db < step2 * 0.25){ back[n] = 1; q[qt++] = n; }
    }
  }
  /* biggest piece of foreground (+ pieces at least 15% of it); holes are foreground by construction */
  let fgm = new Uint8Array(N); for(let i = 0; i < N; i++) fgm[i] = back[i] ? 0 : 1;
  fgm = cutMorph(cutMorph(fgm, ww, wh, 1, false), ww, wh, 1, true);   /* remove 1-px specks and spurs */
  const lab = new Int32Array(N).fill(-1), sizes = [];
  for(let i = 0; i < N; i++) if(fgm[i] && lab[i] < 0){
    const Lb = sizes.length; let n = 0; qh = qt = 0; q[qt++] = i; lab[i] = Lb;
    while(qh < qt){ const j = q[qh++], x = j % ww, y = (j / ww) | 0; n++;
      for(const k of [x > 0 ? j - 1 : -1, x < ww - 1 ? j + 1 : -1, y > 0 ? j - ww : -1, y < wh - 1 ? j + ww : -1]) if(k >= 0 && fgm[k] && lab[k] < 0){ lab[k] = Lb; q[qt++] = k; } }
    sizes.push(n);
  }
  const big = Math.max(0, ...sizes), keep = sizes.map(n => n >= big * 0.15 && n > N * 0.002);
  const mask = new Uint8Array(N);
  for(let i = 0; i < N; i++) if(lab[i] >= 0 && keep[lab[i]]) mask[i] = 1;
  return {mask: cutMorph(cutMorph(mask, ww, wh, 2, true), ww, wh, 2, false), ww, wh, pieces: keep.filter(Boolean).length};   /* close: fill small notches */
}
/* V1.8.0: People & faces uses the vendored MediaPipe face model (FaceBlend's), loaded on first use */
const CUT_OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const cutFaces = {el: null, faces: null, busy: false};
async function cutFindFaces(el){
  if(cutFaces.busy || cutFaces.el === el) return;
  const B = window.__blend; if(!B || !B.ensureModel){ $('cutInfo').textContent = 'Face model not available here: using skin colours.'; return; }
  cutFaces.busy = true; cutFaces.el = el; cutFaces.faces = null; $('cutInfo').textContent = '🙂 Finding faces (loads the face model the first time, ≈19 MB)…';
  try{
    const lm = await B.ensureModel(); try{ await lm.setOptions({numFaces: 6}); }catch(_){}
    const c = fitCanvas(el, 1024), r = lm.detect(c); try{ await lm.setOptions({numFaces: 1}); }catch(_){}
    cutFaces.faces = (r && r.faceLandmarks || []).map(f => CUT_OVAL.map(i => [f[i].x, f[i].y]));
    log('Decoupage: '+cutFaces.faces.length+' face(s) found', cutFaces.faces.length ? 'ok' : 'err');
    if(!cutFaces.faces.length) $('cutInfo').textContent = 'No face found: try "Subject" or draw around it by hand below.';
  }catch(e){ cutFaces.el = null; log('Decoupage face model: '+errStr(e), 'err'); $('cutInfo').textContent = 'Face model could not load: using skin colours.'; }
  finally{ cutFaces.busy = false; }
  if(cutFaces.faces && src && (src.mod === 'collage' || STK.has('decoupage')) && $('cutAlgo').value === 'people') cutRun();
}
/* V1.7.3 Dec 8 Decoupage algorithms on top of the automatic subject mask */
function cutHull(pts){ pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for(const p of pts){ while(lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for(let i = pts.length - 1; i >= 0; i--){ const p = pts[i]; while(up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up); }
function cutAlgoMask(om, el, w, h, algo, geo, q, known){   /* q: how much bigger than SD (HD); known: the faces that were found for this photo */
  q = q || 1; const R2 = Math.round(2 * q), fc = known || (cutFaces.el === el ? cutFaces.faces : null);
  const M = w * h, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', {willReadFrequently: true});
  let minX = w, minY = h, maxX = -1, maxY = -1, pts = [];
  for(let y = 0; y < h; y++) for(let xx = 0; xx < w; xx++) if(om[y * w + xx]){ if(xx < minX) minX = xx; if(xx > maxX) maxX = xx; if(y < minY) minY = y; if(y > maxY) maxY = y;
    if(!xx || !om[y * w + xx - 1] || xx === w - 1 || !om[y * w + xx + 1]) pts.push([xx, y]); }
  if(maxX < 0){ minX = w * .2; maxX = w * .8; minY = h * .15; maxY = h * .9; }
  const read = () => { const a = x.getImageData(0, 0, w, h).data, m = new Uint8Array(M); for(let i = 0; i < M; i++) m[i] = a[i * 4 + 3] > 127 ? 1 : 0; return m; };
  x.fillStyle = '#000';
  if(algo === 'sticker'){ if(pts.length < 3) return om; const hl = cutHull(pts); x.beginPath(); hl.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.lineJoin = 'round'; x.lineWidth = Math.max(8 * q, w * .03); x.fill(); x.strokeStyle = '#000'; x.stroke(); return read(); }
  if(algo === 'geo'){ const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, r = Math.max(maxX - minX, maxY - minY) / 2 * 1.08, s = r * 2;
    x.beginPath();
    if(geo === 'round'){ const rr = s * .2, l = cx - r, t = cy - r; x.moveTo(l + rr, t); x.arcTo(l + s, t, l + s, t + s, rr); x.arcTo(l + s, t + s, l, t + s, rr); x.arcTo(l, t + s, l, t, rr); x.arcTo(l, t, l + s, t, rr); }
    else if(geo === 'star' || geo === 'burst'){ const n = geo === 'star' ? 5 : 14, ri = geo === 'star' ? .5 : .8; for(let i = 0; i < n * 2; i++){ const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * ri : r * 1.12; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } }
    else if(geo === 'heart'){ heartPath(x, cx - r * 1.1, cy - r * 1.05, r * 2.2, r * 2.15); }
    else x.arc(cx, cy, r, 0, 7);
    x.closePath(); x.fill(); return read(); }
  if(algo === 'people' && fc){   /* V1.8.0: faces from the MediaPipe face model (any colour, up to 6 people) */
    const m = new Uint8Array(M), fo = fc;
    if(!fo.length) return om;
    for(const f of fo){   /* f = face-oval points normalised 0..1 */
      const P = f.map(([u, v]) => [u * w, v * h]); let x0 = w, x1 = 0, y0 = h, y1 = 0; P.forEach(([a, b]) => { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); });
      const fw = x1 - x0, fh = y1 - y0, cx = (x0 + x1) / 2;
      x.beginPath(); P.forEach(([a, b], i) => { const up = b < y0 + fh * .5 ? 1 + .35 * (1 - (b - y0) / (fh * .5)) : 1; x[i ? 'lineTo' : 'moveTo'](cx + (a - cx) * 1.12, y1 - (y1 - b) * up * 1.05); }); x.closePath(); x.fill();   /* face + hair */
      x.beginPath(); x.moveTo(cx - fw * .35, y1 - fh * .1); x.quadraticCurveTo(cx - fw * 1.35, y1 + fh * .25, cx - fw * 1.45, h); x.lineTo(cx + fw * 1.45, h); x.quadraticCurveTo(cx + fw * 1.35, y1 + fh * .25, cx + fw * .35, y1 - fh * .1); x.closePath(); x.fill();   /* neck + shoulders + body */
    }
    const shape = read(), near = cutMorph(shape, w, h, Math.max(4, Math.round(w / 40)), true);
    for(let i = 0; i < M; i++) m[i] = shape[i] || (om[i] && near[i]) ? 1 : 0;   /* the colour-based subject only where it touches a person */
    return cutMorph(cutMorph(m, w, h, R2, true), w, h, R2, false);
  }
  if(algo === 'people'){ cutFindFaces(el); /* until the face model answers: skin tones (YCbCr) grown into face + body shapes */
    const im = document.createElement('canvas'); im.width = w; im.height = h; const ix = im.getContext('2d', {willReadFrequently: true}); ix.drawImage(el, 0, 0, w, h); const d = ix.getImageData(0, 0, w, h).data;
    let sk = new Uint8Array(M); for(let i = 0; i < M; i++){ const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], cb = 128 - .169 * r - .331 * g + .5 * b, cr = 128 + .5 * r - .419 * g - .081 * b; if(cb > 77 && cb < 127 && cr > 133 && cr < 173 && r > 60) sk[i] = 1; }
    sk = cutMorph(cutMorph(sk, w, h, R2, false), w, h, R2, true);
    let fx0 = w, fy0 = h, fx1 = -1, fy1 = -1; for(let y = 0; y < h; y++) for(let xx = 0; xx < w; xx++) if(sk[y * w + xx]){ if(xx < fx0) fx0 = xx; if(xx > fx1) fx1 = xx; if(y < fy0) fy0 = y; if(y > fy1) fy1 = y; }
    const m = om.slice();
    if(fx1 > 0){ const fw = fx1 - fx0, fh = fy1 - fy0, cx = (fx0 + fx1) / 2; x.beginPath(); x.ellipse(cx, fy0 + fh * .45, fw * .62, fh * .7, 0, 0, 7); x.fill();
      x.beginPath(); x.moveTo(cx - fw * 1.3, h); x.quadraticCurveTo(cx - fw * 1.2, fy1 + fh * .25, cx, fy1 + fh * .1); x.quadraticCurveTo(cx + fw * 1.2, fy1 + fh * .25, cx + fw * 1.3, h); x.closePath(); x.fill();
      const add = read(); for(let i = 0; i < M; i++) if(add[i] || sk[i]) m[i] = 1; }
    return cutMorph(cutMorph(m, w, h, R2, true), w, h, R2, false);
  }
  return om;
}
function cutoutCanvas(el, opt){
  opt = opt || {}; const q = opt.q || 1;
  const thick = opt.thick || 14, outW = opt.outW || W, shift = Math.round(opt.shift || 0), smooth = opt.smooth == null ? 2 : opt.smooth;
  const sw = el.videoWidth || el.naturalWidth || el.width, sh = el.videoHeight || el.naturalHeight || el.height;
  const oh = Math.round(sh * outW / sw), M = outW * oh;
  let om, pieces = 1;
  const E = opt.edit && opt.edit.w === outW && opt.edit.h === oh ? opt.edit : null;
  if(E && E.lasso){ om = E.lasso.slice(); }
  else if(opt.aiMask){   /* V1.8.4: the Mask & Fawn AI (MediaPipe selfie segmentation) finds the subject */
    const big2 = document.createElement('canvas'); big2.width = outW; big2.height = oh; const bx = big2.getContext('2d', {willReadFrequently: true}); bx.imageSmoothingEnabled = true;
    if(smooth > 0 && 'filter' in bx) bx.filter = 'blur(' + smooth + 'px)'; bx.drawImage(opt.aiMask, 0, 0, outW, oh); bx.filter = 'none';
    const ma = bx.getImageData(0, 0, outW, oh).data, cut = 255 * (0.25 + (opt.tol == null ? 30 : opt.tol) / 200); om = new Uint8Array(M);
    for(let i = 0; i < M; i++) om[i] = Math.max(ma[i*4], ma[i*4+3]) > cut ? 1 : 0;
  }
  else {
    const A = cutAutoMask(el, opt.tol == null ? 30 : opt.tol, 320); pieces = A.pieces;
    /* upscale with a soft edge, then threshold: smooth contour at print size */
    const mc = document.createElement('canvas'); mc.width = A.ww; mc.height = A.wh;
    const mx = mc.getContext('2d'), mid = mx.createImageData(A.ww, A.wh);
    for(let i = 0; i < A.mask.length; i++){ mid.data[i*4+3] = A.mask[i] ? 255 : 0; }
    mx.putImageData(mid, 0, 0);
    const big2 = document.createElement('canvas'); big2.width = outW; big2.height = oh;
    const bx = big2.getContext('2d', {willReadFrequently: true}); bx.imageSmoothingEnabled = true; bx.imageSmoothingQuality = 'high';
    if(smooth > 0 && 'filter' in bx) bx.filter = 'blur(' + smooth + 'px)';
    bx.drawImage(mc, 0, 0, outW, oh); bx.filter = 'none';
    const ma = bx.getImageData(0, 0, outW, oh).data; om = new Uint8Array(M);
    for(let i = 0; i < M; i++) om[i] = ma[i*4+3] > 127 ? 1 : 0;
  }
  if(!(E && E.lasso) && opt.algo && opt.algo !== 'auto' && opt.algo !== 'ai') om = cutAlgoMask(om, el, outW, oh, opt.algo, opt.geo, q, opt.faces);
  if(E && E.paint) for(let i = 0; i < M; i++){ const v = E.paint[i]; if(v === 1) om[i] = 1; else if(v === 2) om[i] = 0; }
  if(shift > 0){ const dO = cutChamfer(om, outW, oh); for(let i = 0; i < M; i++) if(dO[i] <= shift) om[i] = 1; }
  else if(shift < 0){ const inv = new Uint8Array(M); for(let i = 0; i < M; i++) inv[i] = om[i] ? 0 : 1; const dI = cutChamfer(inv, outW, oh); for(let i = 0; i < M; i++) if(dI[i] <= -shift) om[i] = 0; }
  let fg = 0; for(let i = 0; i < M; i++) fg += om[i];
  const N = M;
  /* 6. distance from the subject (chamfer) → outline ring */
  const dist = cutChamfer(om, outW, oh);
  /* 7. compose */
  const out = document.createElement('canvas'); out.width = outW; out.height = oh;
  const ox = out.getContext('2d', {willReadFrequently: true});
  ox.fillStyle = '#fff'; ox.fillRect(0, 0, outW, oh); ox.drawImage(opt.full || el, 0, 0, outW, oh);
  const od = ox.getImageData(0, 0, outW, oh), p = od.data, ring = opt.color === 'white' ? 255 : 0, keepBg = opt.bg === 'keep';
  let minX = outW, minY = oh, maxX = 0, maxY = 0;
  for(let i = 0; i < M; i++){
    if(om[i]){ const x = i % outW, y = (i / outW) | 0; if(x < minX) minX = x; if(x > maxX) maxX = x; if(y < minY) minY = y; if(y > maxY) maxY = y; continue; }
    if(dist[i] <= thick){ p[i*4] = p[i*4+1] = p[i*4+2] = ring; }
    else if(!keepBg){ p[i*4] = p[i*4+1] = p[i*4+2] = 255; }
  }
  ox.putImageData(od, 0, 0);
  /* 8. expressions around the outline */
  const ex = opt.expr || [], n = opt.n == null ? 6 : opt.n;
  if(ex.length && n > 0 && fg){
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, rx = (maxX - minX) / 2 + thick + 26 * q, ry = (maxY - minY) / 2 + thick + 26 * q, sz = Math.round(Math.max(26 * q, Math.min(64 * q, outW * 0.12)));
    let placed = 0;
    for(let k = 0; k < n * 3 && placed < n; k++){
      const ang = -Math.PI / 2 + (k * 2.399963) , px = cx + Math.cos(ang) * rx, py = cy + Math.sin(ang) * ry;
      if(px < sz / 2 || px > outW - sz / 2 || py < sz / 2 || py > oh - sz / 2) continue;
      const pi = Math.round(py) * outW + Math.round(px); if(dist[pi] <= thick + sz * 0.45) continue;
      const key = ex[placed % ex.length], ic = stkHalo(stkIconCanvas(key, sz), Math.round(3 * q));
      ox.save(); ox.translate(px, py); ox.rotate((k % 2 ? 1 : -1) * 0.25); ox.drawImage(ic, -ic.width / 2, -ic.height / 2); ox.restore(); placed++;
    }
  }
  return {canvas: out, found: fg / N, pieces, mask: om, w: outW, h: oh};
}
function cutOpts(){ return {algo: $('cutAlgo').value, geo: $('cutGeo').value, tol: +$('cutTol').value, thick: +$('cutThick').value, color: $('cutColor').value, bg: $('cutBg').value, expr: cutExprSel.slice(), n: +$('cutN').value,
  shift: +$('cutShift').value, smooth: +$('cutSmooth').value, edit: cutEdits, aiMask: $('cutAlgo').value === 'ai' && cutAI && cutOriginal && cutAI.el === cutOriginal.el ? cutAI.mask : null}; }
let cutAI = null;
function cutAIRun(){   /* V1.8.4: run the AI once per photo, then cut */
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t), el = cutOriginal.el; cutAI = {el, busy: true, mask: null};
  $('cutInfo').textContent = T('Looking for the subject… (first time: loading ≈ 6 MB)');
  (async () => { try{ const ss = await mfSegmenter(); ss.setOptions({modelSelection: 1}); let res = null; ss.onResults(r => { res = r; }); await ss.send({image: el});
      if(!res || !res.segmentationMask) throw new Error('no mask');
      const m = document.createElement('canvas'); m.width = el.width; m.height = el.height; m.getContext('2d').drawImage(res.segmentationMask, 0, 0, m.width, m.height);
      if(cutAI && cutAI.el === el){ cutAI.mask = m; cutAI.busy = false; cutRun(); } }
    catch(e){ cutAI = null; $('cutAlgo').value = 'auto'; log('Decoupage AI: ' + errStr(e) + ' (background colours used instead)', 'warn'); cutRun(); $('cutInfo').textContent = T('The AI could not run here') + ' (' + errStr(e) + '). ' + T('Background colours used instead.'); } })();
}
/* the same cut-out, bigger: the edge is found again at the new size, your brush marks are enlarged, the photo comes from the original */
function cutHD(el, o, r, side){ const q = Math.min(4, hdScale(r.w, r.h, side), Math.sqrt(6e6 / (r.w * r.h))); if(q < 1.1) return null;
  const outW = Math.round(r.w * q), sh = el.naturalHeight || el.height, sw = el.naturalWidth || el.width, oh = Math.round(sh * outW / sw), up = m => { if(!m) return m; const n = new Uint8Array(outW * oh); for(let y = 0; y < oh; y++){ const sy = Math.min(r.h - 1, Math.floor(y * r.h / oh)) * r.w; for(let x = 0; x < outW; x++) n[y * outW + x] = m[sy + Math.min(r.w - 1, Math.floor(x * r.w / outW))]; } return n; };
  const big = hdOf(el); return cutoutCanvas(el, {...o, q, outW, thick: o.thick * q, shift: o.shift * q, smooth: o.smooth * q, full: (big && big.make(side)) || el, edit: o.edit && {w: outW, h: oh, paint: up(o.edit.paint), lasso: up(o.edit.lasso)}}).canvas; }
function cutRun(){
  if(!STK.mute && STK.has('decoupage')){ const st = STK.input('decoupage'); if(st && !(cutOriginal && cutOriginal.from === st)){ cutOriginal = {el: fitCanvas(st, 1600), from: st}; } }   /* the picture under it changed while it was paused */
  const base = cutOriginal || (src && src.el ? src : null);
  if(!base || !base.el){ $('cutInfo').textContent = 'Load a photo first (Camera or Library).'; return; }
  if(!cutOriginal) cutOriginal = {el: fitCanvas(base.el, 1600)};
  if($('cutAlgo').value === 'ai' && !(cutAI && cutAI.el === cutOriginal.el && cutAI.mask)){ if(!(cutAI && cutAI.busy && cutAI.el === cutOriginal.el)) cutAIRun(); return; }
  const el0 = cutOriginal.el, o = cutOpts(); if(o.edit) o.edit = {...o.edit, paint: o.edit.paint && o.edit.paint.slice(), lasso: o.edit.lasso && o.edit.lasso.slice()}; if(cutFaces.el === el0) o.faces = cutFaces.faces;
  const r = cutoutCanvas(el0, o); hdRecipe(r.canvas, side => cutHD(el0, o, r, side));
  cutLast = r; STK.took = {id: 'decoupage', el: el0};
  const rerun = !!(src && src.mod === 'collage');
  src = {el: r.canvas, w: r.canvas.width, h: r.canvas.height, mod: 'collage', keepView: rerun};   /* V1.8.0: slider re-cuts keep the crop (owner: could not crop) */
  cutEditSync();
  if($('cutAlgo').value === 'ai' && r.found < 0.02){ $('cutInfo').textContent = 'No person found: for objects and animals pick ✂ Subject (background colours) above.'; $('dotCollage').classList.add('on'); schedule(); return; }
  $('cutInfo').textContent = r.found < 0.02 ? 'Nothing found: lower "Find edges", or draw around it by hand below.' : r.found > 0.92 ? 'Background not found: raise "Find edges", or draw around it by hand below.' : 'Cut-out ready: '+Math.round(r.found * 100)+'% of the photo kept. Adjust and it redraws.';
  $('dotCollage').classList.add('on');
  schedule();
}
$('btnCutout').addEventListener('click', () => {
  if(STK.has('decoupage')){ cutRun(); return; }   /* already one of the steps: cut again from its own picture */
  if(!src || src.mod !== 'collage'){
    cutOriginal = null; cutEdits = null; { const st = STK.input('decoupage'); if(st){ cutOriginal = {el: fitCanvas(st, 1600)}; cutRun(); return; } }
    /* V1.8.0: crop first, then cut: only the cropped part is cut out */
    if(src && src.el && (currentZoom > 100 || (canvasMode && (canvasW < 1 || canvasH < 1)))){
      try{ const b = srcBoxFor(cropRect()), c = document.createElement('canvas'); c.width = Math.round(b.w); c.height = Math.round(b.h);
        c.getContext('2d').drawImage(src.el, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height); { const s0 = src, R = {x: b.x, y: b.y, w: b.w, h: b.h}; if(hdOf(s0.el)) hdRecipe(c, side => hdRegion(s0, 0, false, R, side)); } cutOriginal = {el: fitCanvas(c, 1600)}; currentZoom = 100; cropCx = cropCy = 0.5; canvasW = canvasH = 1;
        log('Decoupage: cutting out the cropped part only', 'ok'); }catch(e){ log('Decoupage crop: '+errStr(e), 'err'); }
    }
  }
  cutRun();
});
$('btnCutUndo').addEventListener('click', () => { if(cutOriginal){ src = {el: cutOriginal.el, w: cutOriginal.el.width, h: cutOriginal.el.height}; cutOriginal = null; cutEdits = null; cutLast = null; cutEditSync(); $('dotCollage').classList.remove('on'); schedule(); } });
['cutThick', 'cutTol', 'cutColor', 'cutBg', 'cutN', 'cutShift', 'cutSmooth'].forEach(id => $(id).addEventListener('input', () => {
  $('cutThickV').textContent = $('cutThick').value + ' px'; $('cutTolV').textContent = $('cutTol').value; $('cutNV').textContent = $('cutN').value;
  $('cutShiftV').textContent = (+$('cutShift').value > 0 ? '+' : '') + $('cutShift').value + ' px'; $('cutSmoothV').textContent = $('cutSmooth').value;
  if(src && (src.mod === 'collage' || STK.has('decoupage')) && cutOriginal){ clearTimeout(cutRun.t); cutRun.t = setTimeout(cutRun, 120); }
}));
['cutAlgo', 'cutGeo'].forEach(id => $(id).addEventListener('change', () => { $('cutGeoRow').hidden = $('cutAlgo').value !== 'geo'; cutEdits = null; if(src && (src.mod === 'collage' || STK.has('decoupage')) && cutOriginal) cutRun(); }));
$('cutExpr').addEventListener('click', e => {
  const b = e.target.closest('[data-e]'); if(!b) return;
  b.classList.toggle('active'); cutExprSel = [...$('cutExpr').querySelectorAll('.active')].map(x => x.dataset.e);
  if(src && (src.mod === 'collage' || STK.has('decoupage')) && cutOriginal) cutRun();
});
/* V1.6.0 hand fixes: paint in / erase / draw around. Stored at print size (384 px wide) on top of the automatic edge. */
function cutEditSync(){
  const box = $('cutEditBox'); if(!box) return;
  if(!cutOriginal || !cutLast){ box.hidden = true; return; }
  box.hidden = false;
  const cv = $('cutEditCv'), w = cutLast.w, h = cutLast.h;
  if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; }
  const x = cv.getContext('2d', {willReadFrequently: true});
  x.drawImage(cutOriginal.el, 0, 0, w, h);
  const id = x.getImageData(0, 0, w, h), d = id.data, m = cutLast.mask;
  for(let i = 0, j = 0; i < m.length; i++, j += 4){
    if(m[i]){
      /* edge pixels in accent pink so the cut line is easy to see */
      const xx = i % w, edge = (xx > 0 && !m[i-1]) || (xx < w - 1 && !m[i+1]) || (i >= w && !m[i-w]) || (i + w < m.length && !m[i+w]);
      if(edge){ d[j] = 255; d[j+1] = 40; d[j+2] = 160; }
    } else { d[j] = d[j] * 0.3 + 70; d[j+1] = d[j+1] * 0.3 + 70; d[j+2] = d[j+2] * 0.3 + 90; }
  }
  x.putImageData(id, 0, 0);
}
function cutEnsureEdits(){
  if(!cutLast) return null;
  if(!cutEdits || cutEdits.w !== cutLast.w || cutEdits.h !== cutLast.h) cutEdits = {w: cutLast.w, h: cutLast.h, paint: new Uint8Array(cutLast.w * cutLast.h), lasso: null};
  return cutEdits;
}
(function(){
  const cv = $('cutEditCv'); let drawing = false, pts = [], lastP = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return {x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height}; };
  const dab = (p) => {
    const E = cutEnsureEdits(); if(!E) return;
    const rad = (+$('cutBrush').value || 18) / 2, v = cutTool === 'erase' ? 2 : 1, x = cv.getContext('2d');
    for(let yy = Math.max(0, Math.floor(p.y - rad)); yy <= Math.min(E.h - 1, Math.ceil(p.y + rad)); yy++)
      for(let xx = Math.max(0, Math.floor(p.x - rad)); xx <= Math.min(E.w - 1, Math.ceil(p.x + rad)); xx++)
        if((xx - p.x) * (xx - p.x) + (yy - p.y) * (yy - p.y) <= rad * rad) E.paint[yy * E.w + xx] = v;
    x.fillStyle = v === 1 ? 'rgba(255,40,160,.45)' : 'rgba(20,20,40,.7)'; x.beginPath(); x.arc(p.x, p.y, rad, 0, Math.PI * 2); x.fill();
  };
  const line = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3)); for(let k = 1; k <= n; k++) dab({x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n}); };
  cv.addEventListener('pointerdown', e => {
    if(!cutLast) return; e.preventDefault(); drawing = true; try{ cv.setPointerCapture(e.pointerId); }catch(_){}
    const p = pos(e); lastP = p; pts = [p];
    const E0 = cutEnsureEdits(); if(E0){ cutUndo.push(E0.paint.slice()); if(cutUndo.length > 20) cutUndo.shift(); }
    if(cutTool !== 'lasso') dab(p);
  });
  cv.addEventListener('pointermove', e => {
    if(!drawing) return; e.preventDefault(); const p = pos(e);
    if(cutTool === 'lasso'){ const x = cv.getContext('2d'); x.strokeStyle = '#ff28a0'; x.lineWidth = 3; x.beginPath(); x.moveTo(lastP.x, lastP.y); x.lineTo(p.x, p.y); x.stroke(); pts.push(p); }
    else { line(lastP, p); const t = Date.now(); if(t - (cv._lt || 0) > 300){ cv._lt = t; const keep = cutEdits; cutRun(); cutEdits = keep; } }
    lastP = p;
  });
  const end = () => {
    if(!drawing) return; drawing = false;
    if(cutTool === 'lasso'){
      if(pts.length > 8){
        const E = cutEnsureEdits(), c = document.createElement('canvas'); c.width = E.w; c.height = E.h;
        const x = c.getContext('2d'); x.fillStyle = '#000'; x.beginPath(); x.moveTo(pts[0].x, pts[0].y); pts.forEach(p => x.lineTo(p.x, p.y)); x.closePath(); x.fill();
        const a = x.getImageData(0, 0, E.w, E.h).data; E.lasso = new Uint8Array(E.w * E.h);
        for(let i = 0; i < E.lasso.length; i++) E.lasso[i] = a[i*4+3] > 127 ? 1 : 0;
        E.paint.fill(0);
        log('Collage: your own edge is set. Paint in / Erase to fine-tune, Clear fixes to go back to automatic.', 'ok');
      }
      pts = [];
    }
    cutRun();
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  $('cutTools').addEventListener('click', e => {
    const b = e.target.closest('[data-tool]'); if(!b) return;
    cutTool = b.dataset.tool; $('cutTools').querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('active', x === b));
  });
  $('btnCutEditClear').addEventListener('click', () => { cutEdits = null; cutUndo = []; if(cutOriginal) cutRun(); log('Decoupage: hand fixes cleared.', 'ok'); });
  $('btnCutEditUndo').addEventListener('click', () => { const E = cutEnsureEdits(), u = cutUndo.pop(); if(E && u){ E.paint = u; cutRun(); } });
  $('cutBrush').addEventListener('input', () => { $('cutBrushV').textContent = $('cutBrush').value + ' px'; });
})();
MOD_LABEL.collage = 'Collage'; MOD_LABEL.selfomaton = 'Selfomaton';

