'use strict';
/* ROLL AND CLOUD, PART 1 (docs/ROLL-CLOUD-FIX.md §4): no picture is lost, none is uploaded twice.
   Each Roll picture has a fixed id (cid), written to the phone BEFORE the upload and used as the file name in the cloud. An upload that stops half-way goes on
   where it stopped; one that finished is remembered on the phone. The server has no UPDATE rule for the cloud: "already exists" = done.
   Fields on a Roll item (saved in IndexedDB "fotita", still version 1, and in .fotitas files):
     cid    fixed id          look   the print look made when the picture was saved ({m, w, h} dots, or {d} PNG)
     cloud  "<user>/<name>"   adopt  older picture: look for its copy in the cloud first      local  stays on this phone (made while signed out)
   Plain script, loaded after legacy/. Replaces acctSyncRoll and the auto-save queue of V1.8.5. */
{
  const T = s => (window.__i18n ? window.__i18n.tr(s) : s), dirty = new Set(), KEEP_MAX = 40;
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  window.cloudId = uuid;   /* the server accepts only these names: older versions uploaded doubles under time names */
  let loading = 0, during = [], chain = Promise.resolve(); const parked = new Set();   /* parked: on the phone's disk, not on screen */
  /* the signed-in cloud account, only when the Roll on screen is really that account's */
  const mine = () => !loading && CLOUD.user && ACCT.user && ACCT.user.key === 'cloud:' + CLOUD.user.id ? CLOUD.user.id : null;
  const acctUid = () => ACCT.user && String(ACCT.user.key).startsWith('cloud:') ? ACCT.user.key.slice(6) : null;   /* also offline */
  const inCloud = (it, uid) => !!it.cloud && String(it.cloud).startsWith(uid + '/');
  const touch = it => { dirty.add(it); acctSoon(); };

  /* ---- the item file ---- */
  const FIELDS = ['cid', 'look', 'adopt', 'local'], PIC = ['bypass', 'inColor'];   /* PIC: a picture that is already dots, or in colour, stays so */
  { const s = serializeItem; serializeItem = async function(it){ const o = await s.apply(this, arguments); FIELDS.forEach(k => { if(it[k]) o[k] = it[k]; }); if(o.src && it.src) PIC.forEach(k => { if(it.src[k]) o.src[k] = true; }); return o; }; }
  { const d = deserializeItem; deserializeItem = async function(o){ const it = await d.apply(this, arguments); if(it){ FIELDS.forEach(k => { if(o[k]) it[k] = o[k]; }); if(o.src && it.src) PIC.forEach(k => { if(o.src[k]) it.src[k] = true; }); } return it; }; }

  /* ---- phone: one save at a time; a change during a save starts another round ---- */
  let running = null, again = false;
  async function round(){
    const name = ACCT.user && ACCT.user.key, saved = ACCT.saved; if(!name || loading) return;
    const other = () => ACCT.saved !== saved;   /* signed out or another account meanwhile: stop, touch nothing */
    for(const it of historyQueue.slice()){
      if(!historyQueue.includes(it)) continue;
      try{
        if(!saved.has(it.t)){ dirty.delete(it); const o = await serializeItem(it); o.name = name; o.t = it.t; if(other()) return; await idb('roll', 'readwrite', st => st.put(o)); saved.add(it.t); }
        else if(dirty.has(it)){   /* small change: the stored picture itself is not encoded again */
          dirty.delete(it); const o = await idb('roll', 'readonly', st => st.get([name, it.t])); if(other()) return;
          if(o){ FIELDS.concat('cloud').forEach(k => { if(it[k]) o[k] = it[k]; else delete o[k]; }); await idb('roll', 'readwrite', st => st.put(o)); } }
      }catch(e){ dirty.add(it); log('Profile: saving a Roll picture failed: ' + errStr(e), 'err'); }
      if(other()) return;
    }
    for(const t of Array.from(saved)){ if(other()) return; if(!historyQueue.some(i => i.t === t)){ await idb('roll', 'readwrite', st => st.delete([name, t])); saved.delete(t); } }
  }
  window.acctSyncRoll = function(){
    if(running){ again = true; return running; }
    running = (async () => { try{ do{ again = false; await round(); } while(again); }catch(e){ log('Profile: saving the Roll failed: ' + errStr(e), 'err'); } finally { running = null; } try{ acctInfo(); }catch(_){} })();
    return running;
  };

  /* ---- the print look, kept from the moment the picture was saved; never the small thumbnail ---- */
  function lookOf(img){
    if(img && img.mono && img.w && img.h) return {m: packMono(img.mono), w: img.w, h: img.h};
    const c = img && img.color; if(!c || !c.width) return null;
    const k = Math.min(1, 768 / c.width), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.max(1, Math.round(c.height * k)); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return {d: o.toDataURL('image/png')};
  }
  async function lookCanvas(it){ if(it.look && it.look.m) return cloudMonoCanvas({mono: unpackMono(it.look.m, it.look.w * it.look.h), w: it.look.w, h: it.look.h}); if(it.look && it.look.d) return canvasFrom(await loadImgEl(it.look.d)); return it.mono ? cloudMonoCanvas(it) : null; }

  /* ---- cloud ---- */
  /* its complete copy was seen in the cloud a moment ago: the only case in which the app itself may take a picture off the phone */
  const sure = it => { const uid = acctUid(), s = uid && index && index.uid === uid && Date.now() - index.at < 120000 && inCloud(it, uid) && !it.part && index.sets.get(stemOf(it.cloud)); return !!(s && s.png); };
  window.rollCloud = {sure, uid: () => mine(), stem: p => stemOf(p), box: () => box(), touch: it => touch(it), lookOf: i => lookOf(i), lookCanvas: it => lookCanvas(it), sets: () => index && index.uid === mine() ? index.sets : null, read: () => cloudIndex(mine(), true),
    used: () => index && index.uid === mine() ? [...index.sets.values()].reduce((n, s) => n + sizeOf(s.png) + sizeOf(s.src) + sizeOf(s.json), 0) + index.other : null};
  const box = async () => (await cloud()).storage.from('cloud');
  async function listAll(uid){ const b = await box(), out = []; for(let at = 0;; at += 1000){ const p = sbOk(await b.list(uid, {limit: 1000, offset: at, sortBy: {column: 'name', order: 'asc'}})) || []; out.push(...p); if(p.length < 1000) return out; } }
  /* what is really in the cloud, read once per sign-in: {name: {png, src, json}} */
  let index = null, reading = null;   /* the list on screen stays until the new one is complete; two questions at the same time are one */
  function cloudIndex(uid, fresh){ if(!uid) return Promise.reject(new Error('not signed in')); if(reading && reading.uid === uid) return reading.p; if(!fresh && index && index.uid === uid) return Promise.resolve(index.sets);
    const r = {uid, late: []}; reading = r; r.p = readIndex(uid, r.late).finally(() => { if(reading === r) reading = null; }); return r.p; }
  async function readIndex(uid, late){ const sets = new Map(), marks = new Map(historyQueue.map(it => [it, it.cloud])); let other = 0;
    for(const f of await listAll(uid)){ const m = /^(.*?)(\.src\.[a-z]+|\.json|\.[a-z]+)$/i.exec(f.name || ''); if(!m) continue; const s = sets.get(m[1]) || {}, k = m[2].startsWith('.src.') ? 'src' : m[2] === '.json' ? 'json' : 'png'; if(s[k]) other += sizeOf(s[k]); s[k] = f; sets.set(m[1], s); }
    if(!sets.size && [...marks].some(([it, c]) => c && inCloud(it, uid)) && sbOk(await (await cloud()).rpc('cloud_used')) !== 0) throw new Error('the cloud answered with an empty list, not trusted');   /* an expired sign-in looks like this; only the count of the server proves that it is really empty */
    if(mine() !== uid) throw new Error('signed out while reading');
    late.forEach(([stem, set]) => { if(set) sets.set(stem, set); else sets.delete(stem); });   /* sent or deleted here while the list was on its way */
    index = {uid, sets, other, at: Date.now()}; if(AUTOC.full && rollCloud.used() < CLOUD_LIMIT * .97) AUTOC.full = AUTOC.warned = false;   /* room again */
    /* a mark without its picture (deleted on another device or in an older version): no longer "in the cloud", and not sent again by itself */
    historyQueue.forEach(it => { if(!inCloud(it, uid) || marks.get(it) !== it.cloud) return; const s = sets.get(stemOf(it.cloud)); if(!s || !s.png){ it.cloud = null; it.local = true; touch(it); } else it.part = !s.src && it.kind === 'image'; });
    renderHistory(); return sets; }
  const stemOf = p => String(p).split('/').pop().replace(/(\.src)?\.[a-z]+$/i, '');
  const sizeOf = f => (f && f.metadata && f.metadata.size) || 0, bytes = async b => new Uint8Array(await new Response(b).arrayBuffer().catch(() => b.arrayBuffer()));
  const equal = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const metaOf = it => { const s = cloudItemSettings(it), pic = {}; if(s && it.src) PIC.forEach(k => { if(it.src[k]) pic[k] = true; }); if(Object.keys(pic).length) s.pic = pic; return s ? new Blob([JSON.stringify(Object.assign({fotitas_cloud: 1, sd: true}, s))], {type: 'application/json'}) : null; };
  /* older pictures were uploaded under other names: same settings and same photo, byte for byte = that is its copy */
  async function adopt(it, uid, sd, meta){
    if(!meta) return null; const sets = await cloudIndex(uid);
    const like = [...sets.values()].filter(s => s.png && s.src && s.json && sizeOf(s.src) === sd.size && sizeOf(s.json) === meta.size).sort((a, b) => sizeOf(b.png) - sizeOf(a.png)); if(!like.length) return null;
    const b = await box(), A = await bytes(sd), M = await bytes(meta), get = async f => bytes(sbOk(await b.download(uid + '/' + f.name)));
    for(const s of like) if(equal(M, await get(s.json)) && equal(A, await get(s.src))) return uid + '/' + s.png.name;
    return null;
  }
  const already = e => /already exists|duplicate|\b23505\b|\b409\b/i.test(errStr(e) + ' ' + ((e && (e.statusCode || e.code)) || ''));
  async function put(it){
    const uid = mine(); if(!uid || wiping || it.video) return null; if(inCloud(it, uid) && !it.part) return it.cloud;
    if(!it.cid){ it.cid = uuid(); touch(it); } await acctSyncRoll();   /* the id is on the phone before anything is sent */
    if(mine() !== uid) return null;
    const sd = await cloudSdBlob(rollItemCanvas(it)), meta = metaOf(it), b = await box(), size = {}, done = p => { { const S = stemOf(p), at = new Date(it.t).toISOString(), now = (index && index.uid === uid && index.sets.get(S)) || {}, f = (e, n) => ({name: S + e, created_at: at, metadata: {size: n || 0}}); note(uid, S, {png: now.png || f('.png', size.png), src: now.src || (sd && f('.src' + (sd.type === 'image/webp' ? '.webp' : '.jpg'), sd.size)), json: now.json || (meta && f('.json', meta.size))}); rollUsage(); } it.cloud = p; it.adopt = false; it.wait = false; it.part = false; it.tries = 0; touch(it); return p; };
    const gone = () => mine() === uid && !loading && !historyQueue.some(o => o === it || o.cid === it.cid);   /* deleted while it was being sent */
    if(it.adopt !== false && !it.part){ const p = await adopt(it, uid, sd, meta); if(p) return done(p); it.adopt = false; touch(it); }
    const old = it.part && it.cloud ? stemOf(it.cloud) : null, key = old || it.cid;   /* part: its photo file is missing in the cloud, send it under the same name */
    const found = sbOk(await b.list(uid, {limit: 100, search: key})) || [], have = found.map(f => f.name).filter(n => old ? stemOf(n) === old : n.startsWith(key));
    const stem = have.length ? stemOf(have[0]) : it.cid + cloudTagSuffix(rollTags(it)), send = [];
    if(!have.includes(stem + '.png')){ const cv = await lookCanvas(it); if(!cv){ it.wait = true; return null; } send.push([stem + '.png', await new Promise(r => cv.toBlob(r, 'image/png'))]); size.png = send[0][1].size; } else size.png = sizeOf(found.find(f => f.name === stem + '.png'));
    if(!have.some(n => n.startsWith(stem + '.src.'))) send.push([stem + '.src' + (sd.type === 'image/webp' ? '.webp' : '.jpg'), sd]);
    if(meta && !have.includes(stem + '.json')) send.push([stem + '.json', meta]);
    const total = send.reduce((s, x) => s + x[1].size, 0);
    if(send.length && !CLOUD.admin){ const used = sbOk(await (await cloud()).rpc('cloud_used')) || 0; if(used + total > CLOUD_LIMIT) throw Object.assign(new Error('your Free Cloud SD is full (' + mb(used) + ' of 10 MB). Delete something first.'), {full: true}); }
    for(const [n, blob] of send){ if(mine() !== uid || gone()) return null; try{ sbOk(await b.upload(uid + '/' + n, blob, {contentType: blob.type, upsert: false})); }catch(e){ if(!already(e)) throw e; } }
    if(gone()){ await cloudRemove(uid + '/' + stem + '.png'); return null; }
    return done(uid + '/' + stem + '.png');
  }
  const busy = new Map(), upload = it => { let p = busy.get(it); if(!p){ p = put(it).finally(() => busy.delete(it)); busy.set(it, p); } return p; };   /* a tap and the auto-save never send the same picture side by side */

  /* ---- auto-save, one by one, newest first ---- */
  const waiting = uid => historyQueue.find(it => !it.video && !it.local && !it.wait && !(it.retry > Date.now()) && (!inCloud(it, uid) || it.part));
  /* the server said no: really full, or a sign-in that ended (looks the same from here) */
  async function isFull(e){ if(e && e.full) return true; if(!/row-level|policy/i.test(errStr(e))) return false; try{ const n = sbOk(await (await cloud()).rpc('cloud_used')); return !CLOUD.admin && n >= CLOUD_LIMIT; }catch(_){ return false; } }
  let pause = 0, misses = 0;   /* the list could not be read: wait longer each time */
  window.autoCloudRun = async function(){
    if(Date.now() < pause || AUTOC.busy || AUTOC.full || !autoCloudOn()) return; const uid = mine(); if(!uid || (!waiting(uid) && index && index.uid === uid)) return;
    AUTOC.busy = true; let it = null;
    try{ await cloudIndex(uid); misses = 0; it = mine() === uid && waiting(uid); if(it) await upload(it); renderHistory(); }
    catch(e){ if(await isFull(e)){ AUTOC.full = true; renderHistory(); if(!AUTOC.warned){ AUTOC.warned = true; log('☁ Free Cloud is full (10 MB): auto-save paused. Your Roll keeps everything on this phone.', 'warn'); } }
      else { if(it){ it.tries = (it.tries || 0) + 1; it.retry = Date.now() + Math.min(3600000, 30000 * 2 ** (it.tries - 1)); } else pause = Date.now() + Math.min(3600000, 30000 * 2 ** misses++); log('☁ Auto-save: ' + errStr(e) + ' (tries again)', 'warn'); } }
    finally{ AUTOC.busy = false; setTimeout(autoCloudRun, 1200); }
  };
  setInterval(() => autoCloudRun(), 30000);
  window.rollToCloud = async function(it, btn){
    try{ if(btn){ btn.disabled = true; btn.textContent = '☁ …'; }
      if(!mine()){ log('Sign in to your FOTITAS account (👤) to use your cloud.', 'err'); acctShow(); }
      else { it.local = false; it.wait = false; if(!it.look && !it.mono){ await loadRollItem(it); await sleep(500); takeLook(it); } if(await upload(it)) log('☁ Sent to your cloud.', 'ok'); else log('Cloud: this picture could not be drawn. Open it once, then send it again.', 'err'); } }
    catch(e){ log('Cloud: ' + (!e.full && await isFull(e) ? 'your Free Cloud is full (10 MB).' : errStr(e)), 'err'); }
    renderHistory();
  };

  /* ---- a new picture; an older one that is opened gets its look ---- */
  const takeLook = it => { if(it.look || it.mono || it.video || !src || src !== it.src || !last || labelOn()) return; const l = lookOf(last); if(l){ it.look = l; it.wait = false; touch(it); autoCloudRun(); } };
  { const s = saveToHistory; saveToHistory = function(img){
      const before = historyQueue.slice(), r = s.apply(this, arguments), it = historyQueue[0]; if(!it || before.includes(it)) return r;
      while(historyQueue.some(o => o !== it && o.t === it.t)) it.t++;   /* the time is the key on the phone */
      it.cid = uuid(); const z = it.src && it.src.mod === 'zine8', raw = viewRaw && !stream && it.kind === 'image' && !z;
      it.look = z ? lookOf({color: it.src.el}) : raw ? lookOf({color: view}) : lookOf(img || last); if(raw) it.st.raw = true;   /* saved as you see it: with the filter, or the photo itself */
      if(it.look && it.look.m && !labelOn()){ const c = cloudMonoCanvas({mono: unpackMono(it.look.m, it.look.w * it.look.h), w: it.look.w, h: it.look.h}), t = it.thumb, x = t.getContext('2d'), k = Math.min(192 / c.width, 152 / c.height, 1); t.width = Math.max(1, Math.round(c.width * k)); t.height = Math.max(1, Math.round(c.height * k)); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, t.width, t.height); }   /* the small picture = the print */
      /* the same print again is the same picture: no second one, on the phone or in the cloud */
      const same = o => o && o !== it && o.look && it.look && o.w === it.w && o.h === it.h && !!(o.st && o.st.raw) === raw && (it.look.m ? o.look.m === it.look.m : !!it.look.d && o.look.d === it.look.d), far = !stream && (!img || img === last) && window.rollOpened && rollOpened(it), twin = historyQueue.find(same) || (far && historyQueue.includes(far) ? far : null);
      if(twin || far){ historyQueue.splice(historyQueue.indexOf(it), 1); if(!twin) rollKeep(far); window.rollSaved = twin || far; if(!arguments[1]) toast(T('Already in your Roll')); renderHistory(); return r; }
      window.rollSaved = it; renderHistory(); if(loading) during.push(it);
      acctSoon(); setTimeout(autoCloudRun, 50); return r; }; }
  { const l = loadRollItem; loadRollItem = async function(it){ const r = await l.apply(this, arguments); if(it && !it.look && historyQueue.includes(it)) setTimeout(() => takeLook(it), 400); return r; }; }
  { const f = importRollFile; importRollFile = async function(){ const had = historyQueue.slice(), r = await f.apply(this, arguments);   /* the same picture imported twice stays one */
      const twin = it => had.some(o => o !== it && (it.cid ? o.cid === it.cid : o.t === it.t && o.label === it.label && o.w === it.w && o.h === it.h));
      for(let i = historyQueue.length - 1; i >= 0; i--) if(!had.includes(historyQueue[i]) && twin(historyQueue[i])) historyQueue.splice(i, 1);
      historyQueue.forEach(it => { if(had.includes(it)) return; while(historyQueue.some(o => o !== it && o.t === it.t)) it.t++; it.local = false; it.wait = false; older(it); });
      let out = 0; for(let i = historyQueue.length - 1; i >= 0 && historyQueue.length > ROLL_MAX; i--) if(!had.includes(historyQueue[i])){ historyQueue.splice(i, 1); out++; }   /* room for 30: what was already here is never pushed out by a file */
      if(out) log(out + ' older pictures of the file did not fit (30 in the Roll). They are still in the file.', 'warn');
      renderHistory(); return r; }; }
  const older = it => { if(it.cloud && !(acctUid() && inCloud(it, acctUid()))){ it.cloud = null; touch(it); }   /* a mark from another account */
    if(!it.cid && !it.video){ it.cid = uuid(); if(!it.cloud) it.adopt = true; touch(it); } };

  /* over 30: a picture whose complete cloud copy was seen in this session leaves the phone, oldest first. One that is nowhere else stays; past 40 it leaves the screen but stays on the disk, and comes back at the next start */
  window.rollTrim = function(safeOnly){
    const uid = acctUid(); if(!uid){ while(historyQueue.length > ROLL_MAX) historyQueue.pop(); return; }
    const last1 = ok => { for(let i = historyQueue.length - 1; i > 0; i--) if(ok(historyQueue[i])) return i; return -1; };
    while(historyQueue.length > ROLL_MAX){
      let i = last1(it => !it.video && sure(it)); if(i > 0){ historyQueue.splice(i, 1); continue; }
      if(safeOnly) return; if(index && Date.now() - index.at > 120000 && window.rollRefresh) setTimeout(() => rollRefresh(true), 0);   /* look again, then the ones that are safe can go */
      if(historyQueue.length <= KEEP_MAX) return;
      i = last1(it => (!inCloud(it, uid) || historyQueue.length > KEEP_MAX + 20) && ACCT.saved.has(it.t) && !dirty.has(it) && !busy.has(it)); if(i < 0) return;
      const t = historyQueue[i].t; ACCT.saved.delete(t); parked.add(t); historyQueue.splice(i, 1);
      if(parked.size === 1) log('The Roll shows 40 pictures. Older ones that are not in your cloud stay saved on this phone and come back when there is room.', 'warn');
    } };
  /* copies of a picture that are on the disk but not on screen (no room): deleted with it, and never kept twice */
  window.rollForget = (cid, stem) => { const name = ACCT.user && ACCT.user.key; if(!name) return Promise.resolve(); const on = new Set(historyQueue.map(i => i.t));
    return idb('roll', 'readwrite', st => { st.index('byName').openCursor(name).onsuccess = e => { const c = e.target.result; if(!c) return; const o = c.value; if(!on.has(o.t) && ((cid && o.cid === cid) || (stem && o.cloud && stemOf(o.cloud) === stem))){ parked.delete(o.t); ACCT.saved.delete(o.t); c.delete(); } c.continue(); }; }); };
  window.rollClear = () => { parked.forEach(t => ACCT.saved.add(t)); parked.clear(); historyQueue.length = 0; renderHistory(); };   /* "Delete the whole roll": the parked ones too */
  window.rollWipe = async name => { const keys = await idb('roll', 'readonly', st => st.index('byName').getAllKeys(name)); await idb('roll', 'readwrite', st => { (keys || []).forEach(k => st.delete(k)); }); };   /* account deleted: everything of it on this phone */
  /* deleted in My cloud or on the Community page: said so in the Roll, and not sent again by itself */
  window.cloudRemove = async p => { const s = p.replace(/\.[a-z]+$/i, ''), b = await box(), got = sbOk(await b.remove([p, s + '.src.webp', s + '.src.jpg', s + '.json'])) || [];   /* all files of one picture */
    if(!got.length){ const [uid, name] = p.split('/'); if(!(await isSigned()) || (sbOk(await b.list(uid, {limit: 100, search: stemOf(name)})) || []).some(f => stemOf(f.name) === stemOf(name))) throw new Error('the server did not delete it'); }   /* it answers "fine" also when nothing was deleted */
    AUTOC.full = false; cloudGone(p); };
  const isSigned = async () => { const d = sbOk(await (await cloud()).auth.getSession()); return !!(d && d.session); };
  /* account deleted: every private file, checked. Nothing is sent until cloudWipeEnd */
  let wiping = false;
  window.cloudWipe = async uid => { wiping = true; try{ await Promise.allSettled([...busy.values()]); const b = await box(); if(!(await isSigned())) throw new Error('not signed in');
    for(let left = await listAll(uid), n = Infinity; left.length; left = await listAll(uid)){ if(left.length >= n) throw new Error('your private pictures could not be removed. Try again.'); n = left.length; for(let i = 0; i < left.length; i += 200) sbOk(await b.remove(left.slice(i, i + 200).map(f => uid + '/' + f.name))); } index = null; } catch(e){ wiping = false; throw e; } };
  window.cloudWipeEnd = () => { wiping = false; index = null; };
  const note = (uid, stem, set) => { if(index && index.uid === uid) { if(set) index.sets.set(stem, set); else index.sets.delete(stem); } if(reading && reading.uid === uid) reading.late.push([stem, set]); };
  window.cloudGone = p => { note(String(p).split('/')[0], stemOf(p), null); historyQueue.forEach(it => { if(it.cloud && stemOf(it.cloud) === stemOf(p)){ it.cloud = null; it.local = true; touch(it); } }); renderHistory(); };

  /* ---- signing in: pictures made while signed out stay, and the person chooses ---- */
  { const a = acctLoad, load = async function(rec){
      if(ACCT.user) await acctSyncRoll(); const guest = ACCT.user ? [] : historyQueue.slice(); loading++; during = []; index = null; parked.clear();
      try{ return await a(rec); }
      finally{ loading--;
        if(!ACCT.user || ACCT.user.key !== rec.name) for(let i = historyQueue.length - 1; i >= 0; i--) if(!guest.includes(historyQueue[i]) && !during.includes(historyQueue[i])) historyQueue.splice(i, 1);   /* signed out while loading: that account's pictures do not stay on screen */
        historyQueue.forEach(older); const cloudy = String(rec && rec.name).startsWith('cloud:');
        const back = guest.filter(it => !historyQueue.includes(it)), late = during.filter(it => !historyQueue.includes(it) && !guest.includes(it)); during = [];
        back.concat(late).forEach(it => { while(historyQueue.some(o => o.t === it.t)) it.t++; if(!it.cid) it.cid = uuid(); historyQueue.push(it); });
        if(cloudy) guest.forEach(it => { it.local = true; touch(it); });   /* also when the phone's storage could not be read */
        historyQueue.sort((x, y) => y.t - x.t); renderHistory(); acctSoon();
        if(cloudy && guest.length) setTimeout(() => fotiAsk('🎞 ' + T('Pictures made before you signed in') + ': ' + guest.length, T('Add them to your account? They stay on this phone either way.'),
          [[T('Add to my account'), () => { guest.forEach(it => { it.local = false; touch(it); }); renderHistory(); autoCloudRun(); }], [T('Only on this phone')]]), 300);
        setTimeout(autoCloudRun, 1500); } };
    acctLoad = rec => { const p = chain.then(() => load(rec)); chain = p.catch(() => {}); return p; }; }   /* one account at a time: two loads never mix */

  window.rollBadge = it => it.cloud && acctUid() && inCloud(it, acctUid()) ? '☁✓' : mine() && !it.local && (AUTOC.full || it.wait) ? '📱 ' + T('not in your cloud') : '📱';
}
/* Sketch is drawn while the picture is shown: what is saved is the drawing, and opening a picture never puts the effects of before on it */
{ const s = snapshotState; snapshotState = function(){ const it = s.apply(this, arguments); if(it && it.kind === 'image' && betaFx && betaFx.mod === 'sketch' && !stream && STK.isOn('sketch')){ const el = STK.full(); it.src = {el, w: el.width, h: el.height, mod: 'sketched'}; it.label = 'Sketch'; it.autoTags = ['sketches']; } return it; }; }
