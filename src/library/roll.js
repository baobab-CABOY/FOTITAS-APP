'use strict';
/* THE ROLL, what is in it and what can be done with it (owner, 2026-12-30). The page people see: page.js. How it is stored and sent: sync.js.
   Two kinds:  RAW = the photo, without any effect, stored once  ·  PRINT = what was made from it: its exact dots, every setting, the mods, and which photo(s) it came from.
   A print comes back exactly as it was saved: its photo with its settings, or, when there is no photo, its own dots, never filtered a second time. Undo brings back what was on the stage.
   Plain script, loaded after blocks.js, before page.js. */
{ const T = s => (window.__i18n ? window.__i18n.tr(s) : s), el = (t, c, x) => { const e = document.createElement(t); if(c) e.className = c; if(x !== undefined) e.textContent = x; if(t === 'button') e.type = 'button'; return e; };
  const C = window.rollCloud, urls = new Map(), URL_MS = 50 * 60000; let state = '', where = 'all';
  const cidOf = stem => (/^[0-9a-f]{8}-[0-9a-f-]{27}/i.exec(stem) || [''])[0];
  const localOf = stem => historyQueue.find(i => (i.cloud && C.stem(i.cloud) === stem) || (i.cid && i.cid === cidOf(stem)));
  const madeAt = (s, stem) => parseInt((/^[0-9a-f-]{36}_([0-9a-z]{7,9})(__|$)/.exec(stem || '') || ['', '-'])[1], 36) || Date.parse((s.json || s.png || s.src || {}).created_at || 0) || 0;

  /* phone and cloud together: {t, it?, stem?, set?} */
  function rows(){ const out = historyQueue.map(it => ({t: it.t, it, stem: it.cloud ? C.stem(it.cloud) : null})), sets = C.sets();
    if(sets) for(const [stem, set] of sets) if(set.png && !C.isRaw(stem) && !localOf(stem)) out.push({t: madeAt(set, stem), stem, set});
    return out.sort((a, b) => b.t - a.t); }
  /* the picture on the stage went to the Trash: saving it again is a new picture */
  const stale = () => { const t = opened && opened.cloud && C.trash(); if(t && t.has(C.stem(opened.cloud))) opened = null; return null; };
  window.rollRows = rows;
  const nameOf = r => { const t = cloudNameTags(r.set.png.name)[0] || 'photos', n = t === 'photos' ? 'Photo' : t; return n[0].toUpperCase() + n.slice(1); };
  /* mods and #tags of a print */
  const setOf = r => r.set || (r.stem && C.sets() && C.sets().get(r.stem)) || null;
  function info(r){ if(r.mods) return r; const m = r.meta = r.stem ? C.meta(r.stem) : null, it = r.it; r.mods = m && m.mods.length ? m.mods : it ? C.modsOf(it) : cloudNameTags(r.stem + '.png').filter(t => t !== 'photos'); r.tags = m ? m.tags : it ? it.tags || [] : []; r.kind = 'print'; r.id = r.stem || (it && it.cid) || 't' + r.t; return r; }
  /* the photos, each once, with the prints made from them, newest first */
  function raws(P = rows().map(info)){ const R = new Map(), sets = C.sets(), byPh = new Map(), add = (id, o, p) => { let x = R.get(id); if(!x){ x = {kind: 'raw', id, prints: [], t: 0, ...o}; R.set(id, x); } if(p){ x.prints.push(p); (p.from = p.from || []).push(id); } x.t = Math.max(x.t, o.t || 0); if(!x.rt && o.rt) x.rt = o.rt; if(!x.local && o.local) x.local = o.local; return x; };
    const twin = new Map();   /* sent by two devices, or taken out of the Trash after it was sent again: one photo, shown once */
    if(sets) for(const [stem, set] of sets) if(C.isRaw(stem) && set.src){ const m = C.meta(stem) || {}, first = m.ph && byPh.get(m.ph); if(first){ twin.set(stem, first); (R.get(first).twins = R.get(first).twins || []).push({kind: 'raw', stem}); continue; } add(stem, {stem, set, meta: m, t: madeAt(set, stem), ph: m.ph, w: m.w, h: m.h}); if(m.ph) byPh.set(m.ph, stem); }
    for(const p of P){ if(p.it && p.it.video) continue; const m = p.meta, set = setOf(p), B = (p.it && p.it.bases) || [], ids = m ? [...new Set(m.raws.map(x => twin.get(x) || x))].filter(x => R.has(x)) : [];
      if(ids.length) ids.forEach((x, i) => add(x, {local: B[i] && {it: p.it, i}, rt: B[i] && B[i].rt}, p));
      else if(m && m.raws.length) continue;   /* its photo was deleted */
      else if(set && set.src && C.ownPhoto(p.stem)) add(byPh.get('e' + C.etag(set.src)) || 'e' + C.etag(set.src), {t: p.t, set: {src: set.src}, old: true, local: B[0] && {it: p.it, i: 0}, rt: B[0] && B[0].rt}, p);
      else B.forEach((b, i) => { const st = byPh.get(b.ph); add(st || 'p' + b.ph, {t: p.t, ph: b.ph, w: b.w, h: b.h, rt: b.rt, local: {it: p.it, i}}, p); }); }
    return [...R.values()].sort((a, b) => b.t - a.t); }
  /* pictures of the cloud: links that last an hour, asked for together */
  const fresh = n => !!urls.get(n) && Date.now() - urls.get(n).t < URL_MS;
  const noLink = new Map(), asks = n => !fresh(n) && !(noLink.get(n) > Date.now()); let soon = 0; const later = () => { clearTimeout(soon); soon = setTimeout(() => renderHistory(), 400); };
  async function links(names){ const now = Date.now(), need = names.filter(asks); if(!need.length) return false; need.forEach(n => noLink.set(n, now + 60000));   /* no link for it: not asked again for a minute */
    const got = sbOk(await (await C.box()).createSignedUrls(need.map(n => C.uid() + '/' + n), 3600)) || []; let any = false; need.forEach((n, i) => { if(got[i] && got[i].signedUrl){ urls.set(n, {u: got[i].signedUrl, t: now}); noLink.delete(n); any = true; } }); return any; }

  /* the photo itself, as big as it is kept */
  async function rawEl(x){ if(x.local){ const it = await rollHydrate(x.local.it), b = (it.bases || [])[x.local.i]; if(b && b.el) return b.el; if(!b || b.in === 'src'){ if(it.src && it.src.el && !it.src.bypass) return it.src.el; } } if(!x.set || !x.set.src) throw new Error('the photo is not there'); return blobToCanvas(await fileOf(x.set.src.name)); }
  const fileOf = async n => sbOk(await (await C.box()).download(C.uid() + '/' + n));
  /* a cloud picture as a Roll item, not yet in the Roll */
  async function fetchItem(stem, set){ const b = await C.box(), get = async f => sbOk(await b.download(C.uid() + '/' + f.name)), look = await blobToCanvas(await get(set.png)); let form = null, photo = null, from = null; const M = C.meta(stem), sets = C.sets(), rs = M && M.raws[0], raw = M && M.plain && rs && sets && sets.get(rs), pic = (raw && raw.src) || set.src, only = !set.src && /\.(webp|jpe?g)$/i.test(set.png.name);   /* the first versions sent the photo itself under the name of the print */
    if(set.json && (pic || only)) try{ const j = JSON.parse(await new Response(await get(set.json)).text()); if(j && j.fotitas_cloud && j.form){ form = j; photo = only ? look : await blobToCanvas(await get(pic)); if(raw && pic === raw.src) from = photo; } }catch(e){ log('Cloud: ' + errStr(e) + ' (opened as a print)', 'warn'); form = photo = null; }
    const t = madeAt(set, stem) || Date.now(), k = Math.min(192 / look.width, 152 / look.height, 1), th = document.createElement('canvas'); th.width = Math.max(1, Math.round(look.width * k)); th.height = Math.max(1, Math.round(look.height * k)); { const x = th.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(look, 0, 0, th.width, th.height); }
    const el0 = photo || look, it = {t, ts: new Date(t).toTimeString().slice(0, 5), label: (form && form.label) || 'Photo', form: form ? form.form : collectForm(), st: (form && form.st) || {rot: 0, mirror: false, zoom: 100, strips: 1, look: currentLookKey}, kind: 'image', w: look.width, h: look.height, frames: null, mods: null, mono: null, thumb: th,
      src: {el: el0, w: el0.width, h: el0.height, ...((form && form.pic) || {})}, tags: cloudNameTags(set.png.name), cid: cidOf(stem) || cloudId(), cloud: C.uid() + '/' + set.png.name, local: false};
    if(!photo) it.src.bypass = true; if(!form) it.dots = true;   /* only the print is there: shown and printed dot for dot */
    if(!only) it.look = dotsOf(look) || C.lookOf({color: look}); if(form && form.ph) it.ph = form.ph; if(M){ it.raws = M.raws; it.tags = M.tags; it.used = M.mods; it.bases = M.raws.map((x, i) => { const q = C.meta(x) || {}; return {ph: q.ph, w: q.w, h: q.h, rt: null, el: i ? null : from, in: M.plain ? 'src' : 'own'}; }).filter(b => b.ph); if(!it.bases.length && photo && C.ownPhoto(stem)) it.bases = [{ph: it.ph || 't' + t, w: photo.width, h: photo.height, rt: null, el: photo, in: 'src'}]; } return it; }
  window.rollFetch = async it => { const st = C.stem(it.cloud), sets = C.sets() || await C.read(), set = sets.get(st); return set ? fetchItem(st, set) : null; };
  window.rollOnStage = () => stale() || opened && src && opened.src === src ? opened : null;
  /* a print is only black and white: kept as its dots */
  function dotsOf(c){ const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(c.width * c.height); for(let i = 0, j = 0; j < m.length; i += 4, j++){ const v = d[i]; if((v && v !== 255) || d[i + 1] !== v || d[i + 2] !== v) return null; m[j] = v ? 0 : 1; } return C.lookOf({mono: m, w: c.width, h: c.height}); }
  /* The photo comes back a little compressed, so its dots would fall a little differently. As long as nothing is changed, the picture shows and prints the very dots it was saved with */
  let exact = null; const stateNow = () => JSON.stringify([collectForm(), rot, mirror, currentZoom, cropCx, cropCy, canvasW, canvasH, posterGap, sidewaysBanner, selectedStrips, activeStripIdx, currentLookKey, viewRaw, $('printerModel').value]);
  { const v = renderBitmapToView; renderBitmapToView = function(o){ if(exact && src !== exact.src) exact = null; if(exact && o && o.fromDraw && o.mono && o.w === exact.w && o.h === exact.h && (!exact.key || exact.key === stateNow())) o.mono = exact.dots.slice(); return v.apply(this, arguments); }; }
  let opened = null;   /* a cloud picture on the stage that is not on this phone */
  let sign = '', shown = null;   /* the settings a picture was opened with */
  const sig = it => JSON.stringify([it.form, {...it.st, raw: 0}]) + viewRaw;
  /* the picture that was opened and not changed since: saving or printing it is not a new picture (a copy from the cloud is a little smaller, so its dots alone cannot tell) */
  window.rollOpened = it => stale() || opened && it.src && (it.src === opened.src || it.src.el === opened.src.el) && sig(it) === sign && last && shown && last.w === shown.w && last.h === shown.h && (last === shown || (last.mono && shown.mono && last.mono.every((v, i) => v === shown.mono[i]))) ? opened : null;
  async function openItem(it){ if(PX.on) pxPower(false); if(document.body.classList.contains('doodling')) dpShow(false); preFx = null; betaFx = null; viewRaw = false; exact = null; await rollHydrate(it); const K = it.look && it.look.m && it.kind === 'image' && !(it.st && it.st.raw) ? {src: it.src, w: it.look.w, h: it.look.h, dots: unpackMono(it.look.m, it.look.w * it.look.h)} : null; exact = K; await loadRollItem(it); viewRaw = !!(it.st && it.st.raw); try{ liveFxSync(); }catch(_){} if(src) draw(); if(K && exact === K) K.key = stateNow(); }
  /* kept as dots only because its photo was away: the photo is back, so it opens from it again */
  async function again(r){ if(!r.stem || !r.it.dots) return; await rollHydrate(r.it).catch(() => {}); const M = C.meta(r.stem), set = setOf(r), S = C.sets(), raw = M && M.plain && M.raws[0] && S && S.get(M.raws[0]); if(!set || !set.json || !raw || !raw.src) return; try{ const n = await fetchItem(r.stem, set); if(!n.src.bypass){ Object.assign(r.it, {src: n.src, form: n.form, st: n.st, bases: n.bases, ph: n.ph, dots: false, light: false}); ACCT.saved.delete(r.it.t); acctSoon(); } }catch(_){} }
  async function open(r, btn){ const go = async it => { const had = !!src; opened = null; await openItem(it); if(it.src && last){ opened = it; sign = sig(snapshotState()); shown = last; } if(had) toast('↶ ' + T('brings back what was there')); };
    try{ if(r.it){ await again(r); await go(r.it); if(ROLL.full) rollFull(false); return; }
      const it = await busy(btn, () => fetchItem(r.stem, r.set)); await go(it); if(ROLL.full) rollFull(false); }catch(e){ log('Cloud: ' + errStr(e), 'err'); toast(T('This picture could not be opened')); } }
  async function busy(b, f){ if(b) b.classList.add('busy'); try{ return await f(); } finally { if(b) b.classList.remove('busy'); } }

  /* a cloud picture that is used again is kept at hand: the same picture, the same id, never a second copy */
  function keep(it){ const twin = localOf(C.stem(it.cloud)); if(twin) return twin; while(historyQueue.some(o => o.t === it.t)) it.t++; historyQueue.push(it); historyQueue.sort((a, b) => b.t - a.t); C.touch(it);
    while(historyQueue.length > ROLL_MAX){ let i = historyQueue.length - 1; while(i >= 0 && (historyQueue[i] === it || historyQueue[i].video || !C.sure(historyQueue[i]))) i--; if(i < 0) break; historyQueue.splice(i, 1); }   /* full: the oldest other one that is safe in the cloud makes room */
    rollForget(it.cid, C.stem(it.cloud)).catch(() => {}); renderHistory(); return it; }
  window.rollKeep = keep;
  const offPhone = it => { const k = historyQueue.indexOf(it); if(k >= 0) historyQueue.splice(k, 1); acctSoon(); };
  /* saved in the account, on its way, or only here */
  const safe = r => r.kind === 'raw' ? !!(r.set && r.set.src) : !!r.stem, waits = r => r.kind !== 'raw' && r.it && !r.stem && !r.it.video && signedCloud() && !r.it.local;
  /* the print as it comes out of the printer */
  const printCanvas = async r => r.it ? await C.lookCanvas(r.it) || rollItemCanvas(await rollHydrate(r.it)) : blobToCanvas(await fileOf(r.set.png.name));
  /* a photo on the stage, as if it came from the photo library; what is saved from it belongs to the same photo */
  async function openRaw(x){ const e = await rawEl(x); if(ROLL.full) rollFull(false); if(stream || slitActive) stopCam(); opened = null; exact = null; preFx = null; betaFx = null; const [w, h] = dim(e); sidewaysBanner = false; rot = 0; mirror = false; src = {el: e, w, h}; if(x.ph) rollKnow(e, x.ph); draw(); scrollToStage(); }
  /* its settings: [name, value] of every control that is not as it comes, for the mods of the print */
  async function settingsOf(r){ let f = null; if(r.it) f = r.it.form; else if(r.set && r.set.json) try{ f = JSON.parse(await new Response(await fileOf(r.set.json.name)).text()).form; }catch(_){} const out = [], cards = ['tabLookCard', ...MODHOST.all.filter(m => r.mods.includes(m.name)).map(m => m.card)];
    if(f) for(const k in f){ const e = $(k), c = e && e.closest('.tab-card'); if(!c || !cards.includes(c.id)) continue; const std = e.type === 'checkbox' ? e.defaultChecked : e.tagName === 'SELECT' ? ([...e.options].find(o => o.defaultSelected) || e.options[0] || {}).value : e.defaultValue; if(String(f[k]) === String(std)) continue;
      const l = document.querySelector('label[for="' + k + '"]') || e.closest('label'), own = l ? [...l.childNodes].filter(x => x.nodeType === 3 || !(x.matches('select,input,output,button,.val,[id]') || x.querySelector('select,input'))).map(x => x.textContent).join(' ').trim() : '', n = (own || e.getAttribute('aria-label') || e.title || k).replace(/\s+/g, ' ').trim().slice(0, 40), v = e.tagName === 'SELECT' ? ([...e.options].find(o => o.value === String(f[k])) || {}).textContent || f[k] : f[k] === true ? T('on') : f[k] === false ? T('off') : f[k]; out.push([n, String(v).trim().slice(0, 40)]); }
    return out.slice(0, 40); }
  /* the picture again from the whole photo, for screens and big prints. The stage is behind the page and comes back as it was */
  async function hdCanvas(r){ const giveBack = UNDO.lend(), keep = [opened, sign, shown], E = exact;
    try{ const it = r.it ? await rollHydrate(r.it) : await fetchItem(r.stem, r.set); if(!it.src || it.src.bypass || it.kind !== 'image') return null; await openItem(it); if(!last) return null; const w0 = last.w, {sc, tag} = exportCanvas(true); return tag.includes('HD') && sc.width > w0 ? sc : null; }
    finally { exact = E; try{ giveBack(); if(!src) blank(); }catch(e){ log('Roll: ' + errStr(e), 'warn'); } [opened, sign, shown] = keep; if(opened) shown = last; } }
  /* #tags are the person's own; mods are marked by the app */
  async function setTags(r, tags){ tags = [...new Set(tags.map(t => t.trim().replace(/^#+/, '').toLowerCase()).filter(Boolean))].slice(0, 30); if(!C.rows() && !r.it) throw new Error('tags need the new database'); if(r.stem && C.rows()) await C.tag(r, tags); if(r.it){ r.it.tags = tags; C.touch(r.it); } r.tags = tags; }

  /* ---- delete = the Trash, for 30 days. Nowhere else: gone, so it is asked first ---- */
  async function trash(list, whole){ list = list.concat(list.flatMap(r => r.twins || [])); const S = [...new Set(list.filter(r => r.stem).map(r => r.stem))]; if(S.length) await C.bin(S, whole); for(const r of list) if(r.it && !r.stem){ offPhone(r.it); await rollForget(r.it.cid, ''); } rollUsage(); }
  const binned = () => { const t = C.trash(); return t ? [...t].filter(([, x]) => x.set && (x.set.png || x.set.src)).map(([stem, x]) => ({stem, id: 'bin' + stem, kind: C.isRaw(stem) ? 'raw' : 'print', set: x.set, at: x.at, t: x.at, bin: true, prints: [], mods: [], tags: []})).sort((a, b) => b.at - a.at) : []; };
  window.rollLib = {T, el, rows: () => rows().map(info), raws, info, binned, safe, waits, link: n => fresh(n) ? urls.get(n) : null, links, drop: n => urls.delete(n), rawEl, printCanvas, hdCanvas, settingsOf, setTags, trash, open, openRaw, busy, state: () => state, refresh: f => refresh(f), old: () => C.old(), back: s => C.back(s), purge: L => C.purge(L)};

  /* what is in the cloud: read at sign-in, when the Roll is opened, and after a minute */
  let last1 = 0, running = null;
  function refresh(now){ if(!C.uid()){ state = ''; return Promise.resolve(); } const uid = C.uid(); if(running && running.uid === uid) return running.p; if(!now && Date.now() - last1 < 60000) return Promise.resolve(); last1 = Date.now(); if(!C.sets()) state = 'wait';
    const r = {uid}; running = r; r.p = C.read().then(() => { if(running === r){ state = ''; noLink.clear(); window.rollTrim(true); } }, e => { if(running === r) state = 'lost'; log('Cloud: ' + errStr(e), 'warn'); }).then(() => { if(running === r) running = null; renderHistory(); rollUsage(); }); return r.p; }
  window.rollRefresh = refresh;
  { const c = cloudStart; cloudStart = async function(){ const r = await c.apply(this, arguments); refresh(true); return r; }; } }
