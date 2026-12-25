'use strict';
/* ====================== V1.7.3 (Dec 8): Camera Roll — tags, cloud, "only on this device" warning, send to Zine Maker ====================== */
const ROLL_TAG = {blend: 'face blend', artlib: 'art library', dexp: 'double exposure', stereo: 'stereoscopic', fresco: 'mural', 'zine-page': 'zines', zine8: 'zines', pixel: 'pixel art', booth: 'strips', scan: 'scanline', weird: 'endless', collage: 'decoupage', optic: 'optical',
  sticker: 'sticker sheets', receipt: 'receipts', smear: 'time smear', ascii: 'ascii', sketch: 'sketches', haiku: 'haiku', morph: 'morph', doodle: 'doodles', mirror: 'funny mirror'};
function rollAutoTags(it){ const m = it.src && it.src.mod, t = []; if(m === 'beta' && it.src.bm) t.push(ROLL_TAG[it.src.bm] || it.src.bm); else if(m && ROLL_TAG[m]) t.push(ROLL_TAG[m]); else if(it.kind === 'fresco') t.push('mural'); else t.push('photos'); return t; }
function rollTags(it){ return [...new Set([...(it.autoTags || rollAutoTags(it)), ...(it.tags || [])])]; }
let rollFilter = 'all';
function rollItemCanvas(it){
  if(it.kind === 'image' && it.src && it.src.el){ const [w, h] = dim(it.src.el), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(it.src.el, 0, 0); return c; }
  if(it.kind === 'bitmap'){ const c = document.createElement('canvas'); c.width = it.w; c.height = it.h; const x = c.getContext('2d'), id = x.createImageData(it.w, it.h); for(let i = 0; i < it.mono.length; i++){ const v = it.mono[i] ? 0 : 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; } x.putImageData(id, 0, 0); return c; }
  if(it.kind === 'fresco' && it.frames && it.frames[0]) return it.frames[0];
  return it.thumb;
}
/* V1.8.5 FREE CLOUD SD (owner 2026-12-15): the Roll on the phone keeps the HD picture; the cloud keeps a small copy
   (longest side 1024 px, WebP, or JPEG where WebP cannot be made, e.g. Safari) of the SOURCE picture + a small .json with its settings,
   so it can be brought back and re-edited. 10 MB per person (server policy fotitas_v185_free_cloud_sd). HD cloud + more space = paid plan (ROADMAP). */
const CLOUD_SD_PX = 1024;
async function cloudSdBlob(cv){
  const w0 = cv.width || cv.naturalWidth, h0 = cv.height || cv.naturalHeight, k = Math.min(1, CLOUD_SD_PX / Math.max(w0, h0, 1));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, c.width, c.height);
  let b = await new Promise(r => c.toBlob(r, 'image/webp', .82)); if(!b || b.type !== 'image/webp') b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
  if(!b) throw new Error('could not make the image'); return b;
}
/* the printed look (black & white dots, print size) as a small PNG: what the cloud SHOWS (owner 2026-12-15: effects must be visible) */
function cloudMonoCanvas(m){ if(!m || !m.mono || !m.w || !m.h) return null; const c = document.createElement('canvas'); c.width = m.w; c.height = m.h; const x = c.getContext('2d'), id = x.createImageData(m.w, m.h), d = id.data;
  for(let i = 0; i < m.mono.length; i++){ const v = m.mono[i] ? 0 : 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } x.putImageData(id, 0, 0); return c; }
const cloudItemSettings = it => (it && it.kind === 'image' && it.form) ? {form: it.form, st: it.st, label: it.label || '', hd: [it.w || 0, it.h || 0]} : null;
/* Dec 8 evening: small in-page choice box (no browser pop-ups: they are unreliable in Bluefy) */
function rollAsk(anchor, text, choices){   /* Dec 9: a real pop-up now */
  return fotiAsk('', text, choices.map(([l, f, c]) => [l, f, c === 'cap-start' ? 'primary' : c === 'comm-report' ? 'danger' : c]));
}
function workInProgress(){ return !!(src || last || stream || slitActive || (window.z8IsOpen && window.z8IsOpen())); }
async function rollLoadAsked(it, anchor){
  const go = async () => { viewRaw = false; try{ liveFxSync(); }catch(_){} await loadRollItem(it); viewRaw = false; try{ liveFxSync(); }catch(_){} draw && src && draw(); };
  let inRoll = false; try{ const f0 = JSON.stringify(collectForm()); inRoll = !stream && !!src && historyQueue.some(h => h.src && (h.src === src || h.src.el === src.el) && JSON.stringify(h.form) === f0); }catch(_){}
  if(!workInProgress() || inRoll){ go(); return; }   /* Dec 9: what is on stage is already in the roll = nothing to lose */
  rollAsk(anchor, 'Load this picture? What is on the stage now will be replaced (you lose the current work).', [
    ['💾 Save mine to the roll, then load', () => { try{ saveToHistory(null, false); }catch(_){} go(); }, 'cap-start'],
    ['Load without saving', go], ['Cancel', null]]);
}
function renderHistory(){}   /* the list: src/library/roll.js */
$('btnClearHist').addEventListener('click', () => fotiAsk('Delete the whole roll?', 'Every picture only on this device will be gone.', [['🗑 Delete all', () => rollClear(), 'danger'], ['Cancel']]));
$('rollWarnQ').addEventListener('click', () => { $('rollWarnMore').hidden = !$('rollWarnMore').hidden; });

/* ---- Roll file (.fotitas): JSON with the source images inside, so it can be exported and imported on any device ---- */
function encodeEl(el, w, h, maxSide){
  const sc = Math.min(1, Math.max(maxSide / Math.max(w, h), Math.sqrt(9e6 / (w * h))));   /* long thin images (Endless Weird) keep their detail */
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(el, 0, 0, c.width, c.height);
  return c.width * c.height <= 1.6e6 ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.9);
}
function packMono(m){
  const b = new Uint8Array((m.length + 7) >> 3);
  for(let i = 0; i < m.length; i++) if(m[i]) b[i >> 3] |= 0x80 >> (i & 7);
  let bin = ''; for(let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(bin);
}
function unpackMono(str, n){
  const bin = atob(str), m = new Uint8Array(n);
  for(let i = 0; i < n; i++) m[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
  return m;
}
async function loadImgEl(url){ const im = new Image(); im.src = url; await im.decode(); return im; }
function canvasFrom(im){ const c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; c.getContext('2d').drawImage(im, 0, 0); return c; }
const dim = e => [e.naturalWidth || e.width, e.naturalHeight || e.height];

async function serializeItem(it){
  const o = {t: it.t, ts: it.ts, label: it.label, form: it.form, st: it.st, kind: it.kind, w: it.w, h: it.h, tags: it.tags || [], cloud: it.cloud || null, video: it.video || null};
  if(it.kind === 'image'){ const [w, h] = dim(it.src.el); o.src = {data: encodeEl(it.src.el, w, h, 2600), opticLong: !!it.src.opticLong, mod: it.src.mod || null, bm: it.src.bm || null}; }
  else if(it.kind === 'fresco'){ o.frames = it.frames.map(f => encodeEl(f, f.width, f.height, 3000)); }
  else o.mono = packMono(it.mono);
  if(it.mods){ o.mods = {}; for(const k in it.mods){ const [w, h] = dim(it.mods[k]); o.mods[k] = encodeEl(it.mods[k], w, h, 1600); } }
  o.thumb = it.thumb.toDataURL('image/png');
  return o;
}
async function deserializeItem(o){
  const it = {t: o.t || Date.now(), ts: o.ts || '', label: o.label || 'Photo', form: o.form || {}, st: o.st || {}, kind: o.kind, w: o.w, h: o.h, src: null, frames: null, mods: null, mono: null, thumb: null, tags: Array.isArray(o.tags) ? o.tags : [], cloud: o.cloud || null, video: o.video || null};
  if(o.kind === 'image'){ const im = await loadImgEl(o.src.data); it.src = {el: im, w: im.naturalWidth, h: im.naturalHeight}; if(o.src.opticLong) it.src.opticLong = true; if(o.src.mod) it.src.mod = o.src.mod; if(o.src.bm) it.src.bm = o.src.bm; }
  else if(o.kind === 'fresco'){ it.frames = []; for(const d of o.frames) it.frames.push(canvasFrom(await loadImgEl(d))); }
  else if(o.kind === 'bitmap'){ it.mono = unpackMono(o.mono, o.w * o.h); }
  else return null;
  if(o.mods){ it.mods = {}; for(const k in o.mods) it.mods[k] = canvasFrom(await loadImgEl(o.mods[k])); }
  it.thumb = o.thumb ? canvasFrom(await loadImgEl(o.thumb)) : document.createElement('canvas');
  return it;
}
async function exportRoll(){
  if(!historyQueue.length){ log('The roll is empty, nothing to export.', 'err'); return; }
  try{
    const parts = ['{"magic":"FOTITAS-ROLL","version":1,"app":"FOTITAS","created":' + JSON.stringify(new Date().toISOString()) + ',"items":['];
    for(let i = 0; i < historyQueue.length; i++){
      $('info').textContent = 'Exporting roll ' + (i + 1) + ' / ' + historyQueue.length + '…';
      parts.push((i ? ',' : '') + JSON.stringify(await serializeItem(historyQueue[i])));
      await sleep(0);
    }
    parts.push(']}');
    const blob = new Blob(parts, {type: 'application/octet-stream'});
    const d = new Date(), p2 = n => String(n).padStart(2, '0');
    const fname = `fotitas-roll-${d.getFullYear()}${p2(d.getMonth()+1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}.fotitas`;
    const file = new File([blob], fname, {type: 'application/octet-stream'});
    if(isTouchDevice() && navigator.canShare && navigator.canShare({files: [file]})){   /* V1.7.3: computers just download */
      try{ await navigator.share({files: [file], title: 'FOTITAS roll'}); log('Roll exported ('+historyQueue.length+' items, '+Math.round(blob.size/1024)+' KB)','ok'); return; }
      catch(e){ if(e && e.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    log('Roll exported: '+fname+' ('+historyQueue.length+' items, '+Math.round(blob.size/1024)+' KB)','ok');
  }catch(e){ log('Roll export failed: '+errStr(e),'err'); }
}
async function importRollFile(f){
  if(!f) return;
  try{
    let d; try{ d = JSON.parse(await f.text()); }catch(_){ d = null; }
    if(!d || d.magic !== 'FOTITAS-ROLL' || !Array.isArray(d.items)){ log('Import failed: this is not a FOTITAS roll file.', 'err'); return; }
    let n = 0;
    for(const o of d.items){
      if(!memAllow(MEM_ITEM_EST, 'more Roll items (' + n + ' of ' + d.items.length + ' imported)')) break;
      $('info').textContent = 'Importing roll ' + (n + 1) + ' / ' + d.items.length + '…';
      const it = await deserializeItem(o); if(it){ historyQueue.push(it); n++; }
    }
    historyQueue.sort((a, b) => b.t - a.t);
    
    renderHistory();
    $('info').textContent = n + ' roll items imported.';
    log('Imported '+n+' roll items from '+f.name,'ok');
  }catch(e){ log('Roll import failed: '+errStr(e),'err'); }
}
$('btnRollExport').addEventListener('click', exportRoll);
$('btnRollImport').addEventListener('click', () => $('fRoll').click());
$('fRoll').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; importRollFile(f); });
renderHistory();

