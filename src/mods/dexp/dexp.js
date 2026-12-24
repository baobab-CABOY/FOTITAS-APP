'use strict';
/* ---------- Double Exposure Engine (Silhouette default, Threshold 100, A & B X/Y/Zoom) ---------- */
function drawThumbContain(canvasId, imgCanvas){
  const cv = $(canvasId);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  if(!imgCanvas) return;
  const sc = Math.min(cv.width / imgCanvas.width, cv.height / imgCanvas.height);
  const dw = imgCanvas.width * sc, dh = imgCanvas.height * sc;
  ctx.drawImage(imgCanvas, (cv.width - dw)/2, (cv.height - dh)/2, dw, dh);
}

function rawCanvas(el, w, h){
  const sc = Math.min(1, 1600 / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
  c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
  return c;
}

function setDexpSide(slot, el, w, h){
  const norm = rawCanvas(el, w, h);
  if(!memAllow(norm.width * norm.height * 4, 'a double-exposure photo', [slot === 'A' ? dexpA : dexpB])) return;
  if(slot === 'A'){
    dexpA = norm;
    $('slotDexpA').classList.add('loaded');
    drawThumbContain('cvDexpA', norm);
  } else {
    dexpB = norm;
    $('slotDexpB').classList.add('loaded');
    drawThumbContain('cvDexpB', norm);
  }
  syncDualSlotLiveVideos();
  if(dexpA && dexpB) combineDoubleExposure(false);
}

function clearDexpSlot(slot){
  if(slot === 'A'){
    dexpA = null; $('slotDexpA').classList.remove('loaded'); drawThumbContain('cvDexpA', null);
  } else {
    dexpB = null; $('slotDexpB').classList.remove('loaded'); drawThumbContain('cvDexpB', null);
  }
  syncDualSlotLiveVideos();
  if(dexpTabOpen) startDualSlotLive();
}

async function captureDexpSlot(slot){
  const slotVid = slot === 'A' ? $('vidDexpA') : $('vidDexpB');
  if(!dualSlotStream && !stream){ dexpCamWanted = true; await startDualSlotLive(); if(dualSlotStream){ log('Camera on: frame it, then tap Snap ' + slot + ' again.', 'ok'); return; } }
  if(dualSlotStream && slotVid && slotVid.videoWidth > 0){
    const snap = grabFromSlotVideo(slotVid);
    if(snap){ setDexpSide(slot, snap, snap.width, snap.height); return; }
  }
  if(!stream){
    const ok = await startCam(false, false);
    if(!ok) return;
  }
  triggerFlash();
  const snap = grabFrameCanvas(false);
  if(snap){ setDexpSide(slot, snap, snap.width, snap.height); stopCam(); }
}

function combineDoubleExposure(andScroll){
  if(!dexpA || !dexpB){
    if(andScroll) log('Capture or load both Exposure A and Exposure B first.','err');
    return;
  }
  const mode = $('dexpMode').value;
  const mix = (+$('dexpMix').value || 65) / 100;
  const thresh = +$('dexpThresh').value || 100;

  const ax = +$('dexpAX').value || 0, ay = +$('dexpAY').value || 0, az = (+$('dexpAZ').value || 100) / 100;
  const bx = +$('dexpBX').value || 0, by = +$('dexpBY').value || 0, bz = (+$('dexpBZ').value || 100) / 100;

  $('dxmv').textContent = Math.round(mix * 100) + '%';
  $('dxtv').textContent = String(thresh);
  $('dxaxv').textContent = String(ax); $('dxayv').textContent = String(ay); $('dxazv').textContent = Math.round(az * 100) + '%';
  $('dxpxv').textContent = String(bx); $('dxpyv').textContent = String(by); $('dxpzv').textContent = Math.round(bz * 100) + '%';
  $('dexpBadge').textContent = mode === 'silhouette' ? `Silh @${thresh}` : mode === 'hilo' ? `Hi→Lo @${thresh}` : mode.toUpperCase();

  const cw = 480;
  const ch = Math.max(120, Math.min(1400, Math.round(cw * dexpA.height / dexpA.width)));

  const cA = document.createElement('canvas'); cA.width = cw; cA.height = ch;
  const actx = cA.getContext('2d');
  actx.fillStyle = '#fff'; actx.fillRect(0, 0, cw, ch);
  const as = Math.max(cw / dexpA.width, ch / dexpA.height) * az;
  const adw = dexpA.width * as, adh = dexpA.height * as;
  const adx = (cw - adw) / 2 + (ax / 100) * Math.max(40, (adw - cw) / 2 + cw * 0.25);
  const ady = (ch - adh) / 2 + (ay / 100) * Math.max(40, (adh - ch) / 2 + ch * 0.25);
  { const r = (+$('dexpAR').value || 0) * Math.PI / 180; $('dxarv').textContent = $('dexpAR').value + '°'; actx.save(); actx.translate(cw / 2, ch / 2); actx.rotate(r); actx.translate(-cw / 2, -ch / 2); actx.drawImage(dexpA, adx, ady, adw, adh); actx.restore(); }

  const cB = document.createElement('canvas'); cB.width = cw; cB.height = ch;
  const bctx = cB.getContext('2d');
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, cw, ch);
  const bs = Math.max(cw / dexpB.width, ch / dexpB.height) * bz;
  const bdw = dexpB.width * bs, bdh = dexpB.height * bs;
  const bdx = (cw - bdw) / 2 + (bx / 100) * Math.max(40, (bdw - cw) / 2 + cw * 0.25);
  const bdy = (ch - bdh) / 2 + (by / 100) * Math.max(40, (bdh - ch) / 2 + ch * 0.25);
  { const r = (+$('dexpBR').value || 0) * Math.PI / 180; $('dxbrv').textContent = $('dexpBR').value + '°'; bctx.save(); bctx.translate(cw / 2, ch / 2); bctx.rotate(r); bctx.translate(-cw / 2, -ch / 2); bctx.drawImage(dexpB, bdx, bdy, bdw, bdh); bctx.restore(); }

  const dA = actx.getImageData(0, 0, cw, ch).data;
  const dB = bctx.getImageData(0, 0, cw, ch).data;

  const out = document.createElement('canvas'); out.width = cw; out.height = ch;
  const octx = out.getContext('2d');
  const outId = octx.createImageData(cw, ch);

  for(let i = 0; i < dA.length; i += 4){
    const lumA = 0.299*dA[i] + 0.587*dA[i+1] + 0.114*dA[i+2];
    const lumB = 0.299*dB[i] + 0.587*dB[i+1] + 0.114*dB[i+2];
    let val = lumA;

    if(mode === 'silhouette'){
      const cut = lumA < thresh ? lumA : lumB;
      val = lumA * (1 - mix) + cut * mix;
    } else if(mode === 'hilo'){
      const isHiA = lumA >= thresh;
      const isLoB = lumB < thresh;
      if(isHiA && isLoB) val = lumA * (0.5 + 0.5 * mix) + lumB * (0.5 * (1 - mix));
      else if(isLoB) val = lumB * (1 - mix * 0.65) + lumA * (mix * 0.65);
      else val = lumA * (1 - mix * 0.35) + lumB * (mix * 0.35);
    } else if(mode === 'screen'){
      const s = 255 - ((255 - lumA) * (255 - lumB)) / 255;
      val = lumA * (1 - mix) + s * mix;
    } else if(mode === 'multiply'){
      val = lumA * (1 - mix) + ((lumA * lumB) / 255) * mix;
    } else if(mode === 'xor'){
      val = lumA * (1 - mix) + Math.abs(lumA - lumB) * mix;
    }

    const v = Math.max(0, Math.min(255, Math.round(val)));
    outId.data[i] = outId.data[i+1] = outId.data[i+2] = v;
    outId.data[i+3] = 255;
  }

  octx.putImageData(outId, 0, 0);
  clearInterval(wiggleTimer); wiggleTimer = null;
  sidewaysBanner = false; 
  src = {el: out, w: cw, h: ch, mod: 'dexp'}; rot = 0; stopCam(); draw();
  if(andScroll) scrollToStage();
}

$('btnSnapDexpA').addEventListener('click', () => captureDexpSlot('A'));
$('btnSnapDexpB').addEventListener('click', () => captureDexpSlot('B'));
$('btnClearDexpA').addEventListener('click', () => clearDexpSlot('A'));
$('btnClearDexpB').addEventListener('click', () => clearDexpSlot('B'));
$('btnLoadDexpA').addEventListener('click', () => $('fDexpA').click());
/* V1.7.3: take the picture on the stage (as cropped, original colours) into slot A or B */
function dexpFromCurrent(slot){
  if(!src || src.pano){ log('Double exposure: no picture on the stage yet.', 'err'); return; }
  const R = cropRect(), k = Math.min(1, 1600 / Math.max(R.w, R.h));
  const cv = drawRegionColor(Math.max(1, Math.round(R.w * k)), Math.max(1, Math.round(R.h * k)), R);
  setDexpSide(slot, cv, cv.width, cv.height);
}
$('btnCurDexpA').addEventListener('click', () => dexpFromCurrent('A'));
$('btnCurDexpB').addEventListener('click', () => dexpFromCurrent('B'));
$('btnLoadDexpB').addEventListener('click', () => $('fDexpB').click());
$('fDexpA').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return;
  const im = new Image(); im.src = URL.createObjectURL(f); await im.decode();
  setDexpSide('A', im, im.naturalWidth, im.naturalHeight);
});
$('fDexpB').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return;
  const im = new Image(); im.src = URL.createObjectURL(f); await im.decode();
  setDexpSide('B', im, im.naturalWidth, im.naturalHeight);
});
$('btnDexpSwap').addEventListener('click', () => {
  if(!dexpA && !dexpB) return;
  const tmp = dexpA; dexpA = dexpB; dexpB = tmp;
  $('slotDexpA').classList.toggle('loaded', !!dexpA);
  $('slotDexpB').classList.toggle('loaded', !!dexpB);
  drawThumbContain('cvDexpA', dexpA); drawThumbContain('cvDexpB', dexpB);
  if(dexpA && dexpB) combineDoubleExposure(false);
});
['dexpMode','dexpMix','dexpThresh','dexpAX','dexpAY','dexpAZ','dexpAR','dexpBX','dexpBY','dexpBZ','dexpBR'].forEach(id => {
  $(id).addEventListener('input', () => combineDoubleExposure(false));
});

