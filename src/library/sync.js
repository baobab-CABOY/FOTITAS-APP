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
  let loading = 0, during = [];
  /* the signed-in cloud account, only when the Roll on screen is really that account's */
  const mine = () => !loading && CLOUD.user && ACCT.user && ACCT.user.key === 'cloud:' + CLOUD.user.id ? CLOUD.user.id : null;
  const inCloud = (it, uid) => !!it.cloud && String(it.cloud).startsWith(uid + '/');
  const touch = it => { dirty.add(it); acctSoon(); };

  /* ---- the item file ---- */
  const FIELDS = ['cid', 'look', 'adopt', 'local'];
  { const s = serializeItem; serializeItem = async function(it){ const o = await s.apply(this, arguments); FIELDS.forEach(k => { if(it[k]) o[k] = it[k]; }); return o; }; }
  { const d = deserializeItem; deserializeItem = async function(o){ const it = await d.apply(this, arguments); if(it) FIELDS.forEach(k => { if(o[k]) it[k] = o[k]; }); return it; }; }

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
  const box = async () => (await cloud()).storage.from('cloud');
  async function listAll(uid){ const b = await box(), out = []; for(let at = 0;; at += 1000){ const p = sbOk(await b.list(uid, {limit: 1000, offset: at, sortBy: {column: 'name', order: 'asc'}})) || []; out.push(...p); if(p.length < 1000) return out; } }
  const sizeOf = f => (f && f.metadata && f.metadata.size) || 0, bytes = async b => new Uint8Array(await new Response(b).arrayBuffer().catch(() => b.arrayBuffer()));
  const equal = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const metaOf = it => { const s = cloudItemSettings(it); return s ? new Blob([JSON.stringify(Object.assign({fotitas_cloud: 1, sd: true}, s))], {type: 'application/json'}) : null; };
  /* older pictures were uploaded under other names: same settings and same photo, byte for byte = that is its copy */
  async function adopt(it, uid, sd, meta){
    if(!meta) return null; const sets = new Map();
    for(const f of await listAll(uid)){ const m = /^(.*?)(\.src\.[a-z]+|\.json|\.png)$/i.exec(f.name || ''); if(m){ const s = sets.get(m[1]) || {}; s[m[2][1] === 's' ? 'src' : m[2].slice(1)] = f; sets.set(m[1], s); } }
    const like = [...sets.values()].filter(s => s.png && s.src && s.json && sizeOf(s.src) === sd.size && sizeOf(s.json) === meta.size).sort((a, b) => sizeOf(b.png) - sizeOf(a.png)); if(!like.length) return null;
    const b = await box(), A = await bytes(sd), M = await bytes(meta), get = async f => bytes(sbOk(await b.download(uid + '/' + f.name)));
    for(const s of like) if(equal(M, await get(s.json)) && equal(A, await get(s.src))) return uid + '/' + s.png.name;
    return null;
  }
  const already = e => /exist|duplicate|23505|409/i.test(errStr(e) + ' ' + ((e && (e.statusCode || e.code)) || ''));
  async function put(it){
    const uid = mine(); if(!uid || it.video) return null; if(inCloud(it, uid)) return it.cloud;
    if(!it.cid) it.cid = uuid(); touch(it); await acctSyncRoll();   /* the id is on the phone before anything is sent */
    if(mine() !== uid) return null;
    const sd = await cloudSdBlob(rollItemCanvas(it)), meta = metaOf(it), b = await box(), done = p => { it.cloud = p; it.adopt = false; it.wait = false; touch(it); return p; };
    if(it.adopt){ const p = await adopt(it, uid, sd, meta); if(p) return done(p); it.adopt = false; touch(it); }
    const have = (sbOk(await b.list(uid, {limit: 100, search: it.cid})) || []).map(f => f.name).filter(n => n.startsWith(it.cid));
    const stem = have.length ? have[0].replace(/(\.src)?\.[a-z]+$/i, '') : it.cid + cloudTagSuffix(rollTags(it)), send = [];
    if(!have.includes(stem + '.png')){ const cv = await lookCanvas(it); if(!cv){ it.wait = true; return null; } send.push([stem + '.png', await new Promise(r => cv.toBlob(r, 'image/png'))]); }
    if(!have.some(n => n.startsWith(stem + '.src.'))) send.push([stem + '.src' + (sd.type === 'image/webp' ? '.webp' : '.jpg'), sd]);
    if(meta && !have.includes(stem + '.json')) send.push([stem + '.json', meta]);
    const total = send.reduce((s, x) => s + x[1].size, 0);
    if(send.length && !CLOUD.admin){ const used = sbOk(await (await cloud()).rpc('cloud_used')) || 0; if(used + total > CLOUD_LIMIT) throw Object.assign(new Error('your Free Cloud SD is full (' + mb(used) + ' of 10 MB). Delete something first.'), {full: true}); }
    for(const [n, blob] of send){ if(mine() !== uid) return null; try{ sbOk(await b.upload(uid + '/' + n, blob, {contentType: blob.type, upsert: false})); }catch(e){ if(!already(e)) throw e; } }
    return done(uid + '/' + stem + '.png');
  }
  const busy = new Map(), upload = it => { let p = busy.get(it); if(!p){ p = put(it).finally(() => busy.delete(it)); busy.set(it, p); } return p; };   /* a tap and the auto-save never send the same picture side by side */

  /* ---- auto-save, one by one, newest first ---- */
  const waiting = uid => historyQueue.find(it => !it.video && !it.local && !it.wait && !(it.retry > Date.now()) && !inCloud(it, uid));
  window.autoCloudRun = async function(){
    if(AUTOC.busy || AUTOC.full || !autoCloudOn()) return; const uid = mine(), it = uid && waiting(uid); if(!it) return;
    AUTOC.busy = true;
    try{ await upload(it); renderHistory(); }
    catch(e){ if((e && e.full) || /row-level|policy|\bfull\b/i.test(errStr(e))){ AUTOC.full = true; renderHistory(); if(!AUTOC.warned){ AUTOC.warned = true; log('☁ Free Cloud is full (10 MB): auto-save paused. Your Roll keeps everything on this phone.', 'warn'); } }
      else { it.retry = Date.now() + 30000; log('☁ Auto-save: ' + errStr(e) + ' (tries again)', 'warn'); } }
    finally{ AUTOC.busy = false; setTimeout(autoCloudRun, 1200); }
  };
  setInterval(() => autoCloudRun(), 30000);
  window.rollToCloud = async function(it, btn){
    try{ if(btn){ btn.disabled = true; btn.textContent = '☁ …'; }
      if(!mine()){ log('Sign in to your FOTITAS account (👤) to use your cloud.', 'err'); acctShow(); }
      else { it.local = false; it.wait = false; if(!it.look && !it.mono){ await loadRollItem(it); await sleep(500); takeLook(it); } if(await upload(it)) log('☁ Sent to your cloud.', 'ok'); else log('Cloud: this picture could not be drawn. Open it once, then send it again.', 'err'); } }
    catch(e){ log('Cloud: ' + (/row-level|policy/i.test(errStr(e)) ? 'your Free Cloud is full (10 MB).' : errStr(e)), 'err'); }
    renderHistory();
  };

  /* ---- a new picture; an older one that is opened gets its look ---- */
  const takeLook = it => { if(it.look || it.mono || it.video || !src || src !== it.src || !last || labelOn()) return; const l = lookOf(last); if(l){ it.look = l; it.wait = false; touch(it); autoCloudRun(); } };
  { const s = saveToHistory; saveToHistory = function(img){
      const before = historyQueue.slice(), r = s.apply(this, arguments), it = historyQueue[0]; if(!it || before.includes(it)) return r;
      while(historyQueue.some(o => o !== it && o.t === it.t)) it.t++;   /* the time is the key on the phone */
      it.cid = uuid(); const z = it.src && it.src.mod === 'zine8'; it.look = z ? lookOf({color: it.src.el}) : lookOf(img || last); if(loading) during.push(it);
      const gone = mine() ? before.filter(o => !historyQueue.includes(o) && !o.video && !inCloud(o, mine())) : [];   /* over 30: a picture that is nowhere else is not dropped */
      if(gone.length && historyQueue.length < KEEP_MAX){ historyQueue.push(...gone.slice(0, KEEP_MAX - historyQueue.length)); renderHistory(); }
      acctSoon(); setTimeout(autoCloudRun, 50); return r; }; }
  { const l = loadRollItem; loadRollItem = async function(it){ const r = await l.apply(this, arguments); if(it && !it.look && historyQueue.includes(it)) setTimeout(() => takeLook(it), 400); return r; }; }
  { const f = importRollFile; importRollFile = async function(){ const had = historyQueue.slice(), r = await f.apply(this, arguments);   /* the same picture imported twice stays one */
      const twin = it => had.some(o => o !== it && (it.cid ? o.cid === it.cid : o.t === it.t && o.label === it.label && o.w === it.w && o.h === it.h));
      for(let i = historyQueue.length - 1; i >= 0; i--) if(!had.includes(historyQueue[i]) && twin(historyQueue[i])) historyQueue.splice(i, 1);
      historyQueue.forEach(it => { if(had.includes(it)) return; while(historyQueue.some(o => o !== it && o.t === it.t)) it.t++; it.local = false; it.wait = false; older(it); }); renderHistory(); return r; }; }
  const older = it => { if(!it.cid && !it.video){ it.cid = uuid(); if(!it.cloud) it.adopt = true; touch(it); } };

  /* ---- signing in: pictures made while signed out stay, and the person chooses ---- */
  { const a = acctLoad; acctLoad = async function(rec){
      if(ACCT.user) await acctSyncRoll(); const guest = ACCT.user ? [] : historyQueue.slice(); loading++; during = [];
      try{ return await a.apply(this, arguments); }
      finally{ loading--;
        historyQueue.forEach(older); const cloudy = String(rec && rec.name).startsWith('cloud:');
        const back = guest.filter(it => !historyQueue.includes(it)), late = during.filter(it => !historyQueue.includes(it) && !guest.includes(it)); during = [];
        back.concat(late).forEach(it => { while(historyQueue.some(o => o.t === it.t)) it.t++; if(!it.cid) it.cid = uuid(); if(cloudy && back.includes(it)) it.local = true; historyQueue.push(it); });
        historyQueue.sort((x, y) => y.t - x.t); renderHistory(); acctSoon();
        if(cloudy && back.length) setTimeout(() => fotiAsk('🎞 ' + T('Pictures made before you signed in') + ': ' + back.length, T('Add them to your account? They stay on this phone either way.'),
          [[T('Add to my account'), () => { back.forEach(it => { it.local = false; touch(it); }); renderHistory(); autoCloudRun(); }], [T('Only on this phone')]]), 300);
        setTimeout(autoCloudRun, 1500); } }; }

  window.rollBadge = it => it.cloud ? '☁✓' : mine() && !it.local && (AUTOC.full || it.wait) ? '📱 ' + T('not in your cloud') : '📱';
}
