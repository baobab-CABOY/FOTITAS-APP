'use strict';
/* THE ROLL: all your pictures, in one place (owner, 2026-12-30). Signed in, that place is your account: every picture is there once, newest first, the same on every device.
   Which ones are also at hand on this phone is the app's business (sync.js), not the person's: no phone / cloud buttons.
   Marks only when something is not as usual:  ⏳ on its way to your account · 📱 only on this phone (no account, or left out on purpose).
   Touch a picture = it comes back exactly as it was saved: its photo with its settings, or, when there is no photo, its own dots, never filtered a second time. Undo brings back what was on the stage.
   ⋯ = download, make public, Trash (30 days). Plain script, loaded after blocks.js. */
{ const T = s => (window.__i18n ? window.__i18n.tr(s) : s), el = (t, c, x) => { const e = document.createElement(t); if(c) e.className = c; if(x !== undefined) e.textContent = x; if(t === 'button') e.type = 'button'; return e; };
  const C = window.rollCloud, urls = new Map(), URL_MS = 50 * 60000; let state = '', where = 'all';
  const cidOf = stem => (/^[0-9a-f]{8}-[0-9a-f-]{27}/i.exec(stem) || [''])[0];
  const localOf = stem => historyQueue.find(i => (i.cloud && C.stem(i.cloud) === stem) || (i.cid && i.cid === cidOf(stem)));
  const madeAt = (s, stem) => parseInt((/^[0-9a-f-]{36}_([0-9a-z]{7,9})(__|$)/.exec(stem || '') || ['', '-'])[1], 36) || Date.parse((s.json || s.png || s.src || {}).created_at || 0) || 0;

  /* phone and cloud together: {t, it?, stem?, set?} */
  function rows(){ const out = historyQueue.map(it => ({t: it.t, it, stem: it.cloud ? C.stem(it.cloud) : null})), sets = C.sets();
    if(sets) for(const [stem, set] of sets) if(set.png && !localOf(stem)) out.push({t: madeAt(set, stem), stem, set});
    return out.sort((a, b) => b.t - a.t); }
  /* the picture on the stage went to the Trash: saving it again is a new picture */
  const stale = () => { const t = opened && opened.cloud && C.trash(); if(t && t.has(C.stem(opened.cloud))) opened = null; return null; };
  window.rollRows = rows;
  const nameOf = r => { const t = cloudNameTags(r.set.png.name)[0] || 'photos', n = t === 'photos' ? 'Photo' : t; return n[0].toUpperCase() + n.slice(1); };
  const tagsOf = r => r.it ? rollTags(r.it) : cloudNameTags(r.set.png.name);
  /* pictures of the cloud: links that last an hour, asked for together */
  const fresh = n => !!urls.get(n) && Date.now() - urls.get(n).t < URL_MS;
  const noLink = new Map(), asks = n => !fresh(n) && !(noLink.get(n) > Date.now()); let soon = 0; const later = () => { clearTimeout(soon); soon = setTimeout(() => renderHistory(), 400); };
  async function links(names){ const now = Date.now(), need = names.filter(asks); if(!need.length) return false; need.forEach(n => noLink.set(n, now + 60000));   /* no link for it: not asked again for a minute */
    const got = sbOk(await (await C.box()).createSignedUrls(need.map(n => C.uid() + '/' + n), 3600)) || []; let any = false; need.forEach((n, i) => { if(got[i] && got[i].signedUrl){ urls.set(n, {u: got[i].signedUrl, t: now}); noLink.delete(n); any = true; } }); return any; }

  /* a cloud picture as a Roll item, not yet in the Roll */
  async function fetchItem(stem, set){ const b = await C.box(), get = async f => sbOk(await b.download(C.uid() + '/' + f.name)), look = await blobToCanvas(await get(set.png)); let form = null, photo = null; const only = !set.src && /\.(webp|jpe?g)$/i.test(set.png.name);   /* the first versions sent the photo itself under the name of the print */
    if(set.json && (set.src || only)) try{ const j = JSON.parse(await new Response(await get(set.json)).text()); if(j && j.fotitas_cloud && j.form){ form = j; photo = only ? look : await blobToCanvas(await get(set.src)); } }catch(e){ log('Cloud: ' + errStr(e) + ' (opened as a print)', 'warn'); form = photo = null; }
    const t = madeAt(set, stem) || Date.now(), k = Math.min(192 / look.width, 152 / look.height, 1), th = document.createElement('canvas'); th.width = Math.max(1, Math.round(look.width * k)); th.height = Math.max(1, Math.round(look.height * k)); { const x = th.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(look, 0, 0, th.width, th.height); }
    const el0 = photo || look, it = {t, ts: new Date(t).toTimeString().slice(0, 5), label: (form && form.label) || 'Photo', form: form ? form.form : collectForm(), st: (form && form.st) || {rot: 0, mirror: false, zoom: 100, strips: 1, look: currentLookKey}, kind: 'image', w: look.width, h: look.height, frames: null, mods: null, mono: null, thumb: th,
      src: {el: el0, w: el0.width, h: el0.height, ...((form && form.pic) || {})}, tags: cloudNameTags(set.png.name), cid: cidOf(stem) || cloudId(), cloud: C.uid() + '/' + set.png.name, local: false};
    if(!photo) it.src.bypass = true;   /* only the print is there: shown and printed dot for dot */
    if(!only) it.look = dotsOf(look) || C.lookOf({color: look}); if(form && form.ph) it.ph = form.ph; return it; }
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
  async function open(r, btn){ if(ROLL.full) rollFull(false); const go = async it => { const had = !!src; opened = null; await openItem(it); if(it.src && last){ opened = it; sign = sig(snapshotState()); shown = last; } if(had) toast('↶ ' + T('brings back what was there')); };
    try{ if(r.it){ if(window.rollUse) window.rollUse(r.it, () => go(r.it)); else await go(r.it); return; }
      const it = await busy(btn, () => fetchItem(r.stem, r.set)); if(window.rollUse) window.rollUse(it, () => go(it)); else await go(it); }catch(e){ log('Cloud: ' + errStr(e), 'err'); toast(T('This picture could not be opened')); } }
  async function busy(b, f){ if(b) b.classList.add('busy'); try{ return await f(); } finally { if(b) b.classList.remove('busy'); } }

  /* a cloud picture that is used again is kept at hand: the same picture, the same id, never a second copy */
  function keep(it){ const twin = localOf(C.stem(it.cloud)); if(twin) return twin; while(historyQueue.some(o => o.t === it.t)) it.t++; historyQueue.push(it); historyQueue.sort((a, b) => b.t - a.t); C.touch(it);
    while(historyQueue.length > ROLL_MAX){ let i = historyQueue.length - 1; while(i >= 0 && (historyQueue[i] === it || historyQueue[i].video || !C.sure(historyQueue[i]))) i--; if(i < 0) break; historyQueue.splice(i, 1); }   /* full: the oldest other one that is safe in the cloud makes room */
    rollForget(it.cid, C.stem(it.cloud)).catch(() => {}); renderHistory(); return it; }
  window.rollKeep = keep;
  const offPhone = it => { const k = historyQueue.indexOf(it); if(k >= 0) historyQueue.splice(k, 1); acctSoon(); };
  const waits = r => r.it && !r.stem && !r.it.video && signedCloud() && !r.it.local;
  const act = (b, f) => async () => { try{ await busy(b, f); }catch(e){ log('Cloud: ' + errStr(e), 'err'); toast(T('That did not work. Try again.')); } renderHistory(); };
  const canvasOf = async r => r.it ? await C.lookCanvas(r.it) || rollItemCanvas(r.it) : await blobToCanvas(sbOk(await (await C.box()).download(C.uid() + '/' + r.set.png.name)));
  function menu(r, b){ const it = r.it, video = it && it.video, L = [['🖼 ' + T('Open'), () => open(r, b)]];
    if(video) L.unshift(['▶ ' + T('Play'), () => vidPlay(it.video)]);
    if(it && it.local && !video && signedCloud()) L.push(['☁ ' + T('Add to my account'), act(b, () => rollToCloud(it))]);
    if(!video) L.push(['↓ ' + T('Download'), act(b, async () => { const cv = await canvasOf(r), blob = await new Promise(q => cv.toBlob(q, 'image/png')), a = el('a'); a.href = URL.createObjectURL(blob); a.download = 'fotitas-' + new Date(r.t).toISOString().slice(0, 10) + '.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); })]);
    if(!video && signedCloud() && typeof youStar === 'function') L.push(['☆ ' + T('Make public, in my gallery'), () => fotiAsk('☆ ' + T('Make it public?'), T('Everybody can see it in your gallery.'), [[T('Yes, make it public'), act(b, async () => youStar(await canvasOf(r), tagsOf(r), b))], [T('Cancel')]])]);
    L.push(['🗑 ' + T(r.stem && C.uid() ? 'Move to the Trash' : 'Delete…'), () => remove(r, b), 'danger'], [T('Cancel')]); fotiAsk(it ? it.label : T('Picture'), whereText(r), L); }
  const whereText = r => r.stem ? '' : waits(r) ? T('On its way to your account.') : T('Only on this phone.');
  /* in your account: to the Trash, at once. Nowhere else: asked first */
  function remove(r, b){ if(r.stem && C.uid()){ act(b, async () => { await C.bin([r.stem]); rollUsage(); toast('🗑 ' + T('In the Trash for 30 days')); })(); return; }
    fotiAsk('🗑 ' + T('Delete this picture?'), T('There is no other copy: it will be gone.'), [[T('Delete'), act(b, async () => { offPhone(r.it); await rollForget(r.it.cid, r.stem); toast(T('Deleted')); }), 'danger'], [T('Cancel')]]); }

  /* ---- the Trash ---- */
  const binned = () => { const t = C.trash(); return t ? [...t].filter(([, x]) => x.set && x.set.png).map(([stem, x]) => ({stem, set: x.set, at: x.at, t: x.at, bin: true})).sort((a, b) => b.at - a.at) : []; };
  const daysLeft = r => Math.max(0, 30 - Math.floor((Date.now() - r.at) / 864e5));
  function binMenu(r, b){ fotiAsk('🗑 ' + T('In the Trash'), T('Days left') + ': ' + daysLeft(r), [['↩ ' + T('Put back'), act(b, async () => { await C.back(r.stem); rollUsage(); toast(T('Back in your Roll')); })], [T('Delete for good'), act(b, () => C.purge([r.stem])), 'danger'], [T('Cancel')]]); }
  function binEmpty(b){ const L = binned(); fotiAsk('🗑 ' + T('Empty the Trash?'), T('Pictures') + ': ' + L.length + '. ' + T('They will be gone for good, on every device.'), [[T('Delete for good'), act(b, () => C.purge(L.map(r => r.stem))), 'danger'], [T('Cancel')]]); }

  /* one <img> per cloud picture, kept: a list that is drawn again does not load or flash again */
  const imgs = new Map();
  function picOf(n){ let im = imgs.get(n); const u = fresh(n) && urls.get(n); if(im && (im.dataset.ok || !u || im.dataset.u === String(u.t))) return im;
    if(!im){ im = el('img'); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; if(imgs.size > 500) imgs.clear(); imgs.set(n, im); im.onload = () => { im.dataset.ok = 1; im.classList.remove('wait'); }; im.onerror = () => { const v = urls.get(n); im.classList.add('wait'); if(v && im.dataset.u === String(v.t) && Date.now() - v.t > 30000){ urls.delete(n); later(); } }; im.classList.add('wait'); }
    if(u){ im.dataset.u = String(u.t); im.src = u.u; } return im; }

  function tile(r){ const it = r.it, w = el('div', 'hitem'), pic = el('button', 'hpic'), go = r.bin ? () => binMenu(r, w) : () => open(r, w); pic.title = T(r.bin ? 'In the Trash' : 'Use this picture'); pic.setAttribute('aria-label', pic.title + (it ? ': ' + it.label : ''));
    w.dataset.at = r.bin ? 'bin' : it ? (r.stem ? 'both' : waits(r) ? 'wait' : 'phone') : 'cloud';
    if(it){ const c = el('canvas'); c.width = it.thumb.width; c.height = it.thumb.height; if(c.width && c.height) c.getContext('2d').drawImage(it.thumb, 0, 0); pic.append(c); } else pic.append(picOf(r.set.png.name));
    if(it && it.video) pic.append(el('i', 'hplay', '▶'));
    pic.addEventListener('click', go); const m = r.bin || r.stem ? '' : waits(r) ? (AUTOC.full || it.wait ? '⚠ ' + T('not in your account') : '⏳') : '📱', s = el('span', 'hsync', m); s.hidden = !m; s.title = whereText(r);
    const d = new Date(r.t), today = d.toDateString() === new Date().toDateString(), foot = el('div', 'hfoot'), more = el('button', 'hmore', '⋯'); more.setAttribute('aria-label', T('More')); more.addEventListener('click', () => r.bin ? binMenu(r, w) : menu(r, w));
    foot.append(el('span', 'hk', r.bin ? daysLeft(r) + ' ' + T('days') : (it ? it.label : nameOf(r)) + ' · ' + (today ? d.toTimeString().slice(0, 5) : d.toLocaleDateString(undefined, {day: 'numeric', month: 'short'}))), more); w.append(pic, s, foot); return w; }

  renderHistory = function(){ const box = $('histList'), bar = $('rollTags'), signed = signedCloud(); $('rollCloudRow').hidden = true; { let g = false; try{ g = !!localStorage.getItem('fotitaGuest') && !ACCT.user; }catch(_){} $('rollWarn').hidden = !(g && historyQueue.length); $('rollWarnTxt').textContent = '⚠ ' + T('ONLY stored on this device.'); }
    let L = rows(); const B = signed ? binned() : []; if(!B.length) where = 'all'; const tags = [...new Set(L.flatMap(tagsOf))].sort(); if(rollFilter !== 'all' && !tags.includes(rollFilter)) rollFilter = 'all';
    bar.replaceChildren(); const chip = (t, on, f) => { const b = pillBtn(t); b.classList.toggle('active', on); b.addEventListener('click', () => { f(); renderHistory(); }); bar.append(b); };
    if(L.length || B.length){ chip(T('All'), where === 'all' && rollFilter === 'all', () => { where = 'all'; rollFilter = 'all'; });
      if(tags.length > 1) tags.forEach(t => chip(t, where === 'all' && rollFilter === t, () => { rollFilter = where === 'all' && rollFilter === t ? 'all' : t; where = 'all'; }));
      if(B.length) chip('🗑 ' + T('Trash') + ' ' + B.length, where === 'bin', () => { where = where === 'bin' ? 'all' : 'bin'; }); }
    const count = L.length; L = where === 'bin' ? B : L.filter(r => rollFilter === 'all' || tagsOf(r).includes(rollFilter));
    const max = ROLL.full ? 400 : 30, show = L.slice(0, max); box.replaceChildren(...show.map(tile));
    if(!show.length) box.append(el('p', 'bhint', T('Saved and printed pictures appear here. Touch one to get it back exactly as it was.')));
    if(where === 'bin') box.append(Object.assign(el('button', 'pill hstate', '🗑 ' + T('Empty the Trash')), {onclick: e => binEmpty(e.currentTarget)}));
    if(C.old()) box.prepend(el('p', 'bhint', '⚠ ' + T('This is an old version of FOTITAS. Open the current one: nothing is saved in your account from here.')));
    if(signed && state) box.append(Object.assign(el('button', 'pill hstate', state === 'wait' ? '☁ …' : '☁ ' + T('Your account does not answer. Try again')), {onclick: () => refresh(true)}));
    if(L.length > max) box.append(Object.assign(el('button', 'pill hstate', '⤢ ' + T('Show all') + ' (' + L.length + ')'), {onclick: () => rollFull(true)}));
    const far = show.filter(r => r.set && !(imgs.get(r.set.png.name) || {dataset: {}}).dataset.ok && asks(r.set.png.name)).map(r => r.set.png.name); if(far.length) links(far).then(any => { if(any) renderHistory(); }).catch(e => log('Cloud: ' + errStr(e), 'warn'));
    rollHead(); if(window.rollState) window.rollState(count); };

  /* what is in the cloud: read at sign-in, when the Roll is opened, and after a minute */
  let last1 = 0, running = null;
  function refresh(now){ if(!C.uid()){ state = ''; return Promise.resolve(); } const uid = C.uid(); if(running && running.uid === uid) return running.p; if(!now && Date.now() - last1 < 60000) return Promise.resolve(); last1 = Date.now(); if(!C.sets()) state = 'wait';
    const r = {uid}; running = r; r.p = C.read().then(() => { if(running === r){ state = ''; noLink.clear(); window.rollTrim(true); } }, e => { if(running === r) state = 'lost'; log('Cloud: ' + errStr(e), 'warn'); }).then(() => { if(running === r) running = null; renderHistory(); rollUsage(); }); return r.p; }
  window.rollRefresh = refresh;
  { const f = rollFull; rollFull = window.rollFull = function(on){ if(!on) where = 'all'; const r = f.apply(this, arguments); if(on) refresh(true); return r; }; const s = window.rollShow; window.rollShow = function(v = true){ const r = s.apply(this, arguments); if(v) refresh(); return r; }; $('blkRoll').addEventListener('click', () => refresh()); }
  { const c = cloudStart; cloudStart = async function(){ const r = await c.apply(this, arguments); refresh(true); return r; }; }
  /* the whole Roll: to the Trash; what is only on this phone is said */
  window.rollClearAsk = async () => { if(C.uid()) await refresh(true); const L = rows(), safe = C.uid() ? L.filter(r => r.stem).map(r => r.stem) : [], only = L.length - safe.length + rollParked();
    fotiAsk('🗑 ' + T('Delete the whole Roll?'), [safe.length && T('To the Trash for 30 days') + ': ' + safe.length + '.', only && T('Only on this phone, gone for good') + ': ' + only + '.'].filter(Boolean).join(' '), [[T('Delete'), act(null, async () => { if(safe.length) await C.bin(safe); rollClear(); rollUsage(); }), 'danger'], [T('Cancel')]]); };
  window.cloudOpenRoll = () => { if(!$('commPage').hidden) commClose(); rollFull(true); };
  renderHistory(); }
