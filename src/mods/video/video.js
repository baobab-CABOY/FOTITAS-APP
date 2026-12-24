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
    rollTrim(); renderHistory(); }catch(_){} }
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

