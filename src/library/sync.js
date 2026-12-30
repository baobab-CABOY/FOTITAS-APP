'use strict';
/* ONE LIBRARY (owner, 2026-12-30): signed in, the Roll IS the cloud. The phone only keeps the last pictures at hand, for speed and without internet.
   In memory: the small picture and the settings. The photo itself stays on the phone's disk until the picture is opened (40 full photos in memory made the iPhone reload the page).
   Deleted = in the Trash for 30 days (table library_trash, docs/supabase/v200_library.sql); a picture of the Trash also leaves the other devices.
   No picture is lost, none is uploaded twice (docs/ROLL-CLOUD-FIX.md §4).
   Each Roll picture has a fixed id (cid), written to the phone BEFORE the upload and used as the file name in the cloud. An upload that stops half-way goes on
   where it stopped; one that finished is remembered on the phone. The server has no UPDATE rule for the cloud: "already exists" = done.
   Fields on a Roll item (saved in IndexedDB "fotita", still version 1, and in .fotitas files):
     cid    fixed id          look   the print look made when the picture was saved ({m, w, h} dots, or {d} PNG)
     cloud  "<user>/<name>"   adopt  older picture: look for its copy in the cloud first      local  stays on this phone (made while signed out)
   Plain script, loaded after legacy/. Replaces acctSyncRoll and the auto-save queue of V1.8.5. */
{
  const T = s => (window.__i18n ? window.__i18n.tr(s) : s), dirty = new Set(), binning = new Set(), KEEP_MAX = 40;
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const BUILD = window.FOTITAS_BUILD = 20261231;   /* raise it when an older app must not write to the cloud any more (table app_info) */
  window.cloudId = uuid;   /* the server accepts only these names: older versions uploaded doubles under time names */
  let loading = 0, during = [], chain = Promise.resolve(); const parked = new Set();   /* parked: on the phone's disk, not on screen */
  /* the signed-in cloud account, only when the Roll on screen is really that account's */
  const mine = () => !loading && CLOUD.user && ACCT.user && ACCT.user.key === 'cloud:' + CLOUD.user.id ? CLOUD.user.id : null;
  const acctUid = () => ACCT.user && String(ACCT.user.key).startsWith('cloud:') ? ACCT.user.key.slice(6) : null;   /* also offline */
  const inCloud = (it, uid) => !!it.cloud && String(it.cloud).startsWith(uid + '/');
  const touch = it => { dirty.add(it); acctSoon(); };

  /* ---- the item file ---- */
  const FIELDS = ['cid', 'look', 'adopt', 'local', 'ph', 'back', 'used', 'raws', 'dots'], PIC = ['bypass', 'inColor'];   /* PIC: a picture that is already dots, or in colour, stays so */
  const onDisk = it => ACCT.user ? idb('roll', 'readonly', st => st.get([ACCT.user.key, it.t])) : Promise.resolve(null);
  const thumbOf = async o => o.thumb ? canvasFrom(await loadImgEl(o.thumb)) : document.createElement('canvas');
  /* ---- the photos a picture was made from ("Raw"): {ph: name of its content, w, h, rt: small view, el: the photo, in: where the item file keeps it} ---- */
  const NO_PHOTO = new Set('sticker receipt haiku artlib zine zine8 zine-page banner story community demo testprints wizard autotest memory'.split(' '));
  const small = (el, side = 360) => { const [w, h] = dim(el), k = Math.min(1, side / Math.min(w, h), side * 3 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(el, 0, 0, c.width, c.height); return c; };
  function basesOf(it){ const s = it.src, m = s && s.mod; if(it.video || it.kind === 'bitmap' || (s && s.bypass)) return []; if(s && s.rollBases) return s.rollBases; let L = [], where = 'own';
    if(it.mods){ L = Object.values(it.mods); where = 'mods'; } else if(it.kind === 'fresco'){ L = (it.frames || []).slice(0, 8); where = 'frames'; } else if(s && !m){ L = [s.el]; where = 'src'; }
    else if(s && !NO_PHOTO.has(m) && !(m === 'beta' && NO_PHOTO.has(s.bm))){ const b = s.base || modBase.get(s) || lastPlainSrc; if(b && !b.mod && b.el) L = [b.el]; }
    return L.filter(e => e && dim(e)[0] > 0).map(el => { const [w, h] = dim(el); return {ph: photoId(el), w, h, rt: small(el).toDataURL('image/jpeg', .8), el, in: where}; }).filter(b => b.ph); }
  const packBases = it => (it.bases || []).map(({el, ...b}) => b.in === 'own' && el ? {...b, d: encodeEl(el, ...dim(el), ROLL.hd ? 4608 : 2600)} : b);
  async function unpackBases(it, o){ const L = o.bases || (o.kind === 'image' && o.src && !o.src.mod && !o.src.bypass ? [{ph: o.ph || 't' + o.t, w: 0, h: 0, rt: null, in: 'src'}] : []), out = [];
    for(const [i, {d, ...b}] of L.entries()){ if(!it.light) try{ b.el = d ? await loadImgEl(d) : b.in === 'src' ? it.src && it.src.el : b.in === 'mods' ? Object.values(it.mods || {})[i] : b.in === 'frames' ? (it.frames || [])[i] : null; }catch(_){ b.el = null; } out.push(b); } return out; }
  window.rollSmall = small;
  let whole = null, light = null;   /* the full reader of an item; the small one */
  /* the photo of a picture, back from the disk (or from the cloud) */
  async function hydrate(it){ if(!it || !it.light) return it; const o = await onDisk(it).catch(() => null); if(!it.light) return it; let f = null, far = false;
    if(o) try{ f = await whole(o); }catch(e){ log('Roll: ' + errStr(e), 'warn'); }
    if(!f && it.cloud && window.rollFetch) { f = await window.rollFetch(it); far = true; }
    if(!f) throw new Error('this picture is not on the phone any more'); if(it.light){ if(f.src) it.src = f.src; it.frames = f.frames; it.mods = f.mods; if(f.bases) it.bases = f.bases; for(const k in f) if(!(k in it)) it[k] = f[k]; if(far && f.kind) it.kind = f.kind; it.light = false; } return it; }   /* a mod may keep more on its pictures (story) */
  function slim(){ const s = ACCT.saved; if(!ACCT.user || loading) return; historyQueue.forEach(it => { if(it.light || it.kind === 'bitmap' || !s.has(it.t) || dirty.has(it) || busy.has(it) || (it.src && it.src === src)) return;
      if(it.src) it.src = {...it.src, el: null, mips: null}; it.frames = null; it.mods = null; if(it.bases) it.bases = it.bases.map(b => ({...b, el: null})); delete it.story; it.light = true; }); }
  window.rollHydrate = hydrate;
  { const s = serializeItem; serializeItem = async function(it){ if(it.light){ const o = await onDisk(it).catch(() => null); if(o){ const c = {...o, cloud: it.cloud || null}; delete c.name; FIELDS.forEach(k => { if(it[k]) c[k] = it[k]; else delete c[k]; }); return c; } await hydrate(it); } const o = await s.apply(this, arguments); FIELDS.forEach(k => { if(it[k]) o[k] = it[k]; }); if(it.bases) o.bases = packBases(it); if(o.src && it.src) PIC.forEach(k => { if(it.src[k]) o.src[k] = true; }); return o; }; }
  { const d = deserializeItem; whole = async o => { const it = await d(o); if(it && o.src && it.src) PIC.forEach(k => { if(o.src[k]) it.src[k] = true; }); if(it) it.bases = await unpackBases(it, o); return it; };
    light = async o => ({t: o.t, ts: o.ts || '', label: o.label || 'Photo', form: o.form || {}, st: o.st || {}, kind: o.kind, w: o.w, h: o.h, src: o.src ? {el: null, w: 0, h: 0, ...(o.src.opticLong && {opticLong: true}), ...(o.src.mod && {mod: o.src.mod}), ...(o.src.bm && {bm: o.src.bm})} : null, frames: null, mods: null, mono: null, thumb: await thumbOf(o), tags: Array.isArray(o.tags) ? o.tags : [], cloud: o.cloud || null, video: o.video || null, light: true});
    deserializeItem = async function(o){ const it = loading && o.name && (o.kind === 'image' || o.kind === 'fresco') ? await light(o) : await d.apply(this, arguments); if(it){ it.bases = await unpackBases(it, o); FIELDS.forEach(k => { if(o[k]) it[k] = o[k]; }); if(o.src && it.src) PIC.forEach(k => { if(o.src[k]) it.src[k] = true; }); } return it; }; }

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
          if(o){ FIELDS.concat('cloud', 'tags').forEach(k => { if(it[k]) o[k] = it[k]; else delete o[k]; }); if(o.bases && it.bases) o.bases.forEach((b, i) => { if(it.bases[i] && it.bases[i].rt) b.rt = it.bases[i].rt; }); await idb('roll', 'readwrite', st => st.put(o)); } }
      }catch(e){ dirty.add(it); log('Profile: saving a Roll picture failed: ' + errStr(e), 'err'); }
      if(other()) return;
    }
    for(const t of Array.from(saved)){ if(other()) return; if(!binning.has(t) && !historyQueue.some(i => i.t === t)){ await idb('roll', 'readwrite', st => st.delete([name, t])); saved.delete(t); } }
  }
  window.acctSyncRoll = function(){
    if(running){ again = true; return running; }
    running = (async () => { try{ do{ again = false; await round(); } while(again); slim(); }catch(e){ log('Profile: saving the Roll failed: ' + errStr(e), 'err'); } finally { running = null; } try{ acctInfo(); }catch(_){} })();
    return running;
  };

  /* ---- the print look, kept from the moment the picture was saved; never the small thumbnail ---- */
  function lookOf(img){
    if(img && img.mono && img.w && img.h) return {m: packMono(img.mono), w: img.w, h: img.h};
    const c = img && img.color; if(!c || !c.width) return null;
    const k = Math.min(1, 768 / c.width), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.max(1, Math.round(c.height * k)); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return {d: o.toDataURL('image/png')};
  }
  async function lookCanvas(it){ if(!it.look) await hydrate(it); if(it.look && it.look.m) return cloudMonoCanvas({mono: unpackMono(it.look.m, it.look.w * it.look.h), w: it.look.w, h: it.look.h}); if(it.look && it.look.d) return canvasFrom(await loadImgEl(it.look.d)); return it.mono ? cloudMonoCanvas(it) : null; }

  /* ---- cloud ---- */
  /* its complete copy was seen in the cloud a moment ago: the only case in which the app itself may take a picture off the phone */
  const sure = it => { const uid = acctUid(), s = uid && index && index.uid === uid && Date.now() - index.at < 120000 && inCloud(it, uid) && !it.part && index.sets.get(stemOf(it.cloud)); return !!(s && s.png && allThere(uid, stemOf(it.cloud), it)); };
  window.rollCloud = {sure, uid: () => mine(), stem: p => stemOf(p), box: () => box(), touch: it => touch(it), lookOf: i => lookOf(i), lookCanvas: it => lookCanvas(it), sets: () => index && index.uid === mine() ? index.sets : null, read: () => cloudIndex(mine(), true),
    meta: stem => index && index.uid === mine() && index.meta ? index.meta.get(stem) || null : null, rows: () => !!(index && index.uid === mine() && index.meta), isRaw: s => isRaw(s), ownPhoto: s => ownPhoto(s), etag: f => etag(f), modsOf: it => modsOf(it), tag: (r, tags) => putMeta(mine(), {stem: r.stem, tags, ...(r.meta ? {} : {kind: 'print', mods: r.mods || [], made_at: new Date(r.t).toISOString()})}), bin: (stems, whole) => bin(stems, whole),
    trash: () => index && index.uid === mine() ? index.trash : null, back: stem => back(stem), purge: stems => purge(stems), space: () => space(), old: () => outdated, idle: () => slim(),
    used: () => index && index.uid === mine() ? [...index.sets.values()].reduce((n, s) => n + weigh(s), 0) + index.other : null};
  const etag = f => (f && f.metadata && f.metadata.eTag && String(f.metadata.eTag).replace(/\W/g, '')) || 's' + sizeOf(f);
  /* the file .src of an older print is the photo itself only when no mod made the picture */
  const ownPhoto = stem => { const t = cloudNameTags(stem + '.png'); return !t.length || t.includes('photos'); };   /* + the person's own #tags */
  const modsOf = it => [...new Set((it.used || []).concat(rollAutoTags(it).filter(t => t !== 'photos' && !(it.used || []).length)))];
  const weigh = s => sizeOf(s.png) + sizeOf(s.src) + sizeOf(s.json);
  /* the server says how much space there is (null = no limit) and which app is too old to write */
  let outdated = false;
  async function space(){ const s = sbOk(await (await cloud()).rpc('library_space')); ROLL.limit = s.limit == null ? null : +s.limit; ROLL.used = +s.used || 0; ROLL.hd = s.quality ? s.quality === 'hd' : !!CLOUD.admin; ROLL.file = s.quality ? 9.5e6 : 1.9e6; const o = +s.min_build > BUILD; if(o && !outdated) log('This is an old version of FOTITAS: open the current one. Nothing is sent from here.', 'err'); outdated = o; return s; }

  /* ---- the Trash ---- */
  const binName = () => 'bin:' + ACCT.user.key;
  const gonePhone = async stems => { const out = []; const S = new Set(stems), C = new Set(stems.map(s => s.slice(0, 36))); for(let i = historyQueue.length - 1; i >= 0; i--){ const it = historyQueue[i]; if((it.cloud && S.has(stemOf(it.cloud))) || (it.cid && C.has(it.cid))) out.push(...historyQueue.splice(i, 1)); }
    out.forEach(it => binning.add(it.t)); for(const it of out) try{ await toBin(it); }catch(e){ log('Trash: ' + errStr(e), 'warn'); } finally { binning.delete(it.t); } if(out.length) acctSoon(); };
  /* what this phone had of it (the full photo, the pictures of a mural) waits in the Trash of this phone too */
  async function toBin(it){ const key = ACCT.user && ACCT.user.key, o = key && await onDisk(it); if(!o || !it.cloud) return; const used = new Set((await idb('roll', 'readonly', st => st.index('byName').getAllKeys('bin:' + key)) || []).map(k => k[1])); let t = it.t; while(used.has(t)) t++; await idb('roll', 'readwrite', st => { st.put({...o, name: 'bin:' + key, cloud: it.cloud, t}); st.delete([key, it.t]); }); ACCT.saved.delete(it.t); }
  let sweeps = Promise.resolve(); const binSweep = () => { const p = sweeps.then(sweepOnce); sweeps = p.catch(() => {}); return p; };   /* one at a time: two would bring a picture back twice */
  async function sweepOnce(){ if(!ACCT.user || !index) return; const key = ACCT.user.key, uid = index.uid, keys = await idb('roll', 'readonly', st => st.index('byName').getAllKeys(binName())); if(!keys || key !== 'cloud:' + uid) return;
    for(const k of keys){ const o = await idb('roll', 'readonly', st => st.get(k)); if(!ACCT.user || ACCT.user.key !== key || !index || index.uid !== uid) return; if(!o) continue; const s = stemOf(o.cloud), t = index.trash.get(s); if(t && !t.purged) continue;
      if(!t && index.sets.has(s) && !historyQueue.some(i => i.cid && i.cid === o.cid)){ const it = await light(o); it.bases = await unpackBases(it, o); FIELDS.forEach(f => { if(o[f]) it[f] = o[f]; }); if(o.src) PIC.forEach(f => { if(o.src[f]) it.src[f] = true; }); while(historyQueue.some(i => i.t === it.t)) it.t++; await idb('roll', 'readwrite', st => st.put({...o, name: key, t: it.t})); if(!ACCT.user || ACCT.user.key !== key) return; ACCT.saved.add(it.t); if(historyQueue.some(i => i.cid && i.cid === o.cid)) continue; historyQueue.push(it); historyQueue.sort((a, b) => b.t - a.t); }
      await idb('roll', 'readwrite', st => st.delete(k)); } renderHistory(); }
  /* brought back from a file while it is in the Trash: a picture of its own */
  const revive = it => { if(!it.back || !index) return; if((it.cid && [...index.trash.keys()].some(s => s.slice(0, 36) === it.cid)) || (it.cloud && index.trash.has(stemOf(it.cloud)))){ it.cid = uuid(); it.cloud = null; it.adopt = false; } it.back = false; touch(it); };
  window.rollParked = () => parked.size;
  const again2 = () => { if(reading) reading.redo = true; };   /* a list on its way does not know this yet */
  /* an older print carries its photo inside: when its last print goes to the Trash, the photo stays in the Roll as its own */
  function orphans(stems){ if(!index || !index.meta) return []; const S = new Set(stems), done = new Set(), out = []; for(const st of stems){ const s = index.sets.get(st), M = index.meta.get(st), key = s && s.src && !isRaw(st) && !(M && M.raws.length) && ownPhoto(st) && etag(s.src); if(!key || done.has(key)) continue; done.add(key);
      if(![...index.sets].some(([o, x]) => !S.has(o) && x.src && etag(x.src) === key) && ![...index.meta].some(([o, m]) => m.kind === 'raw' && m.ph === 'e' + key.slice(0, 60) && index.sets.has(o))) out.push([key, s.src]); } return out; }
  async function lift(list, uid){ const B = await box(); for(const [key, f] of list){ const at = Date.now(), stem = uuid() + '_' + at.toString(36) + '__raw', name = stem + '.src.' + f.name.split('.').pop();
      sbOk(await B.copy(uid + '/' + f.name, uid + '/' + name)); note(uid, stem, {src: {...f, name}}); await putMeta(uid, {stem, kind: 'raw', ph: 'e' + key.slice(0, 60), made_at: f.created_at || new Date(at).toISOString()}); } }
  async function bin(stems, whole){ const uid = mine(); if(!uid) throw new Error('not signed in'); const keepers = whole ? [] : orphans(stems); for(let i = 0; i < stems.length; i += 200) sbOk(await (await cloud()).from('library_trash').upsert(stems.slice(i, i + 200).map(stem => ({user_id: uid, stem})), {onConflict: 'user_id,stem', ignoreDuplicates: true}));
    if(keepers.length) try{ await lift(keepers, uid); }catch(e){ await (await cloud()).from('library_trash').delete().eq('user_id', uid).in('stem', stems); throw e; }   /* first the Trash (it makes room), then the copy. No copy = nothing is deleted */
    if(mine() !== uid) return; again2(); stems.forEach(s => { if(index && index.uid === uid){ index.trash.set(s, {set: index.sets.get(s), at: Date.now()}); index.sets.delete(s); } }); await gonePhone(stems); AUTOC.full = false; if(stems.length < 6) for(const s of stems) await rollForget(/^[0-9a-f]{8}-/.test(s) ? s.slice(0, 36) : '', s).catch(() => {}); }
  async function back(stem){ const uid = mine(); if(!uid) throw new Error('not signed in'); { const M = index && index.uid === uid && index.meta && index.meta.get(stem); for(const r of (M && M.raws) || []){ const t = index.trash.get(r); if(t && t.set) await back(r); } }   /* a print comes back with its photo */
    sbOk(await (await cloud()).from('library_trash').delete().eq('user_id', uid).eq('stem', stem)); again2(); if(index && index.uid === uid){ const t = index.trash.get(stem); index.trash.delete(stem); if(t && t.set) index.sets.set(stem, t.set); } await binSweep().catch(() => {}); }
  async function purge(stems){ const uid = mine(); if(!uid || !index || index.uid !== uid) throw new Error('not signed in'); const b = await box(), names = stems.flatMap(s => { const t = index.trash.get(s); return t && t.set ? ['png', 'src', 'json'].filter(k => t.set[k]).map(k => uid + '/' + t.set[k].name) : []; });
    for(let i = 0; i < names.length; i += 200) sbOk(await b.remove(names.slice(i, i + 200))); sbOk(await (await cloud()).rpc('library_forget', {stems})); again2(); const left = new Set((await trashRows(uid)).filter(r => !r.purged_at).map(r => r.stem)); stems.forEach(s => { const t = index && index.trash.get(s); if(t && !left.has(s)){ t.set = null; t.purged = true; } }); await binSweep().catch(() => {}); if(stems.some(s => left.has(s))) throw new Error('not everything was deleted'); }
  const box = async () => (await cloud()).storage.from('cloud');
  async function listAll(uid){ const b = await box(), out = []; for(let at = 0;; at += 1000){ const p = sbOk(await b.list(uid, {limit: 1000, offset: at, sortBy: {column: 'name', order: 'asc'}})) || []; out.push(...p); if(p.length < 1000) return out; } }
  /* what is really in the cloud, read once per sign-in: {name: {png, src, json}} */
  let index = null, reading = null;   /* the list on screen stays until the new one is complete; two questions at the same time are one */
  function cloudIndex(uid, fresh){ if(!uid) return Promise.reject(new Error('not signed in')); if(reading && reading.uid === uid) return reading.p; if(!fresh && index && index.uid === uid) return Promise.resolve(index.sets);
    const r = {uid, late: []}; reading = r; r.p = readIndex(uid, r.late).finally(() => { if(reading === r) reading = null; }); return r.p; }
  async function trashRows(uid){ const out = []; for(let at = 0;; at += 1000){ const p = sbOk(await (await cloud()).from('library_trash').select('stem,deleted_at,purged_at').eq('user_id', uid).order('stem').range(at, at + 999)) || []; out.push(...p); if(p.length < 1000) return out; } }
  /* the rows: which photo a print was made from, mods, tags. A server without the table (before its update): null, and every print brings its own photo as before */
  async function metaRows(uid){ const m = new Map(); try{ for(let at = 0;; at += 1000){ const p = sbOk(await (await cloud()).from('library_meta').select('stem,kind,raws,plain,ph,mods,tags,label,w,h,made_at').eq('user_id', uid).order('stem').range(at, at + 999)) || []; p.forEach(r => m.set(r.stem, r)); if(p.length < 1000) return m; } }catch(e){ if(/schema cache|does not exist|could not find the table|PGRST205|42P01/i.test(errStr(e) + ' ' + ((e && e.code) || ''))) return null; throw e; } }
  async function putMeta(uid, row){ if(!index || index.uid !== uid || !index.meta) return; const o = {kind: 'print', raws: [], plain: false, ph: null, mods: [], tags: [], label: '', w: null, h: null, made_at: new Date().toISOString(), ...index.meta.get(row.stem), ...row};
    o.label = String(o.label || '').slice(0, 80); o.mods = o.mods.slice(0, 40).map(x => String(x).slice(0, 36)); o.tags = o.tags.slice(0, 30).map(x => String(x).slice(0, 28)); sbOk(await (await cloud()).from('library_meta').upsert({user_id: uid, ...o})); if(index && index.uid === uid && index.meta) index.meta.set(o.stem, o); if(reading && reading.uid === uid) reading.rows = (reading.rows || []).concat(o); }
  const isRaw = stem => /__raw$/.test(stem);
  async function readIndex(uid, late){ const sets = new Map(), marks = new Map(historyQueue.map(it => [it, it.cloud])); let other = 0;
    const [files, rows, meta] = await Promise.all([listAll(uid), trashRows(uid), metaRows(uid)]);
    for(const f of files){ const m = /^(.*?)(\.src\.[a-z]+|\.json|\.[a-z]+)$/i.exec(f.name || ''); if(!m) continue; const s = sets.get(m[1]) || {}, k = m[2].startsWith('.src.') ? 'src' : m[2] === '.json' ? 'json' : 'png'; if(s[k]) other += sizeOf(s[k]); s[k] = f; sets.set(m[1], s); }
    if(!sets.size && !rows.length && [...marks].some(([it, c]) => c && inCloud(it, uid)) && +(await space()).used !== 0) throw new Error('the cloud answered with an empty list, not trusted');   /* an expired sign-in looks like this; only the count of the server proves that it is really empty */
    if(mine() !== uid) throw new Error('signed out while reading');
    late.forEach(([stem, set]) => { if(set) sets.set(stem, set); else sets.delete(stem); });   /* sent or deleted here while the list was on its way */
    const trash = new Map(); rows.forEach(r => { trash.set(r.stem, {set: r.purged_at ? null : sets.get(r.stem), at: Date.parse(r.deleted_at), purged: !!r.purged_at}); sets.delete(r.stem); });
    if(reading && reading.uid === uid && reading.redo){ reading.redo = false; return readIndex(uid, late); }
    if(meta && reading && reading.uid === uid) (reading.rows || []).forEach(o => meta.set(o.stem, o));
    index = {uid, sets, trash, meta, other, at: Date.now()}; if(AUTOC.full && (ROLL.limit == null || rollCloud.used() < ROLL.limit * .97)) AUTOC.full = AUTOC.warned = false;   /* room again */
    historyQueue.forEach(revive); gonePhone([...trash.keys()]).then(binSweep).catch(e => log('Trash: ' + errStr(e), 'warn'));   /* deleted on another device: gone here too (it is in the Trash) */
    /* a mark without its picture (deleted on another device or in an older version): no longer "in the cloud", and not sent again by itself */
    /* its copy is there under its own id, only the mark was lost (an older version, a cut upload): linked again */
    { const by = new Map(); sets.forEach((s, stem) => { if(s.png && !isRaw(stem)) by.set(stem.slice(0, 36), s.png.name); }); historyQueue.forEach(it => { if(!inCloud(it, uid) && it.cid && by.has(it.cid) && !busy.has(it) && allThere(uid, stemOf(by.get(it.cid)), it)){ it.cloud = uid + '/' + by.get(it.cid); it.local = false; it.part = false; touch(it); } }); }
    historyQueue.forEach(it => { if(!inCloud(it, uid) || marks.get(it) !== it.cloud) return; const s = sets.get(stemOf(it.cloud)); if(!s || !s.png){ it.cloud = null; it.local = true; touch(it); } else it.part = !allThere(uid, stemOf(it.cloud), it); });
    renderHistory(); return sets; }
  /* the photo is there: its own file, or a stored photo its row points to */
  const hasPhoto = (uid, stem) => { const s = index && index.uid === uid && index.sets.get(stem), m = s && index.meta && index.meta.get(stem); return !!(s && (s.src || (m && m.plain && m.raws.length && (alive(m.raws[0]) || index.trash.has(m.raws[0]))))); };   /* a photo in the Trash: the person took it away later, that is no missing file */
  const alive = stem => !!(index.sets.get(stem) || {}).src;
  /* nothing of it is missing in the account: print, photo and settings */
  const allThere = (uid, stem, it) => !!it.dots || (hasPhoto(uid, stem) && (!!index.sets.get(stem).json || !cloudItemSettings(it)));   /* dots: opened here without its settings. What is missing is on the phone that made it, never sent from this one */
  const stemOf = p => String(p).split('/').pop().replace(/(\.src)?\.[a-z]+$/i, '');
  const sizeOf = f => (f && f.metadata && f.metadata.size) || 0, bytes = async b => new Uint8Array(await new Response(b).arrayBuffer().catch(() => b.arrayBuffer()));
  const equal = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const metaOf = it => { const s = it.dots ? null : cloudItemSettings(it), pic = {}; if(s && it.src) PIC.forEach(k => { if(it.src[k]) pic[k] = true; }); if(Object.keys(pic).length) s.pic = pic; if(s && it.ph) s.ph = it.ph; return s ? new Blob([JSON.stringify(Object.assign({fotitas_cloud: 1, sd: true}, s))], {type: 'application/json'}) : null; };
  /* the same photo with the same settings, or with the same print, byte for byte = that picture is there already: linked, not sent again */
  async function adopt(it, uid, photo, meta, print){
    const sets = await cloudIndex(uid); { const b = it.bases && it.bases[0], M = index.meta; if(b && M && print) for(const [stem, s] of sets){ const m = M.get(stem); if(!s.png || !m || m.kind !== 'print' || sizeOf(s.png) !== print.size || !m.raws.some(r => (M.get(r) || {}).ph === b.ph)) continue; if(equal(await bytes(print), await bytes(sbOk(await (await box()).download(uid + '/' + s.png.name))))) return uid + '/' + s.png.name; } }
    if(![...sets.values()].some(s => s.png && s.src && ((meta && s.json && sizeOf(s.json) === meta.size) || (print && sizeOf(s.png) === print.size)))) return null; const sd = await photo();   /* the photo is only made when it can matter */
    const like = [...sets.values()].filter(s => s.png && s.src && sizeOf(s.src) === sd.size && ((meta && s.json && sizeOf(s.json) === meta.size) || (print && sizeOf(s.png) === print.size))).sort((a, b) => sizeOf(b.png) - sizeOf(a.png)); if(!like.length) return null;
    const b = await box(), A = await bytes(sd), M = meta && await bytes(meta), P = print && await bytes(print), get = async f => bytes(sbOk(await b.download(uid + '/' + f.name)));
    for(const s of like) if(equal(A, await get(s.src)) && ((M && s.json && equal(M, await get(s.json))) || (P && equal(P, await get(s.png))))) return uid + '/' + s.png.name;
    return null;
  }
  /* a photo is stored once: found by its content, else sent. Its row comes first, so a cut never leaves a file nobody knows */
  const rawBusy = new Map();
  function putRaw(b, uid){ let p = rawBusy.get(b.ph); if(!p){ p = sendRaw(b, uid).finally(() => rawBusy.delete(b.ph)); rawBusy.set(b.ph, p); } return p; }
  const rawOf = ph => { if(!index || !index.meta || !ph) return null; for(const [stem, m] of index.meta) if(m.kind === 'raw' && m.ph === ph && !index.trash.has(stem)) return stem; return null; };
  async function sendRaw(b, uid){ let stem = rawOf(b.ph); if(stem && alive(stem)){   /* another device may have put it in the Trash since the list was read */
      const t = sbOk(await (await cloud()).from('library_trash').select('stem,deleted_at').eq('user_id', uid).eq('stem', stem)) || []; if(mine() !== uid) return null; if(!t.length) return stem; index.trash.set(stem, {set: index.sets.get(stem), at: Date.parse(t[0].deleted_at)}); index.sets.delete(stem); stem = rawOf(b.ph); if(stem && alive(stem)) return stem; }
    if(!b.el) return null;
    const full = await cloudSdBlob(b.el), view = await toBlob(small(b.el, 480), .8), ext = x => x.type === 'image/webp' ? '.webp' : '.jpg', at = Date.now(); if(mine() !== uid) return null;
    await room(full.size + view.size); if(!stem){ stem = uuid() + '_' + at.toString(36) + '__raw'; await putMeta(uid, {stem, kind: 'raw', ph: b.ph, w: full.w, h: full.h, made_at: new Date(at).toISOString()}); }
    const B = await box(); for(const [n, x] of [[stem + ext(view), view], [stem + '.src' + ext(full), full]]) try{ sbOk(await B.upload(uid + '/' + n, x, {contentType: x.type, upsert: false})); }catch(e){ if(!already(e)) throw e; }
    const f = (n, x) => ({name: n, created_at: new Date(at).toISOString(), metadata: {size: x.size}}); note(uid, stem, {png: f(stem + ext(view), view), src: f(stem + '.src' + ext(full), full)}); return stem; }
  async function room(total){ if(ROLL.limit === null) return; const s = await space(); if(outdated) throw new Error('old version'); if(s.limit != null && s.used + total > s.limit) throw Object.assign(new Error('your cloud is full (' + mb(s.used) + ' of ' + mb(s.limit) + '). Delete something first.'), {full: true}); }
  /* SD or HD, by account. SD: 1,024 px, but a long picture is never thinner than 576 px (it was 1,024 on its LONG side: a banner came back 100 px thin). HD: the whole photo, up to 16 million pixels */
  const toBlob = async (c, q) => { let b = await new Promise(r => c.toBlob(r, 'image/webp', q)); if(!b || b.type !== 'image/webp') b = await new Promise(r => c.toBlob(r, 'image/jpeg', q + .03)); if(!b) throw new Error('could not make the image'); return b; };
  cloudSdBlob = async function(el){ const hd = !!ROLL.hd; let from = el; if(hd) try{ const r = hdOf(el), big = r && r.make(4608); if(big && dim(big)[0] > dim(el)[0]) from = big; }catch(_){}
    const [w, h] = dim(from), lo = Math.min(w, h), up = Math.max(w, h, 1); let k = hd ? Math.min(1, Math.sqrt(16e6 / (w * h)), 12000 / up) : Math.min(1, Math.max(1024 / up, 576 / lo), Math.sqrt(6e6 / (w * h)));
    for(let n = 0;; n++){ const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, c.width, c.height);
      const b = await toBlob(c, hd ? .9 : .82); b.w = c.width; b.h = c.height; c.width = c.height = 0; if(b.size <= (ROLL.file || 1.9e6) || n > 6) return b; k *= Math.max(.5, Math.sqrt((ROLL.file || 1.9e6) / b.size) * .94); } };
  const already = e => /already exists|duplicate|\b23505\b|\b409\b/i.test(errStr(e) + ' ' + ((e && (e.statusCode || e.code)) || ''));
  async function put(it){
    const uid = mine(); if(!uid || wiping || outdated || it.video) return null; if(inCloud(it, uid) && !it.part) return it.cloud;
    if(!it.cid){ it.cid = uuid(); touch(it); } await acctSyncRoll();   /* the id is on the phone before anything is sent */
    if(mine() !== uid) return null; await cloudIndex(uid); revive(it); if(!historyQueue.includes(it)) return null; await hydrate(it);
    let sd = null, sentSrc = null; const photo = async () => sd || (sd = await cloudSdBlob((it.kind === 'image' && it.src && it.src.el) || rollItemCanvas(it))), meta = metaOf(it), b = await box(), size = {}, done = p => { { const S = stemOf(p), at = new Date(it.t).toISOString(), now = (index && index.uid === uid && index.sets.get(S)) || {}, f = (e, n) => ({name: S + e, created_at: at, metadata: {size: n || 0}}); note(uid, S, {png: now.png || f('.png', size.png), src: now.src || sentSrc, json: now.json || (meta && f('.json', meta.size))}); rollUsage(); } it.cloud = p; it.adopt = false; it.wait = false; it.part = false; it.tries = 0; touch(it); return p; };
    const gone = () => mine() === uid && !loading && !historyQueue.some(o => o === it || o.cid === it.cid);   /* deleted while it was being sent */
    const pic = await lookCanvas(it), print = pic && await new Promise(r => pic.toBlob(r, 'image/png'));
    if(it.adopt !== false && !it.part){ const p = await adopt(it, uid, photo, meta, print); if(p) return done(p); it.adopt = false; touch(it); }
    /* the photos first, each stored once; then the print, which points to them */
    let ids = [], plain = false; const was = it.part && it.cloud ? stemOf(it.cloud) : null, wasM = was && index && index.meta && index.meta.get(was);
    if(wasM && wasM.raws.length && wasM.raws.every(r => alive(r) || index.trash.has(r))){ ids = wasM.raws; plain = wasM.plain; }
    else if(index && index.meta && !(was && (index.sets.get(was) || {}).src)) for(const [i, b] of (it.bases || []).entries()){ const r = await putRaw(b, uid); if(mine() !== uid || gone()) return null; if(r) ids.push(r); if(!i) plain = !!r && b.in === 'src'; }
    if(ids.length) it.raws = ids;
    const old = it.part && it.cloud ? stemOf(it.cloud) : null, key = old || it.cid;   /* part: its photo file is missing in the cloud, send it under the same name */
    const found = sbOk(await b.list(uid, {limit: 100, search: key})) || [], have = found.map(f => f.name).filter(n => old ? stemOf(n) === old : n.startsWith(key));
    const stem = have.length ? stemOf(have[0]) : it.cid + '_' + it.t.toString(36) + cloudTagSuffix(rollTags(it)), send = [];
    if(!have.includes(stem + '.png')){ if(!print){ it.wait = true; return null; } send.push([stem + '.png', print]); size.png = print.size; } else size.png = sizeOf(found.find(f => f.name === stem + '.png'));
    if(!plain && !it.dots && !have.some(n => n.startsWith(stem + '.src.'))) { await photo(); const n = stem + '.src' + (sd.type === 'image/webp' ? '.webp' : '.jpg'); send.push([n, sd]); sentSrc = {name: n, created_at: new Date(it.t).toISOString(), metadata: {size: sd.size}}; }
    if(meta && !have.includes(stem + '.json')) send.push([stem + '.json', meta]);
    const total = send.reduce((s, x) => s + x[1].size, 0);
    if(send.length) await room(total);
    await putMeta(uid, {stem, kind: 'print', raws: ids, plain, mods: modsOf(it), tags: it.tags || [], label: it.label || '', w: it.w, h: it.h, made_at: new Date(it.t).toISOString()});
    for(const [n, blob] of send){ if(mine() !== uid || gone()) return null; try{ sbOk(await b.upload(uid + '/' + n, blob, {contentType: blob.type, upsert: false})); }catch(e){ if(!already(e)) throw e; } }
    if(gone()){ await cloudRemove(uid + '/' + stem + '.png'); return null; }
    return done(uid + '/' + stem + '.png');
  }
  const busy = new Map(), upload = it => { let p = busy.get(it); if(!p){ p = put(it).finally(() => busy.delete(it)); busy.set(it, p); } return p; };   /* a tap and the auto-save never send the same picture side by side */

  /* ---- auto-save, one by one, newest first ---- */
  const waiting = uid => historyQueue.find(it => !it.video && !it.local && !it.wait && !(it.retry > Date.now()) && (!inCloud(it, uid) || it.part));
  /* "only on this phone", from past sessions: when the account has the very same picture, it is that one, not a second. Nothing is sent */
  const looked = new WeakSet(), unsure = uid => historyQueue.find(it => it.local && !it.video && !inCloud(it, uid) && !looked.has(it));
  async function same(it, uid){ looked.add(it); try{ const cv = await lookCanvas(it); if(!cv) return; const mineP = await bytes(await new Promise(r => cv.toBlob(r, 'image/png'))), b = await box(); let p = null;   /* the print, dot for dot: the photo on the disk is compressed and never the same to the byte */
      for(const [stem, s] of await cloudIndex(uid)) if(s.png && !isRaw(stem) && hasPhoto(uid, stem) && sizeOf(s.png) === mineP.length && equal(mineP, await bytes(sbOk(await b.download(uid + '/' + s.png.name))))){ p = uid + '/' + s.png.name; break; }
      if(!p || mine() !== uid || !historyQueue.includes(it)) return;
      const twin = historyQueue.find(o => o !== it && o.cloud === p); if(twin){ historyQueue.splice(historyQueue.indexOf(it), 1); acctSoon(); } else { it.cloud = p; it.local = false; touch(it); } }catch(e){ log('Cloud: ' + errStr(e), 'warn'); } finally { slim(); } }
  /* the server said no: really full, or a sign-in that ended (looks the same from here) */
  async function isFull(e){ if(e && e.full) return true; if(!/row-level|policy/i.test(errStr(e))) return false; try{ const s = await space(), t = index ? [...index.trash.values()].reduce((n, x) => n + (x.set ? weigh(x.set) : 0), 0) : 0; return s.limit != null && (+s.used >= s.limit || +s.used + t >= 3 * s.limit); }catch(_){ return false; } }
  let pause = 0, misses = 0;   /* the list could not be read: wait longer each time */
  window.autoCloudRun = async function(){
    if(Date.now() < pause || outdated || AUTOC.busy || AUTOC.full || !autoCloudOn()) return; const uid = mine(); if(!uid || (!waiting(uid) && index && index.uid === uid && !unsure(uid))) return;
    AUTOC.busy = true; let it = null;
    try{ await cloudIndex(uid); misses = 0; it = mine() === uid && waiting(uid); if(it) await upload(it); else if(mine() === uid){ const o = unsure(uid); if(o) await same(o, uid); } renderHistory(); }
    catch(e){ if(await isFull(e)){ AUTOC.full = true; renderHistory(); if(!AUTOC.warned){ AUTOC.warned = true; log('☁ Your cloud is full (' + mb(ROLL.limit) + '): auto-save paused. Your Roll keeps everything on this phone.', 'warn'); } }
      else { if(it){ it.tries = (it.tries || 0) + 1; it.retry = Date.now() + Math.min(3600000, 30000 * 2 ** (it.tries - 1)); } else pause = Date.now() + Math.min(3600000, 30000 * 2 ** misses++); log('☁ Auto-save: ' + errStr(e) + ' (tries again)', 'warn'); } }
    finally{ AUTOC.busy = false; setTimeout(autoCloudRun, 1200); }
  };
  setInterval(() => autoCloudRun(), 30000);
  window.rollToCloud = async function(it, btn){
    try{ if(btn){ btn.disabled = true; btn.textContent = '☁ …'; }
      if(!mine()){ log('Sign in to your FOTITAS account (👤) to use your cloud.', 'err'); acctShow(); }
      else { it.local = false; it.wait = false; if(!it.look && !it.mono){ await loadRollItem(it); await sleep(500); takeLook(it); } if(await upload(it)) log('☁ Sent to your cloud.', 'ok'); else log('Cloud: this picture could not be drawn. Open it once, then send it again.', 'err'); } }
    catch(e){ log('Cloud: ' + (!e.full && await isFull(e) ? 'your cloud is full (' + mb(ROLL.limit) + ').' : errStr(e)), 'err'); }
    renderHistory();
  };

  /* ---- printing never makes a second picture: the same photo with the same edits is the same picture, whatever the printer, the paper or the heat ---- */
  const known = new Map();   /* a photo read back from the disk or the cloud is not the same to the last pixel: it keeps the name it had */
  const photoHash = e => { const c = document.createElement('canvas'), [w, h] = dim(e); c.width = c.height = 128; const x = c.getContext('2d', {willReadFrequently: true}); x.imageSmoothingQuality = 'high'; x.drawImage(e, 0, 0, 128, 128); const d = x.getImageData(0, 0, 128, 128).data; let a = 2166136261, b = 5381; for(let i = 0; i < d.length; i++){ a = Math.imul(a ^ d[i], 16777619); b = (Math.imul(b, 33) + d[i]) | 0; } return w + 'x' + h + '-' + (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  const photoId = e => { try{ const h = photoHash(e); return known.get(h) || h; }catch(_){ return null; } };
  const edits = it => { const f = {}; for(const k in it.form || {}){ const e = $(k); if(e && e.closest('.tab-card') && !/^(fnGlobal|posterRes|posterScaleMode)$/.test(k)) f[k] = String(it.form[k]); } const {raw, active, ...st} = it.st || {}; return sorted([f, JSON.parse(JSON.stringify(st)), !!raw]); };
  function printed(it){ if(!it.ph || !it.src) return null; const k = edits(it), o = window.rollOnStage && rollOnStage(); return historyQueue.concat(o || []).find(x => x !== it && !x.video && x.kind === 'image' && x.ph === it.ph && edits(x) === k) || null; }
  window.rollPhotoId = photoId; window.rollKnow = (el, ph) => { try{ if(ph) known.set(photoHash(el), ph); }catch(_){} };
  const usedMods = () => MODHOST.all.filter(m => { try{ return m.on && !['root', 'store', 'diy'].includes(m.family) && m.on(); }catch(_){ return false; } }).map(m => m.name);

  /* ---- a new picture; an older one that is opened gets its look ---- */
  const takeLook = it => { if(it.look || it.mono || it.video || !src || src !== it.src || !last || labelOn()) return; const l = lookOf(last); if(l){ it.look = l; it.wait = false; touch(it); autoCloudRun(); } };
  { const s = saveToHistory; saveToHistory = function(img){
      const before = historyQueue.slice(), r = s.apply(this, arguments), it = historyQueue[0]; if(!it || before.includes(it)) return r;
      while(historyQueue.some(o => o !== it && o.t === it.t)) it.t++;   /* the time is the key on the phone */
      it.cid = uuid(); if(it.kind === 'image' && it.src && it.src.el) it.ph = photoId(it.src.el); try{ it.bases = basesOf(it); }catch(e){ it.bases = []; log('Roll: ' + errStr(e), 'warn'); } it.used = usedMods(); const z = it.src && it.src.mod === 'zine8', raw = viewRaw && !stream && it.kind === 'image' && !z;
      it.look = z ? lookOf({color: it.src.el}) : raw ? lookOf({color: view}) : lookOf(img || last); if(raw) it.st.raw = true;   /* saved as you see it: with the filter, or the photo itself */
      if(it.look && it.look.m && !labelOn()){ const c = cloudMonoCanvas({mono: unpackMono(it.look.m, it.look.w * it.look.h), w: it.look.w, h: it.look.h}), t = it.thumb, x = t.getContext('2d'), k = Math.min(192 / c.width, 152 / c.height, 1); t.width = Math.max(1, Math.round(c.width * k)); t.height = Math.max(1, Math.round(c.height * k)); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, t.width, t.height); }   /* the small picture = the print */
      /* the same print again is the same picture: no second one, on the phone or in the cloud */
      const same = o => o && o !== it && o.look && it.look && o.w === it.w && o.h === it.h && !!(o.st && o.st.raw) === raw && (it.look.m ? o.look.m === it.look.m : !!it.look.d && o.look.d === it.look.d), far = !stream && (!img || img === last) && window.rollOpened && rollOpened(it), twin = historyQueue.find(same) || (far && historyQueue.includes(far) ? far : null) || (arguments[1] && !z && !stream ? printed(it) : null);
      if(twin || far){ historyQueue.splice(historyQueue.indexOf(it), 1); if(!twin) rollKeep(far); else if(!historyQueue.includes(twin)) rollKeep(twin); window.rollSaved = twin || far; if(!arguments[1]) toast(T('Already in your Roll')); renderHistory(); return r; }
      window.rollSaved = it; renderHistory(); if(loading) during.push(it);
      acctSoon(); setTimeout(autoCloudRun, 50); return r; }; }
  { const l = loadRollItem; loadRollItem = async function(it){ await hydrate(it); if(it && it.kind === 'image' && it.src && it.src.el) try{ const h = photoHash(it.src.el); if(!it.ph){ it.ph = known.get(h) || h; if(historyQueue.includes(it)) touch(it); } if(known.size > 200) known.clear(); known.set(h, it.ph); }catch(_){} if(it && it.src && it.src.mod) it.src.rollBases = it.bases || []; const r = await l.apply(this, arguments); setTimeout(slim, 50); if(it && !it.look && historyQueue.includes(it)) setTimeout(() => takeLook(it), 400); return r; }; }
  { const f = importRollFile; importRollFile = async function(){ const had = historyQueue.slice(), r = await f.apply(this, arguments);   /* the same picture imported twice stays one */
      const twin = it => had.some(o => o !== it && (it.cid ? o.cid === it.cid : o.t === it.t && o.label === it.label && o.w === it.w && o.h === it.h));
      for(let i = historyQueue.length - 1; i >= 0; i--) if(!had.includes(historyQueue[i]) && twin(historyQueue[i])) historyQueue.splice(i, 1);
      historyQueue.forEach(it => { if(had.includes(it)) return; while(historyQueue.some(o => o !== it && o.t === it.t)) it.t++; it.local = false; it.wait = false; it.back = true; older(it); });
      let out = 0; for(let i = historyQueue.length - 1; i >= 0 && historyQueue.length > ROLL_MAX; i--) if(!had.includes(historyQueue[i])){ historyQueue.splice(i, 1); out++; }   /* room for 30: what was already here is never pushed out by a file */
      if(out) log(out + ' older pictures of the file did not fit (30 in the Roll). They are still in the file.', 'warn');
      renderHistory(); acctSoon(); if(mine()) cloudIndex(mine(), true).then(() => autoCloudRun()).catch(() => {}); return r; }; }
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
  window.rollWipe = async name => { const keys = []; for(const n of [name, 'bin:' + name]) keys.push(...(await idb('roll', 'readonly', st => st.index('byName').getAllKeys(n)) || [])); await idb('roll', 'readwrite', st => { (keys || []).forEach(k => st.delete(k)); }); };   /* account deleted: everything of it on this phone */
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

}
/* Sketch is drawn while the picture is shown: what is saved is the drawing, and opening a picture never puts the effects of before on it */
{ const s = snapshotState; snapshotState = function(){ const it = s.apply(this, arguments); if(it && it.kind === 'image' && betaFx && betaFx.mod === 'sketch' && !stream && STK.isOn('sketch')){ const el = STK.full(); it.src = {el, w: el.width, h: el.height, mod: 'sketched'}; it.label = 'Sketch'; it.autoTags = ['sketches']; } if(it && it.kind === 'image' && it.src && it.src.el) it.ph = rollPhotoId(it.src.el); return it; }; }
