'use strict';
/* ---------- V1.7.3 Kid mode: the Selfomaton, made for a three-year-old ---------- */
SO.kid = false;
const KID = {frame: 'kidFaces', theme: 'kidFaces', silly: null, kal: null, scan: false, scanBuf: null, scanY: 0, look: null, raf: 0, t: 0};
function kidStart(){
  if(!printerReady() && !$('kidNoPrinter').checked){ $('kidMsg').textContent = 'Connect the printer first (🔵 above), or tick "Allow photos with no printer".'; return; }
  const keep = {}; ['soMode', 'soCam', 'soCount', 'soCool', 'soTitle'].forEach(id => keep[id] = $(id).value); keep.show = $('soShowResult').checked; keep.noPr = $('soNoPrinterOk').checked;
  SO.kidKeep = keep;
  $('soMode').value = 'selfie'; $('soCam').value = $('kidCam').value; $('soCount').value = 3; $('soCool').value = $('kidWait').value; $('soTitle').value = '';
  $('soShowResult').checked = true; $('soNoPrinterOk').checked = $('kidNoPrinter').checked;
  keep.look = currentLookKey; keep.mode = $('mode').value;
  if($('kidLook').value && LOOKS[$('kidLook').value]) applyLook($('kidLook').value);
  keep.frame = $('frame').value; if(KID.frame !== 'keep'){ $('frame').value = KID.frame; $('frame').dispatchEvent(new Event('input', {bubbles: true})); $('frame').dispatchEvent(new Event('change', {bubbles: true})); }
  SO.kid = true; SO.kidNoPrint = false; KID.silly = null; KID.kal = null; KID.scan = false; KID.scanBuf = null; KID.frame = KID.theme; $('kiosk').classList.add('kid'); kidTheme();
  $('btnKGo').innerHTML = '<span class="star-edge">✦</span><span>PHOTO</span><span class="star-edge">★</span>'; $('btnKGo').classList.add('zinester-print', 'kid-print');
  soStart().then(() => {
    if(!SO.on){ kidEnd(); $('kidMsg').textContent = $('soMsg').textContent; return; }
    soStatus('👆', true); kidFxStart(); kidTheme();
  });
}
/* kid preview: the camera with the look already on (dots), inside the kid frame, ~8 fps */
function kidFxStart(){ $('kFxWrap').hidden = false; $('kTools').hidden = false; cancelAnimationFrame(KID.raf); KID.t = 0; KID.raf = requestAnimationFrame(kidFxTick); }
function kidFxStop(){ cancelAnimationFrame(KID.raf); $('kFxWrap').hidden = true; $('kTools').hidden = true; }
function kidFxTick(t){
  if(!SO.on || !SO.kid){ kidFxStop(); return; }
  KID.raf = requestAnimationFrame(kidFxTick);
  const v = $('kVideo'); if(t - KID.t < 125 || !v.videoWidth) return; KID.t = t;
  let f = kidFrameNow();
  const w = 384, h = Math.max(8, Math.round(f.height * w / f.width)), pad = KID.frame === 'keep' ? 0 : 40, W2 = w + pad * 2, H2 = h + pad * 2;
  const cv = $('kFx'); if(cv.width !== W2 || cv.height !== H2){ cv.width = W2; cv.height = H2; }
  const x = cv.getContext('2d', {willReadFrequently: true}); x.fillStyle = '#fff'; x.fillRect(0, 0, W2, H2); x.drawImage(f, pad, pad, w, h);
  const id = x.getImageData(pad, pad, w, h), d = id.data, lum = new Float32Array(w * h);
  for(let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = .299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2];
  const m = lumToMono(lum, w, h, 0); for(let i = 0, j = 0; i < m.length; i++, j += 4){ const q = m[i] ? 17 : 255; d[j] = d[j + 1] = d[j + 2] = q; d[j + 3] = 255; }
  x.putImageData(id, pad, pad);
  if(pad) try{ drawFrameDeco(x, KID.frame, W2, H2, pad, pad, w, h, 4, 1); }catch(_){}
}
const KID_LOOKS = ['cutest', 'portrait', 'halftone', 'lines', 'gameboy', 'blueprint'], KID_DOTS = ['stucki', 'atk', 'fs', 'halftone', 'lines'], KID_FRAMES = ['kidFaces', 'kidMonsters', 'kidClouds', 'kidCrown', 'kidBubbles'], KID_SILLY = [null, 'bulge', 'splitL', 'tall', 'quad', 'wave'];
const kidNext = (list, cur) => list[(list.indexOf(cur) + 1) % list.length];
/* Dec 9: each kid frame is a whole world: background, button, colours and title change with it */
const KID_TITLES = {kidFaces: '😬 SILLY FACES 😜', kidMonsters: '👾 MONSTER PARTY 👹', kidClouds: '☁ DREAMY CLOUDS 🌙', kidCrown: '👑 ROYAL PHOTO 👑', kidBubbles: '🫧 WOW BUBBLES 🫧', keep: '📸 PHOTO TIME'};
function kidTheme(){ const k = $('kiosk'); [...k.classList].filter(c => c.startsWith('kt-')).forEach(c => k.classList.remove(c)); if(SO.kid){ k.classList.add('kt-' + KID.theme); $('kTitle').textContent = KID_TITLES[KID.theme] || ''; } }   /* Dec 9b: the world is the grown-up's choice */
document.querySelectorAll('#kTools [data-kt]').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.kt; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  if(k === 'look'){ KID.look = kidNext(KID_LOOKS, KID.look || currentLookKey); if(LOOKS[KID.look]) applyLook(KID.look); }
  else if(k === 'dots'){ const md = $('mode'), nx = kidNext(KID_DOTS, md.value); if([...md.options].some(o => o.value === nx)){ md.value = nx; md.dispatchEvent(new Event('input', {bubbles: true})); md.dispatchEvent(new Event('change', {bubbles: true})); } }
  else if(k === 'frame'){ KID.frame = kidNext(KID_FRAMES, KID.frame); $('frame').value = KID.frame; $('frame').dispatchEvent(new Event('input', {bubbles: true})); document.querySelectorAll('#kidFrames [data-kf]').forEach(x => x.classList.toggle('active', x.dataset.kf === KID.frame)); }
  else if(k === 'silly'){ KID.silly = kidNext(KID_SILLY, KID.silly); KID.kal = null; }
  else if(k === 'kal'){ KID.kal = kidNext([null, 'k6', 'k8', 'k12', 'tunnelO'], KID.kal); KID.silly = null; }
  else if(k === 'scan'){ KID.scan = !KID.scan; KID.scanBuf = null; KID.scanY = 0; }
  else if(k === 'flip'){ $('soCam').value = $('soCam').value === 'user' ? 'environment' : 'user'; (async () => { try{ if(SO.stream) SO.stream.getTracks().forEach(t => t.stop()); SO.stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: $('soCam').value}, width: {ideal: 1280}, height: {ideal: 960}}, audio: false}); const v = $('kVideo'); v.srcObject = SO.stream; v.classList.toggle('mirror', $('soCam').value === 'user'); try{ await v.play(); }catch(_){} }catch(e){ log('Kid: flip camera failed: ' + errStr(e), 'err'); } })(); }
  b.classList.toggle('on', (k === 'scan' && KID.scan) || (k === 'silly' && !!KID.silly) || (k === 'kal' && !!KID.kal));
  document.querySelectorAll('#kTools [data-kt]').forEach(o => { const q = o.dataset.kt; if(q === 'silly') o.classList.toggle('on', !!KID.silly); if(q === 'kal') o.classList.toggle('on', !!KID.kal); });
}));
$('btnKidBt').addEventListener('click', () => { $('btnConnect').click(); });
setInterval(() => { const b = $('btnKidBt'); if(b) b.textContent = printerReady() ? '✅ Printer connected' : '🔵 Connect the printer'; }, 1000);
function kidEnd(){
  if(!SO.kid) return; kidFxStop();
  SO.kid = false; $('kiosk').classList.remove('kid'); kidTheme(); $('btnKGo').classList.remove('zinester-print', 'kid-print'); $('btnKGo').textContent = 'PRINT ME';
  const k = SO.kidKeep; if(k && k.frame != null && $('frame').value !== k.frame){ $('frame').value = k.frame; $('frame').dispatchEvent(new Event('input', {bubbles: true})); $('frame').dispatchEvent(new Event('change', {bubbles: true})); }
  if(k && k.look && LOOKS[k.look] && currentLookKey !== k.look) try{ applyLook(k.look); }catch(_){}
  if(k && k.mode && $('mode').value !== k.mode){ $('mode').value = k.mode; $('mode').dispatchEvent(new Event('input', {bubbles: true})); }
  if(k){ ['soMode', 'soCam', 'soCount', 'soCool', 'soTitle'].forEach(id => $(id).value = k[id]); $('soShowResult').checked = k.show; $('soNoPrinterOk').checked = k.noPr; soSync(); }
}

[['kidFaces', '😬 Faces'], ['kidMonsters', '👾 Monsters'], ['kidClouds', '☁ Clouds'], ['kidCrown', '👑 Crown'], ['kidBubbles', '🫧 WOW']].forEach(([k, t]) => {
  const b = pillBtn(t); b.dataset.kf = k; b.classList.toggle('active', k === KID.theme); b.addEventListener('click', () => { KID.theme = k; KID.frame = k; kidTheme(); document.querySelectorAll('#kidFrames [data-kf]').forEach(x => x.classList.toggle('active', x.dataset.kf === k)); }); $('kidFrames').appendChild(b); });
$('btnKidStart').addEventListener('click', kidStart);
$('kidWait').addEventListener('input', () => { $('kidWaitV').textContent = $('kidWait').value + ' s'; });

updTabDots();
