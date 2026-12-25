'use strict';
/* ---------- File & Basic Source Loading ---------- */
async function loadFile(f){
  if(!f) return;
  try{
    if(lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = URL.createObjectURL(f);
    const im = new Image(); im.src = lastUrl; await im.decode();
    /* memory limit: the old photo is freed unless the Roll keeps it */
    let el = im, iw = im.naturalWidth, ih = im.naturalHeight;
    const fit = memFitImage(iw, ih, memSkipSrc());
    if(fit <= 0){ im.src = ''; memDenied('this photo ('+iw+'×'+ih+')'); return; }
    if(fit < 1){
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(iw * fit)); c.height = Math.max(1, Math.round(ih * fit));
      const cx = c.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(im, 0, 0, c.width, c.height);
      im.src = ''; el = c;
      log('Memory limit ('+MEM_MODES[memMode].name+'): photo reduced from '+iw+'×'+ih+' to '+c.width+'×'+c.height+' to keep the app stable.', 'warn');
      iw = c.width; ih = c.height;
    }
    sidewaysBanner = false;
    
    src = {el, w:iw, h:ih}; rot = 0; stopCam(); draw();
    log('Loaded '+src.w+'×'+src.h+' ('+Math.round(f.size/1024)+' KB)');
    memRefresh();
  }catch(e){ log('Image load failed: '+errStr(e),'err'); }
}

/* ---------- Shared Dual-Slot Stream ---------- */
let stereoL = null, stereoR = null;
let dexpA = null, dexpB = null;
let dualSlotStream = null;
let lastAlign = {dx: 0, dy: 0, rotDeg: 0, dispPct: 0};
let wiggleTimer = null;

function syncDualSlotLiveVideos(){
  const tx = (facing === 'user') ? 'scaleX(-1)' : 'none';
  const pairs = [
    ['vidStereoL', !stereoL && stereoTabOpen],
    ['vidStereoR', !stereoR && stereoTabOpen],
    ['vidDexpA',   !dexpA   && dexpTabOpen],
    ['vidDexpB',   !dexpB   && dexpTabOpen]
  ];
  for(const [id, active] of pairs){
    const v = $(id);
    if(!v) continue;
    v.style.transform = tx;
    if(active && dualSlotStream){
      v.srcObject = dualSlotStream;
      v.hidden = false;
      v.play().catch(()=>{});
    } else {
      v.hidden = true;
    }
  }
}

async function startDualSlotLive(){
  if(!stereoTabOpen && !dexpTabOpen) return;
  if(!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) return;
  if(stream) return;
  try{
    if(!dualSlotStream){
      dualSlotStream = await navigator.mediaDevices.getUserMedia({
        video:{facingMode:{ideal:facing}, width:{ideal:960}, height:{ideal:720}},
        audio:false
      });
    }
    syncDualSlotLiveVideos();
  }catch(e){
    log('Slot live preview note: '+errStr(e));
  }
}

function stopDualSlotLive(){
  if(dualSlotStream){
    dualSlotStream.getTracks().forEach(t => t.stop());
    dualSlotStream = null;
  }
  ['vidStereoL','vidStereoR','vidDexpA','vidDexpB'].forEach(id => {
    const v = $(id);
    if(v){ v.srcObject = null; v.hidden = true; }
  });
}

function grabFromSlotVideo(videoEl){
  const w = videoEl.videoWidth, h = videoEl.videoHeight;
  if(!w) return null;
  let sx = 0, sy = 0, sw = w, sh = h;
  if(h > w){
    sh = Math.round(w * 0.75);
    sy = Math.max(0, Math.round((h - sh) / 2));
  }
  const c = document.createElement('canvas'); c.width = sw; c.height = sh;
  const ctx = c.getContext('2d');
  if(facing === 'user'){ ctx.translate(sw, 0); ctx.scale(-1, 1); }
  ctx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, sw, sh);
  return c;
}

function drawThumb(canvasId, imgCanvas){
  const cv = $(canvasId);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  if(!imgCanvas) return;
  const sc = Math.max(cv.width / imgCanvas.width, cv.height / imgCanvas.height);
  const dw = imgCanvas.width * sc, dh = imgCanvas.height * sc;
  ctx.drawImage(imgCanvas, (cv.width - dw)/2, (cv.height - dh)/2, dw, dh);
}

/* V1.6.0: 3D eyes keep up to 1600 px (was 480) so zoom stays sharp; imported pairs keep their own shape */
function normStereo(el, w, h, keepAspect){
  let sx = 0, sy = 0, sw = w, sh = h;
  if(!keepAspect && h > w){ sh = Math.round(w * 0.75); sy = Math.max(0, Math.round((h - sh) / 2)); }
  const tw = Math.max(480, Math.min(1600, sw)), c = document.createElement('canvas');
  c.width = tw; c.height = Math.max(120, Math.round(tw * sh / sw));
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(el, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c;
}
normStereo = hdFn(normStereo);
function normalizeLandscapeCanvas(el, w, h){
  let sx = 0, sy = 0, sw = w, sh = h;
  if(h > w){
    sh = Math.round(w * 0.75);
    sy = Math.max(0, Math.round((h - sh) / 2));
  }
  const norm = document.createElement('canvas');
  norm.width = 480;
  norm.height = Math.max(240, Math.round(480 * (sh / sw)));
  norm.getContext('2d').drawImage(el, sx, sy, sw, sh, 0, 0, norm.width, norm.height);
  return norm;
}

