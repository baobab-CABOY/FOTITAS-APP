'use strict';
/* ---------- Selfomaton: self-service photo booth (kiosk) ---------- */
const SO = {on: false, stream: null, busy: false, coolUntil: 0, savedCaption: null, wake: null, timer: 0};
function soSync(){ $('soCountV').textContent = $('soCount').value + ' s'; $('soGapV').textContent = $('soGap').value + ' s'; $('soCoolV').textContent = $('soCool').value + ' s'; $('soScanV').textContent = $('soScan').value + ' s'; }
['soCount', 'soGap', 'soCool', 'soScan'].forEach(id => $(id).addEventListener('input', soSync)); soSync();
async function soStart(){
  if(!ACCT.user && !CLOUD.user){ $('soMsg').textContent = 'Sign in first (👤): your password is what lets you leave the Selfomaton.'; acctShow(); return; }
  if(!printerReady() && !$('soNoPrinterOk').checked){ $('soMsg').textContent = 'Connect the printer first (or tick "Allow photos with no printer").'; return; }
  if(stream || slitActive) stopCam();
  try{
    SO.stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: $('soCam').value}, width: {ideal: 1280}, height: {ideal: 960}}, audio: false});
  }catch(e){ $('soMsg').textContent = 'Camera refused: ' + errStr(e); return; }
  const v = $('kVideo'); v.srcObject = SO.stream; v.classList.toggle('mirror', $('soCam').value === 'user');
  try{ await v.play(); }catch(_){}
  SO.on = true; SO.busy = false; SO.coolUntil = 0;
  SO.savedCaption = $('caption').value; if($('soTitle').value.trim()) $('caption').value = $('soTitle').value.trim();
  $('kTitle').textContent = $('soTitle').value.trim();
  $('kiosk').hidden = false; document.body.classList.add('kiosk-on'); $('kResult').hidden = true; $('kLock').hidden = true;
  soStatus('Tap the button to take your photo', true);
  try{ if(navigator.wakeLock) SO.wake = await navigator.wakeLock.request('screen'); }catch(_){}
  SO.timer = setInterval(soTick, 500);
  log('Selfomaton started ('+$('soMode').value+') by '+((ACCT.user && ACCT.user.display) || CLOUD.username || 'host'), 'ok');
}
function soStatus(t, ready){ $('kStatus').textContent = t; $('btnKGo').disabled = !ready; $('kiosk').classList.toggle('k-busy', !ready); }
function soTick(){
  if(!SO.on || SO.busy) return;
  const left = Math.ceil((SO.coolUntil - Date.now()) / 1000);
  if(SO.kid) $('btnKGo').style.setProperty('--kp', left > 0 ? Math.max(0, 1 - left / (+$('soCool').value || 1)) : 1);
  if(left > 0){ soStatus(SO.kid ? '⏳' : 'Next photo in ' + left + ' s', false); $('btnKGo').textContent = left + ''; }
  else if($('btnKGo').disabled){ $('btnKGo').textContent = SO.kid ? '📸' : 'PRINT ME'; soStatus(SO.kid ? '👆' : 'Tap the button to take your photo', true); }
}
async function soCountdown(n){ const c = $('kCount'); for(let i = n; i > 0; i--){ c.textContent = i; c.hidden = false; await sleep(1000); } c.textContent = '📸'; await sleep(250); c.hidden = true; }
/* Dec 9b kid effects: mirror, kaleidoscope and a live scanline (rows fill top to bottom over ~3 s, again and again) */
function kidFrameNow(final){
  let f = soFrame();
  if(KID.scan){ const w = f.width, h = f.height; if(!KID.scanBuf || KID.scanBuf.width !== w){ KID.scanBuf = document.createElement('canvas'); KID.scanBuf.width = w; KID.scanBuf.height = h; KID.scanBuf.getContext('2d').drawImage(f, 0, 0); KID.scanY = 0; KID.scanT = performance.now(); }
    const now = performance.now(), rows = Math.max(1, Math.round((now - (KID.scanT || now)) / 3000 * h)); KID.scanT = now; const bx = KID.scanBuf.getContext('2d');
    for(let r = 0; r < rows; r++){ const y = KID.scanY % h; bx.drawImage(f, 0, y, w, 1, 0, y, w, 1); KID.scanY++; }
    const o = document.createElement('canvas'); o.width = w; o.height = h; const ox = o.getContext('2d'); ox.drawImage(KID.scanBuf, 0, 0);
    if(!final){ ox.fillStyle = '#ff2e63'; ox.fillRect(0, KID.scanY % h, w, 4); } f = o; }
  if(window.__beta){ if(KID.silly) f = window.__beta.funnyMirror(f, KID.silly, 55, 35, 0, true); else if(KID.kal) f = window.__beta.funnyMirror(f, KID.kal, 60, 50, 0, true); }
  return f;
}
function soFrame(){
  const v = $('kVideo'), w = v.videoWidth || 640, h = v.videoHeight || 480, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); if($('soCam').value === 'user'){ x.translate(w, 0); x.scale(-1, 1); } x.drawImage(v, 0, 0, w, h); return c;
}
function soFlash(){ const k = $('kiosk'); k.classList.add('flash'); setTimeout(() => k.classList.remove('flash'), 180); }
async function soStrip(n){
  const shots = [];
  for(let i = 0; i < n; i++){ soStatus('Photo ' + (i + 1) + ' of ' + n, false); await soCountdown(i === 0 ? +$('soCount').value || 1 : +$('soGap').value); shots.push(soFrame()); soFlash(); }
  const fw = 960, fh = 720, gap = 30, c = document.createElement('canvas'); c.width = fw + gap * 2; c.height = n * fh + (n + 1) * gap;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  shots.forEach((s, i) => { const k = Math.max(fw / s.width, fh / s.height), sw = fw / k, sh = fh / k; x.drawImage(s, (s.width - sw) / 2, (s.height - sh) / 2, sw, sh, gap, gap + i * (fh + gap), fw, fh); });
  return c;
}
async function soScan(){
  const v = $('kVideo'), w = v.videoWidth || 640, h = v.videoHeight || 480, sc = $('kScan'); sc.width = w; sc.height = h; sc.hidden = false;
  const x = sc.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  await soCountdown(+$('soCount').value || 1);
  const dur = (+$('soScan').value || 4) * 1000, t0 = performance.now(); let y0 = 0;
  soStatus('Scanning… keep moving!', false);
  while(y0 < h){
    const y1 = Math.min(h, Math.ceil((performance.now() - t0) / dur * h));
    if(y1 > y0){ x.save(); if($('soCam').value === 'user'){ x.translate(w, 0); x.scale(-1, 1); } x.drawImage(v, 0, y0, w, y1 - y0, 0, y0, w, y1 - y0); x.restore(); y0 = y1; }
    x.fillStyle = '#ff3b30'; x.fillRect(0, Math.min(h - 3, y0), w, 3);
    await new Promise(r => requestAnimationFrame(r));
  }
  const out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(sc, 0, 0);
  sc.hidden = true; return out;
}
async function soGo(){
  if(!SO.on || SO.busy || Date.now() < SO.coolUntil) return;
  SO.busy = true; $('btnKGo').disabled = true;
  try{
    const mode = $('soMode').value; let c;
    if(mode === 'booth3' || mode === 'booth4') c = await soStrip(mode === 'booth3' ? 3 : 4);
    else if(mode === 'scan') c = await soScan();
    else { soStatus('Smile!', false); await soCountdown(+$('soCount').value); c = SO.kid ? kidFrameNow(true) : soFrame(); soFlash(); if(mode === 'cutout') c = cutoutCanvas(c, Object.assign(cutOpts(), {outW: Math.min(960, c.width), edit: null})).canvas; }
    src = {el: c, w: c.width, h: c.height, mod: 'selfomaton'}; cancelAnimationFrame(raf); draw();
    if($('soShowResult').checked && last){ $('kResult').src = monoToCanvas(last).toDataURL('image/png'); $('kResult').hidden = false; }
    if(printerReady() && !SO.kidNoPrint){ soStatus(SO.kid ? '🖨️' : 'Printing…', false); if(SO.kid) $('kPrinting').hidden = false; try{ await doPrint(last); } finally { $('kPrinting').hidden = true; } }
    else soStatus('Saved (no printer connected)', false);
    if($('soShowResult').checked) await sleep(4000);
    $('kResult').hidden = true;
    SO.coolUntil = Date.now() + (+$('soCool').value) * 1000;
  }catch(e){ log('Selfomaton: '+errStr(e), 'err'); soStatus('Oops, try again', true); }
  SO.busy = false; soTick();
}
function soStop(){
  SO.on = false; clearInterval(SO.timer);
  if(SO.stream){ SO.stream.getTracks().forEach(t => t.stop()); SO.stream = null; }
  try{ if(SO.wake) SO.wake.release(); }catch(_){} SO.wake = null;
  if(SO.savedCaption != null){ $('caption').value = SO.savedCaption; SO.savedCaption = null; }
  $('kiosk').hidden = true; document.body.classList.remove('kiosk-on');
  if(typeof kidEnd === 'function') kidEnd();
  schedule();
  log('Selfomaton stopped', 'ok');
}
$('btnSoReady').addEventListener('click', soStart);
$('btnKGo').addEventListener('click', soGo);
$('btnKExit').addEventListener('click', () => { $('kLockWho').textContent = ACCT.user ? ACCT.user.display : (CLOUD.user ? (CLOUD.display || 'your account') : 'the host'); $('kLockUser').value = CLOUD.username || (ACCT.user && ACCT.user.display) || ''; $('kLockPass').value = ''; $('kLockMsg').textContent = ''; $('kLock').hidden = false; });
$('btnKStay').addEventListener('click', () => { $('kLock').hidden = true; });
$('btnKExit').addEventListener('click', () => { const known = !!(($('kLockUser').value || '').trim()) || !!ACCT.user; $('kLockUser').hidden = known; setTimeout(() => { try{ $('kLockPass').focus(); }catch(_){} }, 50); });   /* Dec 9: only the password */
async function soUnlock(){
  /* V1.7.3 fix (owner report Dec 8): the FOTITAS account (cloud) password also unlocks, not only a device profile */
  const pw = $('kLockPass').value; $('kLockMsg').textContent = 'Checking…';
  let ok = false;
  try{ const rec = ACCT.user && await acctGet(ACCT.user.key); if(rec && await acctHash(pw, rec.salt) === rec.hash) ok = true; }catch(_){}
  /* Dec 8 fix: the username is typed (or pre-filled), so the account password works even when the app had no cloud session loaded */
  let why = '';
  if(!ok && pw){
    const u = ($('kLockUser').value || '').trim().toLowerCase(), emails = [];
    const typed = u ? (u.includes('@') ? u : u + '@' + CLOUD_USER_DOMAIN) : '';
    if(CLOUD.user && CLOUD.user.email){ if(!typed || typed === CLOUD.user.email.toLowerCase()) emails.push(CLOUD.user.email); else why = 'other account'; }
    else if(typed) emails.push(typed);   /* no cloud session on this device: the typed host account signs in */
    for(const email of [...new Set(emails)]){
      try{ const sb = await cloud(), r = await sb.auth.signInWithPassword({email, password: pw}); if(!r.error){ ok = true; break; } why = r.error.message || ''; }
      catch(e){ why = errStr(e); }
    }
  }
  if(!ok && !ACCT.user && !CLOUD.user && !pw) ok = true;   /* no account at all: nothing to check against */
  if(ok){ $('kLock').hidden = true; $('kLockMsg').textContent = ''; soStop(); }
  else $('kLockMsg').textContent = why === 'other account' ? 'Only the host account signed in on this device can unlock.' : /fetch|network|load failed/i.test(why) ? 'No internet: the account password needs a connection. Try again when online.' : 'Wrong username or password.';
}
$('btnKUnlock').addEventListener('click', soUnlock);
$('kLockPass').addEventListener('keydown', e => { if(e.key === 'Enter') soUnlock(); });
