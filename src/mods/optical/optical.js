'use strict';
/* ---------- Zine Maker Studio Logic ---------- */
let activeZineSubTab = 'p3Sticker';
$('p3Tabs').addEventListener('click', e => {
  const btn = e.target.closest('button[data-tab]');
  if(!btn) return;
  zineShowTab(btn.dataset.tab, btn.dataset.mode);
});
$('stkSets').addEventListener('click', e => { const b = e.target.closest('[data-set]'); if(!b) return; stkSet = b.dataset.set; stkMix = false; $('stkLibRow').hidden = stkSet !== 'library'; if(stkSet === 'library'){ zineShowTab('p3Sticker', 'icons'); tbFilter(); return; } if(!stkSetKeys().includes(stkIcon)) stkIcon = stkSetKeys()[0]; zineShowTab('p3Sticker', 'icons'); });
/* Optical lives in its own card now: editing it makes it the active generator; editing the Sticker card switches back */
function stickerTab(){ const b = $('p3Tabs').querySelector('button.active'); return b && b.dataset.tab !== 'p3Fav' ? b.dataset.tab : 'p3Sticker'; }
$('p3Optic').addEventListener('input', () => { activeZineSubTab = 'p3Optic'; }, true);
$('opticFade').addEventListener('input', () => { $('opticFadeV').textContent = $('opticFade').value + '%'; });
$('btnOpticDice').addEventListener('click', () => { activeZineSubTab = 'p3Optic'; opticDice(); updateZineLivePreview(); });
$('btnOpticWhole').addEventListener('click', () => { if(!opticLenCm()){ log('Optical: set a length in cm first (0 = one square, already all on the stage).', 'warn'); return; }
  let c; try{ c = opticFullCanvas(); }catch(e){ log('Whole strip: ' + errStr(e), 'err'); return; }
  const ov = document.createElement('div'); ov.className = 'optic-whole'; ov.innerHTML = '<div class="row"><b>Whole strip · ' + Math.min(opticLenCm(), 300) + ' cm, exactly as printed and exported</b><button type="button" class="pill">✕ Close</button></div>';
  const im = new Image(); im.src = c.toDataURL('image/png'); ov.appendChild(im); ov.querySelector('button').addEventListener('click', () => ov.remove()); document.body.appendChild(ov); });
$('tabZineBody').addEventListener('input', () => { if(activeZineSubTab === 'p3Optic') activeZineSubTab = stickerTab(); }, true);


function wrapCanvasText(ctx, text, maxW){
  const lines = [];
  for(const para of text.split(/\r?\n/)){
    const words = para.split(/\s+/).filter(Boolean);
    if(!words.length){ lines.push(''); continue; }
    let cur = words[0];
    for(let i = 1; i < words.length; i++){
      const test = cur + ' ' + words[i];
      if(ctx.measureText(test).width <= maxW) cur = test;
      else { lines.push(cur); cur = words[i]; }
    }
    lines.push(cur);
  }
  return lines;
}

/* V1.7.3: the old Note slip (buildZineSlipCanvas) was replaced by buildLabelCanvas */

function drawQrFinder(ctx, ox, oy, cell){
  for(let r = 0; r < 7; r++){
    for(let c = 0; c < 7; c++){
      const edge = r === 0 || r === 6 || c === 0 || c === 6;
      const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      if(edge || core) ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
    }
  }
}

function buildCipherSlipCanvas(){
  const raw = $('cipherInput').value.trim() || 'https://zinester.lab/58mm';
  const style = $('cipherStyle').value;
  const c = document.createElement('canvas'); c.width = W;
  const ctx = c.getContext('2d');

  if(style === 'rot13'){
    const rotText = raw.replace(/[a-zA-Z]/g, ch => {
      const base = ch <= 'Z' ? 65 : 97;
      return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
    });
    ctx.font = 'bold 16px monospace';
    const lines = wrapCanvasText(ctx, rotText, W - 40);
    const h = Math.max(150, 74 + lines.length * 24);
    c.height = h;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, h);
    ctx.fillStyle = '#000'; ctx.strokeRect(10, 10, W - 20, h - 20);
    ctx.font = 'bold 12px monospace'; ctx.fillText('CIPHER // ROT13', 20, 32);
    ctx.font = 'bold 16px monospace';
    lines.forEach((l, idx) => ctx.fillText(l, 20, 62 + idx * 24));
    return c;
  }

  if(style === 'barcode' && typeof FBAR !== 'undefined'){   /* Dec 9: a real Code 128 (was decorative) */
    c.height = 190; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, 190); try{ FBAR.draw(ctx, 'c128', raw.slice(0, 40), 12, 20, W - 24, 150, true); }catch(_){} return c;
  }
  if(style === 'qr' && typeof FQR !== 'undefined'){   /* Dec 9: a real QR code (was decorative) */
    c.height = W + 30; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, c.height); try{ fqrDraw(ctx, raw, 22, 10, W - 44); }catch(_){}
    ctx.fillStyle = '#000'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center'; ctx.fillText(raw.slice(0, 40), W / 2, W + 14); return c;
  }
  if(style === 'barcode'){
    const h = 190; c.height = h;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, h);
    ctx.fillStyle = '#000';
    let bx = 24;
    for(let i = 0; i < raw.length && bx < W - 36; i++){
      const code = raw.charCodeAt(i);
      for(let b = 0; b < 7 && bx < W - 28; b++){
        const bit = (code >> b) & 1;
        const wBar = bit ? 3 : 1;
        if((b + i) % 2 === 0) ctx.fillRect(bx, 22, wBar, 118);
        bx += wBar + 2;
      }
    }
    ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
    ctx.fillText(raw.slice(0, 34), W/2, 166);
    return c;
  }

  const grid = 25, cell = 11;
  const padX = Math.floor((W - grid * cell) / 2);
  const padY = 22;
  const h = padY + grid * cell + 52;
  c.height = h;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, h);
  ctx.fillStyle = '#000';

  const isFinderArea = (r, col) =>
    (r < 8 && col < 8) || (r < 8 && col >= grid - 8) || (r >= grid - 8 && col < 8);

  let state = 0x811c9dc5;
  for(let i = 0; i < raw.length; i++){
    state ^= raw.charCodeAt(i);
    state = Math.imul(state, 0x01000193) >>> 0;
  }

  for(let r = 0; r < grid; r++){
    for(let col = 0; col < grid; col++){
      if(isFinderArea(r, col)) continue;
      if(r === 6 || col === 6){
        if((r + col) % 2 === 0) ctx.fillRect(padX + col * cell, padY + r * cell, cell, cell);
        continue;
      }
      const byteCh = raw.charCodeAt((r * grid + col) % raw.length);
      state = (Math.imul(state ^ byteCh, 1664525) + 1013904223) >>> 0;
      if(((state >>> 3) ^ (r * 7 + col * 13)) & 1){
        ctx.fillRect(padX + col * cell, padY + r * cell, cell, cell);
      }
    }
  }

  drawQrFinder(ctx, padX, padY, cell);
  drawQrFinder(ctx, padX + (grid - 7) * cell, padY, cell);
  drawQrFinder(ctx, padX, padY + (grid - 7) * cell, cell);

  ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
  ctx.fillText(raw.slice(0, 36), W/2, h - 18);
  return c;
}

function opticParams(){
  const P = {
    pat: $('opticPattern').value,
    f1: +$('opticFreq').value || 18,
    f2: +$('opticFreq2').value || 19,
    ox: +$('opticOffX').value || 0,
    oy: +$('opticOffY').value || 0,
    twistDeg: +$('opticTwist').value || 0,
    warp: +$('opticWarp').value || 1.0,
    pinch: +$('opticPinch').value || 0.0,
    folds: +$('opticFolds').value || 1,
    phase: +$('opticPhase').value || 0.0,
    poster: +$('opticPoster').value || 0,
    txt: $('opticOverlayText').value.trim(),
    txtMode: $('opticTextMode').value,
    txtStyle: $('opticTextStyle').value,
    txtBlend: $('opticTextBlend').value,
    txtX: +$('opticTextX').value || 0,
    txtY: +$('opticTextY').value || 0,
    txtZoom: (+$('opticTextZoom').value || 100) / 100,
    evolve: $('opticFit').value === 'evolve' || $('opticFit').value === 'seamless', seamless: $('opticFit').value === 'seamless'
  };
  $('opv1').textContent = P.f1;
  $('opv2').textContent = P.f2;
  $('opv3').textContent = P.ox;
  $('opv4').textContent = P.oy;
  $('opv5').textContent = P.twistDeg + '°';
  $('opv6').textContent = P.warp.toFixed(1);
  $('opv7').textContent = P.pinch.toFixed(1);
  $('opv8').textContent = String(P.folds);
  $('opv9').textContent = P.phase.toFixed(1);
  $('opv10').textContent = String(P.poster);
  $('otxv').textContent = String(P.txtX);
  $('otyv').textContent = String(P.txtY);
  $('otzv').textContent = Math.round(P.txtZoom * 100) + '%';

  const twist = P.twistDeg * Math.PI / 180;
  P.cosT = Math.cos(twist); P.sinT = Math.sin(twist);
  P.foldSector = (Math.PI * 2) / Math.max(1, P.folds);
  return P;
}

function opticLenCm(){
  const v = parseFloat(String($('opticLenCm').value).replace(',', '.'));
  return (isFinite(v) && v > 0) ? Math.min(v, 500) : 0;
}

/* Draws the optical pattern (without repeating text per tile) */
function opticPatternCanvas(P, totalH, yMap, gOf){
  let {pat, f1, f2, ox, oy, warp, pinch, folds, phase, poster, cosT, sinT, foldSector} = P;
  const B = P;   /* V1.8.0 "evolve": every parameter drifts along the strip with unrelated periods, so it never repeats */
  const c = document.createElement('canvas'); c.width = W; c.height = totalH;
  hdPixels(c, [], (px, _, w1, h1, q) => {   /* q = 1 in SD; in HD every dot is worked out again, q times finer */
  const cx = W / 2, cy = 192;
  const maxR = Math.hypot(cx, cy);

  for(let y1 = 0; y1 < h1; y1++){
    const yy = y1 / q, y = yMap(yy);
    if(B.seamless){ const g = gOf ? gOf(yy) : yy, i = Math.floor(g / 384), t = (g - i * 384) / 384, sm = t * t * (3 - 2 * t), R = (k, n) => { const v = Math.sin((i + n) * 127.1 + k * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }, L = k => R(k, 0) + (R(k, 1) - R(k, 0)) * sm;
      f1 = B.f1 * (1 + 0.4 * L(1)); f2 = B.f2 * (1 + 0.4 * L(2)); warp = B.warp * (1 + 0.35 * L(3)); phase = B.phase + 3 * L(4); ox = B.ox + 60 * L(5); oy = B.oy + 60 * L(6);
      const tw = (B.twistDeg + 60 * L(7)) * Math.PI / 180; cosT = Math.cos(tw); sinT = Math.sin(tw); }
    else if(B.evolve){ const g = gOf ? gOf(yy) : yy;
      f1 = B.f1 * (1 + 0.35 * Math.sin(g / 1310)); f2 = B.f2 * (1 + 0.3 * Math.sin(g / 1730 + 1));
      warp = B.warp * (1 + 0.3 * Math.sin(g / 2110 + 2)); phase = B.phase + g * 0.0035;
      ox = B.ox + 40 * Math.sin(g / 1090); oy = B.oy + 40 * Math.cos(g / 1490);
      const tw = (B.twistDeg + 25 * Math.sin(g / 2570)) * Math.PI / 180; cosT = Math.cos(tw); sinT = Math.sin(tw); }
    for(let x1 = 0; x1 < w1; x1++){
      const x = x1 / q, dx0 = x - cx, dy0 = y - cy;
      let dx = dx0 * cosT - dy0 * sinT;
      let dy = dx0 * sinT + dy0 * cosT;
      let r = Math.hypot(dx, dy);
      let a = Math.atan2(dy, dx);

      if(Math.abs(pinch) > 0.01){
        const normR = Math.min(1.5, r / maxR);
        const factor = Math.max(0.2, 1 + pinch * (1 - normR));
        r *= factor; dx *= factor; dy *= factor;
      }
      if(folds > 1){
        let kAngle = ((a % foldSector) + foldSector) % foldSector;
        const half = foldSector * 0.5;
        if(kAngle > half) kAngle = foldSector - kAngle;
        a = kAngle;
        dx = Math.cos(a) * r; dy = Math.sin(a) * r;
      }

      let v = 0;
      if(pat === 'moire'){
        const r2 = Math.hypot(dx - ox, dy - oy);
        v = Math.sin(r * (f1 * 0.045) + phase + Math.sin(a * warp) * 1.5) * Math.sin(r2 * (f2 * 0.045) - phase * 0.5);
      } else if(pat === 'spiral'){
        const r2 = Math.hypot(dx - ox * 0.5, dy - oy * 0.5);
        const a2 = Math.atan2(dy - oy * 0.5, dx - ox * 0.5);
        v = Math.sin(a * Math.max(1, Math.round(f1 / 2)) + r * 0.14 * warp + phase)
          * Math.cos(a2 * Math.max(1, Math.round(f2 / 3)) - r2 * 0.08 - phase);
      } else if(pat === 'sunburst'){
        const r2 = Math.hypot(dx - ox, dy - oy);
        const a2 = Math.atan2(dy - oy, dx - ox);
        v = Math.sin(a * f1 + phase + Math.sin(r * 0.03) * warp * 2) * Math.cos(a2 * f2 + r2 * 0.02 - phase);
      } else if(pat === 'waves'){
        const w1 = Math.sin((dx + ox) * f1 * 0.016 + phase + Math.sin((dy + oy) * 0.045) * 3 * warp);
        const w2 = Math.cos((dy - oy) * f2 * 0.016 - phase + Math.cos((dx - ox) * 0.045) * 3 * warp);
        v = (w1 + w2) * 0.5;
      } else if(pat === 'voronoi'){
        const cellSz = Math.max(14, 140 / Math.max(4, f1));
        const gx = Math.abs(((dx + ox) % cellSz + cellSz) % cellSz - cellSz * 0.5);
        const gy = Math.abs(((dy + oy) % cellSz + cellSz) % cellSz - cellSz * 0.5);
        v = Math.cos((Math.min(gx, gy) / (cellSz * 0.5)) * Math.PI * (1 + warp) + phase);
      } else {
        const scan = Math.sin(y * (0.25 + f2 * 0.02) + phase);
        v = scan * 0.45 + Math.sin((x + ox) * f1 * 0.03 + scan * 4 * warp) * 0.55;
      }

      let normLum = (Math.max(-1, Math.min(1, v * (0.7 + warp * 0.45))) * 0.5 + 0.5) * 255;
      if(poster > 1){
        const step = 255 / poster;
        normLum = Math.round(normLum / step) * step;
      }
      const lum = Math.max(0, Math.min(255, Math.round(normLum)));
      const j = (y1 * w1 + x1) * 4;
      px[j] = px[j+1] = px[j+2] = lum; px[j+3] = 255;
    }
  } });
  return c;
}

/* Renders overlay text ONCE on the overall canvas using style, blend mode, X/Y offset, and zoom */
function applyOverallTextOverlay(baseCv, P){
  if(!P.txt) return baseCv;
  const w = baseCv.width, h = baseCv.height;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const ctx = out.getContext('2d');
  ctx.drawImage(baseCv, 0, 0);

  const tx = w / 2 + P.txtX;
  const ty = h / 2 + P.txtY;
  const fontPx = Math.max(10, Math.round(24 * P.txtZoom));

  const tLayer = document.createElement('canvas'); tLayer.width = w; tLayer.height = h;
  const tctx = tLayer.getContext('2d');
  tctx.textAlign = 'center';
  tctx.textBaseline = 'middle';

  if(P.txtStyle === 'serif') tctx.font = `bold ${fontPx}px Georgia, "Times New Roman", serif`;
  else tctx.font = `bold ${fontPx}px monospace`;

  if(P.txtStyle === 'boxed'){
    const metrics = tctx.measureText(P.txt);
    const bw = metrics.width + 20 * P.txtZoom;
    const bh = fontPx + 12 * P.txtZoom;
    tctx.fillStyle = '#000';
    tctx.fillRect(tx - bw / 2, ty - bh / 2, bw, bh);
    tctx.fillStyle = '#fff';
    tctx.fillText(P.txt, tx, ty);
  } else if(P.txtStyle === 'stamp'){
    tctx.lineWidth = Math.max(2, 2.5 * P.txtZoom);
    tctx.strokeStyle = '#000';
    tctx.strokeText(P.txt, tx, ty);
  } else {
    tctx.fillStyle = '#000';
    tctx.fillText(P.txt, tx, ty);
  }

  if(P.txtMode === 'warp'){
    const warped = document.createElement('canvas'); warped.width = w; warped.height = h;
    hdPixels(warped, [tLayer], (o, [srcD], w1, h1, q) => {
      for(let y = 0; y < h1; y++) for(let x = 0; x < w1; x++){
        const dx = Math.round(Math.sin(y / q * (0.04 + P.f1 * 0.002) + P.phase) * 8 * P.warp * q), dy = Math.round(Math.cos(x / q * (0.04 + P.f2 * 0.002) - P.phase) * 6 * P.warp * q), sx = x - dx, sy = y - dy;
        if(sx >= 0 && sx < w1 && sy >= 0 && sy < h1){ const si = (sy * w1 + sx) * 4, di = (y * w1 + x) * 4; o[di] = srcD[si]; o[di+1] = srcD[si+1]; o[di+2] = srcD[si+2]; o[di+3] = srcD[si+3]; }
      } });
    tctx.clearRect(0, 0, w, h);
    tctx.drawImage(warped, 0, 0);
  }

  ctx.save();
  ctx.globalCompositeOperation = P.txtBlend || 'source-over';
  ctx.drawImage(tLayer, 0, 0);
  ctx.restore();
  return out;
}

function opticMapping(fit, H){
  if(fit === 'tile'){
    return {yMap: g => ((g % 384) + 384) % 384};
  }
  if(fit === 'flipY'){
    return {
      yMap: g => {
        const idx = Math.floor(g / 384);
        const local = ((g % 384) + 384) % 384;
        return (idx % 2 === 1) ? (383 - local) : local;
      }
    };
  }
  if(fit === 'brick'){
    return {
      yMap: g => {
        const idx = Math.floor(g / 384);
        const local = ((g % 384) + 384) % 384;
        return (local + idx * 64) % 384;
      }
    };
  }
  if(fit === 'wave'){
    return {
      yMap: g => {
        const local = ((g % 384) + 384) % 384;
        return ((Math.round(local + Math.sin(g * 0.03) * 28) % 384) + 384) % 384;
      }
    };
  }
  /* Default (and "evolve", whose parameters drift instead): mirror tiles */
  return {
    yMap: g => {
      const t = ((g % 768) + 768) % 768;
      return t < 384 ? t : 767 - t;
    }
  };
}

function buildOpticArtCanvas(){
  const P = opticParams();
  const cm = opticLenCm();
  const fit = $('opticFit').value;
  if(!cm){
    $('opticLenInfo').textContent = '0 = single square (4.8 cm). Enter e.g. 300 for a continuous 3 m strip.';
    const pat = opticPatternCanvas(P, 384, g => g);
    return applyOverallTextOverlay(pat, P);
  }
  const H = Math.round(cm * 80), prevH = Math.min(H, 4800);   /* V1.8.1: preview = the same pixels as the print and the export (owner: the squeezed preview looked compressed); first 60 cm */
  $('opticLenInfo').textContent = `${cm} cm = ${H} rows · Mode: ${fit}` + (prevH < H ? ` · stage shows the first 60 cm exactly as printed · 🔍 shows the whole strip` : '');
  return opticFullCanvas(prevH, true);
}

/* one renderer for preview, export and print: the same rows, the same dither (V1.8.1) */
/* 🎲: random pattern and settings inside each slider's range */
function opticDice(quiet){
  const R = (a, b) => a + Math.random() * (b - a), set = (id, v) => { const e = $(id); if(e){ e.value = v; } };
  const pats = [...$('opticPattern').options].map(o => o.value); $('opticPattern').value = pats[Math.floor(Math.random() * pats.length)];
  set('opticFreq', Math.round(R(8, 40))); set('opticFreq2', Math.round(R(8, 40))); set('opticOffX', Math.round(R(-90, 90))); set('opticOffY', Math.round(R(-90, 90)));
  set('opticTwist', Math.round(R(-120, 120))); set('opticWarp', R(0.7, 2.2).toFixed(1)); set('opticPinch', R(-1.5, 1.5).toFixed(1)); set('opticFolds', Math.random() < .45 ? 1 : Math.round(R(2, 10)));
  set('opticPhase', R(0, 6.2).toFixed(1)); set('opticPoster', Math.random() < .6 ? 0 : Math.round(R(2, 8)));
  if(!quiet) log('🎲 New Optical pattern: ' + $('opticPattern').selectedOptions[0].textContent, 'ok');
}
function opticFadeRows(){ const v = +(($('opticFade') || {}).value || 0); return Math.round(v / 100 * 192); }
function opticRowsCanvas(P, y0, rows, fit, H){
  const {yMap} = opticMapping(fit, H), F = opticFadeRows(), tiled = fit !== 'evolve';
  const A = applyOverallTextOverlay(opticPatternCanvas(P, rows, r => yMap(y0 + r), r => y0 + r), P);
  if(!F || !tiled) return A;
  /* fade: the last F rows of each tile cross-fade into the next tile's start, continued backwards (seamless) */
  const yNext = g => { const i = Math.floor(g / 384), d = (i + 1) * 384 - g, s0 = yMap((i + 1) * 384), dir = Math.sign(yMap((i + 1) * 384 + 1) - s0) || 1; return s0 - d * dir; };
  const B = applyOverallTextOverlay(opticPatternCanvas(P, rows, r => yNext(y0 + r), r => y0 + r), P);
  hdPixels(A, [A, B], (o, [da, db], w1, h1, q) => { o.set(da);
    for(let r = 0; r < h1; r++){ const g = y0 + r / q, loc = ((g % 384) + 384) % 384, t = loc >= 384 - F ? (loc - (384 - F)) / F : 0; if(!t) continue;
      const w = t * t * (3 - 2 * t); for(let x = 0, j = r * w1 * 4; x < w1; x++, j += 4) for(let c = 0; c < 3; c++) o[j + c] = da[j + c] * (1 - w) + db[j + c] * w; } });
  return A;
}
function opticFullCanvas(maxRows, quiet){
  const full = Math.round(Math.min(opticLenCm(), 300) * 80), H = maxRows ? Math.min(maxRows, full) : full, P = opticParams(), fit = $('opticFit').value;
  const out = document.createElement('canvas'); out.width = W; out.height = H; const ox = out.getContext('2d');
  for(let y0 = 0; y0 < H; y0 += 192){ const rows = Math.min(192, H - y0), cv = opticRowsCanvas(P, y0, rows, fit, full), band = document.createElement('canvas'); band.width = W; band.height = rows;
    hdPixels(band, [cv], (o, [d], w1, h1, q) => { const lum = new Float32Array(w1 * h1); for(let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = 0.299*d[j] + 0.587*d[j+1] + 0.114*d[j+2];
      const mono = lumToMono(lum, w1, h1, Math.round(y0 * q)); for(let i = 0, j = 0; i < mono.length; i++, j += 4){ o[j] = o[j+1] = o[j+2] = mono[i] ? 0 : 255; o[j+3] = 255; } }); ox.drawImage(band, 0, y0); }
  if(!quiet && opticLenCm() > 300) log('Optical export capped at 300 cm (memory).', 'err');
  return out;
}
/* HD: drawn again, bigger (src/core/hd-canvas.js) */
buildOpticArtCanvas = hdFn(buildOpticArtCanvas); buildCipherSlipCanvas = hdFn(buildCipherSlipCanvas);
