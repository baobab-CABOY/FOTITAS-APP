
/* ===================== Dec 9b: tags, jump-to-settings, Ideas buttons, Challenges (yours, community, reminder) ===================== */
/* every tag a picture can carry: looks, mods, frames */
function tagList(){
  const t = new Set();
  try{ Object.values(LOOK_NAMES).forEach(n => t.add('Look: ' + n)); }catch(_){}
  try{ MODS.forEach(m => t.add(m.name)); }catch(_){}
  ['Mural', '3D', 'Double exp', 'Zine', 'Booth', 'Scan', 'Frame'].forEach(x => t.add(x));
  return [...t];
}
['commTag'].forEach(id => { const s = $(id); if(!s) return; tagList().filter(n => !/^Look: /.test(n)).forEach(n => { const o = document.createElement('option'); o.value = n.replace(/^Look: /, 'Look: '); o.textContent = n; s.appendChild(o); }); });
$('commTag').addEventListener('change', () => commRender());

/* settings you can attach and re-open in one tap */
function jumpSnap(){
  const cards = []; try{ Object.keys(MOD_ON).forEach(id => { try{ if(MOD_ON[id]() && id !== 'tabFrameCard') cards.push(id); }catch(_){} }); }catch(_){}
  return {look: currentLookKey, mode: $('mode').value, frame: $('frame').value, cap: $('caption').value.slice(0, 40), cards: cards.slice(0, 6)};
}
function jumpApply(j){
  if(!j) return; try{ commClose(); }catch(_){} try{ $('acctOverlay').hidden = true; }catch(_){}
  if(j.action){ chalGo(j.action); return; }
  if(j.look && LOOKS[j.look]) applyLook(j.look);
  if(j.mode && $('mode').value !== j.mode && [...$('mode').options].some(o => o.value === j.mode)){ $('mode').value = j.mode; $('mode').dispatchEvent(new Event('change', {bubbles: true})); }
  if(j.frame && [...$('frame').options].some(o => o.value === j.frame)){ $('frame').value = j.frame; $('frame').dispatchEvent(new Event('input', {bubbles: true})); $('frame').dispatchEvent(new Event('change', {bubbles: true})); }
  if(j.cap != null){ $('caption').value = j.cap; $('caption').dispatchEvent(new Event('input', {bubbles: true})); }
  const first = (j.cards || [])[0]; if(first && $(first)){ chalOpenCard(first); }
  log('▶ Settings opened. Take or load a picture.', 'ok');
}
/* Ideas: one button opens the right mod */
const IDEA_ACT = {'Party photomaton': 'selfo', 'Kids gathering': 'selfo', 'Portrait gifts': 'look:portrait', 'Crops': 'crop', 'Festival gifting': 'frame', 'Texture hunt': 'stickersheet', 'Golden-hour silhouettes': 'look:halftone', 'Collage day': 'decoupage', 'Mandala together': 'live', 'Photowalk': 'live', 'Cheap macro': 'live', 'Postcard chain': 'live', 'Print swap': 'live', 'One-minute portraits': 'live'};
const IDEA_GO = t => /selfomaton/i.test(t) ? 'selfo' : /zine maker|zine/i.test(t) ? 'zine' : /crop/i.test(t) ? 'crop' : /double/i.test(t) ? 'dexp' : /haiku/i.test(t) ? 'haiku' : /pixel/i.test(t) ? 'pixel' : /mural/i.test(t) ? 'mural' : /sticker/i.test(t) ? 'icons' : /polaroid|high-key/i.test(t) ? 'look:portrait' : 'live';
{ const _cr = commRender; commRender = function(){ const r = _cr.apply(this, arguments);
  try{ if(COMM.gallery === 'ideas' && COMM.ideasSub !== 'chal') document.querySelectorAll('#commList .idea-card').forEach((card, i) => { if(card.querySelector('.idea-go') || !IDEAS[i]) return; const go = pillBtn('▶ Take me there'); go.classList.add('idea-go', 'cap-start'); const act = IDEAS[i].a || IDEA_ACT[IDEAS[i].t] || IDEA_GO(IDEAS[i].steps.join(' ')); go.addEventListener('click', () => jumpApply({action: act})); card.appendChild(go); }); }catch(_){}
  try{ if(COMM.gallery === 'chal' || (COMM.gallery === 'ideas' && COMM.ideasSub === 'chal')) chal9Render(); }catch(_){}
  $('commTag').hidden = !['art', 'favs', 'gift'].includes(COMM.gallery);
  return r; }; }

/* ---------- Challenges: Today · Yours · Community, and a reminder above the picture ---------- */
const CH9 = {tab: 'today'};
const CH_ACTIONS = [['live', '📸 Live camera'], ['booth', '🎞 Photobooth'], ['scan', '〰 Scanline'], ['crop', '⬚ Crop'], ['zine', '📖 Zine Maker'], ['haiku', '🌸 Haiku'], ['pixel', '👾 Pixel art'], ['dexp', '👥 Double exposure'],
  ['icons', '⭐ Sticker'], ['label', '🏷 Label'], ['useful', '🗒 Useful'], ['banner', '📜 Banner'], ['blend', '🎭 Face Blend'], ['mirror', '🪞 Funny Mirror'], ['sketch', '✏️ Sketch'], ['receipts', '🧾 Receipts'], ['kid', '🧸 Kid mode'], ['look:ascii', '🔤 ASCII look'], ['look:halftone', '◉ Halftone look']];
function chMine(){ try{ return JSON.parse(localStorage.getItem('fotitasMyChal') || '[]') || []; }catch(_){ return []; } }
function chMineSave(a){ try{ localStorage.setItem('fotitasMyChal', JSON.stringify(a.slice(0, 200))); }catch(_){} chReminder(); }
function chActLabel(a){ const f = CH_ACTIONS.find(x => x[0] === a); return f ? f[1] : a; }
function chMineList(body){
  const hh = document.createElement('p'); hh.className = 'label'; hh.style.marginTop = '10px'; hh.textContent = '📌 Challenges you took'; body.appendChild(hh);
    const mine = chMine(); if(!mine.length){ const e = document.createElement('p'); e.className = 'bhint'; e.textContent = 'Take one in 👥 Community: it shows here, done or not.'; body.appendChild(e); }
    mine.forEach((c, i) => { const card = document.createElement('div'); card.className = 'chal-card' + (c.done ? ' done' : '');
      card.innerHTML = '<p class="label"></p><p class="c-bb"></p><span class="comm-by"></span><div class="row"></div>'; card.querySelector('.label').textContent = c.t; card.querySelector('.c-bb').textContent = c.b || ''; card.querySelector('.comm-by').textContent = chActLabel(c.a) + ' · ' + new Date(c.created).toLocaleDateString() + (c.done ? ' · done ' + new Date(c.done).toLocaleDateString() : '');
      const r = card.querySelector('.row'), go = pillBtn('▶ Start'); go.addEventListener('click', () => jumpApply({action: c.a}));
      const dn = pillBtn(c.done ? '✓ Done' : '☐ Done'); dn.addEventListener('click', async () => { const a2 = chMine(); a2[i].done = a2[i].done ? null : Date.now(); chMineSave(a2); if(c.sid && CLOUD.user){ try{ const sb = await cloud(); sbOk(await sb.from('user_challenges').update({done_at: a2[i].done ? new Date().toISOString() : null}).eq('id', c.sid)); }catch(_){} } chal9Render(); });
      const del = pillBtn('🗑'); armed(del, 'Delete?', async () => { const a2 = chMine(); a2.splice(i, 1); chMineSave(a2); if(c.sid && CLOUD.user){ try{ const sb = await cloud(); sbOk(await sb.from('user_challenges').delete().eq('id', c.sid)); }catch(_){} } chal9Render(); });
      r.append(go, dn, del); body.appendChild(card); });
}
function chal9Render(){
  const P = $('chalPanel'); if(!P) return;
  let top = P.querySelector('.ch9-tabs'); if(!top){ top = document.createElement('div'); top.className = 'comm-tabs ch9-tabs'; P.prepend(top); const body = document.createElement('div'); body.className = 'ch9-body'; top.after(body); }
  top.innerHTML = ''; [['today', '🎯 Yours'], ['yours', '💡 Suggest'], ['community', '👥 Community']].forEach(([k, t]) => { const b = pillBtn(t); b.classList.toggle('active', CH9.tab === k); b.addEventListener('click', () => { CH9.tab = k; chal9Render(); }); top.appendChild(b); });
  const body = P.querySelector('.ch9-body'); if($('chalBox') && $('chalBox').parentNode === body) P.appendChild($('chalBox')); body.innerHTML = '';
  $('chalBox').hidden = CH9.tab !== 'today'; if(CH9.tab === 'today'){ body.appendChild($('chalBox')); chMineList(body); return; }
  if(CH9.tab === 'yours'){
    const f = document.createElement('div'); f.className = 'card comm-card';
    f.innerHTML = '<p class="label">Suggest a challenge for everyone</p><p class="bhint">An admin reads it first. If it is approved it is posted for the whole community (Challenges and 💡 Ideas).</p><input class="c-t" maxlength="80" placeholder="e.g. One print a day of something blue"><textarea class="c-b" rows="2" maxlength="500" placeholder="Details (optional)"></textarea><label class="sl">Opens<select class="c-a"></select></label><div class="row"></div><p class="bhint c-msg"></p>';
    CH_ACTIONS.forEach(([k, t]) => { const o = document.createElement('option'); o.value = k; o.textContent = t; f.querySelector('.c-a').appendChild(o); });
    const add = pillBtn('📨 Send to the admins'); add.addEventListener('click', async () => {
      const t = f.querySelector('.c-t').value.trim(), b = f.querySelector('.c-b').value.trim(), a = f.querySelector('.c-a').value, msg = f.querySelector('.c-msg');
      if(t.length < 3){ msg.textContent = 'A title of 3 letters or more, please.'; return; }
      if(typeof badWords === 'function' && badWords(t + ' ' + b)){ msg.textContent = 'Please remove the rude words.'; return; }
      if(!(CLOUD && CLOUD.user)){ msg.textContent = 'Sign in to your FOTITAS account (👤) to suggest a challenge.'; return; }
      try{ const sb = await cloud(); sbOk(await sb.from('user_challenges').insert({user_id: CLOUD.user.id, author: (CLOUD.display || 'artist').slice(0, 32), title: t, body: b, jump: {action: a, suggest: true}, is_public: false}));
        msg.textContent = 'Thank you! An admin will review it.'; f.querySelector('.c-t').value = ''; f.querySelector('.c-b').value = ''; }
      catch(e){ msg.textContent = (typeof noServer === 'function' && noServer(e)) ? SERVER_SOON : errStr(e); } });
    f.querySelector('.row').appendChild(add); body.appendChild(f);
    return;
  }
  /* community */
  const note = document.createElement('p'); note.className = 'bhint'; note.textContent = 'Challenges from the community (approved by the admins). Take one: it goes into 🎯 Yours.'; body.appendChild(note);
  if(!(CLOUD && CLOUD.user)){ const e = document.createElement('p'); e.className = 'bhint'; e.textContent = 'Sign in to your FOTITAS account to see the community challenges.'; body.appendChild(e); return; }
  (async () => { try{ const sb = await cloud(), rows = sbOk(await sb.from('user_challenges').select('id,user_id,author,title,body,jump,created_at').eq('is_public', true).eq('hidden', false).neq('user_id', CLOUD.user.id).order('created_at', {ascending: false}).limit(60)) || [];
      if(!rows.length){ const e = document.createElement('p'); e.className = 'bhint'; e.textContent = 'Nothing yet: suggest one in 💡 Suggest.'; body.appendChild(e); }
      rows.forEach(r => { const card = document.createElement('div'); card.className = 'chal-card'; card.innerHTML = '<p class="label"></p><p class="c-bb"></p><span class="comm-by"></span><div class="row"></div>';
        card.querySelector('.label').textContent = r.title; card.querySelector('.c-bb').textContent = r.body || ''; const act = (r.jump && r.jump.action) || 'live'; card.querySelector('.comm-by').textContent = 'by ' + r.author + ' · ' + chActLabel(act);
        const go = pillBtn('▶ Start'); go.addEventListener('click', () => jumpApply({action: act}));
        const take = pillBtn('＋ Take it'); take.addEventListener('click', () => { const a2 = chMine(); a2.unshift({id: 'c' + r.id, t: r.title, b: r.body || '', a: act, created: Date.now(), done: null, pub: false}); chMineSave(a2); take.textContent = '✓ In Yours'; take.disabled = true; });
        card.querySelector('.row').append(go, take); body.appendChild(card); });
    }catch(e){ const t = document.createElement('p'); t.className = 'bhint'; t.textContent = (typeof noServer === 'function' && noServer(e)) ? SERVER_SOON : errStr(e); body.appendChild(t); } })();
}
/* reminder above the picture: today's challenge (and your unfinished ones) while the switch is on */
const chRem = document.createElement('div'); chRem.id = 'chalRem'; chRem.className = 'chal-rem'; chRem.hidden = true; $('mainStageCard').before(chRem);
function chReminder(){
  let on = true; try{ on = chalOn(); }catch(_){}
  const items = [];
  try{ const t = chalToday(); if(!chalDone('day', t.keys.day)) items.push({t: t.day[0], a: t.day[1], k: ['day', t.keys.day]}); }catch(_){}
  chMine().filter(c => !c.done).slice(0, 2).forEach(c => items.push({t: c.t, a: c.a, mine: c.id}));
  chRem.hidden = !on || !items.length; if(chRem.hidden) return;
  chRem.innerHTML = ''; const it = items[0];
  const s = document.createElement('span'); s.textContent = '🎯 ' + it.t + (items.length > 1 ? '  (+' + (items.length - 1) + ')' : ''); chRem.appendChild(s);
  const go = document.createElement('button'); go.type = 'button'; go.className = 'pill'; go.textContent = '▶'; go.title = 'Start'; go.addEventListener('click', () => jumpApply({action: it.a}));
  const dn = document.createElement('button'); dn.type = 'button'; dn.className = 'pill'; dn.textContent = '✓'; dn.title = 'Done';
  dn.addEventListener('click', () => { if(it.k){ try{ localStorage.setItem('fotitasChal:' + it.k[0] + ':' + it.k[1], '1'); }catch(_){} } else { const a2 = chMine(), x = a2.find(c => c.id === it.mine); if(x) x.done = Date.now(); chMineSave(a2); } chReminder(); try{ chalRender(); }catch(_){} });
  const more = document.createElement('button'); more.type = 'button'; more.className = 'pill'; more.textContent = '…'; more.title = 'All challenges'; more.addEventListener('click', () => { commOpen(); COMM.gallery = 'chal'; document.querySelectorAll('#commTabs [data-g]').forEach(b => b.classList.toggle('active', b.dataset.g === 'chal')); commRender(); });
  chRem.append(go, dn, more);
}
$('chalOn').addEventListener('change', chReminder);
{ const lab = $('chalOn').closest('label'); if(lab){ const b = lab.querySelector('b'); if(b) b.textContent = '🎯 Remind me above the picture'; } }
chReminder(); setInterval(chReminder, 60000);

/* ===================== V1.8.0: Community YOU tab, gallery stars, LIKED, sort by week / month ===================== */
/* star a picture (from the roll or the private cloud) = share it publicly AND put it in your gallery (asks first) */
async function youStar(canvas, tags, btn){
  if(!(COMM_CLOUD && CLOUD.user)){ log('Sign in to your FOTITAS cloud account (👤) to have a gallery.', 'err'); acctShow(); return false; }
  if(!(await agreeHas()) && !(await agreeAsk())){ log('A gallery picture is public: it needs the agreement. Nothing was shared.', 'warn'); return false; }
  try{ if(btn){ btn.disabled = true; btn.textContent = '…'; }
    const c = canvas.height > 2400 ? fitCanvas(canvas, 2400) : canvas;
    const id = await COMM_CLOUD.post({caption: '', settings: '', mods: (tags || []).join(', '), image: c.toDataURL('image/png'), author: CLOUD.display});
    if(id) await COMM_CLOUD.setGallery(id, true);
    if(btn){ btn.textContent = STAR_ON; btn.classList.add('active'); } log('★ Shared and added to your gallery.', 'ok'); return true; }
  catch(e){ if(btn){ btn.disabled = false; btn.textContent = STAR_OFF; } log('Gallery: ' + errStr(e), 'err'); return false; }
}
/* V1.8.1: open a picture from YOU on the stage, with every mod and the printer (asks first if work would be lost) */
async function youOpen(canvasOrPromise, anchor){
  const go = async () => { const c = await canvasOrPromise; if(!c) return; commClose(); if(stream) stopCam(); src = {el: c, w: c.width, h: c.height}; rot = 0; mirror = false; draw(); scrollToStage(); log('✎ Opened on the stage: print it or change it with any mod.', 'ok'); };
  if(typeof workInProgress === 'function' && workInProgress() && typeof rollAsk === 'function') rollAsk(anchor, 'Open this picture? What is on the stage now will be replaced.', [['💾 Save mine to the roll, then open', () => { try{ saveToHistory(null, false); }catch(_){} go(); }, 'cap-start'], ['Open without saving', go], ['Cancel', null]]);
  else go(); }
const urlToCanvas = u => new Promise((res, rej) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); res(c); }; im.onerror = () => rej(new Error('could not load the picture')); im.src = u; });
const STAR_OFF = '☆', STAR_ON = '★';
function youSection(body, title, hint){ const h = document.createElement('p'); h.className = 'label'; h.style.marginTop = '12px'; h.textContent = title; body.appendChild(h);
  if(hint){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = hint; body.appendChild(p); }
  const g = document.createElement('div'); g.className = 'you-grid'; body.appendChild(g); return g; }
function youTile(grid, url, sub){ const w = document.createElement('div'); w.className = 'you-tile'; const im = document.createElement('img'); im.src = url; im.loading = 'lazy'; w.appendChild(im);
  if(sub){ const s = document.createElement('span'); s.className = 'comm-by'; s.textContent = sub; w.appendChild(s); } const r = document.createElement('div'); r.className = 'row'; w.appendChild(r); grid.appendChild(w); return r; }
async function youRender(){
  const P = $('youPanel'); P.hidden = false; { const pb = $('pubBox'); if(pb && pb.parentNode === P){ pb.hidden = true; $('pubLink').after(pb); } } P.innerHTML = '';   /* V1.8.1: clearing destroyed the profile box (YOU vanished until restart) */
  const tok = (youRender.tok = (youRender.tok || 0) + 1);
  if(!(COMM.store.name === 'cloud' && CLOUD.user)){ const e = document.createElement('p'); e.className = 'bhint'; e.textContent = 'Sign in to your FOTITAS cloud account (👤) to have a public profile, a cloud and a gallery.'; P.appendChild(e);
    const b = pillBtn('👤 Sign in'); b.addEventListener('click', () => acctShow()); P.appendChild(b); return; }
  const prof = $('pubBox'); P.appendChild(prof); prof.hidden = false; try{ await pubLoad(); }catch(_){} if(tok !== youRender.tok) return; prof.hidden = false;
  /* 1. your public pictures: star = in your gallery */
  const g1 = youSection(P, '🌍 Your shared pictures', '★ in the gallery on your public profile · ✎ open in the app · 🗑 delete.');
  try{ const posts = await COMM_CLOUD.list('art', {user: CLOUD.user.id, limit: 120}); if(tok !== youRender.tok) return;
    if(!posts.length){ const e = document.createElement('p'); e.className = 'bhint'; e.textContent = 'Nothing shared yet.'; g1.appendChild(e); }
    posts.forEach(p => { const r = youTile(g1, p.image, (p.caption || '') + (p.mods ? ' · ' + p.mods : '')); const s = pillBtn(p.inGallery ? '★' : '☆'); s.title = 'In my gallery'; s.classList.toggle('active', p.inGallery);
      s.addEventListener('click', async () => { try{ await COMM_CLOUD.setGallery(p.id, !p.inGallery); p.inGallery = !p.inGallery; s.textContent = p.inGallery ? '★' : '☆'; s.classList.toggle('active', p.inGallery); }catch(e){ log('Gallery: ' + errStr(e), 'err'); } }); r.appendChild(s);
      const op = pillBtn('✎'); op.title = 'Open in the app (print it, change it)'; op.addEventListener('click', () => youOpen(urlToCanvas(p.image), op)); r.appendChild(op);
      const dl = pillBtn('🗑'); dl.title = 'Delete this shared picture'; armed(dl, 'Delete?', async () => { try{ await COMM_CLOUD.remove(p.id); dl.closest('.you-tile').remove(); log('Shared picture deleted.', 'ok'); }catch(e){ log('Delete: ' + errStr(e), 'err'); } }); r.appendChild(dl); }); }
  catch(e){ g1.textContent = noServer(e) ? SERVER_SOON : errStr(e); }
  /* 2. your private cloud: ☆ shares it to your gallery (asks first, it becomes public) */
  const g2 = youSection(P, '☁ Your private cloud', 'Only you see these. ☆ makes one public and puts it in your gallery (you confirm first) · ✎ open in the app · 🗑 delete.');
  try{ const sb = await cloud(), uid = CLOUD.user.id, files = (sbOk(await sb.storage.from('cloud').list(uid, {limit: 200, sortBy: {column: 'created_at', order: 'desc'}})) || []).filter(f => f.name && f.id && !/\.json$|\.src\./i.test(f.name));
    if(!files.length){ const e = document.createElement('p'); e.className = 'bhint'; e.textContent = 'Your cloud is empty: in the Roll, tap ☁ Send.'; g2.appendChild(e); }
    const urls = files.length ? sbOk(await sb.storage.from('cloud').createSignedUrls(files.map(f => uid + '/' + f.name), 3600)) || [] : [];
    files.forEach((f, i) => { const u = urls[i] && urls[i].signedUrl; if(!u) return; const tags = cloudNameTags(f.name); const r = youTile(g2, u, tags.map(t => '#' + t.replace(/ /g, '')).join(' '));
      const s = pillBtn(STAR_OFF); s.title = 'Make it public and put it in your gallery'; armed(s, 'Public?', async () => { try{ const c = await blobToCanvas(sbOk(await sb.storage.from('cloud').download(uid + '/' + f.name))); await youStar(c, tags, s); }catch(e){ log('Gallery: ' + errStr(e), 'err'); } }); r.appendChild(s);
      const op = pillBtn('✎'); op.title = 'Open in the app'; op.addEventListener('click', () => youOpen((async () => blobToCanvas(sbOk(await sb.storage.from('cloud').download(uid + '/' + f.name))))(), op)); r.appendChild(op);
      const dl = pillBtn('🗑'); dl.title = 'Delete from my cloud'; armed(dl, 'Delete?', async () => { try{ await cloudRemove(uid + '/' + f.name); dl.closest('.you-tile').remove(); log('Deleted from your cloud.', 'ok'); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } }); r.appendChild(dl); }); }
  catch(e){ g2.textContent = noServer(e) ? SERVER_SOON : errStr(e); }
  /* 3. from your roll on this phone */
  const g3 = youSection(P, '🎞 From your roll (this phone)', '☆ gallery · ☁ save to your cloud · ✎ open in the app · 🗑 delete.');
  if(!historyQueue.length){ const e = document.createElement('p'); e.className = 'bhint'; e.textContent = 'Your roll is empty.'; g3.appendChild(e); }
  historyQueue.slice(0, 60).forEach(it => { let u = ''; try{ u = it.thumb.toDataURL('image/jpeg', .7); }catch(_){} const r = youTile(g3, u, rollTags(it).map(t => '#' + t.replace(/ /g, '')).join(' '));
    const s = pillBtn(STAR_OFF); s.title = 'Make it public and put it in your gallery'; armed(s, 'Public?', () => youStar(rollItemCanvas(it), rollTags(it), s)); r.appendChild(s);
    if(!it.cloud){ const cb = pillBtn('☁'); cb.title = 'Save to my cloud'; cb.addEventListener('click', async () => { cb.disabled = true; try{ await rollToCloud(it, cb); cb.remove(); }catch(e){ cb.disabled = false; log('Cloud: ' + errStr(e), 'err'); } }); r.appendChild(cb); }
    const op = pillBtn('✎'); op.title = 'Open in the app'; op.addEventListener('click', () => { commClose(); rollLoadAsked(it, op); scrollToStage(); }); r.appendChild(op);
    const dl = pillBtn('🗑'); dl.title = 'Delete from the roll'; armed(dl, it.cloud ? 'Delete? (cloud copy stays)' : 'Delete for good?', () => { const k = historyQueue.indexOf(it); if(k >= 0) historyQueue.splice(k, 1); try{ renderHistory(); }catch(_){} dl.closest('.you-tile').remove(); }); r.appendChild(dl); });
}
/* tags in cloud file names: <time>__tag1-tag2.png (so cloud pictures are tagged too, no server change needed) */
function cloudNameTags(name){ const m = /__([a-z0-9_-]+)\.png$/i.exec(name || ''); return m ? m[1].split('-').filter(Boolean).map(t => t.replace(/_/g, ' ')) : []; }
function cloudTagSuffix(tags){ const t = (tags || []).map(x => String(x).toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '_')).filter(Boolean).slice(0, 6).join('-'); return t ? '__' + t.slice(0, 80) : ''; }
/* tabs: YOU + LIKED */
{ const tabs = $('commTabs'), fav = tabs.querySelector('[data-g="favs"]'); if(fav) fav.textContent = '♥ LIKED';
  if(!tabs.querySelector('[data-g="you"]')){ const b = document.createElement('button'); b.type = 'button'; b.dataset.g = 'you'; b.textContent = '🙋 YOU'; tabs.insertBefore(b, tabs.querySelector('[data-g="admin"]'));
    }
  const yp = document.createElement('div'); yp.id = 'youPanel'; yp.hidden = true; $('votePanel').after(yp); }
{ const _cr2 = commRender; commRender = function(){
    if(COMM.gallery !== 'you'){ const yp = $('youPanel'); if(yp){ yp.hidden = true; const pb = $('pubBox'); if(pb && pb.parentNode === yp){ pb.hidden = true; $('pubLink').after(pb); } } return _cr2.apply(this, arguments); }
    ['adminPanel', 'votePanel', 'museumPanel', 'chalPanel'].forEach(id => $(id).hidden = true); try{ musPreviewStop(); }catch(_){}
    COMM.tok = (COMM.tok || 0) + 1; $('commList').hidden = true; $('commTools').hidden = true; $('commNote').hidden = true; $('btnCommShare').hidden = true; $('commShareBox').hidden = true;
    $('commTabs').querySelectorAll('[data-g]').forEach(b => b.classList.toggle('active', b.dataset.g === 'you'));
    youRender(); }; }
/* the public profile lives in Community → YOU now: the account panel only links to it */
{ const _pl = pubLoad; pubLoad = async function(){ const r = await _pl.apply(this, arguments); const pb = $('pubBox'); if(pb && pb.parentNode !== $('youPanel')) pb.hidden = true; return r; }; }
{ const lnk = document.createElement('div'); lnk.className = 'acct-sec'; lnk.id = 'pubLink'; const b = pillBtn('🌍 Your PUBLIC profile');
  b.addEventListener('click', () => { $('acctOverlay').hidden = true; commOpen(); $('commTabs').querySelector('[data-g="you"]').click(); }); lnk.appendChild(b); $('pubBox').before(lnk); }
/* V1.8.0: suggested challenges wait for an admin (Admin → 🎯 Challenges); approved ones go to Challenges › Community and 💡 Ideas */
{ const t = document.createElement('button'); t.type = 'button'; t.dataset.a = 'chal'; t.textContent = '🎯 Challenges'; $('adminTabs').appendChild(t); }
{ const _ar = adminRender; adminRender = async function(){
  if(ADM.tab !== 'chal') return _ar.apply(this, arguments);
  const box = $('adminBody'); box.innerHTML = '<p class="bhint">Loading…</p>'; $('admSortRow').hidden = true;
  $('adminTabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.a === 'chal'));
  try{ if(!CLOUD.admin) throw new Error('Admins only'); const sb = await cloud();
    const rows = (sbOk(await sb.from('user_challenges').select('id,user_id,author,title,body,jump,created_at').eq('is_public', false).order('created_at', {ascending: true}).limit(100)) || []).filter(r => r.jump && r.jump.suggest);
    box.innerHTML = ''; if(!rows.length){ box.innerHTML = '<p class="bhint">No challenge suggestions waiting. 🎉</p>'; return; }
    rows.forEach(r => { const c = document.createElement('div'); c.className = 'card comm-card'; c.innerHTML = '<p class="label"></p><p class="c-bb"></p><span class="comm-by"></span><div class="row"></div>';
      c.querySelector('.label').textContent = r.title; c.querySelector('.c-bb').textContent = r.body || ''; const act = r.jump.action || 'live'; c.querySelector('.comm-by').textContent = 'by ' + r.author + ' · ' + chActLabel(act) + ' · ' + commDate(r.created_at);
      const ok = pillBtn('✓ Approve'); ok.addEventListener('click', async () => { ok.disabled = true; try{
          sbOk(await sb.from('user_challenges').insert({user_id: CLOUD.user.id, author: r.author, title: r.title, body: r.body || '', jump: {action: act}, is_public: true}));
          sbOk(await sb.from('suggestions').insert({user_id: CLOUD.user.id, author: r.author, category: 'ideas', title: r.title, body: r.body || '', images: [], jump: {action: act}}));
          sbOk(await sb.from('user_challenges').delete().eq('id', r.id)); c.remove(); log('Challenge approved and posted.', 'ok'); }catch(e){ ok.disabled = false; log('Approve: ' + errStr(e), 'err'); } });
      const no = pillBtn('✕ Reject'); armed(no, 'Reject?', async () => { try{ sbOk(await sb.from('user_challenges').delete().eq('id', r.id)); c.remove(); }catch(e){ log('Reject: ' + errStr(e), 'err'); } });
      c.querySelector('.row').append(ok, no); box.appendChild(c); }); }
  catch(e){ box.innerHTML = ''; const t = document.createElement('p'); t.className = 'bhint'; t.textContent = errStr(e); box.appendChild(t); } }; }

/* ===================== V1.8.1 Ideas: 50 more, categories, the mod each one uses, filters ===================== */
const IDEA_CATS = [['therapy', '🌿 Therapeutic art'], ['community', '🤝 Community building'], ['free', '🎨 Free art making'], ['self', '🪞 Self exploration'], ['roll', '🎞 Roll & curating'], ['gift', '🎁 Gifts & everyday'], ['kids', '🧸 Kids & family'], ['lab', '🧪 Experiments']];
const IDEA_CAT_OLD = {'Party photomaton': 'community', 'Kids gathering': 'kids', 'Portrait gifts': 'gift', 'Crops': 'free', 'Festival gifting': 'community', 'Texture hunt': 'free', 'Golden-hour silhouettes': 'free', 'Collage day': 'free', 'Mandala together': 'therapy', 'Photowalk': 'community', 'Cheap macro': 'lab', 'Postcard chain': 'community', 'Print swap': 'community', 'One-minute portraits': 'community'};
const I = (cat, a, t, s, steps, need) => ({cat, a, t, s, steps, need: need || 'Your phone and the printer'});
const IDEAS_MORE = [
  /* 🌿 Therapeutic art */
  I('therapy', 'doodle', 'Worry, then let go', 'Draw what weighs on you, then change it.', ['Open 🖍 Doodle on a blank page.', 'Draw the worry as a shape, not words.', 'Print it.', 'Tear it, fold it, or glue a nicer picture over it.'], 'Paper bin or a notebook'),
  I('therapy', 'live', 'Five things I can see', 'A grounding walk for anxious moments.', ['Look around and find 5 things you can see.', 'Photograph each with the 📸 camera.', 'Print the five as a strip.', 'Write one word under each.']),
  I('therapy', 'haiku', 'Feelings haiku', 'Three lines for one feeling.', ['Take a picture of something that matches your mood.', 'Open 🌸 Haiku and write 5-7-5 syllables about the feeling.', 'Print it and keep it in a journal.']),
  I('therapy', 'look:halftone', 'Slow photo', 'One picture, ten slow minutes.', ['Pick one object near you.', 'Take 10 photos, moving very slowly around it.', 'Keep only the one that feels calm.', 'Print it with the Halftone look.']),
  I('therapy', 'optic', 'Breathing pattern', 'A pattern to breathe with.', ['Open 🌀 Optical, set 30 cm.', 'Pick a slow pattern (rings or waves).', 'Print it.', 'Follow the rings with your finger: in on one, out on the next.']),
  I('therapy', 'decoupage', 'Safe place collage', 'Build a place where you feel safe.', ['Collect 4 photos of calm things (plants, light, a cup, a pet).', 'Cut them out in ✂️ Decoupage.', 'Arrange them as one room.', 'Print and keep it near your bed.'], 'Photos of calm things'),
  I('therapy', 'mirror', 'Be silly for one minute', 'Laughing at yourself, kindly.', ['Open 🪞 Funny Mirror.', 'Try three styles on your own face.', 'Print the one that makes you smile.', 'Give it to someone who needs a laugh.']),
  I('therapy', 'timesmear', 'Time passing', 'A picture of a moment you want to slow down.', ['Open Time Smear.', 'Film something moving slowly: steam, leaves, people walking.', 'Print the smear.', 'Write what you want to keep from today.']),
  I('therapy', 'zine', 'Gratitude zine', 'Eight pages, eight small good things.', ['Open 📖 Zine Maker.', 'One page per good thing from this week.', 'A photo or a doodle on each.', 'Fold it and read it on a hard day.'], 'One sheet of paper, scissors'),
  I('therapy', 'zine', 'Letter to future me', 'A small book to open in a year.', ['Open 📖 Zine Maker.', 'Pictures of today and what you hope for.', 'Print, fold, date it, put it away for a year.']),
  I('therapy', 'stickersheet', 'Kind words stickers', 'Stickers that talk nicely to you.', ['Take photos of your favourite places.', 'Open 🔖 Sticker Sheet.', 'Add short kind words on each (Frame → caption).', 'Stick them where you look every day.'], 'Sticker paper'),
  /* 🤝 Community building */
  I('community', 'share', 'First post', 'Share one picture with everyone.', ['Make any picture you like.', 'Tap 🌍 Community → Share.', 'Write one line about where it was taken.', 'Like two pictures of other people.']),
  I('community', 'chal', 'Do the challenge of the day', 'Same subject, many people.', ['Open Challenges → 🎯 Yours.', 'Do today’s challenge.', 'Share it with the challenge name as caption.', 'Look at how others did it.']),
  I('community', 'booth', 'Neighbour portraits', 'Meet the people on your street.', ['Ask 5 neighbours for a photobooth strip.', 'Print two: one for them, one for you.', 'Make a wall of the street.'], 'A friendly hello'),
  I('community', 'mural', 'Group mural', 'Everyone adds a piece.', ['Open 🧩 Mural.', 'Each person adds one frame from their phone or the live camera.', 'Print the long mural.', 'Hang it where you met.'], 'A wall, tape'),
  I('community', 'receipts', 'Pop-up shop receipts', 'A fake little shop for a party.', ['Open 🧾 Receipts.', 'Add silly items (one hug, two stories).', 'Print a receipt for each guest.']),
  I('community', 'vote', 'Vote for the next mod', 'Shape the app with everyone.', ['Open Community → Vote.', 'Read the ideas.', 'Vote for two, suggest one.']),
  I('community', 'museum', 'Café museum', 'Turn a screen into a small gallery.', ['Open Community → Museum.', 'Pick tags (Show only) and a clock.', 'Put a tablet or TV on a wall for an evening.']),
  I('community', 'banner', 'Welcome banner', 'A long banner for a gathering.', ['Open 📜 Banner.', 'Type WELCOME or the group’s name.', 'Print it the long way.', 'Everyone signs it.']),
  /* 🎨 Free art making */
  I('free', 'banner', 'One-word banner', 'A giant word on a tiny printer.', ['Open 📜 Banner.', 'Type one word that sums up your day.', 'Print it.', 'Tape it above your door.']),
  I('free', 'mural', 'Panorama of your room', 'Your whole room on one strip.', ['Open 🧩 Mural.', 'Turn slowly, add a frame every step.', 'Print the strip and roll it like a scroll.']),
  I('free', 'dexp', 'Two places in one', 'Double exposure of two places you love.', ['Open 👥 Double exposure.', 'Take one picture of a face, one of a place.', 'Print the blend.']),
  I('free', 'pixel', 'Pixel self-portrait', 'You, in big pixels.', ['Open 👾 Pixel art.', 'Take a selfie.', 'Try 3 sizes and print the one with most character.']),
  I('free', 'sketch', 'Sketchbook day', 'Photos that look drawn.', ['Open ✏️ Sketch.', 'Photograph 6 everyday objects.', 'Print them as a sketchbook page.']),
  I('free', 'optic', 'Endless wallpaper', 'A strip that never repeats.', ['Open 🌀 Optical.', 'Set 100 cm and "Ever-changing flow".', 'Tap 🎲 until you love it, print.']),
  I('free', 'stereo', '3D card', 'A picture that pops out.', ['Open 3D.', 'Take two pictures a step apart.', 'Print and look cross-eyed or with a viewer.']),
  I('free', 'blend', 'Two faces, one person', 'Blend two faces you know.', ['Open 🎭 Face Blend.', 'Pick two faces (with their OK).', 'Print the blend and guess who’s who.']),
  /* 🪞 Self exploration */
  I('self', 'booth', 'Four moods', 'Your face in four feelings.', ['Open the photobooth strip.', 'One picture each: calm, angry, silly, sad.', 'Print and notice which was easiest.']),
  I('self', 'zine', 'Me in 8 pages', 'A tiny book about you.', ['Open 📖 Zine Maker.', 'Pages: where I live, what I love, what I fear, what I hope…', 'Print and share it only if you want.']),
  I('self', 'roll', 'My year in 12 pictures', 'Pick the picture of each month.', ['Open your 🎞 Roll.', 'Choose one picture per month.', 'Print them as a strip or a zine.']),
  I('self', 'live', 'Hands', 'Your hands tell your story.', ['Photograph your hands doing 5 things you do every day.', 'Print them.', 'Write what each hand knows how to do.']),
  I('self', 'blend', 'Then and now', 'Blend an old photo of you with today.', ['Scan an old photo of yourself.', 'Open 🎭 Face Blend with a new selfie.', 'Print the in-between you.']),
  I('self', 'haiku', 'Morning pages', 'One haiku every morning for a week.', ['Each morning: one photo, one 🌸 haiku.', 'Print it.', 'At the end of the week, read them in a row.']),
  /* 🎞 Roll & curating */
  I('roll', 'roll', 'Clean your roll', 'Keep only the best.', ['Open your 🎞 Roll.', 'Delete doubles and blurry ones.', 'Tag the keepers.', 'Send the best to ☁ the cloud.']),
  I('roll', 'you', 'Make your gallery', 'Your public best-of.', ['Open Community → 🙋 YOU.', 'Star (☆) your 6 best pictures.', 'Check your public profile.']),
  I('roll', 'roll', 'Re-edit a favourite', 'One picture, a new life.', ['Open a favourite from the 🎞 Roll.', 'Try a new Look and a frame.', 'Save the new version next to the old one.']),
  I('roll', 'roll', 'Send to a friend', 'A picture as a message.', ['Pick a picture in the Roll.', 'Export it (↓).', 'Send it with one sentence about why.']),
  I('roll', 'museum', 'Theme night', 'Your own museum, one theme.', ['Tag 10 pictures with the same word.', 'Open the Museum, Show only that tag.', 'Watch it with a friend.']),
  I('roll', 'mural', 'Roll to mural', 'Your best roll pictures side by side.', ['Open 🧩 Mural.', 'Tap 🎞 From roll.', 'Add 6 pictures that go together, print.']),
  /* 🎁 Gifts & everyday */
  I('gift', 'label', 'Pantry labels', 'Jars with style.', ['Open 🏷 Label.', 'Type each jar’s name.', 'Print on sticker paper.'], 'Sticker paper'),
  I('gift', 'frame', 'Thank-you card', 'A photo with a message.', ['Take a photo of the person or the gift.', 'Frame → caption: thank you!', 'Print and fold into a card.']),
  I('gift', 'useful', 'Fridge list', 'Shopping list with a picture.', ['Open 🗒 Useful.', 'Make a checklist.', 'Print and stick it on the fridge.']),
  I('gift', 'stickersheet', 'Pet stickers', 'Your pet on a sheet.', ['Take 6 photos of your pet.', 'Open 🔖 Sticker Sheet, circles.', 'Print and share with the family.'], 'Sticker paper'),
  I('gift', 'banner', 'Birthday banner', 'A long happy birthday.', ['Open 📜 Banner.', 'Type the name.', 'Print the long way, decorate it.']),
  /* 🧸 Kids & family */
  I('kids', 'kid', 'Kid mode afternoon', 'Kids take the pictures.', ['Turn on 🧸 Kid mode.', 'Let them take photos of their toys.', 'Print the best and make a toy museum.']),
  I('kids', 'doodle', 'Draw on family photos', 'Hats, beards and wings.', ['Open a family photo.', 'Open 🖍 Doodle and add funny things.', 'Print a set for the grandparents.']),
  I('kids', 'icons', 'Treasure hunt stickers', 'Clues as stickers.', ['Open ⭐ Sticker.', 'Make one sticker per clue.', 'Hide them around the house.']),
  I('kids', 'mirror', 'Funny mirror family', 'Everyone in the funny mirror.', ['Open 🪞 Funny Mirror.', 'One photo per person, a different style each.', 'Print and guess who is who.']),
  /* 🧪 Experiments */
  I('lab', 'scan', 'Scanline dance', 'Move while it scans.', ['Open the Scanline camera.', 'Move slowly while the line passes.', 'Print the stretched, strange result.']),
  I('lab', 'look:ascii', 'Text-only picture', 'A photo made of letters.', ['Pick the ASCII look.', 'Photograph something with strong shapes.', 'Print and look from far away.']),
];
IDEAS_MORE.forEach(x => IDEAS.push(x));
IDEAS.forEach(x => { if(!x.cat) x.cat = IDEA_CAT_OLD[x.t] || 'free'; if(!x.a) x.a = IDEA_ACT[x.t] || IDEA_GO(x.steps.join(' ')); });
const ACT_EXTRA = {roll: '🎞 Roll', share: '🌍 Share', you: '🙋 YOU', vote: '🗳 Vote', chal: '🎯 Challenges', museum: '🏛 Museum', mural: '🧩 Mural', decoupage: '✂️ Decoupage', stickersheet: '🔖 Sticker Sheet', optic: '🌀 Optical', frame: '🖼 Frame', doodle: '🖍 Doodle',
  timesmear: '⏳ Time Smear', stereo: '🕶 3D', selfo: '🤳 Selfomaton', strip: '🎞 Strip', 'look:portrait': '🎨 Portrait look'};
function ideaActLabel(a){ return ACT_EXTRA[a] || (typeof chActLabel === 'function' ? chActLabel(a) : a); }
/* new actions for chalGo */
{ const _cg = chalGo; chalGo = function(action){
    const go = id => { const e = $(id); if(e){ const r = e.getBoundingClientRect(); window.scrollTo({top: scrollY + r.top - 80}); } };
    if(action === 'roll'){ if(!$('commPage').hidden) commClose(); rollShow(); return; }
    if(action === 'share'){ commOpen(); $('commTabs').querySelector('[data-g="art"]').click(); setTimeout(() => { const b = $('btnCommShare'); if(b && !b.hidden) b.click(); }, 150); return; }
    if(['you', 'vote', 'chal'].includes(action)){ commOpen(); const t = $('commTabs').querySelector('[data-g="' + action + '"]'); if(t) t.click(); return; }
    return _cg.apply(this, arguments); }; }
const IDEA_F = {cat: '', mod: ''};
function ideasDecorate(){
  const list = $('commList'); if(!list || COMM.gallery !== 'ideas') return;
  const cards = [...list.querySelectorAll('.idea-card')];
  cards.forEach((card, i) => { const idea = IDEAS[i]; if(!idea || card.dataset.dec) return; card.dataset.dec = '1'; card.dataset.cat = idea.cat; card.dataset.mod = idea.a;
    const tags = document.createElement('div'); tags.className = 'idea-tags';
    const m = document.createElement('span'); m.className = 'idea-mod'; m.textContent = ideaActLabel(idea.a); m.title = 'The mod this idea opens';
    const c = document.createElement('span'); c.className = 'idea-cat'; c.textContent = (IDEA_CATS.find(x => x[0] === idea.cat) || [0, ''])[1];
    tags.append(m, c); card.insertBefore(tags, card.firstChild); });
  if(!$('ideaFilters')){
    const f = document.createElement('div'); f.id = 'ideaFilters'; f.className = 'card comm-card';
    f.innerHTML = '<p class="label">Filter ideas</p><div class="mus-tags" id="ideaCats"></div><label class="sl">Mod<select id="ideaMod"><option value="">All mods</option></select></label><p class="bhint" id="ideaCount"></p>';
    list.insertBefore(f, list.firstChild);
    const cb = f.querySelector('#ideaCats'); [['', '✱ ALL'], ...IDEA_CATS].forEach(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (k === IDEA_F.cat ? ' active' : '') + (k ? '' : ' mus-all'); b.textContent = t; b.dataset.k = k;
      b.addEventListener('click', () => { IDEA_F.cat = k; cb.querySelectorAll('.pill').forEach(x => x.classList.toggle('active', x.dataset.k === k)); ideasFilter(); }); cb.appendChild(b); });
    const sel = f.querySelector('#ideaMod'); [...new Set(IDEAS.map(x => x.a))].sort((a, b) => ideaActLabel(a).localeCompare(ideaActLabel(b))).forEach(a => { const o = document.createElement('option'); o.value = a; o.textContent = ideaActLabel(a); sel.appendChild(o); });
    sel.value = IDEA_F.mod; sel.addEventListener('change', () => { IDEA_F.mod = sel.value; ideasFilter(); });
  }
  ideasFilter();
}
function ideasFilter(){ let n = 0; document.querySelectorAll('#commList .idea-card[data-cat]').forEach(c => { const ok = (!IDEA_F.cat || c.dataset.cat === IDEA_F.cat) && (!IDEA_F.mod || c.dataset.mod === IDEA_F.mod); c.hidden = !ok; if(ok) n++; });
  const e = $('ideaCount'); if(e) e.textContent = n + ' ideas'; }
{ const _cr4 = commRender; commRender = function(){ const r = _cr4.apply(this, arguments); try{ if(COMM.gallery === 'ideas' && COMM.ideasSub !== 'chal') ideasDecorate(); if(COMM.gallery === 'ideas' && COMM.ideasSub === 'chal'){ $('commList').hidden = true; $('commList').innerHTML = ''; } }catch(e){ log('Ideas: ' + errStr(e), 'err'); } return r; }; }


