'use strict';
/* ====================== V1.7.3 (Dec 8): Camera Roll — tags, cloud, "only on this device" warning, send to Zine Maker ====================== */
const ROLL_TAG = {blend: 'face blend', artlib: 'art library', dexp: 'double exposure', stereo: 'stereoscopic', fresco: 'mural', 'zine-page': 'zines', zine8: 'zines', pixel: 'pixel art', booth: 'strips', scan: 'scanline', weird: 'endless', collage: 'decoupage', optic: 'optical',
  sticker: 'sticker sheets', receipt: 'receipts', smear: 'time smear', ascii: 'ascii', sketch: 'sketches', haiku: 'haiku', morph: 'morph', doodle: 'doodles', mirror: 'funny mirror'};
function rollAutoTags(it){ const m = it.src && it.src.mod, t = []; if(m === 'beta' && it.src.bm) t.push(ROLL_TAG[it.src.bm] || it.src.bm); else if(m && ROLL_TAG[m]) t.push(ROLL_TAG[m]); else if(it.kind === 'fresco') t.push('mural'); else t.push('photos'); return t; }
function rollTags(it){ return [...new Set([...(it.autoTags || rollAutoTags(it)), ...(it.tags || [])])]; }
let rollFilter = 'all', rollShowCloud = false;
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
/* one cloud picture = <name>.png (the look, shown) + <name>.src.webp|jpg (the source, SD, for re-editing) + <name>.json (settings) */
async function cloudUploadCanvas(sc, tags, settings, preview, quiet){
  if(!CLOUD.user){ if(!quiet){ log('Sign in to your FOTITAS account (👤) to use your cloud.', 'err'); acctShow(); } return null; }
  const sd = await cloudSdBlob(sc), ext = sd.type === 'image/webp' ? '.webp' : '.jpg';
  const look = preview ? await new Promise(r => preview.toBlob(r, 'image/png')) : null;
  const sb = await cloud(), base = CLOUD.user.id + '/' + cloudId() + cloudTagSuffix(tags), path = look ? base + '.png' : base + ext;
  const meta = settings ? new Blob([JSON.stringify(Object.assign({fotitas_cloud: 1, sd: true}, settings))], {type: 'application/json'}) : null;
  const total = sd.size + (look ? look.size : 0) + (meta ? meta.size : 0);
  if(!CLOUD.admin){ const used = sbOk(await sb.rpc('cloud_used')) || 0; if(used + total > CLOUD_LIMIT){ const e = new Error('your Free Cloud SD is full (' + mb(used) + ' of 10 MB). Delete something first.'); e.full = true; throw e; } }
  if(look){ sbOk(await sb.storage.from('cloud').upload(path, look, {contentType: 'image/png', upsert: false})); sbOk(await sb.storage.from('cloud').upload(base + '.src' + ext, sd, {contentType: sd.type, upsert: true})); }
  else sbOk(await sb.storage.from('cloud').upload(path, sd, {contentType: sd.type, upsert: false}));
  if(meta){ try{ sbOk(await sb.storage.from('cloud').upload(base + '.json', meta, {contentType: 'application/json', upsert: true})); }catch(e){ if(!quiet) log('Cloud: the picture is saved, its settings could not be (' + errStr(e) + ').', 'warn'); } }
  if(!quiet) log('☁ Free Cloud SD: ' + mb(total) + ' (look + ' + (ext === '.webp' ? 'WebP' : 'JPEG') + ' source). The HD picture stays in your Roll.', 'ok');
  return path;
}
const cloudItemSettings = it => (it && it.kind === 'image' && it.form) ? {form: it.form, st: it.st, label: it.label || '', hd: [it.w || 0, it.h || 0]} : null;
/* rollToCloud: src/library/sync.js */
async function rollCloudList(box){
  try{
    const sb = await cloud(), uid = CLOUD.user.id, files = (sbOk(await sb.storage.from('cloud').list(uid, {limit: 200, sortBy: {column: 'created_at', order: 'desc'}})) || []).filter(f => f.name && f.id && !/\.json$|\.src\./.test(f.name));
    const local = new Set(historyQueue.map(i => i.cloud).filter(Boolean)), only = files.filter(f => !local.has(uid + '/' + f.name)); if(!only.length) return;
    const urls = sbOk(await sb.storage.from('cloud').createSignedUrls(only.map(f => uid + '/' + f.name), 3600)) || [];
    const h = document.createElement('p'); h.className = 'bhint'; h.style.gridColumn = '1/-1'; h.textContent = '☁ Only in your cloud (' + only.length + ')'; box.appendChild(h);
    only.forEach((f, i) => { const u = urls[i] && urls[i].signedUrl; if(!u) return; const w = document.createElement('div'); w.className = 'hitem';
      const im = document.createElement('img'); im.src = u; im.style.cssText = 'width:100%;aspect-ratio:4/3;object-fit:contain;background:#fff'; const sy = document.createElement('span'); sy.className = 'hsync'; sy.textContent = '☁'; sy.title = 'In your cloud only';
      const ld = document.createElement('button'); ld.textContent = 'Load'; ld.addEventListener('click', async () => { try{ const b = sbOk(await sb.storage.from('cloud').download(uid + '/' + f.name)); const c = await blobToCanvas(b); if(stream || slitActive) stopCam(); src = {el: c, w: c.width, h: c.height}; rot = 0; draw(); scrollToStage(); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } });
      w.append(im, sy, ld); box.appendChild(w); });
  }catch(e){ const t = document.createElement('p'); t.className = 'bhint'; t.textContent = 'Cloud: ' + errStr(e); box.appendChild(t); }
}
/* Dec 8 evening: small in-page choice box (no browser pop-ups: they are unreliable in Bluefy) */
function rollAsk(anchor, text, choices){   /* Dec 9: a real pop-up now */
  return fotiAsk('', text, choices.map(([l, f, c]) => [l, f, c === 'cap-start' ? 'primary' : c === 'comm-report' ? 'danger' : c]));
}
function rollAskOld(anchor, text, choices){
  document.querySelectorAll('.roll-ask').forEach(e => e.remove());
  const b = document.createElement('div'); b.className = 'roll-ask'; const t = document.createElement('p'); t.textContent = text; b.appendChild(t);
  const row = document.createElement('div'); row.className = 'row';
  choices.forEach(([label, fn, cls]) => { const k = pillBtn(label, cls || ''); k.addEventListener('click', () => { b.remove(); if(fn) fn(); }); row.appendChild(k); });
  b.appendChild(row); anchor.appendChild(b); try{ b.scrollIntoView({block: 'nearest', behavior: 'smooth'}); }catch(_){}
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
function renderHistory(){
  const box = $('histList'), bar = $('rollTags'), warn = $('rollWarn');
  box.innerHTML = ''; bar.innerHTML = '';
  let signed = false; try{ signed = !!CLOUD.user; }catch(_){}
  const unsynced = historyQueue.filter(i => !i.cloud).length;
  warn.hidden = !historyQueue.length || (signed && !unsynced);
  $('rollWarnTxt').textContent = '⚠ ' + (unsynced === historyQueue.length ? 'ONLY stored on this device.' : unsynced + ' of ' + historyQueue.length + ' only on this device.');
  $('rollCloudRow').hidden = false; $('rollCloudOn').checked = rollShowCloud && signed;
  if(!historyQueue.length && !(rollShowCloud && signed)){
    box.innerHTML = '<span style="color:var(--mut);font-size:12px">Saved or printed images appear here with ALL their settings. Tap Load to get one back exactly as it was.</span>';
    return;
  }
  const all = [...new Set(historyQueue.flatMap(rollTags))].sort();
  if(all.length){ ['all', ...all].forEach(t => { const b = pillBtn(t === 'all' ? 'All' : t); b.classList.toggle('active', rollFilter === t); b.addEventListener('click', () => { rollFilter = t; renderHistory(); }); bar.appendChild(b); }); }
  if(rollFilter !== 'all' && !all.includes(rollFilter)) rollFilter = 'all';
  historyQueue.filter(it => rollFilter === 'all' || rollTags(it).includes(rollFilter)).forEach(it => {
    const wrap = document.createElement('div'); wrap.className = 'hitem';
    const cv = document.createElement('canvas'); cv.width = it.thumb.width; cv.height = it.thumb.height;
    cv.getContext('2d').drawImage(it.thumb, 0, 0);
    const sy = document.createElement('span'); sy.className = 'hsync'; sy.textContent = rollBadge(it); sy.title = it.cloud ? 'Also in your cloud' : 'Only on this device';
    const hk = document.createElement('div'); hk.className = 'hk'; hk.textContent = it.label + ' · ' + it.ts;
    const tg = document.createElement('div'); tg.className = 'htags'; tg.textContent = rollTags(it).map(t => '#' + t.replace(/ /g, '')).join(' ');
    const bt = document.createElement('div'); bt.className = 'hbtns';
    const btn = document.createElement('button'); btn.textContent = 'Load'; btn.addEventListener('click', () => rollLoadAsked(it, wrap)); bt.appendChild(btn);
    if(it.video && typeof vidPlay === 'function'){ const pv = document.createElement('button'); pv.textContent = '▶ Play'; pv.title = 'Play the video'; pv.addEventListener('click', () => vidPlay(it.video)); bt.prepend(pv); }   /* V1.8.4 videos in the Roll */
    if(signed && typeof youStar === 'function'){ const gb = document.createElement('button'); gb.textContent = '☆'; gb.title = 'Share it and put it in the gallery on your public profile'; armed(gb, 'Public?', () => youStar(rollItemCanvas(it), rollTags(it), gb)); bt.appendChild(gb); }
    if(signed && !it.cloud){ const cb = document.createElement('button'); cb.textContent = '☁ Send'; cb.title = 'Send to your cloud'; cb.addEventListener('click', () => rollToCloud(it, cb)); bt.appendChild(cb); }
    if(typeof panoOpen === 'function' && panoOpen()){ const mb = document.createElement('button'); mb.textContent = '🧩 To mural'; mb.title = 'Add as the next Mural frame';
      mb.addEventListener('click', () => { const c = rollItemCanvas(it); if(c && addPanoCanvas(c)) log('Mural frame #'+panoFrames.length+' from the roll', 'ok'); }); bt.appendChild(mb); }
    if(window.z8IsOpen && window.z8IsOpen() && window.z8Cook){ const zb = document.createElement('button'); zb.textContent = '📖 To zine'; zb.title = 'Send to the Zine Maker page';
      zb.addEventListener('click', () => rollAsk(wrap, 'Send which version to the zine page?', [
        ['✨ Edited (final print look)', async () => { if(src){ saveToHistory(null, true); log('Your current work was saved to the roll first.', 'ok'); } await loadRollItem(it); viewRaw = false; await new Promise(r => setTimeout(r, 400)); const c = (typeof cookCanvas === 'function' && cookCanvas()) || rollItemCanvas(it); window.z8Cook(c); }, 'cap-start'],
        ['Raw photo', () => window.z8Cook(rollItemCanvas(it))], ['Cancel', null]]));
      bt.appendChild(zb); }
    const x = document.createElement('button'); x.className = 'hx'; x.textContent = '✕'; x.title = 'Remove from the roll';
    x.addEventListener('click', () => rollAsk(wrap, 'Delete this picture from the roll?' + (it.cloud ? ' (the cloud copy stays)' : ' It is only on this device: it will be gone.'), [['🗑 Delete', () => { const k = historyQueue.indexOf(it); if(k >= 0) historyQueue.splice(k, 1); renderHistory(); }, 'comm-report'], ['Keep', null]]));
    wrap.append(cv, sy, hk, tg, bt, x); box.appendChild(wrap);
  });
  if(rollShowCloud && signed) rollCloudList(box);
}
$('btnClearHist').addEventListener('click', () => fotiAsk('Delete the whole roll?', 'Every picture only on this device will be gone.', [['🗑 Delete all', () => rollClear(), 'danger'], ['Cancel']]));
$('rollWarnQ').addEventListener('click', () => { $('rollWarnMore').hidden = !$('rollWarnMore').hidden; });
$('rollCloudOn').addEventListener('change', () => { let ok = false; try{ ok = !!CLOUD.user; }catch(_){} if($('rollCloudOn').checked && !ok){ $('rollCloudOn').checked = false; log('Sign in to your FOTITAS account (👤) to see your cloud pictures here.', 'warn'); acctShow(); return; } rollShowCloud = $('rollCloudOn').checked; renderHistory(); });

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
    const parts = ['{"magic":"FOTITAS-ROLL","version":1,"app":"FOTITAS V1.7.3 BETA","created":' + JSON.stringify(new Date().toISOString()) + ',"items":['];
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

