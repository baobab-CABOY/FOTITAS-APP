/* ===================== V1.9.0 B · PAPER & LABELS: every standard roll, label and shape =====================
   PAPER_CAT: the media catalogue (sizes in mm, w = across the print head, h = along the feed; h 0 = continuous roll).
   Shapes: rect, round (circle / oval), flower (scalloped), heart, cloud, flag (cable flag: two zones + wrap spine, 2nd zone turned 180°),
   barbell (jewelry tag: two tabs + dead zone). Sensor: cont (roll), gap (die-cut), mark (black mark: clear labels).
   Sources: Phomemo, Niimbot, PeriPage, Paperang, Rongta shop listings + the owner's research summary (2026-12-15). Sizes are the
   seller's; zone splits of cable flags and jewelry tags are ESTIMATES until printed. docs/PAPER-CATALOG.md has the table. */
const PAPER_GROUPS = {roll: '🧻 Rolls (continuous)', tape: '🎗 Narrow tapes (D11, D30, H1)', rect: '🏷 Labels', square: '⬜ Squares', round: '⚪ Round & oval',
  fun: '🌸 Fun shapes', cable: '🔌 Cable flags', jewel: '💍 Jewelry tags', clear: '🫧 Clear (black mark)', ship: '📦 Shipping (4-inch printers)', band: '🎫 Wristbands'};
const PAPER_CAT = (() => { const L = [], add = (g, w, h, o) => L.push(Object.assign({g, w, h, s: 'rect', sen: h ? 'gap' : 'cont'}, o || {}));
  /* rolls: print width shown, the head decides the rest */
  add('roll', 58, 0, {n: '57–58 mm roll', fits: 'cat printers, M02, PeriPage A6, Paperang P1/P2, M110 continuous'}); add('roll', 53, 0, {n: '53 mm roll', fits: 'Phomemo M02 Pro'});
  add('roll', 50, 0, {n: '50 mm roll', fits: 'Phomemo M02S / T02, Niimbot continuous'}); add('roll', 25, 0, {n: '25 mm tape roll', fits: 'M02S / M02 Pro (left-aligned)', al: 'left'});
  add('roll', 15, 0, {n: '15 mm tape roll', fits: 'M02S / M02 Pro, Paperang LP15 (left-aligned)', al: 'left'}); add('roll', 80, 0, {n: '77–80 mm roll', fits: 'PeriPage A9, Paperang P3, 80 mm printers'});
  add('roll', 107, 0, {n: '4" roll', fits: 'PeriPage A40, Paperang C1 (110)'}); add('roll', 210, 0, {n: 'A4 roll / fanfold', fits: 'PeriPage A40, Paperang F1S/F2S, Phomemo M08F/M832'});
  /* narrow die-cut tapes (12–15 mm heads) */
  [[12, 22], [12, 30], [12, 40], [12, 50], [12, 75], [14, 22], [14, 30], [14, 40], [14, 50], [15, 30], [15, 40], [15, 50], [15, 60]].forEach(([w, h]) => add('tape', w, h, {fits: 'Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30'}));
  add('tape', 14, 28, {s: 'rect', r: 3, n: '14 × 28 rounded', fits: 'Niimbot D11 / D110 / N1'});
  /* rectangles */
  [[20, 10], [25, 15], [30, 15], [30, 20], [30, 40], [30, 50], [33, 15], [40, 20], [40, 30], [40, 50], [40, 60], [40, 70], [40, 80], [45, 15], [45, 60], [50, 15], [50, 20], [50, 25], [50, 30], [50, 40], [50, 70], [50, 80], [60, 40], [60, 80], [70, 80], [75, 50]]
    .forEach(([w, h]) => add('rect', w, h, {fits: w > 50 ? 'wide label printers (C1, PM241, RP410, B3S…)' : 'M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1'}));
  [[20, 20], [25, 25], [30, 30], [40, 40], [50, 50]].forEach(([w, h]) => add('square', w, h, {fits: 'M110 / M220, Niimbot B1 / B21'}));
  /* round & oval */
  [12, 14, 20, 21, 25, 30, 31, 35, 40, 45, 50, 60, 75].forEach(d => add('round', d, d, {s: 'round', n: '⌀ ' + d + ' mm circle', fits: d <= 15 ? 'Niimbot D11 / D110, D30' : d <= 50 ? 'M110 / M220, Niimbot B1 / B21, PeriPage A6' : 'wide label printers'}));
  [[40, 25], [50, 30], [40, 60], [30, 20]].forEach(([w, h]) => add('round', w, h, {s: 'round', n: w + ' × ' + h + ' oval', fits: 'M110 / M220, Niimbot B21'}));
  /* fun shapes (die-cut outlines; ESTIMATED geometry) */
  add('fun', 50, 50, {s: 'flower', n: 'Flower 50 × 50 (scalloped)', fits: 'Phomemo M110 / M220 / M221 flower rolls'}); add('fun', 40, 40, {s: 'flower', n: 'Flower 40 × 40', fits: 'M110 / M220'});
  add('fun', 40, 40, {s: 'heart', n: 'Heart 40 × 40', fits: 'M110 / M220, Niimbot B21'}); add('fun', 50, 45, {s: 'heart', n: 'Heart 50 × 45', fits: 'M110 / M220'});
  add('fun', 50, 35, {s: 'cloud', n: 'Cloud 50 × 35', fits: 'M110 / M220'}); add('fun', 40, 40, {s: 'star', n: 'Star 40 × 40', fits: 'M110 / M220'});
  /* cable flags: spine = the part that wraps the cable (estimate) */
  add('cable', 12.5, 109, {s: 'flag', spine: 39, n: 'Cable 12.5 × 109', fits: 'Niimbot D11 / D110 / D101 / H1'}); add('cable', 12.5, 74, {s: 'flag', spine: 24, n: 'Cable 12.5 × 74 (+35 tail)', fits: 'Niimbot D11 / D110'});
  add('cable', 14, 65, {s: 'flag', spine: 21, n: 'Cable 14 × 65', fits: 'Phomemo D30 / Q30'}); add('cable', 25, 76, {s: 'flag', spine: 26, n: 'Cable T 25 × 76', fits: 'Niimbot B21 / B1 / B3S'});
  add('cable', 30, 70, {s: 'flag', spine: 22, n: 'Cable 30 × 70', fits: 'M110 / M220'});
  /* jewelry tags (barbell): two tabs + a dead zone where the loop goes (estimate) */
  add('jewel', 30, 25, {s: 'barbell', spine: 5, n: 'Jewelry 30 × 25', fits: 'M110 / M220, Niimbot B21'}); add('jewel', 40, 25, {s: 'barbell', spine: 6, n: 'Jewelry 40 × 25', fits: 'M110 / M220'});
  add('jewel', 22, 60, {s: 'barbell', spine: 20, n: 'Jewelry barbell 22 × 60', fits: 'Niimbot B21 / B1'});
  /* clear stock needs black-mark sensing */
  [[40, 30], [50, 30], [40, 60], [50, 80]].forEach(([w, h]) => add('clear', w, h, {sen: 'mark', n: 'Clear ' + w + ' × ' + h, fits: 'M110 / M220, Niimbot B1 / B21 (black mark)'}));
  add('clear', 50, 50, {s: 'round', sen: 'mark', n: 'Clear ⌀ 50 round', fits: 'M110 / M220, Niimbot B1'}); add('clear', 12, 40, {sen: 'mark', n: 'Clear 12 × 40', fits: 'D30 / D11'});
  /* 4-inch shipping (head 104 mm: only 4-inch printers print all of it) */
  [[100, 150], [100, 100], [100, 50], [102, 152]].forEach(([w, h]) => add('ship', w, h, {n: w + ' × ' + h + (w === 100 && h === 150 ? ' (4×6")' : ''), fits: 'Phomemo PM241, Rongta RP410 / RP420, Paperang C1S (4-inch heads)', wide: 1}));
  add('band', 25, 254, {n: 'Wristband 25 × 254', fits: 'wristband printers (Rongta RPW210)'});
  L.forEach(p => { p.id = p.g === 'roll' ? 'roll' + p.w : p.w + 'x' + p.h + (p.s !== 'rect' ? ':' + p.s : '') + (p.r ? 'r' : '') + (p.sen === 'mark' ? ':mark' : ''); if(!p.n) p.n = p.w + ' × ' + p.h + ' mm'; });
  return L; })();
window.PAPER_CAT = PAPER_CAT;
/* most common per printer family, offered when a label printer connects */
const PAPER_CLASSIC = {
  m110: ['40x30', '50x30', '30x20', '50x50:round', '50x80'], niimbotB: ['50x30', '40x30', '30x15', '50x50:round', '40x60'], niimbotD: ['12x40', '14x30', '15x50', '12.5x109:flag'],
  dq: ['12x40', '14x40', '15x30', '14x22'], def: ['40x30', '50x30', '50x50:round']};
function paperById(id){ return PAPER_CAT.find(p => p.id === id) || null; }
function paperCurrent(){ if(!labelLock) return null; const sh = LBL.shape || 'rect'; return PAPER_CAT.find(p => p.h && p.w === labelLock.wMm && p.h === labelLock.hMm && p.s === sh && (!!p.r) === (!!LBL.rad) && (p.sen === 'mark') === ($('labelMedia').value === 'mark'))
  || PAPER_CAT.find(p => p.h && p.w === labelLock.wMm && p.h === labelLock.hMm && p.s === sh) || null; }
function paperApply(p){
  if(!p || !p.h){ $('labelSize').value = 'off'; $('labelSize').dispatchEvent(new Event('change')); $('labelMedia').value = 'continuous'; $('labelMedia').dispatchEvent(new Event('change'));
    LBL.shape = 'rect'; LBL.rad = 0; LBL.spine = 0; LBL.al = p && p.al || ''; lblSave(); try{ saveLabelPrefs(); }catch(_){} try{ lpLoad(); }catch(_){} if(src) draw(); return; }
  LBL.shape = p.s; LBL.rad = p.r || 0; LBL.spine = p.spine || 0; LBL.al = p.al || ''; if(LBL.zoom == null) LBL.zoom = 1; lblSave();
  $('labelMedia').value = p.sen === 'mark' ? 'mark' : 'gap'; lpSetSize(p.w, p.h); $('labelMedia').dispatchEvent(new Event('change'));
  try{ saveLabelPrefs(); }catch(_){} try{ lpLoad(); }catch(_){} if(src) draw();
}
window.PAPER_CLASSIC = PAPER_CLASSIC; window.paperApply = paperApply; window.paperById = paperById; window.paperCurrent = paperCurrent;

/* ---- shapes: inside test in label units (u, v in 0..1, upright) ---- */
function shapeIn(sh, u, v){
  const x = u - .5, y = v - .5;
  if(sh === 'round') return x * x / .25 + y * y / .25 <= 1;
  if(sh === 'flower'){ const d = Math.hypot(x, y) / .5, a = Math.atan2(y, x); return d <= .84 + .16 * Math.abs(Math.cos(4 * a)); }
  if(sh === 'heart'){ const X = x * 2.5, Y = (.08 - y) * 2.5; const q = X * X + Y * Y - 1; return q * q * q - X * X * Y * Y * Y <= 0; }
  if(sh === 'cloud'){ const C = [[-.27, .08, .2], [0, -.06, .27], [.27, .06, .21], [-.1, .16, .2], [.13, .17, .2]]; return C.some(([cx, cy, r]) => (x - cx) ** 2 + ((y - cy) * 1.15) ** 2 <= r * r); }
  if(sh === 'star'){ let c = false; for(let i = 0, j = 9; i < 10; j = i++){ const ai = -Math.PI / 2 + i * Math.PI / 5, aj = -Math.PI / 2 + j * Math.PI / 5, ri = i % 2 ? .21 : .5, rj = j % 2 ? .21 : .5;
      const xi = Math.cos(ai) * ri, yi = Math.sin(ai) * ri + .04, xj = Math.cos(aj) * rj, yj = Math.sin(aj) * rj + .04; if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  return true;
}
const SHAPED = s => /^(round|flower|heart|cloud|star)$/.test(s || '');
/* box-filtered sample of a 1-bit picture → 0..255 grey (255 = white), -1 = outside the picture */
function lfIntegral(o){ if(o.__I) return o.__I; const w = o.w, h = o.h, I = new Uint32Array((w + 1) * (h + 1));
  for(let y = 0; y < h; y++){ let r = 0; for(let x = 0; x < w; x++){ r += o.mono[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + r; } } o.__I = I; return I; }

/* labelFit (V1.9.0): replaces V1.8.2. The picture is fitted to the label (zoom 100 % = whole picture; zoom in to fill), can be
   zoomed out (white around), panned anywhere; the safe margin extends the label's own edge (a frame grows outwards instead of being cut);
   shapes mask the print; the view shows the margin and a red line on the label edge. Print bytes keep the same layout as before. */
labelFit = function(o, nat){
  if(!labelOn() || !o || o.color || o.labelFit) return o;
  const CAP = window.__labelCap || 384;   /* src/app/wide-label.js: the whole head, only while a wide label is made for the printer */
  const W = Math.min(CAP, Math.round(labelLock.wMm * 8 / 8) * 8), H = Math.max(8, Math.round(labelLock.hMm * 8)), bp = Math.round((+LBL.bleed || 0) * 8);
  const md = (typeof modelOf === 'function') ? modelOf(($('printerModel') || {}).value) : null, HW = Math.max(8, Math.floor(Math.min(CAP, md && md.w ? md.w * 203 / (md.dpi || 203) : CAP) / 8) * 8);
  const PW = Math.min(HW, W + 2 * bp), PH = H, LH = H + 2 * bp, L = LBL.orient === 'L', CW = L ? LH : PW, CH = L ? PW : LH;
  const Wv = Math.min(W, PW), vb = Math.max(0, Math.round((PW - Wv) / 2));
  const I = L ? {x: bp, y: vb, w: H, h: Wv} : {x: vb, y: bp, w: Wv, h: H};   /* the real label inside the composition */
  const sh = LBL.shape || 'rect', zoned = sh === 'flag' || sh === 'barbell', len = L ? I.w : I.h, sp = Math.min(len - 16, Math.round((+LBL.spine || 0) * 8));
  const zl = zoned ? Math.max(8, Math.floor((len - sp) / 2)) : len;
  const B = zoned ? (L ? {x: I.x, y: I.y, w: zl, h: I.h} : {x: I.x, y: I.y, w: I.w, h: zl}) : I;   /* where the picture goes (zone A for flags / tags) */
  const zoom = Math.max(.2, Math.min(8, +LBL.zoom || 1)), sCon = Math.min(B.w / o.w, B.h / o.h), s = sCon * zoom;
  const sw = B.w / s, sh2 = B.h / s, x0 = (o.w - sw) * Math.min(1, Math.max(0, LBL.panX)), y0 = (o.h - sh2) * Math.min(1, Math.max(0, LBL.panY));
  const E = zoned ? B : {x: 0, y: 0, w: CW, h: CH};   /* the area filled from the picture before shapes / zones */
  let comp = null, native = false;
  /* 1. sharp path: dither straight from the photo at label size when the whole area is inside the photo and there is no frame / text */
  if(nat && labelNativeOK() && !zoned){ try{
    const ex0 = x0 + (E.x - B.x) / s, ey0 = y0 + (E.y - B.y) / s, ew = E.w / s, eh = E.h / s;
    if(ex0 >= -.5 && ey0 >= -.5 && ex0 + ew <= o.w + .5 && ey0 + eh <= o.h + .5){
      const R0 = cropRect(), kx = R0.w / o.w, ky = R0.h / o.h, R = {x: R0.x + ex0 * kx, y: R0.y + ey0 * ky, w: ew * kx, h: eh * ky};
      const g = computeGrayForSize(E.w, E.h, R); comp = ditherGrayToMono(g, E.w, E.h, $('mode').value, +$('th').value, +$('sf').value, 0, 1);
      if($('invert').checked) for(let i = 0; i < comp.length; i++) comp[i] ^= 1; native = true; } }catch(e){ comp = null; } }
  /* 2. from the finished dots: box-filter to grey when shrinking (no clumps), nearest when not; outside the label = its nearest edge */
  if(!comp){ const Ii = lfIntegral(o), ow = o.w + 1, g = new Float32Array(E.w * E.h), fp = 1 / s;
    for(let cy = 0; cy < E.h; cy++){ const py = E.y + cy, qy = Math.min(B.y + B.h - 1, Math.max(B.y, py));
      for(let cx = 0; cx < E.w; cx++){ const px = E.x + cx, qx = Math.min(B.x + B.w - 1, Math.max(B.x, px));
        let fx = x0 + (px - B.x) / s, fy = y0 + (py - B.y) / s;
        if(fx < 0 || fy < 0 || fx >= o.w || fy >= o.h){ if(qx === px && qy === py){ g[cy * E.w + cx] = 255; continue; } fx = x0 + (qx - B.x) / s; fy = y0 + (qy - B.y) / s;
          if(fx < 0 || fy < 0 || fx >= o.w || fy >= o.h){ g[cy * E.w + cx] = 255; continue; } }
        if(fp <= 1.05){ g[cy * E.w + cx] = o.mono[(fy | 0) * o.w + (fx | 0)] ? 0 : 255; continue; }
        const xa = Math.max(0, fx | 0), ya = Math.max(0, fy | 0), xb = Math.min(o.w, Math.max(xa + 1, Math.round(fx + fp))), yb = Math.min(o.h, Math.max(ya + 1, Math.round(fy + fp)));
        const n = (Ii[yb * ow + xb] - Ii[ya * ow + xb] - Ii[yb * ow + xa] + Ii[ya * ow + xa]) / ((xb - xa) * (yb - ya)); g[cy * E.w + cx] = 255 * (1 - n); } }
    if(1 / s > 1.05){ comp = ditherGrayToMono(g, E.w, E.h, ($('mode').value === 'off' ? 'atk' : $('mode').value), 128, +$('sf').value, 0, 1); }
    else { comp = new Uint8Array(E.w * E.h); for(let i = 0; i < g.length; i++) comp[i] = g[i] < 128 ? 1 : 0; } }
  /* 3. zones (cable flag / jewelry tag): zone B = zone A turned 180°, the spine stays blank */
  if(zoned){ const A = comp, F = new Uint8Array(CW * CH);
    for(let y = 0; y < B.h; y++) for(let x = 0; x < B.w; x++){ const v = A[y * B.w + x]; if(!v) continue;
      F[(B.y + y) * CW + B.x + x] = 1;
      const tx = L ? I.x + I.w - 1 - x : I.x + I.w - 1 - x, ty = L ? I.y + I.h - 1 - y : I.y + I.h - 1 - y; if(tx >= 0 && ty >= 0 && tx < CW && ty < CH) F[ty * CW + tx] = 1; }
    comp = F; }
  /* 4. shapes: clear what is outside the die-cut (grown by the safe margin so a small drift never shows white) */
  if(SHAPED(sh)){ const gx = (I.w + 2 * bp) / I.w, gy = (I.h + 2 * bp) / I.h;
    for(let y = 0; y < CH; y++) for(let x = 0; x < CW; x++){ const u = .5 + ((x + .5 - I.x) / I.w - .5) / gx, v = .5 + ((y + .5 - I.y) / I.h - .5) / gy; if(!(L ? shapeIn(sh, 1 - v, u) : shapeIn(sh, u, v))) comp[y * CW + x] = 0; } }
  /* 5. print buffer (same layout as V1.8.2): CAP wide, label length rows, landscape turned 90° for the head */
  const left = LBL.al === 'left' || (typeof LEFT_ALIGNED !== 'undefined' && LEFT_ALIGNED.includes(($('printerModel') || {}).value) && PW < HW);
  const m = new Uint8Array(CAP * PH), ox = left ? 0 : (CAP - PW) >> 1, nx = Math.round((+($('labelNudgeX') || {}).value || 0) * 8), ny = Math.round((+($('labelNudgeY') || {}).value || 0) * 8);
  for(let y = 0; y < PH; y++){ const ty = y + ny; if(ty < 0 || ty >= PH) continue;
    for(let x = 0; x < PW; x++){ const tx = ox + x + nx; if(tx < 0 || tx >= CAP) continue; const yy = y + bp, v = L ? comp[(CH - 1 - x) * CW + yy] : comp[yy * CW + x]; m[ty * CAP + tx] = v; } }
  /* 6. the view: the whole composition with the margin, plus a guide (red label edge, dashed safe line, spine) */
  const guide = {I, bp, sh, zoned, L, sp, zl, safe: SHAPED(sh) ? 14 : 0, rad: Math.round((+LBL.rad || 0) * 8)};
  return {mono: m, w: CAP, h: PH, labelFit: true, native, W: PW, view: {mono: comp, w: CW, h: CH, guide}};
};
function drawLabelGuide(x, G, vw, vh){
  const I = G.I, k = vw / Math.max(1, (G.I.x * 2 + G.I.w)); void k;
  x.save(); x.fillStyle = 'rgba(239,68,68,.16)';
  x.beginPath(); x.rect(0, 0, vw, vh); x.rect(I.x, I.y, I.w, I.h); x.fill('evenodd');   /* the margin: printed past the label edge */
  x.lineWidth = Math.max(2, Math.round(vw / 160)); x.strokeStyle = '#ef4444';
  const path = (inset) => { x.beginPath(); const N = 180;
    if(SHAPED(G.sh)){ /* trace the outline by marching around the centre */
      for(let i = 0; i <= N; i++){ const a = i / N * 2 * Math.PI; let lo = 0, hi = .75; for(let k2 = 0; k2 < 18; k2++){ const mid = (lo + hi) / 2, U = .5 + Math.cos(a) * mid, V0 = .5 + Math.sin(a) * mid; (G.L ? shapeIn(G.sh, 1 - V0, U) : shapeIn(G.sh, U, V0)) ? lo = mid : hi = mid; }
        const r = Math.max(0, lo - inset); const px = I.x + (.5 + Math.cos(a) * r) * I.w, py = I.y + (.5 + Math.sin(a) * r) * I.h; i ? x.lineTo(px, py) : x.moveTo(px, py); } }
    else { const ix = inset * I.w, iy = inset * I.h; if(x.roundRect && G.rad) x.roundRect(I.x + ix, I.y + iy, I.w - 2 * ix, I.h - 2 * iy, G.rad); else x.rect(I.x + ix, I.y + iy, I.w - 2 * ix, I.h - 2 * iy); }
    x.closePath(); };
  path(0); x.stroke();
  if(G.safe){ x.setLineDash([6, 5]); x.lineWidth = Math.max(1, x.lineWidth / 2); path(G.safe / Math.max(I.w, I.h)); x.stroke(); x.setLineDash([]); }
  if(G.zoned){ const s0 = G.zl, s1 = (G.L ? I.w : I.h) - G.zl; x.fillStyle = 'rgba(100,116,139,.22)'; if(G.L) x.fillRect(I.x + s0, I.y, s1 - s0, I.h); else x.fillRect(I.x, I.y + s0, I.w, s1 - s0);
    x.setLineDash([5, 4]); x.strokeStyle = '#64748b'; x.beginPath(); if(G.L){ x.moveTo(I.x + s0, I.y); x.lineTo(I.x + s0, I.y + I.h); x.moveTo(I.x + s1, I.y); x.lineTo(I.x + s1, I.y + I.h); } else { x.moveTo(I.x, I.y + s0); x.lineTo(I.x + I.w, I.y + s0); x.moveTo(I.x, I.y + s1); x.lineTo(I.x + I.w, I.y + s1); } x.stroke(); x.setLineDash([]); }
  x.restore();
}
window.drawLabelGuide = drawLabelGuide;
if(typeof LEFT_ALIGNED === 'undefined') window.LEFT_ALIGNED = [];   /* review: dq left-placement shrank D35/D50 prints in fitHead; layout stays centred as in V1.8.2 */   /* left-aligned heads (narrow media flush left): Phomemo D30 family; M02S narrow rolls via the catalogue (al: 'left') */

/* ---- zoom / pan on the label canvas: 100 % = whole picture, zoom out to 25 %, in to 800 %; pan always on; drag the stage ---- */
{ const zs = $('zoomSlider');
  const labMode = labelPan;
  zs.addEventListener('input', e => { if(!labMode()) return; e.stopImmediatePropagation(); LBL.zoom = Math.max(.25, Math.min(8, (+zs.value || 100) / 100)); lblSave(); $('zoomVal').textContent = Math.round(LBL.zoom * 100) + '%'; if(lastArgs) renderBitmapToView(...lastArgs); }, true);
  const _az = applyZoom; applyZoom = function(){ const r = _az.apply(this, arguments);
    if(labMode()){ if(currentZoom !== 100){ LBL._z0 = currentZoom; currentZoom = 100; } zs.min = 25; zs.max = 800; zs.value = Math.round((+LBL.zoom || 1) * 100); $('zoomVal').textContent = Math.round((+LBL.zoom || 1) * 100) + '%';
      $('panX').disabled = false; $('panY').disabled = false; $('panX').value = Math.round(LBL.panX * 1000); $('panY').value = Math.round(LBL.panY * 1000); }
    else if(+zs.min !== 100){ if(LBL._z0){ currentZoom = LBL._z0; LBL._z0 = 0; } zs.min = 100; zs.max = 400; zs.value = currentZoom; $('zoomVal').textContent = Math.round(currentZoom) + '%'; }
    return r; };
  /* drag the picture on the stage (label mode) */
  let d0 = null; const v = $('view');
  v.addEventListener('pointerdown', e => { if(!labMode() || !lastArgs) return; d0 = {x: e.clientX, y: e.clientY, px: LBL.panX, py: LBL.panY, w: v.clientWidth || 300, h: v.clientHeight || 300}; try{ v.setPointerCapture(e.pointerId); }catch(_){} });
  v.addEventListener('pointermove', e => { if(!d0) return; const z = +LBL.zoom || 1; LBL.panX = Math.min(1, Math.max(0, d0.px - (e.clientX - d0.x) / d0.w * Math.max(.4, z) * (z >= 1 ? 1 : -1)));
    LBL.panY = Math.min(1, Math.max(0, d0.py - (e.clientY - d0.y) / d0.h * Math.max(.4, z) * (z >= 1 ? 1 : -1))); cancelAnimationFrame(d0.raf); d0.raf = requestAnimationFrame(() => { if(lastArgs) renderBitmapToView(...lastArgs); $('panX').value = Math.round(LBL.panX * 1000); $('panY').value = Math.round(LBL.panY * 1000); }); });
  ['pointerup', 'pointercancel'].forEach(ev => v.addEventListener(ev, () => { if(d0){ d0 = null; lblSave(); } }));
  v.addEventListener('wheel', e => { if(!labMode()) return; e.preventDefault(); LBL.zoom = Math.max(.25, Math.min(8, (+LBL.zoom || 1) * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); lblSave(); applyZoom(); if(lastArgs) renderBitmapToView(...lastArgs); }, {passive: false}); }

{ const t = $('lpTest'); if(t) t.addEventListener('click', () => { const k = ['zoom', 'panX', 'panY', 'shape', 'spine'], keep = {}; k.forEach(x => keep[x] = LBL[x]);
    Object.assign(LBL, {zoom: 1, panX: .5, panY: .5, shape: 'rect', spine: 0}); window.__lpTest = true; setTimeout(() => { Object.assign(LBL, keep); window.__lpTest = false; }, 0); }, true); }   /* review: the 1 mm frames must not be zoomed, masked or mirrored */
/* ---- the frame follows the label: in label mode the photo is cropped to the label's shape so the frame sits on the label edge ---- */
{ let fk = 1; const _cv = cvF;
  cvF = function(){ const f = _cv.apply(this, arguments); if(!(labelOn() && src && canvasAllowed() && $('frame').value !== 'none' && !canvasMode && canvasW > .999 && canvasH > .999)) return f;
    const L = LBL.orient === 'L', la = L ? labelLock.hMm / labelLock.wMm : labelLock.wMm / labelLock.hMm, want = la / fk, {vw, vh} = viewDims(), a = vw / vh;
    return a > want ? {w: want / a, h: 1} : {w: 1, h: a / want}; };
  const _lf = labelFit; labelFit = function(o){ if(o && !o.labelFit && !window.__lpTest && labelOn() && $('frame').value !== 'none' && src){ try{ const R = cropRect(), ca = R.w / R.h, oa = o.w / o.h, nk = oa / ca;
      if(Math.abs(nk - fk) / fk > .02){ fk = nk; clearTimeout(labelFit.t); labelFit.t = setTimeout(() => { try{ clampCrop(); draw(); }catch(_){} }, 30); } }catch(_){} }
    return _lf.apply(this, arguments); }; }

/* ---- the view draws the guide on top of the dots ---- */
{ const _r = renderBitmapToView; renderBitmapToView = function(imgObj, tagNote, disp, ov){ const r = _r.apply(this, arguments);
    try{ const lf = last && last.labelFit && last.view && last.view.guide; if(lf && labelOn() && !ov){ const G = lf, vw = last.view.w, vh = last.view.h, cv = $('view'), sx = cv.width / vw, sy = cv.height / vh, x = cv.getContext('2d');
      const S = Object.assign({}, G, {I: {x: G.I.x * sx, y: G.I.y * sy, w: G.I.w * sx, h: G.I.h * sy}, zl: G.zl * (G.L ? sx : sy), rad: G.rad * sx}); drawLabelGuide(x, S, cv.width, cv.height); } }catch(e){}
    return r; }; }

/* ---- Paper & labels UI: groups, a tile per paper with its shape, sizes in mm and dots ---- */
function paperTileSvg(p){ const W = 46, H = 40, k = Math.min(W / Math.max(p.w, 1), H / Math.max(p.h || p.w * 1.6, 1)) * .9, w = Math.max(6, p.w * k), h = Math.max(6, (p.h || p.w * 1.6) * k), x = (W - w) / 2, y = (H - h) / 2;
  let sh = '';
  if(!p.h) sh = `<rect x="${x}" y="2" width="${w}" height="${H - 4}" rx="1" fill="#fff" stroke="#111" stroke-width="1.5"/><path d="M${x} ${H - 8}h${w}" stroke="#111" stroke-dasharray="2 2"/>`;
  else if(SHAPED(p.s)){ let d = ''; for(let i = 0; i <= 60; i++){ const a = i / 60 * 2 * Math.PI; let lo = 0, hi = .75; for(let q = 0; q < 14; q++){ const m = (lo + hi) / 2; shapeIn(p.s, .5 + Math.cos(a) * m, .5 + Math.sin(a) * m) ? lo = m : hi = m; } d += (i ? 'L' : 'M') + (x + (.5 + Math.cos(a) * lo) * w).toFixed(1) + ' ' + (y + (.5 + Math.sin(a) * lo) * h).toFixed(1); }
    sh = `<path d="${d}Z" fill="#fff" stroke="#111" stroke-width="1.5"/>`; }
  else if(p.s === 'flag' || p.s === 'barbell'){ const z = (h - (p.spine || 0) * k) / 2; sh = `<rect x="${x}" y="${y}" width="${w}" height="${z}" fill="#fff" stroke="#111" stroke-width="1.5"/><rect x="${x + w * .3}" y="${y + z}" width="${w * .4}" height="${h - 2 * z}" fill="#cbd5e1" stroke="#111"/><rect x="${x}" y="${y + h - z}" width="${w}" height="${z}" fill="#fff" stroke="#111" stroke-width="1.5"/>`; }
  else sh = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${p.r ? 3 : 1}" fill="${p.sen === 'mark' ? '#e0f2fe' : '#fff'}" stroke="#111" stroke-width="1.5"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${sh}</svg>`; }
{ const body = $('tabPaperBody'), old = $('lpPaper');
  /* new select (old listeners dropped): grouped options from the catalogue + Custom */
  const sel = old.cloneNode(false); sel.innerHTML = ''; old.replaceWith(sel);
  Object.entries(PAPER_GROUPS).forEach(([g, t]) => { const og = document.createElement('optgroup'); og.label = t; PAPER_CAT.filter(p => p.g === g).forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.n; og.appendChild(o); }); sel.appendChild(og); });
  { const o = document.createElement('option'); o.value = 'custom'; o.textContent = 'Custom…'; sel.appendChild(o); }
  const box = document.createElement('div'); box.className = 'pp-cat';
  box.innerHTML = '<div class="pp-groups" id="ppGroups"></div><div class="pp-tiles" id="ppTiles"></div><p class="bhint pp-now" id="ppNow"></p>';
  body.querySelector('.grid2').before(box);
  const cust = $('lpCustom'); if(cust && !$('lpShape')){ const l = document.createElement('label'); l.className = 'sl'; l.innerHTML = 'Shape<select id="lpShape"><option value="rect">Rectangle</option><option value="round">Circle / oval</option><option value="flower">Flower</option><option value="heart">Heart</option><option value="cloud">Cloud</option><option value="star">Star</option><option value="flag">Cable flag</option><option value="barbell">Jewelry tag</option></select>'; cust.appendChild(l); }
  let grp = 'rect';
  const tiles = () => { const g = $('ppGroups'), t = $('ppTiles'), cur = paperCurrent(), curId = labelLock ? (cur && cur.id) : ('roll' + (LBL.rollW || 58));
    g.innerHTML = ''; Object.entries(PAPER_GROUPS).forEach(([k, n]) => { const b = pillBtn(n.split(' ')[0] + ' ' + n.split(' ').slice(1).join(' ').replace(/\s*\(.*\)/, '')); b.classList.toggle('active', k === grp); b.addEventListener('click', () => { grp = k; tiles(); }); g.appendChild(b); });
    t.innerHTML = ''; PAPER_CAT.filter(p => p.g === grp).forEach(p => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pp-tile' + (p.id === curId ? ' on' : ''); b.title = p.n + ' · ' + p.fits;
      b.innerHTML = paperTileSvg(p) + '<b></b><small></small>'; b.querySelector('b').textContent = p.h ? (p.s === 'round' && p.w === p.h ? '⌀' + p.w : p.w + '×' + p.h) : p.w + ' mm'; b.querySelector('small').textContent = p.sen === 'mark' ? 'clear' : p.s === 'round' ? (p.w === p.h ? '' : 'oval') : p.s !== 'rect' ? p.s : p.h ? '' : 'roll';
      b.addEventListener('click', () => { if(!p.h) LBL.rollW = p.w; paperApply(p); tiles(); }); t.appendChild(b); });
    const c = cur; $('ppNow').textContent = labelLock ? '✓ ' + (c ? c.n : labelLock.wMm + ' × ' + labelLock.hMm + ' mm') + ' · ' + Math.round(Math.min(384, labelLock.wMm * 8)) + ' × ' + Math.round(labelLock.hMm * 8) + ' dots' + (c ? ' · fits ' + c.fits : '') + (c && c.wide ? ' · ⚠ only 48 mm print on a 2-inch head' : '') : '✓ Roll' + (LBL.rollW ? ' ' + LBL.rollW + ' mm' : '') + ': prints as long as the picture.'; };
  window.paperTiles = tiles;
  sel.addEventListener('change', () => { const v = sel.value; $('lpCustom').hidden = v !== 'custom'; if(v === 'custom'){ const w = +$('lpW').value || 40, h = +$('lpH').value || 30; LBL.shape = ($('lpShape') || {}).value || 'rect'; LBL.spine = LBL.shape === 'flag' ? Math.round(h * .32) : LBL.shape === 'barbell' ? 6 : 0; lblSave(); $('labelMedia').value = $('lpMedia').value === 'mark' ? 'mark' : 'gap'; lpSetSize(w, h); $('labelMedia').dispatchEvent(new Event('change')); try{ saveLabelPrefs(); }catch(_){} lpLoad(); if(src) draw(); return; }
    const p = paperById(v); if(p){ grp = p.g; paperApply(p); } tiles(); });
  if($('lpShape')) $('lpShape').addEventListener('change', () => { if(sel.value === 'custom') sel.dispatchEvent(new Event('change')); });
  const _ll = lpLoad; lpLoad = function(){ const r = (() => { try{ return _ll.apply(this, arguments); }catch(_){ } })(); try{ const c = paperCurrent(); sel.value = labelLock ? (c ? c.id : 'custom') : ('roll' + (LBL.rollW || 58)); if(!sel.value) sel.value = 'roll58'; $('lpCustom').hidden = sel.value !== 'custom'; if(c) grp = c.g; else if(!labelLock) grp = 'roll'; tiles(); }catch(_){} return r; };
  /* zoom / fit buttons on the paper card */
  const zr = document.createElement('div'); zr.className = 'row pp-zoom'; zr.id = 'ppZoom';
  zr.innerHTML = '<button type="button" class="pill" data-z="whole">🖼 Whole picture</button><button type="button" class="pill" data-z="fill">⬛ Fill the label</button><button type="button" class="pill" data-z="out">－ Zoom out</button><button type="button" class="pill" data-z="in">＋ Zoom in</button><button type="button" class="pill" data-z="c">◎ Centre</button>';
  $('lpLabelOnly').prepend(zr);
  zr.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if(!b || !labelLock) return; const k = b.dataset.z, o = last && last.labelFit ? null : null; void o;
    if(k === 'whole') LBL.zoom = 1; else if(k === 'fill'){ try{ const a = lastArgs && lastArgs[0], L = LBL.orient === 'L', lw = L ? labelLock.hMm : labelLock.wMm, lh = L ? labelLock.wMm : labelLock.hMm; if(a && a.w){ const sc = Math.min(lw / a.w, lh / a.h), sv = Math.max(lw / a.w, lh / a.h); LBL.zoom = sv / sc; } }catch(_){} }
    else if(k === 'out') LBL.zoom = Math.max(.25, (+LBL.zoom || 1) / 1.25); else if(k === 'in') LBL.zoom = Math.min(8, (+LBL.zoom || 1) * 1.25); else { LBL.panX = .5; LBL.panY = .5; }
    lblSave(); applyZoom(); if(lastArgs) renderBitmapToView(...lastArgs); });
  /* Paper OFF = back to the roll, no question (owner 2026-12-15) */
  const _mo = modOff; modOff = function(id){ if(id === 'tabPaperCard' && labelLock){ const _c = window.confirm; window.confirm = () => true; try{ return _mo.apply(this, arguments); } finally { window.confirm = _c; LBL.shape = 'rect'; LBL.zoom = 1; lblSave(); try{ tiles(); }catch(_){} } } return _mo.apply(this, arguments); };
  setTimeout(() => { try{ lpLoad(); }catch(_){} }, 400); }

