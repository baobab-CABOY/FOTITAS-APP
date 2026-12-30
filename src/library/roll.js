'use strict';
/* THE ROLL: one list for the phone and the cloud (owner, 2026-12-25; docs/LIBRARY-REBUILD.md §5, on the storage of today). Replaces the list of the Roll and of "My cloud".
   Every picture is there once, newest first:  📱 on this phone · ☁ in your cloud · both.
   Touch it = it comes back exactly as it was saved: its photo with its settings, or, when there is no photo, its own dots, never filtered a second time. Undo brings back what was on the stage.
   ⋯ = keep on this phone, save in the cloud, take out of one of them or of both, download, make public.
   How a picture is stored, sent and never doubled: sync.js. Plain script, loaded after blocks.js. */
{ const T = s => (window.__i18n ? window.__i18n.tr(s) : s), el = (t, c, x) => { const e = document.createElement(t); if(c) e.className = c; if(x !== undefined) e.textContent = x; if(t === 'button') e.type = 'button'; return e; };
  const C = window.rollCloud, urls = new Map(), URL_MS = 50 * 60000; let state = '', where = 'all';
  const cidOf = stem => (/^[0-9a-f]{8}-[0-9a-f-]{27}/i.exec(stem) || [''])[0];
  const localOf = stem => historyQueue.find(i => (i.cloud && C.stem(i.cloud) === stem) || (i.cid && i.cid === cidOf(stem)));
  const madeAt = s => Date.parse((s.json || s.png || s.src || {}).created_at || 0) || 0;

  /* phone and cloud together: {t, it?, stem?, set?} */
  function rows(){ const out = historyQueue.map(it => ({t: it.t, it, stem: it.cloud ? C.stem(it.cloud) : null})), sets = C.sets();
    if(sets) for(const [stem, set] of sets) if(set.png && !localOf(stem)) out.push({t: madeAt(set), stem, set});
    return out.sort((a, b) => b.t - a.t); }
  const tagsOf = r => r.it ? rollTags(r.it) : cloudNameTags(r.set.png.name);
  /* pictures of the cloud: links that last an hour, asked for together */
  const fresh = n => !!urls.get(n) && Date.now() - urls.get(n).t < URL_MS;
  const noLink = new Map(), asks = n => !fresh(n) && !(noLink.get(n) > Date.now()); let soon = 0; const later = () => { clearTimeout(soon); soon = setTimeout(() => renderHistory(), 400); };
  async function links(names){ const now = Date.now(), need = names.filter(asks); if(!need.length) return false; need.forEach(n => noLink.set(n, now + 60000));   /* no link for it: not asked again for a minute */
    const got = sbOk(await (await C.box()).createSignedUrls(need.map(n => C.uid() + '/' + n), 3600)) || []; let any = false; need.forEach((n, i) => { if(got[i] && got[i].signedUrl){ urls.set(n, {u: got[i].signedUrl, t: now}); noLink.delete(n); any = true; } }); return any; }

  /* a cloud picture as a Roll item, not yet in the Roll */
  async function fetchItem(stem, set){ const b = await C.box(), get = async f => sbOk(await b.download(C.uid() + '/' + f.name)), look = await blobToCanvas(await get(set.png)); let form = null, photo = null;
    if(set.json && set.src) try{ const j = JSON.parse(await new Response(await get(set.json)).text()); if(j && j.fotitas_cloud && j.form){ form = j; photo = await blobToCanvas(await get(set.src)); } }catch(e){ log('Cloud: ' + errStr(e) + ' (opened as a print)', 'warn'); form = photo = null; }
    const t = madeAt(set) || Date.now(), k = Math.min(192 / look.width, 152 / look.height, 1), th = document.createElement('canvas'); th.width = Math.max(1, Math.round(look.width * k)); th.height = Math.max(1, Math.round(look.height * k)); { const x = th.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(look, 0, 0, th.width, th.height); }
    const el0 = photo || look, it = {t, ts: new Date(t).toTimeString().slice(0, 5), label: (form && form.label) || 'Photo', form: form ? form.form : collectForm(), st: (form && form.st) || {rot: 0, mirror: false, zoom: 100, strips: 1, look: currentLookKey}, kind: 'image', w: look.width, h: look.height, frames: null, mods: null, mono: null, thumb: th,
      src: {el: el0, w: el0.width, h: el0.height, ...((form && form.pic) || {})}, tags: cloudNameTags(set.png.name), cid: cidOf(stem) || cloudId(), cloud: C.uid() + '/' + set.png.name, local: false};
    if(!photo) it.src.bypass = true;   /* only the print is there: shown and printed dot for dot */
    it.look = C.lookOf({color: look}); return it; }
  let opened = null;   /* a cloud picture on the stage that is not on this phone */
  let sign = '', shown = null;   /* the settings a picture was opened with */
  const sig = it => JSON.stringify([it.form, {...it.st, raw: 0}]) + viewRaw;
  /* the picture that was opened and not changed since: saving or printing it is not a new picture (a copy from the cloud is a little smaller, so its dots alone cannot tell) */
  window.rollOpened = it => opened && it.src && (it.src === opened.src || it.src.el === opened.src.el) && sig(it) === sign && last && shown && last.w === shown.w && last.h === shown.h && (last === shown || (last.mono && shown.mono && last.mono.every((v, i) => v === shown.mono[i]))) ? opened : null;
  async function openItem(it){ if(PX.on) pxPower(false); if(document.body.classList.contains('doodling')) dpShow(false); preFx = null; betaFx = null; viewRaw = false; await loadRollItem(it); viewRaw = !!(it.st && it.st.raw); try{ liveFxSync(); }catch(_){} if(src) draw(); }
  async function open(r, btn){ if(ROLL.full) rollFull(false); const go = async it => { const had = !!src; opened = null; await openItem(it); if(it.src && last){ opened = it; sign = sig(snapshotState()); shown = last; } if(had) toast('↶ ' + T('brings back what was there')); };
    try{ if(r.it){ if(window.rollUse) window.rollUse(r.it, () => go(r.it)); else await go(r.it); return; }
      const it = await busy(btn, () => fetchItem(r.stem, r.set)); if(window.rollUse) window.rollUse(it, () => go(it)); else await go(it); }catch(e){ log('Cloud: ' + errStr(e), 'err'); toast(T('This picture could not be opened')); } }
  async function busy(b, f){ if(b) b.classList.add('busy'); try{ return await f(); } finally { if(b) b.classList.remove('busy'); } }

  /* cloud → phone: the same picture, the same id: never a second copy */
  function keep(it){ const twin = localOf(C.stem(it.cloud)); if(twin) return twin; while(historyQueue.some(o => o.t === it.t)) it.t++; historyQueue.push(it); historyQueue.sort((a, b) => b.t - a.t); C.touch(it);
    while(historyQueue.length > ROLL_MAX){ let i = historyQueue.length - 1; while(i >= 0 && (historyQueue[i] === it || historyQueue[i].video || !C.sure(historyQueue[i]))) i--; if(i < 0) break; historyQueue.splice(i, 1); }   /* full: the oldest other one that is safe in the cloud makes room */
    rollForget(it.cid, C.stem(it.cloud)).catch(() => {}); renderHistory(); return it; }
  window.rollKeep = keep;
  const offPhone = it => { const k = historyQueue.indexOf(it); if(k >= 0) historyQueue.splice(k, 1); acctSoon(); };
  const offCloud = async r => { await cloudRemove(r.it ? r.it.cloud : C.uid() + '/' + r.set.png.name); rollUsage(); };
  function menu(r, b){ const it = r.it, on = !!r.stem, video = it && it.video, act = f => async () => { try{ await busy(b, f); }catch(e){ log('Cloud: ' + errStr(e), 'err'); toast(T('That did not work. Try again.')); } renderHistory(); }, L = [['🖼 ' + T('Open'), () => open(r, b)]];
    if(video) L.unshift(['▶ ' + T('Play'), () => vidPlay(it.video)]);
    if(!it) L.push(['📱 ' + T('Keep on this phone'), act(async () => { keep(await fetchItem(r.stem, r.set)); toast(T('Now on this phone too')); })]);
    if(it && !on && !video && signedCloud()) L.push(['☁ ' + T('Save in my cloud'), act(async () => { await rollToCloud(it); if(it.cloud) toast(T('Now in your cloud too')); })]);
    if(!video) L.push(['↓ ' + T('Download'), act(async () => { const cv = it ? await C.lookCanvas(it) || rollItemCanvas(it) : await blobToCanvas(sbOk(await (await C.box()).download(C.uid() + '/' + r.set.png.name))), blob = await new Promise(q => cv.toBlob(q, 'image/png')), a = el('a'); a.href = URL.createObjectURL(blob); a.download = 'fotitas-' + new Date(r.t).toISOString().slice(0, 10) + '.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); })]);
    if(!video && signedCloud() && typeof youStar === 'function') L.push(['☆ ' + T('Make public, in my gallery'), () => fotiAsk('☆ ' + T('Make it public?'), T('Everybody can see it in your gallery.'), [[T('Yes, make it public'), act(async () => youStar(it ? await C.lookCanvas(it) || rollItemCanvas(it) : await blobToCanvas(sbOk(await (await C.box()).download(C.uid() + '/' + r.set.png.name))), tagsOf(r), b))], [T('Cancel')]])]);
    L.push(['🗑 ' + T('Delete…'), () => remove(r, b), 'danger'], [T('Cancel')]); fotiAsk(it ? it.label : '☁ ' + T('In your cloud'), whereText(r), L); }
  const whereText = r => T(r.it && r.stem ? 'On this phone and in your cloud.' : r.it ? 'Only on this phone.' : 'Only in your cloud.');
  function remove(r, b){ const done = f => async () => { try{ await busy(b, f); toast(T('Deleted')); }catch(e){ log('Cloud: ' + errStr(e), 'err'); toast(T('That did not work. Try again.')); } renderHistory(); };
    if(r.it && r.stem) fotiAsk('🗑 ' + T('Delete this picture?'), T('It is on this phone and in your cloud.'), [[T('Delete everywhere'), done(async () => { await offCloud(r); offPhone(r.it); await rollForget(r.it.cid, r.stem); }), 'danger'], ['📱 ' + T('Only from this phone'), done(async () => offPhone(r.it))], ['☁ ' + T('Only from my cloud'), done(() => offCloud(r))], [T('Cancel')]]);
    else fotiAsk('🗑 ' + T('Delete this picture?'), T('There is no other copy: it will be gone.'), [[T('Delete'), done(async () => { if(r.it) offPhone(r.it); else await offCloud(r); await rollForget(r.it ? r.it.cid : cidOf(r.stem), r.stem); }), 'danger'], [T('Cancel')]]); }

  function tile(r){ const w = el('div', 'hitem' + (r.it ? '' : ' far')), pic = el('button', 'hpic'), it = r.it; pic.title = T('Use this picture'); pic.setAttribute('aria-label', pic.title + (it ? ': ' + it.label : ''));
    if(it){ const c = el('canvas'); c.width = it.thumb.width; c.height = it.thumb.height; c.getContext('2d').drawImage(it.thumb, 0, 0); pic.append(c); } else { const im = el('img'); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; const n = r.set.png.name, u = fresh(n) && urls.get(n); if(u){ im.src = u.u; im.onerror = () => { if(urls.get(n) === u && Date.now() - u.t > 30000){ urls.delete(n); later(); } }; } pic.append(im); }
    if(it && it.video) pic.append(el('i', 'hplay', '▶'));
    pic.addEventListener('click', () => open(r, w)); const s = el('span', 'hsync', it ? (r.stem ? '📱☁' : rollBadge(it)) : '☁'); s.title = whereText(r);
    const d = new Date(r.t), today = d.toDateString() === new Date().toDateString(), foot = el('div', 'hfoot'), more = el('button', 'hmore', '⋯'); more.setAttribute('aria-label', T('More')); more.addEventListener('click', () => menu(r, w));
    foot.append(el('span', 'hk', (it ? it.label + ' · ' : '') + (today ? d.toTimeString().slice(0, 5) : d.toLocaleDateString(undefined, {day: 'numeric', month: 'short'}))), more); w.append(pic, s, foot); return w; }

  renderHistory = function(){ const box = $('histList'), bar = $('rollTags'), signed = signedCloud(); $('rollCloudRow').hidden = true; { let g = false; try{ g = !!localStorage.getItem('fotitaGuest') && !ACCT.user; }catch(_){} $('rollWarn').hidden = !(g && historyQueue.length); $('rollWarnTxt').textContent = '⚠ ' + T('ONLY stored on this device.'); }
    let L = rows(); if(!signed) where = 'all'; const tags = [...new Set(L.flatMap(tagsOf))].sort(); if(rollFilter !== 'all' && !tags.includes(rollFilter)) rollFilter = 'all';
    bar.replaceChildren(); const chip = (t, on, f) => { const b = pillBtn(t); b.classList.toggle('active', on); b.addEventListener('click', () => { f(); renderHistory(); }); bar.append(b); };
    if(L.length || where !== 'all'){ chip(T('All'), where === 'all' && rollFilter === 'all', () => { where = 'all'; rollFilter = 'all'; }); if(signed){ chip('📱 ' + T('On this phone'), where === 'phone', () => { where = where === 'phone' ? 'all' : 'phone'; }); chip('☁ ' + T('In my cloud'), where === 'cloud', () => { where = where === 'cloud' ? 'all' : 'cloud'; }); }
      if(tags.length > 1) tags.forEach(t => chip(t, rollFilter === t, () => { rollFilter = rollFilter === t ? 'all' : t; })); }
    L = L.filter(r => (where === 'all' || (where === 'phone' ? r.it : r.stem)) && (rollFilter === 'all' || tagsOf(r).includes(rollFilter)));
    const max = ROLL.full ? 400 : 30, show = L.slice(0, max); box.replaceChildren(...show.map(tile));
    if(!show.length) box.append(el('p', 'bhint', T(L.length || where === 'all' ? 'Saved and printed pictures appear here. Touch one to get it back exactly as it was.' : 'Nothing here.')));
    if(signed && state) box.append(Object.assign(el('button', 'pill hstate', state === 'wait' ? '☁ …' : '☁ ' + T('Your cloud does not answer. Try again')), {onclick: () => refresh(true)}));
    if(L.length > max) box.append(Object.assign(el('button', 'pill hstate', '⤢ ' + T('Show all') + ' (' + L.length + ')'), {onclick: () => rollFull(true)}));
    const far = show.filter(r => r.set && asks(r.set.png.name)).map(r => r.set.png.name); if(far.length) links(far).then(any => { if(any) renderHistory(); }).catch(e => log('Cloud: ' + errStr(e), 'warn'));
    rollHead(); if(window.rollState) window.rollState(L.length); };

  /* what is in the cloud: read at sign-in, when the Roll is opened, and after a minute */
  let last1 = 0, running = null;
  function refresh(now){ if(!C.uid()){ state = ''; return Promise.resolve(); } const uid = C.uid(); if(running && running.uid === uid) return running.p; if(!now && Date.now() - last1 < 60000) return Promise.resolve(); last1 = Date.now(); if(!C.sets()) state = 'wait';
    const r = {uid}; running = r; r.p = C.read().then(() => { if(running === r){ state = ''; noLink.clear(); window.rollTrim(true); } }, e => { if(running === r) state = 'lost'; log('Cloud: ' + errStr(e), 'warn'); }).then(() => { if(running === r) running = null; renderHistory(); rollUsage(); }); return r.p; }
  window.rollRefresh = refresh;
  { const f = rollFull; rollFull = window.rollFull = function(on){ if(!on) where = 'all'; const r = f.apply(this, arguments); if(on) refresh(true); return r; }; const s = window.rollShow; window.rollShow = function(v = true){ const r = s.apply(this, arguments); if(v) refresh(); return r; }; $('blkRoll').addEventListener('click', () => refresh()); }
  { const c = cloudStart; cloudStart = async function(){ const r = await c.apply(this, arguments); refresh(true); return r; }; }
  /* the whole Roll off this phone: says what stays */
  window.rollClearAsk = async () => { if(C.uid()) await refresh(true); const safe = historyQueue.filter(C.sure).length, only = historyQueue.length - safe;
    fotiAsk('🗑 ' + T('Take every picture off this phone?'), [safe && T('They stay in your cloud') + ': ' + safe + '.', only && T('Only on this phone, gone for good') + ': ' + only + '.'].filter(Boolean).join(' '), [[T('Take off this phone'), () => rollClear(), 'danger'], [T('Cancel')]]); };
  /* My cloud = the same list */
  window.cloudOpenRoll = () => { if(!$('commPage').hidden) commClose(); if(!signedCloud()){ acctShow(); return; } where = 'cloud'; rollFull(true); };
  window.rollCloudRow = async (stem, btn) => { const sets = await C.read(), set = sets && sets.get(stem); if(set) await open({stem, set, it: localOf(stem), t: madeAt(set)}, btn); };
  renderHistory(); }
