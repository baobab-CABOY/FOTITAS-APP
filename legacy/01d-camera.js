'use strict';
/* ---------- Photomaton Booth & Camera Control ---------- */
function stopCam(){
  slitActive = false;
  if(typeof weirdStream !== 'undefined' && weirdStream) weirdStream.stop = true;
  cancelAnimationFrame(slitRaf);
  setLiveCountdown(null);
  if(stream){ stream.getTracks().forEach(t => t.stop()); stream = null; }
  vid.srcObject = null; vidWrap.hidden = true; slitCv.hidden = true; $('paperSheet').hidden = false;
  $('liveFxCv').hidden = true; cancelAnimationFrame(liveFxRaf);
  $('ghostOverlay').hidden = true;
  $('cropGuide').hidden = true;
  $('btnShot').hidden = true; if($('btnVidRec')){ $('btnVidRec').hidden = true; try{ if(VR.rec) vrStop(); }catch(_){} }
  $('btnLive').textContent = 'Live';
  $('btnScan').textContent = '▶ Start scanline';
  $('btnStartWeirdScan').textContent = '▶ Start Endless';
  updTabDots();
  if(stereoTabOpen || dexpTabOpen) startDualSlotLive();
}

function updateVideoPreviewTransform(){
  const tx = (facing === 'user') ? 'scaleX(-1)' : 'none';
  vid.style.transform = tx;
  $('ghostOverlay').style.transform = tx;
}

async function startCam(forSlit, showLandscapeGuide){
  if(!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)){
    log('Live camera unavailable here (needs HTTPS). Use Camera or Library.','err'); return false;
  }
  stopDualSlotLive();
  try{
    if(stream){ stream.getTracks().forEach(t => t.stop()); stream = null; }
    log('Starting '+facing+' camera…');
    stream = await navigator.mediaDevices.getUserMedia({
      video:{facingMode:{ideal:facing}, width:{ideal:1280}, height:{ideal:960}},
      audio:false
    });
    vid.srcObject = stream; await vid.play();
    if(DESKTOP){
      /* laptop webcam: behave like a mirror (move left, image moves left) and never crop the frame */
      const trk = stream.getVideoTracks && stream.getVideoTracks()[0];
      const fm = trk && trk.getSettings && trk.getSettings().facingMode;
      if(!fm && facing !== 'user') facing = 'user';
      if(vid.videoWidth) vidWrap.style.aspectRatio = vid.videoWidth + ' / ' + vid.videoHeight;
      vid.style.objectFit = 'contain'; $('ghostOverlay').style.objectFit = 'contain';
    }
    updateVideoPreviewTransform();
    $('cropGuide').hidden = !(showLandscapeGuide && vid.videoHeight > vid.videoWidth);
    if(!forSlit){
      vidWrap.hidden = false; slitCv.hidden = true; $('paperSheet').hidden = true;
      $('btnShot').hidden = false; if($('btnVidRec')) $('btnVidRec').hidden = false; $('btnLive').textContent = 'Stop';
      liveFxStart();
    }
    log('Camera on ('+facing+'): '+vid.videoWidth+'×'+vid.videoHeight,'ok');
    return true;
  }catch(e){ log('Camera failed: '+errStr(e),'err'); stopCam(); return false; }
}

async function setCameraFacing(targetFacing){
  facing = targetFacing;
  mirror = false;
  $('fCam').setAttribute('capture', facing);
  if(stream){
    const keepGuide = !$('cropGuide').hidden;
    const wasSlit = slitActive;
    slitActive = false;
    cancelAnimationFrame(slitRaf);
    await startCam(wasSlit, keepGuide);
    if(wasSlit) (scanMode === 'weird' ? startWeirdScan() : startScanOnce());
  } else if(stereoTabOpen || dexpTabOpen){
    await startDualSlotLive();
  } else if(src){
    schedule();
  }
}

async function toggleSelfie(){
  const next = facing === 'environment' ? 'user' : 'environment';
  log('Camera switched to '+(next === 'user' ? 'selfie (front)' : 'rear'));
  await setCameraFacing(next);
}

function grabFrameCanvas(forceLandscape){
  const w = vid.videoWidth, h = vid.videoHeight;
  if(!w) return null;
  let sx = 0, sy = 0, sw = w, sh = h;
  if(forceLandscape && h > w){
    sh = Math.round(w * 0.75);
    sy = Math.max(0, Math.round((h - sh) / 2));
  }
  const c = document.createElement('canvas'); c.width = sw; c.height = sh;
  const ctx = c.getContext('2d');
  if(facing === 'user'){ ctx.translate(sw, 0); ctx.scale(-1, 1); }
  const q = liveRect(sw, sh); ctx.drawImage(vid, sx + q[0], sy + q[1], q[2], q[3], 0, 0, sw, sh);
  return c;
}

function shot(){
  const c = grabFrameCanvas(false);
  if(!c){ log('Camera has no frame yet','err'); return; }
  triggerFlash();
  sidewaysBanner = false;
  
  src = {el:c, w:c.width, h:c.height}; rot = 0; stopCam(); draw();
  log('Captured '+c.width+'×'+c.height);
}

async function runPhotoBooth(){
  if(last){
    saveToHistory(last);
    log('Auto-saved previous image to Roll before Booth','ok');
  }

  const modeVal = $('boothCount').value;
  const sec = +$('boothDelay').value || 2;
  scrollToStage();

  await setCameraFacing('user');
  const ok = await startCam(false, false);
  if(!ok) return;

  const frames = [];
  const labels = [];

  if(modeVal === 'crazy'){
    const plan = [
      {facing:'user',        kind:'photo', tag:'1/4 SELFIE'},
      {facing:'environment', kind:'photo', tag:'2/4 FRONT'},
      {facing:'user',        kind:'slit',  tag:'3/4 SLIT SELFIE'},
      {facing:'environment', kind:'slit',  tag:'4/4 SLIT FRONT'}
    ];
    for(let i = 0; i < plan.length; i++){
      const item = plan[i];
      if(facing !== item.facing) await setCameraFacing(item.facing);
      if(item.kind === 'photo'){
        vidWrap.hidden = false; slitCv.hidden = true; $('paperSheet').hidden = true;
        for(let s = sec; s > 0; s--){
          setLiveCountdown(`${item.tag} · ${s}`);
          await new Promise(r => setTimeout(r, 1000));
        }
        setLiveCountdown(item.tag);
        triggerFlash();
        const snap = grabFx();
        if(snap){ frames.push(snap); labels.push(item.tag); }
        await new Promise(r => setTimeout(r, 300));
      } else {
        for(let s = sec; s > 0; s--){
          setLiveCountdown(`${item.tag} · ${s}`);
          await new Promise(r => setTimeout(r, 1000));
        }
        setLiveCountdown(null);
        const sl = await runFastSlitForBooth(1100);
        if(sl){ frames.push(sl); labels.push(item.tag); }
      }
    }
  } else {
    const count = modeVal === 'strip4' ? 4 : modeVal === 'strip3' ? 3 : (+modeVal || 3);
    for(let k = 1; k <= count; k++){
      for(let s = sec; s > 0; s--){
        setLiveCountdown(`${k}/${count} · ${s}`);
        await new Promise(r => setTimeout(r, 1000));
      }
      setLiveCountdown(`${k}/${count}!`);
      triggerFlash();
      const snap = grabFx();
      if(snap){ frames.push(snap); labels.push(`#${k}`); }
      await new Promise(r => setTimeout(r, 350));
    }
  }

  setLiveCountdown(null);
  stopCam();
  if(!frames.length){ log('Photo booth captured no frames','err'); return; }

  /* Dec 9b: every booth result is composed from the kept frames, so Style and Shape can still change afterwards */
  BOOTH9.frames = frames; BOOTH9.mode = modeVal; boothCompose();
  log('Photobooth: ' + frames.length + ' shots. Change Style or Shape any time.', 'ok');
}

async function runFastSlitForBooth(durationMs){
  const ok = await startCam(true, false);
  if(!ok) return null;
  const sw = 384, sh = 288;
  slitCv.width = sw; slitCv.height = sh;
  vidWrap.hidden = true; $('paperSheet').hidden = true; slitCv.hidden = false;
  $('btnShot').hidden = true; if($('btnVidRec')){ $('btnVidRec').hidden = true; try{ if(VR.rec) vrStop(); }catch(_){} }

  const accum = document.createElement('canvas'); accum.width = sw; accum.height = sh;
  const actx = accum.getContext('2d');
  actx.fillStyle = '#000'; actx.fillRect(0, 0, sw, sh);

  const tmp = document.createElement('canvas'); tmp.width = sw; tmp.height = sh;
  const tctx = tmp.getContext('2d');
  const sctx = slitCv.getContext('2d');

  const start = performance.now();
  await new Promise(resolve => {
    const step = now => {
      const elapsed = now - start;
      const prog = Math.min(1, elapsed / durationMs);
      const pos = Math.min(sh - 10, Math.floor(prog * sh));
      const vw = vid.videoWidth || 640, vh = vid.videoHeight || 480;
      const scale = Math.max(sw / vw, sh / vh);
      const dw = vw * scale, dh = vh * scale;
      tctx.save();
      if(facing === 'user'){ tctx.translate(sw, 0); tctx.scale(-1, 1); }
      tctx.drawImage(vid, ...liveRect(vw, vh), (sw - dw)/2, (sh - dh)/2, dw, dh);
      tctx.restore();

      actx.drawImage(tmp, 0, pos, sw, 10, 0, pos, sw, 10);
      sctx.fillStyle = '#000'; sctx.fillRect(0, 0, sw, sh);
      sctx.drawImage(accum, 0, 0, sw, pos + 10, 0, 0, sw, pos + 10);
      sctx.globalAlpha = 0.35;
      sctx.drawImage(tmp, 0, pos + 10, sw, sh - (pos + 10), 0, pos + 10, sw, sh - (pos + 10));
      sctx.globalAlpha = 1.0;
      sctx.fillStyle = '#ff2e63'; sctx.fillRect(0, pos + 10, sw, 4);

      if(prog < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });

  triggerFlash();
  return accum;
}

/* ---------- Scan button: ONE pass, 1–30 s. Modes: down, right, random pixels / clusters ---------- */
async function startScanOnce(){
  if(slitActive){ finishSlitScan(); return; }
  if(!stream){
    const ok = await startCam(true, false);
    if(!ok) return;
  }
  scanMode = 'once';
  const dir = $('scanDir').value;
  const DURATION = Math.min(600, Math.max(1, +$('scanSecs').value || 5)) * 1000;   /* Dec 9b: 1 s – 10 min */
  const vw0 = vid.videoWidth || 640, vh0 = vid.videoHeight || 480;
  const k = Math.min(1, 1280 / Math.max(vw0, vh0));
  const sw = Math.round(vw0 * k), sh = Math.round(vh0 * k);
  slitCv.width = sw; slitCv.height = sh;
  const ctx = slitCv.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, sw, sh);

  slitAccum = document.createElement('canvas');
  slitAccum.width = sw; slitAccum.height = sh;
  const actx = slitAccum.getContext('2d');
  actx.fillStyle = '#000'; actx.fillRect(0, 0, sw, sh);

  slitPos = 0; slitActive = true;
  vidWrap.hidden = true; $('paperSheet').hidden = true; slitCv.hidden = false;
  $('btnShot').hidden = true; if($('btnVidRec')){ $('btnVidRec').hidden = true; try{ if(VR.rec) vrStop(); }catch(_){} }
  $('btnScan').textContent = '■ Capture';
  updTabDots();

  const tmp = document.createElement('canvas'); tmp.width = sw; tmp.height = sh;
  const tctx = tmp.getContext('2d', {willReadFrequently: true});
  const total = dir === 'v' ? sh : sw;
  let done = 0;

  /* Dec 9b: every mode except ↓ / → is a list of timed cell events (random, mirror, radar, rings, diagonal, zigzag).
     Source rectangles are clamped to the frame: Safari draws nothing for a rectangle that goes past the edge (= the black holes in Random). */
  const EV = dir !== 'v' && dir !== 'h';
  let cs = 0, gx = 0, gy = 0, ev = null, ei = 0, filled = null;
  if(EV){
    cs = Math.max(4, Math.round(Math.sqrt(sw * sh / 12000)));
    gx = Math.ceil(sw / cs); gy = Math.ceil(sh / cs); filled = new Uint8Array(gx * gy);
    const list = [], cx0 = gx / 2, cy0 = gy / 2, rmax = Math.hypot(cx0, cy0);
    for(let cy = 0; cy < gy; cy++) for(let cx = 0; cx < gx; cx++){
      const u = cy * gx + cx; let t;
      if(dir === 'r') t = Math.random();
      else if(dir === 'm'){ list.push([cy / gy * .5, u]); t = 1 - (cy + 1) / gy * .5; }
      else if(dir === 'radar'){ const a = Math.atan2(cy - cy0, cx - cx0) + Math.PI / 2; t = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2); }
      else if(dir === 'ring') t = Math.hypot(cx - cx0, cy - cy0) / rmax;
      else if(dir === 'diag') t = (cx / gx + cy / gy) / 2;
      else { const band = Math.floor(cy / Math.max(1, Math.round(gy / 6))), nb = Math.ceil(gy / Math.max(1, Math.round(gy / 6))); t = (band + (band % 2 ? 1 - cx / gx : cx / gx)) / nb; }
      list.push([t, u]);
    }
    list.sort((a, b) => a[0] - b[0]); ev = list;
    actx.clearRect(0, 0, sw, sh);   /* transparent until a cell is taken: the live picture shows through */
  }
  const fillCells = (cx, cy, n) => {
    const x0 = cx * cs, y0 = cy * cs, w = Math.min(sw - x0, n * cs), h = Math.min(sh - y0, n * cs);
    if(w > 0 && h > 0) actx.drawImage(tmp, x0, y0, w, h, x0, y0, w, h);
    for(let yy = cy; yy < Math.min(gy, cy + n); yy++) for(let xx = cx; xx < Math.min(gx, cx + n); xx++) filled[yy * gx + xx] = 1;
  };
  slitFillRest = EV ? () => { for(let u = 0; u < filled.length; u++) if(!filled[u]) fillCells(u % gx, (u / gx) | 0, 1); } : null;
  const t0 = performance.now();

  const tick = () => {
    if(!slitActive || scanMode !== 'once') return;
    const p = Math.min(1, (performance.now() - t0) / DURATION);
    tctx.save();
    if(facing === 'user' || mirror){ tctx.translate(sw, 0); tctx.scale(-1, 1); }
    tctx.drawImage(vid, ...liveRect(vid.videoWidth || sw, vid.videoHeight || sh), 0, 0, sw, sh);
    tctx.restore();

    if(EV){
      while(ei < ev.length && ev[ei][0] <= p){ const u = ev[ei++][1]; fillCells(u % gx, (u / gx) | 0, 1); }
      if(p >= 1 && slitFillRest) slitFillRest();
      ctx.drawImage(tmp, 0, 0); ctx.drawImage(slitAccum, 0, 0);
    } else {
      const upto = Math.min(total, Math.round(p * total));
      if(upto > done){
        if(dir === 'v') actx.drawImage(tmp, 0, done, sw, upto - done, 0, done, sw, upto - done);
        else actx.drawImage(tmp, done, 0, upto - done, sh, done, 0, upto - done, sh);
        done = upto;
      }
      ctx.drawImage(tmp, 0, 0);   /* V1.7.3: live picture everywhere, the fixed lines on top */
      if(done > 0){ if(dir === 'v') ctx.drawImage(slitAccum, 0, 0, sw, done, 0, 0, sw, done); else ctx.drawImage(slitAccum, 0, 0, done, sh, 0, 0, done, sh); }
      ctx.fillStyle = '#ff2e63';
      if(dir === 'v') ctx.fillRect(0, Math.min(done, sh - 4), sw, 4);
      else ctx.fillRect(Math.min(done, sw - 4), 0, 4, sh);
    }
    $('info').textContent = `Scanning… ${(p * DURATION / 1000).toFixed(1)} / ${DURATION / 1000} s`;
    if(p >= 1){ finishSlitScan(); return; }
    slitRaf = requestAnimationFrame(tick);
  };
  slitRaf = requestAnimationFrame(tick);
}

