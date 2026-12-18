
/* ===================== V1.8.4 (2026-12-14): clean start, Reset, session save, profile click-outside =====================
   allModsOff(): every image mod OFF (Funny Mirror, Optical, Sketch, Pixel Art, Doodle, Mask & Fawn, generated pictures).
   Called by Reset, after sign-in / cloud settings, and once at start-up, so nothing from the last visit comes back by itself.
   Session: the picture you are working on (+ its settings and the open mod) is saved on this device every few seconds.
   On the next start a pop-up asks "Continue where you left off?" (never restored without asking; Reset clears it). */
function allModsOff(){
  window.fotQuiet = Math.max(window.fotQuiet || 0, Date.now() + 400);
  try{ preFx = null; }catch(_){}
  try{ betaFx = null; }catch(_){}
  try{ activeZineSubTab = 'p3Sticker'; }catch(_){}
  try{ if(typeof PX !== 'undefined' && PX.on){ if(PX.live && typeof pxLiveStop === 'function') pxLiveStop(); pxPower(false); } }catch(_){}
  try{ if(typeof DP2_noKeep === 'function'){ DP2_noKeep(); dpShow(false); } document.body.classList.remove('doodling'); }catch(_){}
  try{ clearTimeout(MF.t); cancelAnimationFrame(MF.raf); MF.base = null; MF.lastOut = null; MF.hasMask = false; MF.maps = {}; MF.srcKey = null; MF.src = null; }catch(_){}
  try{ if(typeof SS !== 'undefined' && SS && SS.reset) SS.reset(); }catch(_){}
  try{ if(window.VID && VID.on) vidMode(false); }catch(_){}
  try{ if(src && src.mod){ src = null; last = null; blank(); } }catch(_){}
  try{ if(stream) liveFxStart(); }catch(_){}
  try{ modSwSync(); updTabDots(); }catch(_){}
}
/* start-up: whatever a saved profile or old setting did, the stage starts clean */
setTimeout(() => { if(!src) allModsOff(); }, 1200);

/* ---------- session: keep the work in progress ---------- */
const SESSION_KEY = ['\u0001session', 0];
let sessSig = '', sessEnc = null, sessBusy = false, sessOff = false; const sessIds = new WeakMap(); let sessN = 0;
const sessId = o => { if(!o || typeof o !== 'object') return 0; if(!sessIds.has(o)) sessIds.set(o, ++sessN); return sessIds.get(o); };
const sessHash = t => { let h = 0; for(let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return h; };
function sessionOpenCards(){ return [...document.querySelectorAll('#tabGrid > .tab-card.open, #lfGrid > .tab-card.open')].map(c => c.id).filter(Boolean); }
async function sessionSave(force){
  if(sessOff && $('fotiAsk').hidden) sessOff = false;   /* the pop-up was replaced by another one */
  if((sessBusy && !force) || sessOff || !last || !src) return;
  if(document.querySelector('#kiosk:not([hidden]), .pb-ov:not([hidden])')) return;
  const open = sessionOpenCards(), sig = [historyQueue.length, sessId(src), sessId(src && src.el), sessHash(JSON.stringify(collectForm())), open.join(','), rot, mirror, currentZoom, cropCx, cropCy, selectedStrips].join('|');
  if(!force && sig === sessSig) return;
  sessBusy = true;
  try{
    const it = snapshotState(); if(!it) return; it.t = Date.now();
    let o;   /* the picture is encoded once; only the settings change between saves */
    if(it.kind === 'image' && !it.mods && sessEnc && sessEnc.src === it.src) o = {t: it.t, ts: it.ts, label: it.label, form: it.form, st: it.st, kind: 'image', w: it.w, h: it.h, tags: [], cloud: null, src: sessEnc.data, thumb: sessEnc.thumb};
    else { o = await serializeItem(it); if(it.kind === 'image') sessEnc = {src: it.src, data: o.src, thumb: o.thumb}; }
    o.name = SESSION_KEY[0]; o.t = SESSION_KEY[1]; o.saved = Date.now(); o.open = open; o.user = (typeof ACCT !== 'undefined' && ACCT.user) ? ACCT.user.key : '';
    await idb('roll', 'readwrite', st => st.put(o)); sessSig = sig;
  }catch(e){ /* best effort: never disturb the work */ }
  finally{ sessBusy = false; }
}
async function sessionClear(){ sessSig = ''; sessEnc = null; try{ await idb('roll', 'readwrite', st => st.delete(SESSION_KEY)); }catch(_){} }
async function sessionGet(){ try{ return await idb('roll', 'readonly', st => st.get(SESSION_KEY)); }catch(_){ return null; } }
setInterval(() => { sessionSave(false); }, 5000);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden') sessionSave(true); });
window.addEventListener('pagehide', () => { sessionSave(true); });
async function sessionOffer(){
  const o = await sessionGet(); if(!o || !o.kind || !o.saved) return;
  if(Date.now() - o.saved > 1000 * 3600 * 24 * 14){ sessionClear(); return; }   /* older than two weeks: drop it */
  if(src) return;   /* already working on something */
  const me = (typeof ACCT !== 'undefined' && ACCT.user) ? ACCT.user.key : ''; if((o.user || '') !== me) return;   /* review: never offer another profile's picture */
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t);
  sessOff = true;
  fotiAsk('↩ ' + T('Continue where you left off?'), T('Your last picture and its settings were saved on this phone.'), [
    ['↩ ' + T('Continue'), async () => { sessOff = false; try{ const it = await deserializeItem(o); if(!it) return; await loadRollItem(it);
        (o.open || []).filter(id => { const c = $(id); return c && c.closest('#lfGrid'); }).forEach(id => { const c = $(id); const t = c.querySelector(':scope > .tab-toggle'); if(t && !c.classList.contains('open')) t.click(); });   /* review: only Look / Frame / Strip reopen; a mod reopened by a click would re-run and replace the restored picture */
        log('Session restored: back where you left off.', 'ok'); }catch(e){ log('Could not restore the last session: ' + errStr(e), 'err'); } }],
    ['✨ ' + T('Fresh start'), () => { sessOff = false; sessionClear(); }]]);
}
(function sessionWait(n){   /* after the welcome screens and the sign-in card */
  const busy = document.querySelector('.ob-ov, #acctOverlay:not([hidden]), .tour-ov, #fotiAsk:not([hidden])');
  if(busy && n < 120) return setTimeout(() => sessionWait(n + 1), 1000);
  setTimeout(sessionOffer, 600);
})(0);

/* ===================== V1.8.4 📚 SHORT STORY: one picture + one or two lines, as many as you like =====================
   MAKE mod. Output: one vertical strip (src.mod = 'story'), or each picture printed on its own with a wait in between. */
const SS = {items: [], printing: false, stop: false, reset(){ this.items = []; this.stop = true; ssRender(); }};
function ssThumb(el){ const c = document.createElement('canvas'), k = 144 / Math.max(el.width || el.naturalWidth, 1); c.width = 144; c.height = Math.max(1, Math.round((el.height || el.naturalHeight) * k)); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height); return c; }
function ssAddEl(el){ const c = fitCanvas(el, 1400); SS.items.push({el: c, t1: '', t2: '', th: ssThumb(c)}); ssRender(); ssApply(); }
function ssRender(){
  const box = $('ssList'); if(!box) return; box.innerHTML = ''; $('ssEmpty').hidden = SS.items.length > 0;
  SS.items.forEach((it, i) => { const r = document.createElement('div'); r.className = 'ss-item';
    const tx = document.createElement('div'); tx.className = 'ss-txt';
    const a = document.createElement('input'); a.maxLength = 60; a.placeholder = (i + 1) + ' · ' + (window.__i18n ? window.__i18n.tr('Line 1') : 'Line 1'); a.value = it.t1;
    const b = document.createElement('input'); b.maxLength = 60; b.placeholder = window.__i18n ? window.__i18n.tr('Line 2 (optional)') : 'Line 2 (optional)'; b.value = it.t2;
    let tm = 0; const upd = () => { it.t1 = a.value; it.t2 = b.value; clearTimeout(tm); tm = setTimeout(() => ssApply(true), 250); }; a.addEventListener('input', upd); b.addEventListener('input', upd);
    tx.append(a, b);
    const bt = document.createElement('div'); bt.className = 'ss-btns';
    [['↑', () => { if(i){ [SS.items[i - 1], SS.items[i]] = [SS.items[i], SS.items[i - 1]]; ssRender(); ssApply(true); } }], ['↓', () => { if(i < SS.items.length - 1){ [SS.items[i + 1], SS.items[i]] = [SS.items[i], SS.items[i + 1]]; ssRender(); ssApply(true); } }],
     ['✕', () => { SS.items.splice(i, 1); ssRender(); if(SS.items.length) ssApply(true); else modOff('tabStoryCard'); }]].forEach(([t, f]) => { const x = document.createElement('button'); x.type = 'button'; x.className = 'pill'; x.textContent = t; x.addEventListener('click', f); bt.appendChild(x); });
    r.append(it.th, tx, bt); box.appendChild(r); });
}
const ssFont = (px) => (LBL_FONTS[$('ssFont').value] || LBL_FONTS.typewriter || LBL_FONTS.mono).replace('{s}', Math.round(px));
function ssPanel(it, i){   /* one picture + its lines, W wide */
  const m = 10, iw = W - m * 2, shp = $('ssShape').value, src0 = it.el, sw = src0.width, sh = src0.height;
  const ar = shp === 'sq' ? 1 : shp === '43' ? 3 / 4 : shp === '34' ? 4 / 3 : sh / sw, ih = Math.round(iw * ar);
  const fs = +$('ssSize').value, meas = document.createElement('canvas').getContext('2d'); meas.font = ssFont(fs);
  const lines = []; [it.t1, it.t2].forEach(t => { t = (t || '').trim(); if(t) wrapCanvasText(meas, t, iw).forEach(l => lines.push(l)); });
  if($('ssNum').checked && !lines.length) lines.push('');
  const th = lines.length ? Math.round(lines.length * fs * 1.25 + 10) : 0, fr = $('ssFrame').value, film = fr === 'film' ? 16 : 0;
  const c = document.createElement('canvas'); c.width = W; c.height = ih + th + m * 2 + film * 2; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  const above = $('ssPos').value === 'above', iy = m + film + (above ? th : 0);
  const k = Math.max(iw / sw, ih / sh), cw = iw / k, ch = ih / k; x.drawImage(src0, (sw - cw) / 2, (sh - ch) / 2, cw, ch, m, iy, iw, ih);
  x.fillStyle = '#000'; x.strokeStyle = '#000';
  if(fr === 'thin' || fr === 'bold'){ x.lineWidth = fr === 'bold' ? 5 : 2; x.strokeRect(m + x.lineWidth / 2, iy + x.lineWidth / 2, iw - x.lineWidth, ih - x.lineWidth); }
  if(film){ x.fillRect(0, iy - film, W, film); x.fillRect(0, iy + ih, W, film); x.fillStyle = '#fff'; for(let px = 8; px < W; px += 22){ x.fillRect(px, iy - film + 4, 10, 8); x.fillRect(px, iy + ih + 4, 10, 8); } x.fillStyle = '#000'; }
  if($('ssNum').checked){ const ns = Math.max(14, Math.round(fs * .9)); x.font = 'bold ' + ns + 'px "Space Mono",monospace'; const t = String(i + 1), tw = x.measureText(t).width + 12; x.fillStyle = '#000'; x.fillRect(m, iy, tw, ns + 8); x.fillStyle = '#fff'; x.textBaseline = 'top'; x.fillText(t, m + 6, iy + 4); x.fillStyle = '#000'; }
  x.font = ssFont(fs); x.textBaseline = 'top'; x.textAlign = 'center';
  const ty = above ? m + film : iy + ih + film + 6; lines.forEach((l, j) => x.fillText(l, W / 2, ty + j * fs * 1.25, iw));
  return c;
}
function ssStrip(){
  const gap = Math.round(+$('ssGap').value * 8), ps = SS.items.map(ssPanel), h = ps.reduce((a, p) => a + p.height, 0) + gap * Math.max(0, ps.length - 1);
  const c = document.createElement('canvas'); c.width = W; c.height = Math.max(1, Math.min(h, (typeof PRINT_MAX_ROWS !== 'undefined' ? PRINT_MAX_ROWS : 24000))); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height);
  let y = 0; ps.forEach(p => { x.drawImage(p, 0, y); y += p.height + gap; if(gap){ x.setLineDash([4, 6]); x.strokeStyle = '#000'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, y - gap / 2); x.lineTo(W, y - gap / 2); x.stroke(); x.setLineDash([]); } });
  return c;
}
function ssApply(quiet){
  if(window.fotQuiet && Date.now() < window.fotQuiet) return;
  if(!SS.items.length){ $('ssMsg').textContent = window.__i18n ? window.__i18n.tr('Add a picture first.') : 'Add a picture first.'; return; }
  try{ if(stream) stopCam(); }catch(_){}
  const c = ssStrip(); sidewaysBanner = false; rot = 0; mirror = false; src = {el: c, w: c.width, h: c.height, mod: 'story', keepView: !!quiet}; draw(); try{ modSwSync(); }catch(_){}
  $('ssMsg').textContent = SS.items.length + ' × · ' + Math.round(c.height / 8 / 10) + ' cm';
  if(!quiet) scrollToStage();
}
$('ssAdd').addEventListener('click', async () => {
  if(stream && vid && vid.videoWidth){ const c = document.createElement('canvas'); c.width = vid.videoWidth; c.height = vid.videoHeight; c.getContext('2d').drawImage(vid, 0, 0); ssAddEl(c); log('Short story: picture ' + SS.items.length + ' taken from the camera', 'ok'); return; }
  $('ssFile').click(); });
$('ssFile').addEventListener('change', async e => { for(const f of [...e.target.files]){ try{ const u = URL.createObjectURL(f), im = new Image(); im.src = u; await im.decode(); ssAddEl(im); URL.revokeObjectURL(u); }catch(err){ log('Short story: could not read ' + f.name, 'err'); } } e.target.value = ''; });
$('ssAddCur').addEventListener('click', () => { const b = (src && src.mod === 'story') ? null : (src && src.el ? src.el : (lastPlainSrc && lastPlainSrc.el)); if(!b){ $('ssMsg').textContent = window.__i18n ? window.__i18n.tr('Open a photo first (Library or LIVE), then come back here.') : 'Open a photo first (Library or LIVE), then come back here.'; return; } ssAddEl(b); });
['ssShape', 'ssPos', 'ssFont', 'ssFrame', 'ssNum'].forEach(id => $(id).addEventListener('change', () => { if(SS.items.length) ssApply(true); }));
[['ssSize', 'ssSizeV', ''], ['ssGap', 'ssGapV', ' mm'], ['ssDelay', 'ssDelayV', ' s']].forEach(([a, b, u]) => $(a).addEventListener('input', () => { $(b).textContent = $(a).value + u; if(a !== 'ssDelay' && SS.items.length){ clearTimeout(SS.t); SS.t = setTimeout(() => ssApply(true), 150); } }));
$('ssStrip').addEventListener('click', () => { ssApply(); if(SS.items.length) $('btnPrint').click(); });
$('ssEach').addEventListener('click', async () => {
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t);
  if(SS.printing){ SS.stop = true; return; }
  if(!SS.items.length){ $('ssMsg').textContent = T('Add a picture first.'); return; }
  if(!printerReady()){ $('ssMsg').textContent = T('Connect the printer first (Bluetooth button).'); return; }
  SS.printing = true; SS.stop = false; $('ssEach').textContent = '■ ' + T('Stop');
  try{
    for(let i = 0; i < SS.items.length && !SS.stop; i++){
      const p = ssPanel(SS.items[i], i); sidewaysBanner = false; rot = 0; src = {el: p, w: p.width, h: p.height, mod: 'story'}; draw();
      while((isPrintingSessionActive || overheated) && !SS.stop) await new Promise(r => setTimeout(r, 500));   /* review: wait for the head, never skip a picture silently */
      if(SS.stop) break;
      $('ssMsg').textContent = T('Printing picture') + ' ' + (i + 1) + ' / ' + SS.items.length; await doPrint(last);
      while(isPrintingSessionActive && !SS.stop) await new Promise(r => setTimeout(r, 300));
      for(let w = +$('ssDelay').value; w > 0 && i < SS.items.length - 1 && !SS.stop; w--){ $('ssMsg').textContent = T('Next picture in') + ' ' + w + ' s'; await new Promise(r => setTimeout(r, 1000)); }
    }
    $('ssMsg').textContent = SS.stop ? T('Stopped.') : '✓ ' + T('All pictures printed.');
  } finally { SS.printing = false; $('ssEach').textContent = '🎞 ' + T('One picture at a time'); }
});
$('btnMasterStop').addEventListener('click', () => { SS.stop = true; });
document.querySelector('#tabStoryCard > .tab-toggle').addEventListener('click', () => setTimeout(() => { if(!$('tabStoryCard').classList.contains('open')) return;
  const fs = $('ssFont'), ref = $('lblFont'); if(ref && fs.options.length < 3){ const cur = fs.value; fs.innerHTML = ref.innerHTML; fs.value = [...fs.options].some(o => o.value === 'typewriter') ? 'typewriter' : (cur || fs.options[0].value); }
  if(SS.items.length && !(src && src.mod === 'story')) ssApply(true); }, 40));
MOD_ON.tabStoryCard = () => !!(src && src.mod === 'story'); try{ addModSwitch('tabStoryCard'); }catch(_){}

/* ===================== V1.8.4 🎬 VIDEO: tiny videos (15 s) with the live look and effects =====================
   Opening the mod starts LIVE; while it is ON the big Print button is ⏺ REC (tap again to stop). The countdown shows on the stage.
   Clips are kept on this device (IndexedDB "fotitasVideos", 20 max), listed in the mod and in the Roll (▶ Play). Export = share (iPhone: Save Video) or download. */
const VID = window.VID = {on: false, list: []};
const vdb = () => new Promise((res, rej) => { const r = indexedDB.open('fotitasVideos', 1); r.onupgradeneeded = () => r.result.createObjectStore('v', {keyPath: 'id'}); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function vdbDo(mode, fn){ const db = await vdb(); return new Promise((res, rej) => { const t = db.transaction('v', mode), st = t.objectStore('v'); const q = fn(st); t.oncomplete = () => { db.close(); res(q && q.result); }; t.onerror = () => { db.close(); rej(t.error); }; t.onabort = () => { db.close(); rej(t.error || new Error('storage full')); }; }); }   /* review: a full quota aborts: fall back to share/download */
async function vidAll(){ try{ return (await vdbDo('readonly', st => st.getAll())) || []; }catch(_){ return []; } }
function vidPoster(){ const fx = $('liveFxCv'), s0 = fx && !fx.hidden ? fx : vid, w = s0.videoWidth || s0.width, h = s0.videoHeight || s0.height; if(!w) return null; const c = document.createElement('canvas'), k = Math.min(1, 640 / Math.max(w, h)); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(s0, 0, 0, c.width, c.height); return c; }
async function vidKeep(blob, file){
  const id = 'v' + Date.now(), poster = VID.poster || vidPoster(), pUrl = poster ? poster.toDataURL('image/jpeg', .8) : '';
  await vdbDo('readwrite', st => st.put({id, blob, file, type: blob.type, t: Date.now(), poster: pUrl, secs: VID.secs || 15}));
  const all = (await vidAll()).sort((a, b) => b.t - a.t); for(const o of all.slice(20)) await vdbDo('readwrite', st => st.delete(o.id));   /* keep the last 20 */
  if(poster){ try{ const c = document.createElement('canvas'), k = Math.min(1, 192 / poster.width, 152 / poster.height); c.width = Math.round(poster.width * k); c.height = Math.round(poster.height * k); const x = c.getContext('2d'); x.drawImage(poster, 0, 0, c.width, c.height); x.fillStyle = '#000a'; x.beginPath(); x.arc(c.width / 2, c.height / 2, 18, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(c.width / 2 - 6, c.height / 2 - 10); x.lineTo(c.width / 2 + 11, c.height / 2); x.lineTo(c.width / 2 - 6, c.height / 2 + 10); x.fill();
    historyQueue.unshift({t: Date.now(), ts: new Date().toTimeString().slice(0, 5), form: collectForm(), st: {rot: 0, mirror: false, zoom: 100, cx: .5, cy: .5, cvw: 1, cvh: 1, side: false, strips: 1, active: 0, gap: false, look: currentLookKey, custom: lookCustom}, w: poster.width, h: poster.height, kind: 'image', src: {el: poster, w: poster.width, h: poster.height}, frames: null, mods: null, mono: null, thumb: c, label: '🎬 Video', video: id});
    while(historyQueue.length > ROLL_MAX) historyQueue.pop(); renderHistory(); }catch(_){} }
  VID.poster = null; await vidListRender(); vidPlay(id); log('🎬 Video kept in My videos and the Roll (▶ Play).', 'ok');
}
async function vidListRender(){
  const box = $('vidList'); if(!box) return; const all = (await vidAll()).sort((a, b) => b.t - a.t); box.innerHTML = ''; $('vidNone').hidden = all.length > 0;
  all.forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill vid-th'; b.innerHTML = '<img alt=""><b></b>'; b.querySelector('img').src = o.poster || ''; b.querySelector('b').textContent = '▶ ' + Math.round(o.secs || 15) + ' s'; b.addEventListener('click', () => vidPlay(o.id)); box.appendChild(b); });
}
function vidPlayerEl(){
  let p = $('vidPlayer'); if(p) return p;
  p = document.createElement('div'); p.id = 'vidPlayer'; p.className = 'vid-player'; p.hidden = true;
  p.innerHTML = '<video playsinline controls loop></video><div class="row"><button type="button" class="pill" data-v="save">⬇ Download</button><button type="button" class="pill" data-v="share">↗ Share / camera roll</button><button type="button" class="pill" data-v="del">🗑</button><button type="button" class="pill" data-v="x">✕ Close</button></div>';
  const host = $('paperSheet').parentElement; if(getComputedStyle(host).position === 'static') host.style.position = 'relative'; host.appendChild(p);
  p.addEventListener('click', async e => { const b = e.target.closest('[data-v]'); if(!b) return; const o = VID.cur; const a = b.dataset.v;
    if(a === 'x'){ vidClose(); return; }
    if(!o) return;
    if(a === 'save'){ const l = document.createElement('a'); l.href = URL.createObjectURL(o.blob); l.download = o.file; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 8000); }
    if(a === 'share'){ try{ const f = new File([o.blob], o.file, {type: o.type || o.blob.type}); if(navigator.canShare && navigator.canShare({files: [f]})){ await navigator.share({files: [f], title: 'FOTITAS'}); return; } }catch(err){ if(err && err.name === 'AbortError') return; } const l = document.createElement('a'); l.href = URL.createObjectURL(o.blob); l.download = o.file; document.body.appendChild(l); l.click(); l.remove(); }
    if(a === 'del'){ fotiAsk('🗑 ' + (window.__i18n ? window.__i18n.tr('Delete this video?') : 'Delete this video?'), '', [['🗑 ' + (window.__i18n ? window.__i18n.tr('Delete') : 'Delete'), async () => { await vdbDo('readwrite', st => st.delete(o.id)); const i = historyQueue.findIndex(it => it.video === o.id); if(i >= 0){ historyQueue.splice(i, 1); renderHistory(); } vidClose(); vidListRender(); }, 'danger'], ['Cancel']]); }
  });
  return p;
}
async function vidPlay(id){
  const all = await vidAll(), o = all.find(v => v.id === id); if(!o){ log('That video is not on this device any more.', 'warn'); return; }
  const p = vidPlayerEl(), v = p.querySelector('video'); if(VID.url) URL.revokeObjectURL(VID.url); VID.url = URL.createObjectURL(o.blob); VID.cur = o; v.src = VID.url; p.hidden = false; try{ await v.play(); }catch(_){} scrollToStage();
}
function vidClose(){ const p = $('vidPlayer'); if(!p) return; const v = p.querySelector('video'); try{ v.pause(); }catch(_){} p.hidden = true; }
function vidCountEl(){ let c = $('vidCount'); if(c) return c; c = document.createElement('div'); c.id = 'vidCount'; c.className = 'vid-count'; c.hidden = true; const host = $('paperSheet').parentElement; if(getComputedStyle(host).position === 'static') host.style.position = 'relative'; host.appendChild(c); return c; }
{ const _vb = vrBadge; vrBadge = function(n){ _vb.apply(this, arguments); const c = vidCountEl(); c.hidden = n === null; if(n !== null){ c.textContent = n + ' s'; VID.secs = 15 - n; } const pb = $('btnPrint'); if(VID.on && pb){ pb.dataset.vrec = n === null ? '' : '1'; } }; }
function vidMode(on){
  VID.on = on; document.body.classList.toggle('vid-mode', on);
  if(on){ vidClose(); if(!stream){ try{ startCam(); }catch(_){} } vidListRender(); log('🎬 Video mode: tap the red ⏺ button to record (15 s max).', 'ok'); }
  else { if(VR.rec) vrStop(); try{ liveShutterSync(); }catch(_){} }
  try{ modSwSync(); }catch(_){}
}
/* the big button records while the mod is on (capture phase: before the normal print / shot handlers) */
['btnPrint', 'btnShot'].forEach(id => { const b = $(id); if(b) b.addEventListener('click', e => { if(!VID.on) return; e.stopImmediatePropagation(); e.preventDefault();
  if(VR.rec){ vrStop(); return; } if(!stream){ startCam(); return; } VID.poster = vidPoster(); vrStart(null, 'live'); }, true); });
setInterval(() => { if(!VID.on) return; const pb = $('btnPrint'); if(pb){ pb.disabled = false; const t = pb.querySelector('span:not(.star-edge)') || pb; const want = VR.rec ? '⏹ STOP' : '⏺ REC'; if(t.textContent !== want) t.textContent = want; } }, 400);
document.querySelector('#tabVideoCard > .tab-toggle').addEventListener('click', () => setTimeout(() => { if($('tabVideoCard').classList.contains('open') && !VID.on) vidMode(true); }, 40));
{ const _mo = modOff; modOff = function(id){ if(id === 'tabVideoCard'){ vidMode(false); try{ updPrint(); }catch(_){} } return _mo.apply(this, arguments); }; }
$('btnPbCard').addEventListener('click', () => { if(VID.on){ vidMode(false); try{ updPrint(); }catch(_){} } }, true);
vidListRender();

/* ===================== V1.8.4 🎨 MY SKIN: your own look (ROOT mod) =====================
   A skin = a base theme + overrides (CSS variables on <html>, one generated <style id="skinStyle">). Pictures are kept small (≤ 1280 px JPEG).
   Stored in localStorage "fotitasSkin" (current) and "fotitasSkins" (up to 6 saved). Export / import as .json. */
const SKIN_KEYS = ['base', 'bg', 'card', 'fg', 'line', 'acc', 'bgImg', 'bgFit', 'bgOp', 'tex', 'texImg', 'texOp', 'rad', 'sh', 'bw', 'font', 'tile', 'icon'];
let SKIN = {}; try{ SKIN = JSON.parse(localStorage.getItem('fotitasSkin') || '{}') || {}; }catch(_){ SKIN = {}; }
try{ SKIN = skinClean(SKIN); }catch(_){ SKIN = {}; }
const SKIN_TEX = {grain: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
  dots: 'radial-gradient(#000 1px, transparent 1.6px) 0 0/10px 10px', grid: 'linear-gradient(#0003 1px, transparent 1px) 0 0/16px 16px, linear-gradient(90deg, #0003 1px, transparent 1px) 0 0/16px 16px',
  lines: 'repeating-linear-gradient(0deg, #0003 0 1px, transparent 1px 22px)', scan: 'repeating-linear-gradient(0deg, #0004 0 1px, transparent 1px 3px)'};
function skinSmall(file, max){ return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .82)); }; im.onerror = () => rej(new Error('not an image')); im.src = u; }); }
/* review: an imported skin keeps only known keys with values from our own lists (no remote images, no CSS tricks) */
function skinClean(o){ const sk = {}, opt = id => [...$(id).options].map(x => x.value), themes = [...document.querySelectorAll('#stylePanel button[data-theme]')].map(b => b.dataset.theme);
  const num = (v, a, b) => Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : undefined;
  ['bg', 'card', 'fg', 'line', 'acc'].forEach(k => { if(typeof o[k] === 'string' && /^#[0-9a-f]{3,8}$/i.test(o[k])) sk[k] = o[k]; });
  if(themes.includes(o.base)) sk.base = o.base;
  [['bgFit', 'skBgFit'], ['tex', 'skTex'], ['rad', 'skRad'], ['sh', 'skSh'], ['bw', 'skBw'], ['font', 'skFont'], ['tile', 'skTile']].forEach(([k, id]) => { if(o[k] != null && opt(id).includes(String(o[k]))) sk[k] = String(o[k]); });
  [['bgOp', 10, 100], ['texOp', 5, 80], ['icon', 70, 160]].forEach(([k, a, b]) => { const v = num(o[k], a, b); if(v !== undefined && o[k] != null) sk[k] = v; });
  ['bgImg', 'texImg'].forEach(k => { const v = o[k]; if(typeof v === 'string' && v.length < 3e6 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)) sk[k] = v; });
  return sk; }
function skinApply(){
  const R = document.documentElement, S = SKIN;
  if(S.base){ try{ setTheme(S.base, true); }catch(_){} }
  [['--bg', S.bg], ['--card', S.card], ['--fg', S.fg], ['--line', S.line], ['--accent', S.acc]].forEach(([k, v]) => { if(v) R.style.setProperty(k, v); else R.style.removeProperty(k); });
  let css = '';
  if(S.bgImg){ const fit = S.bgFit || 'cover', op = (S.bgOp || 100) / 100;
    css += 'body{background-image:linear-gradient(rgba(255,255,255,' + (1 - op).toFixed(2) + '),rgba(255,255,255,' + (1 - op).toFixed(2) + ')),url(' + S.bgImg + ')!important;background-attachment:fixed!important;' + (fit === 'tile' ? 'background-size:auto,320px!important;background-repeat:repeat!important;' : fit === 'top' ? 'background-size:auto,100% auto!important;background-repeat:no-repeat!important;background-position:top center!important;' : 'background-size:auto,cover!important;background-position:center!important;') + '}'; }
  const tex = S.tex === 'mine' && S.texImg ? 'url(' + S.texImg + ')' : (Object.prototype.hasOwnProperty.call(SKIN_TEX, S.tex) ? SKIN_TEX[S.tex] : '');
  R.classList.toggle('skin-tex', !!tex); if(tex){ R.style.setProperty('--skTex', tex); R.style.setProperty('--skTexOp', ((S.texOp || 25) / 100).toFixed(2)); }
  const btn = '.pill,button.pill,.tab-toggle,.zinester-print,.icon-only,.card,.comm-card';
  if(S.rad !== undefined && S.rad !== ''){ css += S.rad === 'blob' ? btn + '{border-radius:22px 8px 18px 10px / 10px 18px 8px 22px!important}' : btn + '{border-radius:' + (+S.rad) + 'px!important}'; }
  if(S.sh){ css += btn + '{box-shadow:' + ({none: 'none', hard: '3px 3px 0 var(--line)', soft: '0 4px 14px rgba(0,0,0,.18)', glow: '0 0 0 2px var(--accent),0 0 14px var(--accent)'}[S.sh]) + '!important}'; }
  if(S.bw !== undefined && S.bw !== ''){ css += btn + '{border-width:' + (+S.bw) + 'px!important}'; }
  if(S.font){ css += 'body,button,input,select,textarea{font-family:' + S.font + '!important}'; }
  if(S.tile === 'filled') css += '#tabGrid>.tab-card>.tab-toggle{background:color-mix(in srgb,var(--accent) 22%,var(--card))!important}';
  if(S.tile === 'sticker') css += '#tabGrid>.tab-card:not(.open)>.tab-toggle{transform:rotate(-1.5deg)}#tabGrid>.tab-card:nth-child(even):not(.open)>.tab-toggle{transform:rotate(1.8deg)}#tabGrid>.tab-card>.tab-toggle{box-shadow:3px 3px 0 var(--line)!important;border-width:3px!important}';
  if(S.tile === 'glass') css += '#tabGrid>.tab-card>.tab-toggle{background:color-mix(in srgb,var(--card) 55%,transparent)!important;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}';
  if(S.tile === 'flat') css += '#tabGrid>.tab-card>.tab-toggle{box-shadow:none!important;border-left-width:2px!important}';
  if(S.icon && +S.icon !== 100) css += '#tabGrid>.tab-card>.tab-toggle .ti{font-size:' + (+S.icon / 100 * 1.3).toFixed(2) + 'em!important}#tabGrid>.tab-card>.tab-toggle .ti svg{transform:scale(' + (+S.icon / 100).toFixed(2) + ')}';
  let st = $('skinStyle'); if(!st){ st = document.createElement('style'); st.id = 'skinStyle'; document.head.appendChild(st); } st.textContent = css;
  try{ localStorage.setItem('fotitasSkin', JSON.stringify(SKIN)); }catch(e){ log('My skin: this device is out of space (try a smaller picture).', 'err'); }
}
function skinUI(){
  const sel = $('skBase'); if(!sel.options.length){ document.querySelectorAll('#stylePanel button[data-theme]').forEach(b => { const o = document.createElement('option'); o.value = b.dataset.theme; o.textContent = b.textContent.trim(); sel.appendChild(o); }); }
  let cur = 'zine'; try{ cur = localStorage.getItem('fotitasTheme') || 'zine'; }catch(_){} sel.value = SKIN.base || cur;
  const cs = getComputedStyle(document.documentElement), hex = v => { v = (v || '').trim(); if(/^#[0-9a-f]{6}$/i.test(v)) return v; if(/^#[0-9a-f]{3}$/i.test(v)) return '#' + [...v.slice(1)].map(c => c + c).join(''); const m = v.match(/\d+/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('') : '#000000'; };
  [['skBg', '--bg'], ['skCard', '--card'], ['skFg', '--fg'], ['skLine', '--line'], ['skAcc', '--accent']].forEach(([id, k]) => { $(id).value = hex(cs.getPropertyValue(k)); });
  $('skBgFit').value = SKIN.bgFit || 'cover'; $('skBgOp').value = SKIN.bgOp || 100; $('skBgOpV').textContent = $('skBgOp').value + '%'; $('skTex').value = SKIN.tex || 'none'; $('skTexOp').value = SKIN.texOp || 25; $('skTexOpV').textContent = $('skTexOp').value + '%';
  ['rad', 'sh', 'bw', 'font', 'tile'].forEach(k => { const e = $('sk' + k[0].toUpperCase() + k.slice(1)); if(e) e.value = SKIN[k] || ''; }); $('skIcon').value = SKIN.icon || 100; $('skIconV').textContent = $('skIcon').value + '%';
  skinSavedRender();
}
function skinSavedRender(){ const box = $('skSaved'); box.innerHTML = ''; let L = []; try{ L = JSON.parse(localStorage.getItem('fotitasSkins') || '[]') || []; }catch(_){}
  L.forEach((k, i) => { const w = document.createElement('span'); w.className = 'kit-pill'; const a = pillBtn(k.name || 'Skin ' + (i + 1)); a.addEventListener('click', () => { SKIN = Object.assign({}, k.skin); skinApply(); skinUI(); log('🎨 Skin: ' + (k.name || ''), 'ok'); });
    const x = pillBtn('✕'); x.addEventListener('click', () => { L.splice(i, 1); try{ localStorage.setItem('fotitasSkins', JSON.stringify(L)); }catch(_){} skinSavedRender(); }); w.append(a, x); box.appendChild(w); }); }
$('skBase').addEventListener('change', () => { SKIN = {base: $('skBase').value}; skinApply(); skinUI(); });   /* a new base starts clean */
[['skBg', 'bg'], ['skCard', 'card'], ['skFg', 'fg'], ['skLine', 'line'], ['skAcc', 'acc']].forEach(([id, k]) => $(id).addEventListener('input', () => { SKIN[k] = $(id).value; skinApply(); }));
[['skRad', 'rad'], ['skSh', 'sh'], ['skBw', 'bw'], ['skFont', 'font'], ['skTile', 'tile'], ['skBgFit', 'bgFit'], ['skTex', 'tex']].forEach(([id, k]) => $(id).addEventListener('change', () => { SKIN[k] = $(id).value; if(k === 'tex' && SKIN.tex === 'mine' && !SKIN.texImg){ $('skFile').dataset.for = 'tex'; $('skFile').click(); } skinApply(); }));
[['skBgOp', 'bgOp', '%'], ['skTexOp', 'texOp', '%'], ['skIcon', 'icon', '%']].forEach(([id, k, u]) => $(id).addEventListener('input', () => { SKIN[k] = +$(id).value; $(id + 'V').textContent = $(id).value + u; skinApply(); }));
$('skBgPick').addEventListener('click', () => { $('skFile').dataset.for = 'bg'; $('skFile').click(); });
$('skTexPick').addEventListener('click', () => { $('skFile').dataset.for = 'tex'; $('skFile').click(); });
$('skBgNone').addEventListener('click', () => { delete SKIN.bgImg; skinApply(); });
$('skFile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if(!f) return; try{ const forTex = $('skFile').dataset.for === 'tex', d = await skinSmall(f, forTex ? 512 : 1280);
    if(forTex){ SKIN.texImg = d; SKIN.tex = 'mine'; $('skTex').value = 'mine'; } else SKIN.bgImg = d; skinApply(); }catch(err){ log('My skin: ' + errStr(err), 'err'); } });
$('skSave').addEventListener('click', () => { let L = []; try{ L = JSON.parse(localStorage.getItem('fotitasSkins') || '[]') || []; }catch(_){} const name = ($('skName').value || '').trim() || ('Skin ' + (L.length + 1));
  L = L.filter(k => k.name !== name); L.unshift({name, skin: Object.assign({}, SKIN)}); L = L.slice(0, 6); try{ localStorage.setItem('fotitasSkins', JSON.stringify(L)); log('🎨 Skin saved: ' + name, 'ok'); }catch(_){ log('My skin: this device is out of space (use smaller pictures).', 'err'); } skinSavedRender(); });
$('skExport').addEventListener('click', () => { const b = new Blob([JSON.stringify({magic: 'FOTITAS-SKIN', version: 1, name: ($('skName').value || 'my skin'), skin: SKIN})], {type: 'application/json'}), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'fotitas-skin.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
$('skImport').addEventListener('click', () => $('skJson').click());
$('skJson').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if(!f) return; try{ const o = JSON.parse(await f.text()); if(o.magic !== 'FOTITAS-SKIN' || typeof o.skin !== 'object') throw new Error('not a FOTITAS skin');
    const sk = skinClean(o.skin);
    SKIN = sk; skinApply(); skinUI(); log('🎨 Skin imported: ' + (o.name || ''), 'ok'); }catch(err){ log('My skin: ' + errStr(err), 'err'); } });
$('skReset').addEventListener('click', () => { const b = SKIN.base; SKIN = b ? {base: b} : {}; skinApply(); skinUI(); });
document.querySelector('#tabSkinCard > .tab-toggle').addEventListener('click', () => setTimeout(() => { if($('tabSkinCard').classList.contains('open')) skinUI(); }, 40));
$('stylePanel').addEventListener('click', e => { if(e.target.closest('button[data-theme]') && Object.keys(SKIN).length){ SKIN = {}; skinApply(); } }, true);   /* picking a plain theme in the profile drops the skin */
if(Object.keys(SKIN).length) skinApply();

/* ===================== V1.8.5 ☁ AUTO-SAVE THE ROLL TO THE CLOUD (owner 2026-12-15) =====================
   Signed in + switch on (👤 profile, default on): every new Roll picture goes to Free Cloud SD in the background,
   and older Roll pictures without ☁ follow, newest first, one at a time, until the cloud is full (then it stops and says so once). */
const AUTOC = {q: [], busy: false, full: false, warned: false};
const autoCloudOn = () => { try{ return localStorage.getItem('fotitasAutoCloud') !== '0'; }catch(_){ return true; } };
function autoCloudQueue(it, preview){ if(!it || it.cloud || it.video || AUTOC.q.some(x => x.it === it)) return; AUTOC.q.push({it, preview}); autoCloudRun(); }
async function autoCloudRun(){
  if(AUTOC.busy || AUTOC.full || !autoCloudOn() || !(typeof CLOUD !== 'undefined' && CLOUD.user)) return;
  const job = AUTOC.q.shift(); if(!job) return; AUTOC.busy = true;
  try{ const it = job.it; if(!it.cloud && historyQueue.includes(it)){
      const path = await cloudUploadCanvas(rollItemCanvas(it), rollTags(it), cloudItemSettings(it), job.preview || (it.mono ? cloudMonoCanvas(it) : it.thumb), true);
      if(path){ it.cloud = path; renderHistory(); } } }
  catch(e){ if(e && e.full || /row-level|policy|full/i.test(errStr(e))){ AUTOC.full = true; AUTOC.q = []; if(!AUTOC.warned){ AUTOC.warned = true; log('☁ Free Cloud is full (10 MB): auto-save paused. Your Roll keeps everything on this phone.', 'warn'); } }
    else log('☁ Auto-save: ' + errStr(e), 'warn'); }
  finally{ AUTOC.busy = false; setTimeout(autoCloudRun, 1200); }
}
{ const _sh = saveToHistory; saveToHistory = function(img){ const n = historyQueue.length, top = historyQueue[0]; const r = _sh.apply(this, arguments);
    try{ if(historyQueue[0] && historyQueue[0] !== top && autoCloudOn()) autoCloudQueue(historyQueue[0], img && img.mono ? cloudMonoCanvas(img) : null); }catch(_){} void n; return r; }; }
setInterval(() => { if(!autoCloudOn() || AUTOC.full || AUTOC.busy || !(typeof CLOUD !== 'undefined' && CLOUD.user)) return; historyQueue.filter(it => !it.cloud && !it.video).forEach(it => autoCloudQueue(it)); }, 30000);   /* older pictures, newest first */
{ const box = $('prefTourNext') && $('prefTourNext').closest('.pref-row'); if(box){ const row = document.createElement('div'); row.className = 'pref-row'; row.innerHTML = '<label class="chk" style="margin-top:0"><input type="checkbox" id="prefAutoCloud"> ☁ Auto-save my Roll to my cloud (while there is space)</label>'; box.after(row);
  $('prefAutoCloud').checked = autoCloudOn(); $('prefAutoCloud').addEventListener('change', e => { try{ localStorage.setItem('fotitasAutoCloud', e.target.checked ? '1' : '0'); }catch(_){} AUTOC.full = false; AUTOC.warned = false; if(e.target.checked) autoCloudRun(); }); } }
{ const _cr = cloudRender; cloudRender = async function(){ AUTOC.full = false; return _cr.apply(this, arguments); }; }   /* after deleting in My cloud, try again */

/* ---------- Community: Ideas & challenges in one tab ---------- */
{ const sw = $('ideasSwitch'); if(sw && $('commTools')) $('commTools').after(sw); if(sw) sw.addEventListener('click', e => { const b = e.target.closest('[data-is]'); if(!b) return; COMM.ideasSub = b.dataset.is; COMM.gallery = 'ideas'; commRender(); }); }

/* ---------- profile: a tap outside the card closes it ---------- */
{ const ao = $('acctOverlay'); if(ao) ao.addEventListener('click', e => { if(e.target !== ao) return; ao.hidden = true; try{ if(!ACCT.user && !(typeof CLOUD !== 'undefined' && CLOUD.user)) localStorage.setItem('fotitaGuest', '1'); }catch(_){} }); }
