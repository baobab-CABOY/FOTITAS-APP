'use strict';
/* ---------- Stereoscopic 3D Engine ---------- */
function setStereoSide(side, el, w, h, opt){
  opt = opt || {};
  const norm = normStereo(el, w, h, !!opt.keepAspect);
  if(side === 'L'){
    stereoL = norm;
    $('slotL').classList.add('loaded');
    drawThumb('cvStereoL', norm);
    log('Stereo Left eye set');
  } else {
    stereoR = norm;
    $('slotR').classList.add('loaded');
    drawThumb('cvStereoR', norm);
    log('Stereo Right eye set');
  }
  syncDualSlotLiveVideos();
  if(opt.noBuild) return;
  if(stereoL && stereoR) autoAlignAndComposeStereo(true);
}

function clearStereoSlot(side){
  if(side === 'L' || side === 'ALL'){
    stereoL = null;
    $('slotL').classList.remove('loaded');
    drawThumb('cvStereoL', null);
  }
  if(side === 'R' || side === 'ALL'){
    stereoR = null;
    $('slotR').classList.remove('loaded');
    drawThumb('cvStereoR', null);
  }
  $('stereoMetrics').textContent = 'Ready · L + R';
  if(!stereoL || !stereoR){
    clearInterval(wiggleTimer); wiggleTimer = null;
    $('ghostOverlay').hidden = true;
  }
  syncDualSlotLiveVideos();
  if(stereoTabOpen) startDualSlotLive();
}

async function captureStereoSlot(side){
  const slotVid = side === 'L' ? $('vidStereoL') : $('vidStereoR');
  if(dualSlotStream && slotVid && slotVid.videoWidth > 0){
    const snap = grabFromSlotVideo(slotVid);
    if(snap){
      setStereoSide(side, snap, snap.width, snap.height);
      if(side === 'L' && !stereoR) $('stereoMetrics').textContent = 'Shift ~65mm Right → Snap R';
      return;
    }
  }
  if(!stream){
    const ok = await startCam(false, true);
    if(!ok) return;
  }
  const snap = grabFrameCanvas(true);
  if(!snap) return;
  setStereoSide(side, snap, snap.width, snap.height);
  if(side === 'L' && !stereoR){
    const ghost = $('ghostOverlay');
    ghost.src = snap.toDataURL('image/jpeg', 0.7);
    ghost.hidden = false;
    $('stereoMetrics').textContent = 'Shift ~65mm Right → Snap R';
  } else {
    $('ghostOverlay').hidden = true;
    stopCam();
  }
}

async function runAutoStereo(){
  stopDualSlotLive();
  scrollToStage();
  if(!stream){
    const ok = await startCam(false, true);
    if(!ok) return;
  }
  $('ghostOverlay').hidden = true;

  for(let s = 3; s > 0; s--){
    setLiveCountdown(`L · ${s}`);
    await new Promise(r => setTimeout(r, 1000));
  }
  setLiveCountdown('L!');
  triggerFlash();
  const snapL = grabFrameCanvas(true);
  if(!snapL){ setLiveCountdown(null); stopCam(); return; }
  setStereoSide('L', snapL, snapL.width, snapL.height);

  const ghost = $('ghostOverlay');
  ghost.src = snapL.toDataURL('image/jpeg', 0.7);
  ghost.hidden = false;

  for(let s = 3; s > 0; s--){
    setLiveCountdown(`R · ${s}`);
    await new Promise(r => setTimeout(r, 1000));
  }
  setLiveCountdown('R!');
  triggerFlash();
  const snapR = grabFrameCanvas(true);
  ghost.hidden = true;
  setLiveCountdown(null);
  stopCam();
  if(snapR) setStereoSide('R', snapR, snapR.width, snapR.height);
}

function computeStereoAlignment(cvL, cvR){
  const aw = 160, ah = Math.round(160 * (cvL.height / cvL.width));
  const getGray = (cv, deg) => {
    const c = document.createElement('canvas'); c.width = aw; c.height = ah;
    const ctx = c.getContext('2d');
    ctx.translate(aw/2, ah/2);
    ctx.rotate(deg * Math.PI / 180);
    ctx.drawImage(cv, -aw/2, -ah/2, aw, ah);
    const d = ctx.getImageData(0, 0, aw, ah).data;
    const g = new Float32Array(aw * ah); let m = 0, q = 0;
    for(let i = 0; i < g.length; i++){ const v = 0.299*d[i*4] + 0.587*d[i*4+1] + 0.114*d[i*4+2]; g[i] = v; m += v; q += v * v; }
    /* V1.8.2: zero mean, unit contrast, so two eyes with different exposure still match */
    m /= g.length; const sd = Math.sqrt(Math.max(1, q / g.length - m * m)); for(let i = 0; i < g.length; i++) g[i] = (g[i] - m) / sd * 40;
    return g;
  };

  const gL = getGray(cvL, 0);
  let bestScore = Infinity, bestDx = 0, bestDy = 0, bestDeg = 0;

  const tryAt = (degs, dys, dxs) => { for(const deg of degs){
    const gR = getGray(cvR, deg);
    for(const dy of dys){
      for(const dx of dxs){
        let sad = 0, cnt = 0;
        for(let y = 20; y < ah - 20; y += 2){
          const ry = y + dy;
          if(ry < 4 || ry >= ah - 4) continue;
          for(let x = 26; x < aw - 26; x += 2){
            const rx = x + dx;
            if(rx < 4 || rx >= aw - 4) continue;
            sad += Math.abs(gL[y * aw + x] - gR[ry * aw + rx]);
            cnt++;
          }
        }
        const meanErr = cnt > 0 ? sad / cnt : Infinity;
        if(meanErr < bestScore){ bestScore = meanErr; bestDx = dx; bestDy = dy; bestDeg = deg; }
      }
    }
  } };
  const rng = (a, b, st) => { const r = []; for(let v = a; v <= b + 1e-9; v += st) r.push(Math.round(v * 100) / 100); return r; };
  tryAt(rng(-4, 4, 1), rng(-16, 16, 2), rng(-26, 26, 2));                                                        /* coarse */
  tryAt(rng(bestDeg - 0.5, bestDeg + 0.5, 0.25), rng(bestDy - 2, bestDy + 2, 1), rng(bestDx - 2, bestDx + 2, 1));  /* fine: 1 px, 0.25° */

  const scaleToFull = cvL.width / aw;
  return {
    dx: Math.round(bestDx * scaleToFull),
    dy: Math.round(bestDy * scaleToFull),
    rotDeg: bestDeg,
    dispPct: Math.round((Math.abs(bestDx) / aw) * 1000) / 10
  };
}

function autoAlignAndComposeStereo(recompute = true){
  const smod = nextSrcMod || 'stereo';
  if(!stereoL || !stereoR){
    log('Load or snap both Left and Right images first.','err');
    return;
  }
  clearInterval(wiggleTimer); wiggleTimer = null;
  if(recompute){
    lastAlign = computeStereoAlignment(stereoL, stereoR);
    $('stereoMetrics').textContent = `ΔY:${lastAlign.dy}px · Rot:${lastAlign.rotDeg}° · Dev:${lastAlign.dispPct}%`;
  }

  const winShift = +$('stereoWindow').value || 0;
  $('swv').textContent = winShift + 'px';
  /* V1.8.2 fine-tune on top of Auto-Align: up/down, tilt, left/right */
  const adY = +(($('stAdjY') || {}).value || 0), adR = +(($('stAdjR') || {}).value || 0) / 10, adX = +(($('stAdjX') || {}).value || 0);
  if($('stAdjYV')){ $('stAdjYV').textContent = adY + 'px'; $('stAdjRV').textContent = adR.toFixed(1) + '°'; $('stAdjXV').textContent = adX + 'px'; }
  const AL = {dx: lastAlign.dx + adX, dy: lastAlign.dy + adY, rotDeg: lastAlign.rotDeg + adR};

  if(stereoR.width !== stereoL.width || stereoR.height !== stereoL.height){
    /* eyes from different sources: bring R to L's size so pixels match */
    const c = document.createElement('canvas'); c.width = stereoL.width; c.height = stereoL.height;
    c.getContext('2d').drawImage(stereoR, 0, 0, c.width, c.height); stereoR = c;
  }
  const fw = stereoL.width, fh = stereoL.height, kS = fw / 480, ws = Math.round(winShift * kS);
  const cropX = Math.min(Math.round(72 * kS), Math.abs(AL.dx) + Math.abs(ws) + Math.round(12 * kS));
  const cropY = Math.min(Math.round(54 * kS), Math.abs(AL.dy) + Math.round(10 * kS));
  const z = Math.max(1, (+$('stZoom').value || 100) / 100), pxo = (+$('stPanX').value || 0) / 100, pyo = (+$('stPanY').value || 0) / 100;
  $('stZoomV').textContent = Math.round(z * 100) + '%'; $('stPanXV').textContent = $('stPanX').value; $('stPanYV').textContent = $('stPanY').value;
  let cw0 = fw - cropX * 2, ch0 = fh - cropY * 2, ox = 0, oy = 0;
  /* V1.7.3 Dec 8: each eye gets the chosen shape (default landscape), so the card stays a horizontal 3D card even from vertical photos */
  const asp = {land: 4 / 3, sq: 1, port: 3 / 4}[($('stEyeShape') || {}).value];
  if(asp){ if(cw0 / ch0 > asp){ const nw = Math.round(ch0 * asp); ox = Math.round((cw0 - nw) / 2); cw0 = nw; } else { const nh = Math.round(cw0 / asp); oy = Math.round((ch0 - nh) / 2); ch0 = nh; } }
  /* zoom window: same size and same place in both (already aligned) eyes */
  const cw = Math.max(16, Math.round(cw0 / z)), ch = Math.max(16, Math.round(ch0 / z));
  const zx = ox + Math.round((cw0 - cw) / 2 * (1 + pxo)), zy = oy + Math.round((ch0 - ch) / 2 * (1 + pyo));

  const rectL = document.createElement('canvas'); rectL.width = cw; rectL.height = ch;
  rectL.getContext('2d').drawImage(stereoL, cropX + zx, cropY + zy, cw, ch, 0, 0, cw, ch);

  const rectR = document.createElement('canvas'); rectR.width = cw; rectR.height = ch;
  const rctx = rectR.getContext('2d');
  rctx.save();
  rctx.translate(cw/2, ch/2);
  rctx.rotate(AL.rotDeg * Math.PI / 180);
  rctx.drawImage(stereoR, cropX + zx + AL.dx + ws, cropY + zy + AL.dy, cw, ch, -cw/2, -ch/2, cw, ch);
  rctx.restore();

  const mode = $('stereoMode').value;
  if(mode === 'anaglyph'){
    const out = document.createElement('canvas'); out.width = cw; out.height = ch;
    const octx = out.getContext('2d');
    const idL = rectL.getContext('2d').getImageData(0, 0, cw, ch).data;
    const idR = rectR.getContext('2d').getImageData(0, 0, cw, ch).data;
    const outId = octx.createImageData(cw, ch);
    for(let i = 0; i < idL.length; i += 4){
      outId.data[i] = idL[i]; outId.data[i+1] = idR[i+1]; outId.data[i+2] = idR[i+2]; outId.data[i+3] = 255;
    }
    octx.putImageData(outId, 0, 0);
    sidewaysBanner = false; 
    src = {el: out, w: cw, h: ch, mod: smod}; rot = 0; draw();
    return;
  }

  if(mode === 'wiggle'){
    let toggle = false;
    sidewaysBanner = false; 
    src = {el: rectL, w: cw, h: ch, mod: smod}; rot = 0; draw();
    wiggleTimer = setInterval(() => {
      toggle = !toggle;
      src = {el: toggle ? rectR : rectL, w: cw, h: ch, mod: smod};
      draw();
    }, 180);
    return;
  }

  const eyePrintH = 376;
  const eyePrintW = Math.min(504, Math.round(eyePrintH * (cw / ch)));
  const sepPx = Math.max(16, 520 - eyePrintW);
  const padSide = 8;
  const cardW = padSide * 2 + eyePrintW * 2 + sepPx;
  const cardH = W;

  const card = document.createElement('canvas'); card.width = cardW; card.height = cardH;
  const ctx = card.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cardW, cardH);
  ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, cardW - 4, cardH - 4);
  const topY = Math.round((cardH - eyePrintH) / 2);
  ctx.drawImage(rectL, padSide, topY, eyePrintW, eyePrintH);
  ctx.drawImage(rectR, padSide + eyePrintW + sepPx, topY, eyePrintW, eyePrintH);

  const rotCard = document.createElement('canvas'); rotCard.width = cardH; rotCard.height = cardW;
  const r2 = rotCard.getContext('2d');
  r2.translate(rotCard.width / 2, rotCard.height / 2);
  r2.rotate(Math.PI / 2);
  r2.drawImage(card, -cardW / 2, -cardH / 2);

  sidewaysBanner = false; 
  src = {el: rotCard, w: rotCard.width, h: rotCard.height, mod: smod, stereoCard: true};
  rot = 0; stopCam(); draw();
}

/* ---------- V1.6.0 import a 3D photo (i3DSteroid & co): side-by-side, cross-eyed, over/under or MPO ---------- */
function stereoTrim(c){
  /* trim plain borders (white / black frames, gaps) while a row or column is nearly one colour; max 15 % per side */
  const w = c.width, h = c.height, d = c.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, w, h).data;
  const lum = i => 0.299 * d[i] + 0.587 * d[i+1] + 0.114 * d[i+2];
  const flatRow = y => { let s = 0, q = 0, n = 0; for(let x = 0; x < w; x += 2){ const v = lum((y * w + x) * 4); s += v; q += v * v; n++; } return q / n - (s / n) * (s / n) < 30; };
  const flatCol = x => { let s = 0, q = 0, n = 0; for(let y = 0; y < h; y += 2){ const v = lum((y * w + x) * 4); s += v; q += v * v; n++; } return q / n - (s / n) * (s / n) < 30; };
  let t = 0, b = h - 1, l = 0, r = w - 1; const mh = h * 0.15, mw = w * 0.15;
  while(t < mh && flatRow(t)) t++; while(h - 1 - b < mh && flatRow(b)) b--;
  while(l < mw && flatCol(l)) l++; while(w - 1 - r < mw && flatCol(r)) r--;
  if(!t && !l && b === h - 1 && r === w - 1) return c;
  const o = document.createElement('canvas'); o.width = r - l + 1; o.height = b - t + 1;
  o.getContext('2d').drawImage(c, l, t, o.width, o.height, 0, 0, o.width, o.height); return o;
}
function stereoSplit(im, type){
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, ou = type === 'ou';
  const hw = ou ? w : Math.floor(w / 2), hh = ou ? Math.floor(h / 2) : h;
  const half = (x, y) => { const c = document.createElement('canvas'); c.width = hw; c.height = hh; c.getContext('2d').drawImage(im, x, y, hw, hh, 0, 0, hw, hh); return stereoTrim(c); };
  const a = half(0, 0), b = ou ? half(0, hh) : half(w - hw, 0);
  return type === 'cross' ? [b, a] : [a, b];
}
/* MPO = several JPEGs in one file: find each JPEG start (FFD8 FF) after the first image */
function mpoSplit(buf){
  const u = new Uint8Array(buf), starts = [0];
  for(let i = 4; i < u.length - 3; i++) if(u[i] === 0xFF && u[i+1] === 0xD8 && u[i+2] === 0xFF && (u[i+3] === 0xE1 || u[i+3] === 0xE0 || u[i+3] === 0xDB) && u[i-2] === 0xFF && u[i-1] === 0xD9) starts.push(i);
  if(starts.length < 2) return null;
  return [new Blob([u.slice(starts[0], starts[1])], {type: 'image/jpeg'}), new Blob([u.slice(starts[1], starts[2] || u.length)], {type: 'image/jpeg'})];
}
async function stereoBlobImg(b){ const url = URL.createObjectURL(b); const im = new Image(); im.src = url; try{ await im.decode(); } finally { URL.revokeObjectURL(url); } return im; }
async function importStereoFile(f){
  let type = $('stereoImportType').value, pair = null;
  try{
    if(type === 'auto' && f.size < 60e6){
      const parts = mpoSplit(await f.arrayBuffer());
      if(parts){ pair = [await stereoBlobImg(parts[0]), await stereoBlobImg(parts[1])]; log('3D import: MPO with 2 images', 'ok'); }
    }
    if(!pair){
      const im = await stereoBlobImg(f), w = im.naturalWidth, h = im.naturalHeight;
      if(type === 'auto') type = h > w * 1.25 ? 'ou' : 'sbs';
      if(type !== 'ou' && w < h * 0.9) log('3D import: this looks like one normal photo, not a side-by-side pair. Splitting it anyway.', 'err');
      pair = stereoSplit(im, type);
      log('3D import: '+(type === 'cross' ? 'cross-eyed (R | L)' : type === 'ou' ? 'over / under' : 'side by side (L | R)')+' '+w+'×'+h, 'ok');
    }
  }catch(e){ log('3D import failed: '+errStr(e), 'err'); return; }
  const g = c => [c, c.naturalWidth || c.width, c.naturalHeight || c.height];
  setStereoSide('L', ...g(pair[0]), {keepAspect: true, noBuild: true});
  setStereoSide('R', ...g(pair[1]), {keepAspect: true, noBuild: true});
  /* the app that made the pair already aligned it: keep that, Auto-Align can still re-do it */
  lastAlign = {dx: 0, dy: 0, rotDeg: 0, dispPct: 0};
  $('stereoMetrics').textContent = 'Imported pair';
  autoAlignAndComposeStereo(false); scrollToStage();
}
$('btnStereoImport').addEventListener('click', () => $('fStereoSBS').click());
$('fStereoSBS').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if(f) importStereoFile(f); });
['stZoom','stPanX','stPanY'].forEach(id => $(id).addEventListener('input', () => { if(stereoL && stereoR) autoAlignAndComposeStereo(false); else { $('stZoomV').textContent = $('stZoom').value + '%'; $('stPanXV').textContent = $('stPanX').value; $('stPanYV').textContent = $('stPanY').value; } }));
$('btnStereoDither').addEventListener('click', () => {
  $('mode').value = 'stucki'; syncSoftSliderVisibility(); refreshLookBadge(); schedule();
  log('Dither set to Stucki (best detail for 3D).', 'ok');
});

$('btnSnapL').addEventListener('click', () => captureStereoSlot('L'));
$('btnSnapR').addEventListener('click', () => captureStereoSlot('R'));
$('btnClearL').addEventListener('click', () => clearStereoSlot('L'));
$('btnClearR').addEventListener('click', () => clearStereoSlot('R'));
$('btnStereoClearAll').addEventListener('click', () => clearStereoSlot('ALL'));
$('btnLoadL').addEventListener('click', () => $('fStereoL').click());
$('btnLoadR').addEventListener('click', () => $('fStereoR').click());
$('fStereoL').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return;
  const im = new Image(); im.src = URL.createObjectURL(f); await im.decode();
  setStereoSide('L', im, im.naturalWidth, im.naturalHeight, {keepAspect: true});
});
$('fStereoR').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return;
  const im = new Image(); im.src = URL.createObjectURL(f); await im.decode();
  setStereoSide('R', im, im.naturalWidth, im.naturalHeight, {keepAspect: true});
});
$('btnStereoChaCha').addEventListener('click', runAutoStereo);
$('btnStereoAlign').addEventListener('click', () => { autoAlignAndComposeStereo(true); scrollToStage(); });
$('btnStereoSwap').addEventListener('click', () => {
  if(!stereoL || !stereoR) return;
  const tmp = stereoL; stereoL = stereoR; stereoR = tmp;
  drawThumb('cvStereoL', stereoL); drawThumb('cvStereoR', stereoR);
  autoAlignAndComposeStereo(true);
});
$('stereoMode').addEventListener('change', () => autoAlignAndComposeStereo(false));
$('stereoWindow').addEventListener('input', () => autoAlignAndComposeStereo(false));

