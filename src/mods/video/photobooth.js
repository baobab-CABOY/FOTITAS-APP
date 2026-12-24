/* ===================== V1.8.2 PHOTOBOOTH (slit-scan time machine) + 15 s VIDEO + ONBOARDING ===================== */
const PB = {on: false, stream: null, raf: 0, buf: [], N: 48, mode: 'down', w: 240, h: 320, out: null, vid: null, rec: null};
function pbBuild(){
  if($('pbOv')) return;
  const ov = document.createElement('div'); ov.id = 'pbOv'; ov.className = 'pb-ov'; ov.hidden = true;
  ov.innerHTML = '<div class="pb-top"><b>🌀 Photobooth</b><button type="button" class="help-x" id="pbX" aria-label="Close">✕</button></div>' +
    '<canvas id="pbCv" width="240" height="320"></canvas><p class="pb-rec" id="pbRec" hidden>● REC <span id="pbRecT">15</span></p>' +
    '<div class="pb-modes" id="pbModes"><button type="button" data-m="down" class="active">⬇ Time falls</button><button type="button" data-m="up">⬆ Time rises</button><button type="button" data-m="side">➡ Time slides</button><button type="button" data-m="mirror">🪞 Time mirror</button><button type="button" data-m="melt">🫠 Melt</button></div>' +
    '<label class="sl pb-sl">Time stretch <b id="pbNV">48</b><input id="pbN" type="range" min="8" max="90" value="48"></label>' +
    '<div class="pb-btns"><button type="button" id="pbFlip" class="pill">🔄</button><button type="button" id="pbSnap" class="shutter-cta">● SNAP</button><button type="button" id="pbVid" class="pill">⏺ 15 s</button></div>';
  document.body.appendChild(ov); PB.out = $('pbCv'); PB.vid = document.createElement('video'); PB.vid.playsInline = true; PB.vid.muted = true; PB.vid.setAttribute('playsinline', '');
  $('pbX').addEventListener('click', () => pbClose());
  $('pbModes').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if(!b) return; PB.mode = b.dataset.m; $('pbModes').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b)); });
  $('pbN').addEventListener('input', () => { PB.N = +$('pbN').value; $('pbNV').textContent = PB.N; });
  $('pbFlip').addEventListener('click', () => { PB.facing = PB.facing === 'environment' ? 'user' : 'environment'; pbCam(); });
  $('pbSnap').addEventListener('click', pbSnap);
  $('pbVid').addEventListener('click', () => PB.rec ? vrStop() : vrStart(PB.out, 'photobooth'));
}
async function pbCam(){
  if(PB.stream) PB.stream.getTracks().forEach(t => t.stop());
  try{ PB.stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: PB.facing || 'user'}, width: {ideal: 640}, height: {ideal: 480}}, audio: false}); PB.vid.srcObject = PB.stream; await PB.vid.play(); return true; }
  catch(e){ log('Photobooth: no camera (' + errStr(e) + '). It needs HTTPS and camera permission.', 'err'); return false; }
}
async function pbOpen(simple){
  pbBuild(); $('pbOv').classList.toggle('pb-simple', !!simple); if(simple){ PB.mode = 'down'; PB.N = 48; } try{ if(stream) stopCam(); }catch(_){}
  $('pbOv').hidden = false; document.body.classList.add('pb-open'); PB.on = true; PB.buf = [];
  if(!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || !(await pbCam())){ pbDemo(); return; }
  cancelAnimationFrame(PB.raf); PB.raf = requestAnimationFrame(pbTick);
}
function pbClose(){ PB.on = false; cancelAnimationFrame(PB.raf); if(PB.rec) vrStop(); if(PB.stream){ PB.stream.getTracks().forEach(t => t.stop()); PB.stream = null; } if($('pbOv')) $('pbOv').hidden = true; document.body.classList.remove('pb-open'); }
function pbFrame(srcEl, sw, sh){
  /* newest frame into the ring buffer, cover-cropped to 3:4, mirrored for the selfie camera */
  const f = PB.buf.length >= 96 ? PB.buf.shift() : document.createElement('canvas'); f.width = PB.w; f.height = PB.h; const x = f.getContext('2d');
  const k = Math.max(PB.w / sw, PB.h / sh), dw = sw * k, dh = sh * k; x.save(); if((PB.facing || 'user') === 'user'){ x.translate(PB.w, 0); x.scale(-1, 1); } x.drawImage(srcEl, (PB.w - dw) / 2, (PB.h - dh) / 2, dw, dh); x.restore(); PB.buf.push(f);
}
function pbCompose(){
  const o = PB.out.getContext('2d'), B = PB.buf, L = B.length; if(!L) return; const N = Math.min(PB.N, L), w = PB.w, h = PB.h, at = d => B[L - 1 - Math.min(L - 1, Math.max(0, Math.round(d)))];
  if(PB.mode === 'side'){ const st = Math.max(1, Math.ceil(w / N)); for(let x = 0; x < w; x += st) o.drawImage(at((x / w) * (N - 1)), x, 0, st, h, x, 0, st, h); return; }
  const st = Math.max(1, Math.ceil(h / N));
  for(let y = 0; y < h; y += st){ const t = y / h;
    const d = PB.mode === 'down' ? t * (N - 1) : PB.mode === 'up' ? (1 - t) * (N - 1) : PB.mode === 'mirror' ? Math.abs(t - 0.5) * 2 * (N - 1) : (Math.sin(t * Math.PI * 3 + performance.now() / 400) * 0.5 + 0.5) * (N - 1);
    o.drawImage(at(d), 0, y, w, st, 0, y, w, st); }
}
function pbTick(){
  if(!PB.on) return; PB.raf = requestAnimationFrame(pbTick);
  if(!PB.vid.videoWidth) return; pbFrame(PB.vid, PB.vid.videoWidth, PB.vid.videoHeight); pbCompose();
}
function pbDemo(){
  /* no camera (desktop file:// or refused): a moving demo scene so the effect still shows */
  const s = document.createElement('canvas'); s.width = PB.w; s.height = PB.h; const x = s.getContext('2d');
  const tick = () => { if(!PB.on) return; PB.raf = requestAnimationFrame(tick); const t = performance.now() / 1000;
    x.fillStyle = '#f4efe6'; x.fillRect(0, 0, PB.w, PB.h); x.fillStyle = '#111'; x.beginPath(); x.arc(PB.w / 2 + Math.sin(t * 2) * 70, PB.h / 2 + Math.cos(t * 1.3) * 40, 46, 0, 7); x.fill();
    x.fillStyle = '#f4efe6'; x.beginPath(); x.arc(PB.w / 2 + Math.sin(t * 2) * 70 - 16, PB.h / 2 + Math.cos(t * 1.3) * 40 - 10, 7, 0, 7); x.arc(PB.w / 2 + Math.sin(t * 2) * 70 + 16, PB.h / 2 + Math.cos(t * 1.3) * 40 - 10, 7, 0, 7); x.fill();
    pbFrame(s, PB.w, PB.h); pbCompose(); };
  PB.raf = requestAnimationFrame(tick); log('Photobooth demo (no camera here).', 'ok');
}
function pbSnap(){
  const c = document.createElement('canvas'); c.width = PB.w * 2; c.height = PB.h * 2; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(PB.out, 0, 0, c.width, c.height);
  pbClose(); sidewaysBanner = false; rot = 0; src = {el: c, w: c.width, h: c.height}; lastPlainSrc = src; draw(); scrollToStage();
  log('🌀 Photobooth picture ready: tap Print, or add mods.', 'ok');
}
