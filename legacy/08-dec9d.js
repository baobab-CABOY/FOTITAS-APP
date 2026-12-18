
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
  try{ const sb = await cloud(), uid = CLOUD.user.id, files = (sbOk(await sb.storage.from('cloud').list(uid, {limit: 200, sortBy: {column: 'created_at', order: 'desc'}})) || []).filter(f => f.name && f.id);
    if(!files.length){ const e = document.createElement('p'); e.className = 'bhint'; e.textContent = 'Your cloud is empty: in the Roll, tap ☁ Send.'; g2.appendChild(e); }
    const urls = files.length ? sbOk(await sb.storage.from('cloud').createSignedUrls(files.map(f => uid + '/' + f.name), 3600)) || [] : [];
    files.forEach((f, i) => { const u = urls[i] && urls[i].signedUrl; if(!u) return; const tags = cloudNameTags(f.name); const r = youTile(g2, u, tags.map(t => '#' + t.replace(/ /g, '')).join(' '));
      const s = pillBtn(STAR_OFF); s.title = 'Make it public and put it in your gallery'; armed(s, 'Public?', async () => { try{ const c = await blobToCanvas(sbOk(await sb.storage.from('cloud').download(uid + '/' + f.name))); await youStar(c, tags, s); }catch(e){ log('Gallery: ' + errStr(e), 'err'); } }); r.appendChild(s);
      const op = pillBtn('✎'); op.title = 'Open in the app'; op.addEventListener('click', () => youOpen((async () => blobToCanvas(sbOk(await sb.storage.from('cloud').download(uid + '/' + f.name))))(), op)); r.appendChild(op);
      const dl = pillBtn('🗑'); dl.title = 'Delete from my cloud'; armed(dl, 'Delete?', async () => { try{ sbOk(await sb.storage.from('cloud').remove([uid + '/' + f.name])); dl.closest('.you-tile').remove(); historyQueue.forEach(h => { if(h.cloud === uid + '/' + f.name) h.cloud = null; }); log('Deleted from your cloud.', 'ok'); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } }); r.appendChild(dl); }); }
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
    if(action === 'roll'){ if(!$('commPage').hidden) commClose(); go('histList'); return; }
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


/* ===================== V1.8.1 🔌 CONNECT YOUR OWN PRINTER =====================
   A guided series of tests, from simple to advanced. Safety (AGENTS.md): nothing is assumed from the name or the
   services; every test print is tiny, asked for, stoppable, and runs through the normal print path (heat guard on).
   A driver that prints for the user is saved for THIS user ("your test") and sent to the admins, who can publish
   it for everyone as a community profile (evidence "community", never "owner-tested"). */
EVIDENCE.user = 'printed in your own test (Connect your own printer)';
EVIDENCE.community = 'printed for a FOTITAS user (community profile, admin-approved)';
function addPrinterProfile(p, ev, note){
  if(!p || !p.drv || !p.name || !REG_OK(p.drv)) return null;
  const id = (ev === 'user' ? 'my_' : 'cp_') + String(p.name).toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 30) + '_' + p.drv;
  if(MODEL_BY_ID[id]) return MODEL_BY_ID[id];
  const m = {id, label: p.label || p.name, drv: p.drv, v: p.v || '', names: [p.name], w: +p.w || 384, dpi: +p.dpi || 203, ev, note: note || ''};
  m.res = m.names.map(n => ({len: n.length + 0.5, re: new RegExp('^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[ _-]/g, '[ _-]?'), 'i')}));   /* +0.5: wins over a table entry with the same prefix */
  PRINTER_MODELS.unshift(m); MODEL_BY_ID[id] = m; return m;
}
function REG_OK(drv){ return drv === 'm02x' || drv === 'cat' || !!REG[drv]; }
function myPrinters(){ try{ return JSON.parse(localStorage.getItem('fotitasMyPrinters') || '[]') || []; }catch(_){ return []; } }
myPrinters().forEach(p => addPrinterProfile(p, 'user', 'your own test, ' + (p.when || '')));
(async () => { try{ if(typeof cloud !== 'function') return; const sb = await cloud(); const r = await sb.from('printer_catalog').select('name,label,drv,v,w,dpi,note').eq('approved', true).limit(500);
  if(r && r.data) r.data.forEach(p => addPrinterProfile(p, 'community', p.note || '')); }catch(_){} })();   /* table from docs/supabase/v181_printer_profiles.sql; silent if not there yet */

const WZ = {answers: {}, tree: '', notes: [], tried: {}, works: null, w: null};
const WZ_STEPS = [
  ['ready', '1. Get ready', 'Printer on, charged, paper in. Close the printer\u2019s own app (most printers take one connection only). Do NOT pair it in your phone\u2019s Bluetooth settings.'],
  ['find', '2. Find it', 'FOTITAS asks the browser for ALL Bluetooth devices. Pick your printer (often its model name, or a code like Q199E…).'],
  ['look', '3. Look inside', 'FOTITAS reads what the printer offers (services and characteristics) and guesses which driver could talk to it.'],
  ['print', '4. Test prints', 'One tiny print per possible driver. Watch the paper and answer.'],
  ['width', '5. Width test', 'A ruler print: tell us the last number you can read, so pictures fit the head.'],
  ['listen', '6. Listen (advanced)', 'FOTITAS listens to the printer for 10 seconds. Open the lid or press its button meanwhile.'],
  ['raw', '7. Raw bytes (advanced)', 'Only if nothing printed: a few standard commands. Some printers only feed paper.'],
  ['send', '8. Send it to us', 'Everything goes to the FOTITAS admins. If it works, we publish it for everyone (and as open source).']
];
function wzLog(t){ WZ.notes.push(new Date().toISOString().slice(11, 19) + ' ' + t); log('🔌 ' + t, 'ok'); }
function wzCandidates(){
  const out = [], fits = drv => drv === 'm02x' ? !!m02xChar : drv === 'cat' ? !!((getC('ae30', 'ae01') || catChars.ae01) && (getC('ae30', 'ae03') || catChars.ae03)) : !!(REG[drv] && REG[drv].find && REG[drv].find());
  ['m02x', 'cat', ...Object.keys(REG)].forEach(d => { if(!out.includes(d)) { try{ if(fits(d)) out.push(d); }catch(_){} } });
  return out;
}
function wzTestBitmap(label, ruler){
  const w = 384, h = ruler ? 120 : 72, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#000';
  if(ruler){ for(let mm = 0; mm <= 48; mm++){ const px = Math.min(w - 2, mm * 8); x.fillRect(px, 0, 2, mm % 12 === 0 ? 46 : mm % 4 === 0 ? 30 : 16); }
    x.font = 'bold 18px monospace'; [6, 12, 18, 24, 30, 36, 42, 48].forEach(mm => x.fillText(String(mm), Math.min(w - 26, mm * 8 - 10), 70)); x.font = 'bold 14px monospace'; x.fillText('mm · last number you see?', 40, 104); }
  else { x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6); x.font = 'bold 22px monospace'; x.fillText('FOTITAS TEST', 12, 32); x.font = 'bold 16px monospace'; x.fillText('driver: ' + label, 12, 56); }
  const d = x.getImageData(0, 0, w, h).data, mono = new Uint8Array(w * h); for(let i = 0; i < mono.length; i++) mono[i] = d[i * 4] < 128 ? 1 : 0;
  return {mono, w, h};
}
function wzUseDriver(drv){
  const sel = $('printerModel'); if(sel.value !== drv){ sel.value = drv; sel.selectedIndex = [...sel.options].findIndex(o => o.value === drv); }
  const n = (dev && dev.name) || ''; curModel = modelMatches(n).find(m => m.drv === drv) || PRINTER_MODELS.find(m => m.drv === drv) || null; fillVariant(true); updPrint();
}
async function wzPrint(drv, ruler){
  if(!printerReady()){ wzSay('Connect first (step 2).'); return false; }
  if(isPrintingSessionActive){ wzSay('A print is still running. Wait or press Stop.'); return false; }
  wzUseDriver(drv); wzLog('test print with driver ' + drv + (ruler ? ' (ruler)' : ''));
  await doPrint(wzTestBitmap(drv, ruler), true); return true;
}
function wzSay(t){ const e = $('wzMsg'); if(e) e.textContent = t; }
function wzAsk(box, q, opts, cb){ const d = document.createElement('div'); d.className = 'wz-q'; d.innerHTML = '<b></b><div class="row"></div>'; d.querySelector('b').textContent = q;
  opts.forEach(([k, t]) => { const b = pillBtn(t); b.addEventListener('click', () => { d.querySelectorAll('.pill').forEach(x => x.classList.toggle('active', x === b)); cb(k); }); d.querySelector('.row').appendChild(b); }); box.appendChild(d); return d; }
function wzRender(){
  const body = $('wzBody'); if(!body) return; body.innerHTML = '';
  WZ_STEPS.forEach(([k, t, hint]) => { const s = document.createElement('div'); s.className = 'wz-step2' + (WZ.answers[k] ? ' done' : ''); s.dataset.k = k;
    s.innerHTML = '<p class="label"></p><p class="bhint"></p><div class="wz-act"></div>'; s.querySelector('.label').textContent = (WZ.answers[k] ? '✓ ' : '') + t; s.querySelector('.bhint').textContent = hint; body.appendChild(s); wzStep(k, s.querySelector('.wz-act')); });
}
function wzStep(k, a){
  if(k === 'ready'){ const b = pillBtn('✓ Ready'); b.addEventListener('click', async () => { let on = '?'; try{ on = navigator.bluetooth && navigator.bluetooth.getAvailability ? await navigator.bluetooth.getAvailability() : '?'; }catch(_){}
      if(!navigator.bluetooth){ wzSay('This browser has no Web Bluetooth. On iPhone use Bluefy, on Android and Mac use Chrome.'); WZ.answers.ready = 'no web bluetooth'; }
      else { WZ.answers.ready = 'bluetooth available: ' + on; wzSay(on === false ? 'Bluetooth seems OFF on this device: switch it on.' : 'OK. Step 2.'); } wzRender(); }); a.appendChild(b); }
  if(k === 'find'){ const b = pillBtn('📡 Find my printer'); b.addEventListener('click', async () => { const all = $('bleAll'); const was = all && all.checked; if(all) all.checked = true;
      try{ await connect(); }catch(e){ wzSay('Not connected: ' + errStr(e)); } if(all) all.checked = was;
      if(printerReady()){ WZ.answers.find = 'connected: "' + ((dev && dev.name) || '(no name)') + '"'; wzLog(WZ.answers.find); wzSay('Connected ✓ Step 3.'); }
      else wzSay('Not connected. Tips: printer awake (press its button), closer to the phone, its own app closed, try again. Still nothing? Go to step 8 and send what we have.');
      wzRender(); }); a.appendChild(b);
    if(dev) { const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'Now: ' + (dev.name || '(no name)') + (printerReady() ? ' · connected' : ' · not connected'); a.appendChild(p); } }
  if(k === 'look'){ const b = pillBtn('🔍 Look inside'); b.addEventListener('click', () => { if(!printerReady()){ wzSay('Connect first (step 2).'); return; }
      const lines = []; Object.keys(gatt || {}).forEach(sv => { lines.push('SERVICE ' + sv); Object.keys(gatt[sv]).forEach(ch => { const c = gatt[sv][ch]; lines.push('  CHAR ' + ch + ' [' + PROPS.filter(p => c.properties[p]).join(',') + ']'); }); });
      WZ.tree = lines.join('\n'); const guess = detectModel(), cands = wzCandidates(); WZ.cands = cands; WZ.guess = guess;
      WZ.answers.look = lines.filter(l => l.startsWith('SERVICE')).length + ' services · FOTITAS guess: ' + (guess || 'none') + (curModel ? ' (' + curModel.label + ', ' + EVIDENCE[curModel.ev] + ')' : '') + ' · drivers that could talk to it: ' + (cands.join(', ') || 'none');
      wzLog(WZ.answers.look); wzSay(cands.length ? 'Step 4: try the drivers one by one.' : 'No FOTITAS driver matches what this printer offers. Do steps 6, 7 and 8: we need the report.'); wzRender(); }); a.appendChild(b);
    if(WZ.answers.look){ const p = document.createElement('pre'); p.className = 'wz-tree'; p.textContent = WZ.tree; a.appendChild(p); } }
  if(k === 'print'){ const cands = WZ.cands || []; if(!cands.length){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'Do step 3 first.'; a.appendChild(p); return; }
    const order = WZ.guess && cands.includes(WZ.guess) ? [WZ.guess, ...cands.filter(c => c !== WZ.guess)] : cands;
    order.forEach(drv => { const row = document.createElement('div'); row.className = 'wz-try'; const b = pillBtn('🖨 Try ' + drv + (drv === WZ.guess ? ' (best guess)' : '')); row.appendChild(b);
      b.addEventListener('click', async () => { b.disabled = true; const ok = await wzPrint(drv, false); b.disabled = false; if(!ok) return;
        if(!row.querySelector('.wz-q')) wzAsk(row, 'What came out?', [['ok', '✅ Text, clear'], ['part', '〰 Part / stretched / faint'], ['junk', '🌫 Noise or garbage'], ['feed', '⬜ Blank paper'], ['none', '✖ Nothing']], v => {
          WZ.tried[drv] = v; wzLog('driver ' + drv + ': ' + v); if(v === 'ok' && !WZ.works){ WZ.works = drv; WZ.answers.print = 'works with ' + drv; wzSay('🎉 It printed with ' + drv + '! Do the width test (step 5), then send it (step 8).'); }
          else if(!WZ.works) WZ.answers.print = 'tried: ' + Object.entries(WZ.tried).map(([d, r]) => d + '=' + r).join(', '); wzRender(); }); });
      if(WZ.tried[drv]){ const t = document.createElement('span'); t.className = 'bhint'; t.textContent = ' → ' + WZ.tried[drv]; row.appendChild(t); } a.appendChild(row); });
    const st = pillBtn('⏹ Stop'); st.addEventListener('click', () => { try{ panicStop(); }catch(_){} }); a.appendChild(st); }
  if(k === 'width'){ const drv = WZ.works || (WZ.cands || [])[0]; if(!drv){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'After a test print worked.'; a.appendChild(p); return; }
    const b = pillBtn('📏 Print the ruler'); b.addEventListener('click', async () => { if(!(await wzPrint(drv, true))) return; if(a.querySelector('.wz-q')) return;
      wzAsk(a, 'The last number you can read:', [['12', '12'], ['24', '24'], ['36', '36'], ['42', '42'], ['48', '48 (all)']], v => { WZ.w = +v * 8; WZ.answers.width = 'last mm seen: ' + v + ' → ' + WZ.w + ' dots'; wzLog(WZ.answers.width); wzRender(); }); }); a.appendChild(b); }
  if(k === 'listen'){ const b = pillBtn('👂 Listen 10 s'); b.addEventListener('click', async () => { if(!printerReady()){ wzSay('Connect first.'); return; } const got = [], subs = [];
      for(const sv of Object.keys(gatt || {})) for(const ch of Object.keys(gatt[sv])){ const c = gatt[sv][ch]; if(!(c.properties.notify || c.properties.indicate)) continue;
        const h = e => { const v = new Uint8Array(e.target.value.buffer); got.push(ch.slice(4, 8) + ': ' + [...v].map(x => x.toString(16).padStart(2, '0')).join(' ')); };
        try{ c.addEventListener('characteristicvaluechanged', h); await c.startNotifications(); subs.push([c, h]); }catch(_){} }
      wzSay('Listening to ' + subs.length + ' channels: open the lid, press the button, take the paper out…'); await sleep(10000);
      subs.forEach(([c, h]) => { try{ c.removeEventListener('characteristicvaluechanged', h); }catch(_){} });
      WZ.answers.listen = subs.length + ' channels, ' + got.length + ' messages'; WZ.listen = got.slice(0, 200); wzLog(WZ.answers.listen); wzSay('Heard ' + got.length + ' messages.'); wzRender(); }); a.appendChild(b); }
  if(k === 'raw'){ const PRE = [['ESC/POS init + 3 feeds', '1B 40 0A 0A 0A'], ['ESC/POS "TEST" + feed', '1B 40 54 45 53 54 0A 0A 0A'], ['Phomemo feed', '1B 64 03']];
    PRE.forEach(([t, hex]) => { const b = pillBtn(t); armed(b, 'Send?', async () => { if(!printerReady() || !writable.length){ wzSay('Connect first.'); return; } const bytes = new Uint8Array(hex.split(' ').map(h => parseInt(h, 16)));
        const w = writable[0].c; try{ if(w.writeValueWithoutResponse) await w.writeValueWithoutResponse(bytes); else await w.writeValue(bytes); wzLog('raw ' + hex + ' → ' + w.uuid); }catch(e){ wzLog('raw ' + hex + ' failed: ' + errStr(e)); }
        if(!a.querySelector('.wz-q')) wzAsk(a, 'Did the paper move or print?', [['print', '🖨 It printed'], ['feed', '⬆ Paper moved'], ['none', '✖ Nothing']], v => { WZ.answers.raw = (WZ.answers.raw ? WZ.answers.raw + '; ' : '') + t + ': ' + v; wzLog('raw result ' + v); wzRender(); }); }); a.appendChild(b); }); }
  if(k === 'send'){ const nm = document.createElement('input'); nm.id = 'wzName'; nm.maxLength = 80; nm.placeholder = 'Printer model as written on it'; nm.value = WZ.name || (dev && dev.name) || ''; nm.addEventListener('input', () => WZ.name = nm.value);
    const ct = document.createElement('input'); ct.id = 'wzContact'; ct.maxLength = 120; ct.placeholder = 'How can we reach you? (optional)'; ct.value = WZ.contact || ''; ct.addEventListener('input', () => WZ.contact = ct.value);
    const gift = document.createElement('label'); gift.className = 'chk'; gift.innerHTML = '<input type="checkbox" id="wzGift" checked> Gift it: publish the result as open source for everyone';
    const b = pillBtn('📨 Send to FOTITAS'); b.classList.add('cap-start'); b.addEventListener('click', wzSend);
    const cp = pillBtn('📋 Copy the report'); cp.addEventListener('click', async () => { const r = wzReport(); try{ await navigator.clipboard.writeText(r); wzSay('Copied ✓'); }catch(_){ wzSay(r.slice(0, 300) + '…'); } });
    a.append(nm, ct, gift, b, cp); }
}
function wzProfile(){ const n = (dev && dev.name) || WZ.name || ''; if(!WZ.works || !n) return null; const base = PRINTER_MODELS.find(m => m.drv === WZ.works) || {};
  return {name: n.replace(/[_-]?[0-9A-F]{4,}$/i, '') || n, label: WZ.name || n, drv: WZ.works, v: (curModel && curModel.drv === WZ.works && curModel.v) || base.v || '', w: WZ.w || base.w || 384, dpi: base.dpi || 203, when: new Date().toISOString().slice(0, 10)}; }
function wzReport(){
  const prof = wzProfile();
  return '=== FOTITAS · Connect your own printer ===\nPrinter (your words): ' + (WZ.name || '') + '\nBluetooth name: ' + ((dev && dev.name) || '') + '\nContact: ' + (WZ.contact || '') + '\nGift as open source: ' + !!(($('wzGift') || {}).checked) +
    '\n\n--- Answers ---\n' + WZ_STEPS.map(([k, t]) => t + ': ' + (WZ.answers[k] || '-')).join('\n') + '\n\n--- Drivers tried ---\n' + (Object.entries(WZ.tried).map(([d, r]) => d + ': ' + r).join('\n') || '-') +
    '\n\n--- GATT ---\n' + (WZ.tree || '-') + '\n\n--- Heard ---\n' + ((WZ.listen || []).join('\n') || '-') + '\n\n--- Steps ---\n' + WZ.notes.join('\n') +
    '\n\n--- PROFILE JSON ---\n' + (prof ? JSON.stringify(prof) : 'none') + '\n--- END PROFILE ---';
}
async function wzSend(){
  const prof = wzProfile();
  if(prof){ const all = myPrinters().filter(p => !(p.name === prof.name && p.drv === prof.drv)); all.unshift(prof); try{ localStorage.setItem('fotitasMyPrinters', JSON.stringify(all.slice(0, 20))); }catch(_){} addPrinterProfile(prof, 'user', 'your own test, ' + prof.when); wzLog('saved for you: ' + prof.name + ' → ' + prof.drv + ' ' + prof.w + ' dots'); }
  if(!(CLOUD && CLOUD.user)){ wzSay((prof ? 'Saved on this phone: next time it connects by itself. ' : '') + 'Sign in (👤) to send it to us, or copy the report and email it.'); return; }
  try{ const sb = await cloud(), name = (WZ.name || (dev && dev.name) || 'Unknown printer').slice(0, 80);
    sbOk(await sb.from('printer_reports').insert({user_id: CLOUD.user.id, author: (CLOUD.display || 'artist').slice(0, 32), contact: (WZ.contact || '').slice(0, 120), printer_name: name, report: wzReport().slice(0, 60000)}));
    WZ.answers.send = 'sent'; wzSay('Sent ✓ Thank you! ' + (prof ? 'It already works for you; once an admin checks it, it works for everyone.' : 'We will look at it and come back to you.')); wzRender(); }
  catch(e){ wzSay('Could not send: ' + errStr(e) + '. Copy the report instead.'); }
}
{ const t = document.querySelector('#tabPrinterWizCard > .tab-toggle'); if(t) t.addEventListener('click', () => setTimeout(wzRender, 30)); }
{ const b = $('wzHelp'); if(b) b.insertAdjacentHTML('afterend', ''); }
/* the "Cannot see your printer?" note now opens the wizard */
{ const n = $('btHelpNote'); if(n) n.addEventListener('click', e => { e.stopImmediatePropagation(); n.hidden = true; const box = $('wnBox'); if(box) box.hidden = true; chalOpenCard('tabPrinterWizCard'); setTimeout(wzRender, 50); }, true); }

/* Admin → 🖨 Printers: reports, status, publish a profile for everyone */
{ const t = document.createElement('button'); t.type = 'button'; t.dataset.a = 'printers'; t.textContent = '🖨 Printers'; $('adminTabs').appendChild(t); }
{ const _ar2 = adminRender; adminRender = async function(){
  if(ADM.tab !== 'printers') return _ar2.apply(this, arguments);
  const box = $('adminBody'); box.innerHTML = '<p class="bhint">Loading…</p>'; $('admSortRow').hidden = true; $('adminTabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.a === 'printers'));
  try{ if(!CLOUD.admin) throw new Error('Admins only'); const sb = await cloud();
    const rows = sbOk(await sb.from('printer_reports').select('id,author,contact,printer_name,report,status,created_at').order('created_at', {ascending: false}).limit(100)) || []; box.innerHTML = '';
    if(!rows.length){ box.innerHTML = '<p class="bhint">No printer reports yet.</p>'; return; }
    rows.forEach(r => { const c = document.createElement('div'); c.className = 'card comm-card'; c.innerHTML = '<p class="label"></p><span class="comm-by"></span><details><summary>Report</summary><pre class="wz-tree"></pre></details><div class="row"></div>';
      c.querySelector('.label').textContent = r.printer_name + ' · ' + r.status; c.querySelector('.comm-by').textContent = 'by ' + r.author + (r.contact ? ' · ' + r.contact : '') + ' · ' + commDate(r.created_at); c.querySelector('pre').textContent = r.report;
      const row = c.querySelector('.row'); ['talking', 'solved', 'closed'].forEach(st => { const b = pillBtn(st); b.addEventListener('click', async () => { try{ sbOk(await sb.from('printer_reports').update({status: st}).eq('id', r.id)); c.querySelector('.label').textContent = r.printer_name + ' · ' + st; }catch(e){ log(errStr(e), 'err'); } }); row.appendChild(b); });
      const m = /--- PROFILE JSON ---\n(\{.*\})\n/.exec(r.report || ''); if(m){ let prof = null; try{ prof = JSON.parse(m[1]); }catch(_){}
        if(prof){ const pb = pillBtn('🌍 Publish for everyone: ' + prof.name + ' → ' + prof.drv + ' ' + prof.w); armed(pb, 'Publish?', async () => { try{ sbOk(await sb.from('printer_catalog').insert({name: prof.name, label: prof.label || prof.name, drv: prof.drv, v: prof.v || '', w: prof.w, dpi: prof.dpi || 203, note: 'printed for ' + r.author + ' ' + (prof.when || ''), report_id: r.id, approved: true}));
            sbOk(await sb.from('printer_reports').update({status: 'solved'}).eq('id', r.id)); pb.textContent = '✓ Published'; log('Printer profile published: everyone with "' + prof.name + '" now gets ' + prof.drv + '. Add it to PRINTER_MODELS and STATUS too.', 'ok'); }
            catch(e){ log('Publish: ' + errStr(e) + ' (run docs/supabase/v181_printer_profiles.sql first)', 'err'); } }); row.appendChild(pb); } }
      box.appendChild(c); }); }
  catch(e){ box.innerHTML = ''; const t = document.createElement('p'); t.className = 'bhint'; t.textContent = errStr(e); box.appendChild(t); } }; }


/* ===================== V1.8.1 BETA: 10 new mods + 🧪 Shader Lab (from the critical review, docs/CRITICAL-REVIEW.md) =====================
   One small builder: each mod = controls + render(options, photo) → canvas, sent to the stage as src.mod = 'gen:<id>'.
   Everything is drawn at the printer's 384 dots, so what you see is what prints. */
const GEN = {};
const T_ = s => (window.__i18n ? window.__i18n.tr(s) : s), LOC = () => (window.__i18n ? window.__i18n.lang : 'en');   /* canvas text follows the app language */
const genFont = (px, w) => (typeof FONT_GLOBAL !== 'undefined' && FONT_GLOBAL && LBL_FONTS[FONT_GLOBAL]) ? LBL_FONTS[FONT_GLOBAL].replace('{s}', px) : (w || 'bold') + ' ' + px + 'px "Space Mono", ui-monospace, monospace';
const genCv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; x.strokeStyle = '#000'; return c; };
function genPhoto(){ try{ if(src && !src.mod && src.el) return __beta.current(); }catch(_){} return lastPlainSrc && lastPlainSrc.el ? lastPlainSrc.el : null; }
function genCover(x, img, dx, dy, dw, dh){ if(!img) return false; const s = Math.max(dw / img.width, dh / img.height), sw = dw / s, sh = dh / s; x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, dx, dy, dw, dh); return true; }
function genWrap(x, text, cx, y, maxW, lh, align){ const words = String(text).split(/\s+/), lines = []; let cur = '';
  words.forEach(wd => { const t = cur ? cur + ' ' + wd : wd; if(x.measureText(t).width > maxW && cur){ lines.push(cur); cur = wd; } else cur = t; }); if(cur) lines.push(cur);
  x.textAlign = align || 'center'; lines.forEach((l, i) => x.fillText(l, cx, y + i * lh)); return lines.length; }
const genRnd = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function genShuffle(a, r){ a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor((r ? r() : Math.random()) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function defineGen(def){
  GEN[def.id] = def; const cardId = 'tab' + def.id[0].toUpperCase() + def.id.slice(1) + 'GenCard';
  const card = document.createElement('div'); card.className = 'card tab-card'; card.id = cardId;
  card.innerHTML = '<button type="button" class="tab-toggle" data-target="' + cardId + 'Body"><span class="chev">' + def.icon + ' ' + def.name + '</span></button><div class="tab-body" id="' + cardId + 'Body" hidden><p class="bhint"></p><div class="gen-ctl"></div><div class="row gen-btns"></div></div>';
  card.querySelector('.bhint').textContent = def.hint || def.desc;
  const box = card.querySelector('.gen-ctl');
  (def.controls || []).forEach(c => { const id = 'g_' + def.id + '_' + c.k; let el;
    if(c.t === 'select'){ el = document.createElement('label'); el.className = 'sl'; el.innerHTML = '<span></span><select id="' + id + '"></select>'; c.o.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; el.querySelector('select').appendChild(o); }); el.querySelector('select').value = c.v; }
    else if(c.t === 'range'){ el = document.createElement('label'); el.className = 'sl'; el.innerHTML = '<span></span> <b></b><input type="range" id="' + id + '">'; const i = el.querySelector('input'); i.min = c.min; i.max = c.max; i.step = c.step || 1; i.value = c.v; el.querySelector('b').textContent = c.v; i.addEventListener('input', () => el.querySelector('b').textContent = i.value); }
    else if(c.t === 'check'){ el = document.createElement('label'); el.className = 'chk'; el.innerHTML = '<input type="checkbox" id="' + id + '"> <span></span>'; el.querySelector('input').checked = !!c.v; }
    else if(c.t === 'area'){ el = document.createElement('label'); el.className = 'sl'; el.innerHTML = '<span></span><textarea id="' + id + '" rows="3"></textarea>'; el.querySelector('textarea').value = c.v || ''; el.querySelector('textarea').placeholder = c.ph || ''; }
    else { el = document.createElement('label'); el.className = 'sl'; el.innerHTML = '<span></span><input id="' + id + '">'; el.querySelector('input').value = c.v || ''; el.querySelector('input').placeholder = c.ph || ''; el.querySelector('input').maxLength = c.max || 60; }
    el.querySelector('span').textContent = c.l; box.appendChild(el); });
  const opts = () => { const o = {}; (def.controls || []).forEach(c => { const e = $('g_' + def.id + '_' + c.k); if(!e) return; o[c.k] = c.t === 'check' ? e.checked : c.t === 'range' ? +e.value : e.value; }); return o; };
  def.opts = opts;
  const run = (quiet) => { let c; try{ c = def.render(opts(), def.photo ? genPhoto() : null); }catch(e){ log(def.name + ': ' + errStr(e), 'err'); return; } if(!c) return;
    try{ if(stream) stopCam(); }catch(_){} sidewaysBanner = false; rot = 0; mirror = false; src = {el: c, w: c.width, h: c.height, mod: 'gen:' + def.id, bypass: !!def.bypass}; draw(); try{ updTabDots(); }catch(_){} if(!quiet){ scrollToStage(); log(def.icon + ' ' + def.name + ' (' + c.width + '×' + c.height + ')', 'ok'); } };
  def.run = run;
  const btns = card.querySelector('.gen-btns'); const go = pillBtn(def.go || '▶ Make it'); go.classList.add('cap-start'); go.addEventListener('click', () => run(false)); btns.appendChild(go);
  (def.extra || []).forEach(([t, fn]) => { const b = pillBtn(t); b.addEventListener('click', () => { fn(def); run(false); }); btns.appendChild(b); });
  let tm = 0; box.addEventListener('input', () => { if(!(src && src.mod === 'gen:' + def.id)) return; clearTimeout(tm); tm = setTimeout(() => run(true), 120); });
  box.addEventListener('change', () => { if(!(src && src.mod === 'gen:' + def.id)) return; clearTimeout(tm); tm = setTimeout(() => run(true), 60); });
  const anchor = $('tabMirrorCard'); anchor.parentNode.insertBefore(card, anchor);
  MOD_ON[cardId] = () => !!(src && src.mod === 'gen:' + def.id);
  { const tg = card.querySelector('.tab-toggle'); wireTabToggle(tg); try{ decorateTabToggle(tg); }catch(_){} }   /* V1.8.2: the cards could not be opened (wired at startup only) */
  card.querySelector('.tab-toggle').addEventListener('click', () => setTimeout(() => { if(card.classList.contains('open') && def.autorun !== false && !(src && src.mod === 'gen:' + def.id)) run(true); }, 30));
  MODS.push({id: cardId, icon: def.icon, name: def.name, desc: def.desc, cat: 'make', beta: true});
  MOD_ON[cardId] = () => !!(src && src.mod === 'gen:' + def.id);
  return def;
}

/* 1. 🖍 Colouring page: photo → clean outlines to colour in (therapeutic, kids) */
defineGen({id: 'coloring', icon: '🖍', name: 'Colouring page', desc: 'Turn a photo into outlines to colour in', photo: true,
  controls: [{k: 'detail', t: 'range', l: 'Detail', min: 1, max: 10, v: 5}, {k: 'thick', t: 'range', l: 'Line thickness', min: 1, max: 4, v: 2}, {k: 'clean', t: 'range', l: 'Clean small bits', min: 0, max: 6, v: 2}],
  render(o, ph){ if(!ph){ log('Colouring page: take or open a photo first.', 'warn'); return null; }
    const W = 384, H = Math.round(W * ph.height / ph.width), c = genCv(W, H), x = c.getContext('2d'); x.drawImage(ph, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data;
    const g = new Float32Array(W * H); for(let i = 0; i < g.length; i++) g[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2];
    const blur = (a, r) => { const t = new Float32Array(a.length), o = new Float32Array(a.length); for(let y = 0; y < H; y++){ let s = 0; for(let xx = -r; xx <= r; xx++) s += a[y * W + Math.min(W - 1, Math.max(0, xx))];
        for(let xx = 0; xx < W; xx++){ t[y * W + xx] = s / (2 * r + 1); s += a[y * W + Math.min(W - 1, xx + r + 1)] - a[y * W + Math.max(0, xx - r)]; } }
      for(let xx = 0; xx < W; xx++){ let s = 0; for(let y = -r; y <= r; y++) s += t[Math.min(H - 1, Math.max(0, y)) * W + xx]; for(let y = 0; y < H; y++){ o[y * W + xx] = s / (2 * r + 1); s += t[Math.min(H - 1, y + r + 1) * W + xx] - t[Math.max(0, y - r) * W + xx]; } } return o; };
    const r1 = Math.max(1, 6 - Math.round(o.detail / 2)), a = blur(g, r1), b = blur(g, r1 * 2 + 1), k = 2 + (10 - o.detail) * .8;
    let m = new Uint8Array(W * H); for(let i = 0; i < m.length; i++) m[i] = (b[i] - a[i]) > k ? 1 : 0;
    for(let it = 0; it < o.clean; it++){ const n = new Uint8Array(m); for(let y = 1; y < H - 1; y++) for(let xx = 1; xx < W - 1; xx++){ const i = y * W + xx; if(!m[i]) continue; let s = 0; for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++) s += m[i + dy * W + dx]; if(s < 3) n[i] = 0; } m = n; }
    for(let it = 1; it < o.thick; it++){ const n = new Uint8Array(m); for(let y = 1; y < H - 1; y++) for(let xx = 1; xx < W - 1; xx++){ const i = y * W + xx; if(m[i - 1] || m[i + 1] || m[i - W] || m[i + W]) n[i] = 1; } m = n; }
    const id = x.createImageData(W, H); for(let i = 0; i < m.length; i++){ const v = m[i] ? 0 : 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; } x.putImageData(id, 0, 0);
    x.lineWidth = 3; x.strokeRect(1.5, 1.5, W - 3, H - 3); return c; }});

/* 2. 📔 Journal card: date, mood, a prompt, lines, three good things */
const JOURNAL_PROMPTS = ['What made me smile today?', 'What do I need right now?', 'One thing I let go of today', 'Where did I feel calm today?', 'Who helped me, even a little?', 'What am I proud of this week?', 'What would I tell a friend in my place?', 'Something I noticed for the first time', 'What gave me energy? What took it?', 'A small thing I can do tomorrow', 'What does my body feel like right now?', 'A sound, a smell, a colour from today'];
defineGen({id: 'journal', icon: '📔', name: 'Journal card', desc: 'Date, mood, a prompt, lines to write on', photo: true,
  controls: [{k: 'mood', t: 'range', l: 'Mood (1 low · 5 great)', min: 0, max: 5, v: 0}, {k: 'prompt', t: 'select', l: 'Prompt', o: [['rand', '🎲 Surprise me'], ...JOURNAL_PROMPTS.map((p, i) => [String(i), p]), ['own', 'My own (below)']], v: 'rand'},
    {k: 'own', t: 'text', l: 'My own prompt', ph: 'Write your question', max: 80}, {k: 'lines', t: 'range', l: 'Lines to write on', min: 0, max: 14, v: 6}, {k: 'good', t: 'check', l: 'Three good things', v: true}, {k: 'pic', t: 'check', l: 'Photo on top', v: true}],
  render(o, ph){ const W = 384, ph0 = o.pic && ph ? 220 : 0, H = 90 + ph0 + 70 + 56 + o.lines * 30 + (o.good ? 120 : 0) + 20, c = genCv(W, H), x = c.getContext('2d'); let y = 16;
    const d = new Date(); x.font = genFont(22); x.textAlign = 'left'; x.fillText(d.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'}), 14, y + 20); y += 34;
    x.lineWidth = 2; x.beginPath(); x.moveTo(14, y); x.lineTo(W - 14, y); x.stroke(); y += 12;
    if(ph0){ genCover(x, ph, 14, y, W - 28, ph0 - 10); x.strokeRect(14, y, W - 28, ph0 - 10); y += ph0; }
    x.font = genFont(14); x.textAlign = 'left'; x.fillText(T_('MOOD'), 14, y + 30);
    for(let i = 1; i <= 5; i++){ const cx = 90 + (i - 1) * 60, cy = y + 24, r = 20; x.lineWidth = 2.5; x.beginPath(); x.arc(cx, cy, r, 0, 7); if(o.mood === i){ x.fill(); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; } x.stroke();
      x.beginPath(); x.arc(cx - 7, cy - 5, 2.5, 0, 7); x.arc(cx + 7, cy - 5, 2.5, 0, 7); x.fill(); const cur = (i - 3) * 4; x.beginPath(); x.moveTo(cx - 9, cy + 8 - cur / 2); x.quadraticCurveTo(cx, cy + 8 + cur, cx + 9, cy + 8 - cur / 2); x.stroke(); x.strokeStyle = '#000'; x.fillStyle = '#000'; }
    y += 66; const pr = o.prompt === 'own' ? (o.own || '…') : o.prompt === 'rand' ? JOURNAL_PROMPTS[Math.floor(Math.random() * JOURNAL_PROMPTS.length)] : JOURNAL_PROMPTS[+o.prompt];
    x.font = genFont(18); const n = genWrap(x, T_(pr), W / 2, y + 12, W - 40, 22); y += n * 22 + 14;
    x.lineWidth = 1; x.setLineDash([2, 4]); for(let i = 0; i < o.lines; i++){ y += 30; x.beginPath(); x.moveTo(14, y); x.lineTo(W - 14, y); x.stroke(); } x.setLineDash([]);
    if(o.good){ y += 26; x.font = genFont(15); x.textAlign = 'left'; x.fillText(T_('THREE GOOD THINGS'), 14, y); for(let i = 1; i <= 3; i++){ y += 30; x.fillText(i + '.', 14, y); x.setLineDash([2, 4]); x.beginPath(); x.moveTo(40, y + 2); x.lineTo(W - 14, y + 2); x.stroke(); x.setLineDash([]); } }
    return c; }});

/* 3. 🔮 Reflection cards: draw a card, a gentle question (own wording), a symbol */
const REFLECT = {self: ['What do I need to hear today?', 'Which part of me wants more space?', 'What am I carrying that is not mine?', 'When did I last feel like myself?', 'What would rest look like today?', 'What am I ready to begin?', 'What story about me is no longer true?', 'Where in my body do I feel this?'],
  courage: ['What would I do if I were a little braver?', 'Which small step can I take today?', 'What am I avoiding, and why?', 'Who can I ask for help?', 'What fear is trying to protect me?', 'What did I survive that I forget to honour?', 'What would I say if no one judged me?', 'Where can I say no?'],
  connect: ['Who do I miss? What would I tell them?', 'Who made my week better?', 'What do I want to give today?', 'Who sees me as I am?', 'What could I share with someone today?', 'Where do I belong?', 'Who would I like to thank?', 'What do I want my friends to know?'],
  gratitude: ['A tiny thing I love about today', 'Something my body did for me', 'A place that held me', 'A gift I did not notice at first', 'A sound I love', 'Someone who taught me something', 'A mistake that helped me', 'A colour that makes me happy']};
const REFLECT_NAMES = {self: 'SELF', courage: 'COURAGE', connect: 'CONNECTION', gratitude: 'GRATITUDE'};
function genSymbol(x, kind, cx, cy, r){ x.lineWidth = 3; x.beginPath();
  if(kind === 'self'){ x.arc(cx, cy, r, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy, r * .45, 0, 7); x.fill(); for(let i = 0; i < 12; i++){ const a = i * Math.PI / 6; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 1.15, cy + Math.sin(a) * r * 1.15); x.lineTo(cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r * 1.4); x.stroke(); } }
  else if(kind === 'courage'){ x.moveTo(cx, cy - r * 1.3); x.lineTo(cx + r * .9, cy + r * .9); x.lineTo(cx - r * .9, cy + r * .9); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(cx, cy - r * .3); x.lineTo(cx + r * .4, cy + r * .5); x.lineTo(cx - r * .4, cy + r * .5); x.closePath(); x.fill(); }
  else if(kind === 'connect'){ x.arc(cx - r * .45, cy, r * .8, 0, 7); x.stroke(); x.beginPath(); x.arc(cx + r * .45, cy, r * .8, 0, 7); x.stroke(); }
  else { x.arc(cx, cy + r * .2, r, Math.PI, 0); x.stroke(); for(let i = 0; i < 7; i++){ const a = Math.PI + i * Math.PI / 6; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 1.2, cy + r * .2 + Math.sin(a) * r * 1.2); x.lineTo(cx + Math.cos(a) * r * 1.5, cy + r * .2 + Math.sin(a) * r * 1.5); x.stroke(); } x.beginPath(); x.moveTo(cx - r * 1.6, cy + r * .2); x.lineTo(cx + r * 1.6, cy + r * .2); x.stroke(); } }
defineGen({id: 'reflect', icon: '🔮', name: 'Reflection cards', desc: 'Draw a card: a gentle question to sit with', photo: true, go: '🃏 Draw a card',
  hint: 'A card with one question to think about, write about, or share in a circle. Not a fortune: just a prompt.',
  controls: [{k: 'deck', t: 'select', l: 'Deck', o: [['all', 'All decks'], ['self', 'Self'], ['courage', 'Courage'], ['connect', 'Connection'], ['gratitude', 'Gratitude']], v: 'all'}, {k: 'pic', t: 'check', l: 'Use my photo as the card art', v: false}],
  render(o, ph){ const decks = o.deck === 'all' ? Object.keys(REFLECT) : [o.deck], dk = decks[Math.floor(Math.random() * decks.length)], q = REFLECT[dk][Math.floor(Math.random() * REFLECT[dk].length)];
    const W = 384, H = 560, c = genCv(W, H), x = c.getContext('2d'); x.lineWidth = 4; x.strokeRect(10, 10, W - 20, H - 20); x.lineWidth = 1.5; x.strokeRect(20, 20, W - 40, H - 40);
    [[20, 20], [W - 20, 20], [20, H - 20], [W - 20, H - 20]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 8, 0, 7); x.fill(); });
    x.font = genFont(16); x.textAlign = 'center'; x.fillText('✦ ' + T_(REFLECT_NAMES[dk]) + ' ✦', W / 2, 54);
    if(o.pic && ph){ genCover(x, ph, 50, 76, W - 100, 230); x.strokeRect(50, 76, W - 100, 230); } else genSymbol(x, dk, W / 2, 190, 62);
    x.font = genFont(24); genWrap(x, T_(q), W / 2, 360, W - 70, 30); x.font = genFont(11, 'normal'); x.fillText(T_('FOTITAS · reflection card'), W / 2, H - 34); return c; }});

/* 4. 🪪 Name badges for gatherings */
defineGen({id: 'badge', icon: '🪪', name: 'Name badges', desc: '"Hello, my name is" badges for events', photo: true,
  controls: [{k: 'name', t: 'text', l: 'Name', v: 'Your name', max: 24}, {k: 'line', t: 'text', l: 'Second line', ph: 'they/them · ask me about plants', max: 40}, {k: 'style', t: 'select', l: 'Style', o: [['hello', 'HELLO my name is'], ['minimal', 'Minimal'], ['photo', 'With my photo'], ['round', 'Round sticker']], v: 'hello'},
    {k: 'emoji', t: 'text', l: 'Emoji (optional)', ph: '🌻', max: 4}],
  render(o, ph){ const W = 384, H = o.style === 'round' ? 384 : 260, c = genCv(W, H), x = c.getContext('2d'); x.textAlign = 'center';
    const nm = o.name || '…'; const fit = (t, px, maxW) => { let s = px; x.font = genFont(s); while(x.measureText(t).width > maxW && s > 14){ s -= 2; x.font = genFont(s); } return s; };
    if(o.style === 'hello'){ x.fillRect(0, 0, W, 86); x.fillStyle = '#fff'; x.font = genFont(40); x.fillText(T_('HELLO'), W / 2, 46); x.font = genFont(16); x.fillText(T_('my name is'), W / 2, 74); x.fillStyle = '#000';
      fit(nm, 60, W - 30); x.fillText(nm, W / 2, 168); x.font = genFont(16, 'normal'); x.fillText(o.line || '', W / 2, 214); x.fillRect(0, H - 22, W, 22); }
    else if(o.style === 'photo'){ const s = 150; if(ph){ genCover(x, ph, 16, (H - s) / 2, s, s); } else x.strokeRect(16, (H - s) / 2, s, s); x.textAlign = 'left'; fit(nm, 44, W - s - 50); x.fillText(nm, s + 32, H / 2); x.font = genFont(14, 'normal'); genWrap(x, o.line || '', s + 32, H / 2 + 30, W - s - 46, 18, 'left'); x.lineWidth = 4; x.strokeRect(4, 4, W - 8, H - 8); }
    else if(o.style === 'round'){ x.lineWidth = 6; x.beginPath(); x.arc(W / 2, H / 2, 180, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(W / 2, H / 2, 166, 0, 7); x.stroke(); if(o.emoji){ x.font = '64px sans-serif'; x.fillText(o.emoji, W / 2, 130); } fit(nm, 54, 280); x.fillText(nm, W / 2, 220); x.font = genFont(15, 'normal'); genWrap(x, o.line || '', W / 2, 260, 250, 18); }
    else { x.lineWidth = 3; x.strokeRect(8, 8, W - 16, H - 16); fit(nm, 64, W - 40); x.fillText(nm, W / 2, 140); x.font = genFont(16, 'normal'); x.fillText(o.line || '', W / 2, 190); }
    if(o.emoji && o.style !== 'round'){ x.font = '44px sans-serif'; x.textAlign = 'right'; x.fillText(o.emoji, W - 20, H - 34); }
    return c; }});

/* 5. 🎯 People bingo: an icebreaker grid */
const BINGO = ['has a plant at home', 'speaks 3 languages', 'was born in winter', 'can whistle', 'made something by hand this month', 'has a pet', 'loves to dance', 'has been on a boat this year', 'is wearing something green', 'writes a journal', 'plays an instrument', 'has moved country', 'can cook a dish from their childhood', 'took a photo of the sky today', 'has the same first letter as you', 'likes mornings', 'has a funny scar story', 'knows a magic trick', 'volunteers somewhere', 'has never seen snow', 'collects something', 'has read a poem this week', 'can name 5 birds', 'met someone new today', 'laughed out loud today'];
defineGen({id: 'bingo', icon: '🎯', name: 'People bingo', desc: 'Icebreaker: find someone who…', go: '🎲 New card',
  controls: [{k: 'size', t: 'select', l: 'Grid', o: [['3', '3 × 3'], ['4', '4 × 4'], ['5', '5 × 5']], v: '4'}, {k: 'title', t: 'text', l: 'Title', v: 'FIND SOMEONE WHO…', max: 30}, {k: 'own', t: 'area', l: 'Your own prompts (one per line, optional)', ph: 'has been to Japan\nloves spicy food'}, {k: 'free', t: 'check', l: 'Free square in the middle', v: true}],
  render(o){ const n = +o.size, W = 384, cell = Math.floor((W - 16) / n), H = 70 + cell * n + 30, c = genCv(W, H), x = c.getContext('2d');
    const own = (o.own || '').split('\n').map(s => s.trim()).filter(Boolean), pool = [...genShuffle(own), ...genShuffle(BINGO.filter(b => !own.includes(b)))].slice(0, n * n);   /* V1.8.3: your prompts always come first (they were shuffled into 50 built-in ones and mostly lost) */
    x.font = genFont(22); x.textAlign = 'center'; x.fillText(T_(o.title || ''), W / 2, 40); x.lineWidth = 2; let k = 0;
    for(let r = 0; r < n; r++) for(let q = 0; q < n; q++){ const X = 8 + q * cell, Y = 60 + r * cell; x.strokeRect(X, Y, cell, cell); const mid = o.free && n % 2 && r === (n - 1) / 2 && q === (n - 1) / 2;
      if(mid){ x.font = genFont(18); x.fillText('★ ' + T_('FREE'), X + cell / 2, Y + cell / 2 + 6); continue; }
      const raw = pool[k++ % pool.length], t = own.includes(raw) ? raw : T_(raw); let px = n === 5 ? 11 : n === 4 ? 13 : 16; x.font = genFont(px, 'normal'); const lines = Math.ceil(x.measureText(t).width / (cell - 10)); genWrap(x, t, X + cell / 2, Y + cell / 2 - (lines - 1) * (px + 2) / 2 + 4, cell - 10, px + 2); }
    x.font = genFont(11, 'normal'); x.fillText(T_('Write their name in the square · first full line wins'), W / 2, H - 10); return c; }});

/* 6. 📅 Calendar with a photo */
defineGen({id: 'calendar', icon: '📅', name: 'Calendar', desc: 'A month with your photo', photo: true,
  controls: [{k: 'month', t: 'select', l: 'Month', o: [['0', 'This month'], ['1', 'Next month'], ['2', 'In 2 months'], ['-1', 'Last month']], v: '0'}, {k: 'mon', t: 'check', l: 'Week starts on Monday', v: true}, {k: 'today', t: 'check', l: 'Circle today', v: true}, {k: 'pic', t: 'check', l: 'Photo on top', v: true}, {k: 'note', t: 'text', l: 'Note at the bottom', ph: 'Mum’s birthday on the 14th', max: 50}],
  render(o, ph){ const now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth() + (+o.month), 1), days = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate(), first = (d0.getDay() + (o.mon ? 6 : 0)) % 7, rows = Math.ceil((first + days) / 7);
    const W = 384, pH = o.pic && ph ? 240 : 0, cw = (W - 16) / 7, ch = 40, H = pH + 74 + 26 + rows * ch + (o.note ? 40 : 14), c = genCv(W, H), x = c.getContext('2d'); let y = 0;
    if(pH){ genCover(x, ph, 0, 0, W, pH); y = pH; }
    x.font = genFont(30); x.textAlign = 'center'; x.fillText(d0.toLocaleDateString(LOC(), {month: 'long', year: 'numeric'}).toUpperCase(), W / 2, y + 48); y += 70;
    const names = [...Array(7)].map((_, i) => new Date(2024, 0, (o.mon ? 1 : 7) + i).toLocaleDateString(LOC(), {weekday: 'narrow'})); x.font = genFont(14); names.forEach((t, i) => x.fillText(t, 8 + cw * i + cw / 2, y + 14)); y += 26;
    x.lineWidth = 1; for(let dd = 1; dd <= days; dd++){ const p = first + dd - 1, X = 8 + (p % 7) * cw, Y = y + Math.floor(p / 7) * ch; x.strokeRect(X, Y, cw, ch); x.font = genFont(15); x.textAlign = 'left'; x.fillText(String(dd), X + 5, Y + 17);
      if(o.today && dd === now.getDate() && d0.getMonth() === now.getMonth() && d0.getFullYear() === now.getFullYear()){ x.lineWidth = 3; x.beginPath(); x.arc(X + cw / 2, Y + ch / 2, ch / 2 - 3, 0, 7); x.stroke(); x.lineWidth = 1; } }
    if(o.note){ x.font = genFont(14, 'normal'); x.textAlign = 'center'; x.fillText(o.note, W / 2, H - 14); } return c; }});

/* 7. 💌 Postcard: front (photo + greeting) and back (message, address, stamp) */
defineGen({id: 'postcard', icon: '💌', name: 'Postcard', desc: 'Front and back of a postcard', photo: true,
  controls: [{k: 'side', t: 'select', l: 'Side', o: [['front', 'Front: photo + greeting'], ['back', 'Back: message + address'], ['both', 'Both, one after the other']], v: 'front'}, {k: 'place', t: 'text', l: 'Greetings from…', v: 'Montréal', max: 24}, {k: 'msg', t: 'area', l: 'Message (optional, else lines to write)', ph: 'Thinking of you…'}],
  render(o, ph){ const W = 384, Hc = 560, front = () => { const c = genCv(W, Hc), x = c.getContext('2d'); genCover(x, ph, 12, 12, W - 24, Hc - 24); x.fillStyle = '#fff'; x.fillRect(12, Hc - 130, W - 24, 100); x.fillStyle = '#000';
        x.font = genFont(16); x.textAlign = 'center'; x.fillText(T_('GREETINGS FROM'), W / 2, Hc - 100); x.font = genFont(40); let s = 40; while(x.measureText((o.place || '').toUpperCase()).width > W - 50 && s > 16){ s -= 2; x.font = genFont(s); } x.fillText((o.place || '').toUpperCase(), W / 2, Hc - 54); x.lineWidth = 3; x.strokeRect(12, 12, W - 24, Hc - 24); return c; };
    const back = () => { const c = genCv(W, Hc), x = c.getContext('2d'); x.lineWidth = 2; x.strokeRect(8, 8, W - 16, Hc - 16); const sx = W - 112, sy = 22; x.setLineDash([4, 3]); x.strokeRect(sx, sy, 90, 110); x.setLineDash([]);
        if(ph) genCover(x, ph, sx + 8, sy + 8, 74, 94); x.font = genFont(10, 'normal'); x.textAlign = 'center'; x.fillText(T_('FOTITAS POST'), sx + 45, sy + 124);
        x.beginPath(); x.moveTo(20, 280); x.lineTo(W - 20, 280); x.stroke(); x.textAlign = 'left'; x.font = genFont(15, 'normal');
        if(o.msg){ genWrap(x, o.msg, 22, 40, W - 150, 20, 'left'); } else { x.setLineDash([2, 4]); for(let i = 0; i < 6; i++){ x.beginPath(); x.moveTo(22, 60 + i * 34); x.lineTo(W - 130, 60 + i * 34); x.stroke(); } x.setLineDash([]); }
        x.font = genFont(13); x.fillText(T_('TO:'), 22, 316); for(let i = 0; i < 5; i++){ x.beginPath(); x.moveTo(22, 350 + i * 40); x.lineTo(W - 22, 350 + i * 40); x.stroke(); } return c; };
    if(!ph && o.side !== 'back'){ log('Postcard: take or open a photo first.', 'warn'); return null; }
    if(o.side === 'front') return front(); if(o.side === 'back') return back();
    const a = front(), b = back(), c = genCv(W, Hc * 2 + 40), x = c.getContext('2d'); x.drawImage(a, 0, 0); x.setLineDash([6, 6]); x.beginPath(); x.moveTo(0, Hc + 20); x.lineTo(W, Hc + 20); x.stroke(); x.setLineDash([]); x.font = genFont(12); x.textAlign = 'center'; x.fillText(T_('✂ cut & glue back to back'), W / 2, Hc + 14); x.drawImage(b, 0, Hc + 40); return c; }});

/* 8. 🎵 Song card: "now playing" style card for a song you love (generic design, no brand) */
defineGen({id: 'song', icon: '🎵', name: 'Song card', desc: 'A “now playing” card for a song you love', photo: true,
  controls: [{k: 'title', t: 'text', l: 'Song', v: 'Our song', max: 40}, {k: 'artist', t: 'text', l: 'Artist', v: 'Someone we love', max: 40}, {k: 'pos', t: 'range', l: 'Where in the song', min: 0, max: 100, v: 38}, {k: 'len', t: 'text', l: 'Length (m:ss)', v: '3:24', max: 5}, {k: 'heart', t: 'check', l: '♥ liked', v: true}, {k: 'code', t: 'check', l: 'Sound-wave strip', v: true}],
  render(o, ph){ const W = 384, H = 384 + 210 + (o.code ? 60 : 0), c = genCv(W, H), x = c.getContext('2d'); const S = W - 48; if(ph) genCover(x, ph, 24, 24, S, S); else { x.lineWidth = 2; x.strokeRect(24, 24, S, S); genSymbol(x, 'self', W / 2, 24 + S / 2, 60); }
    let y = 24 + S + 34; x.textAlign = 'left'; x.font = genFont(22); x.fillText(T_(o.title || ''), 24, y, W - 90); x.font = genFont(16, 'normal'); x.fillText(T_(o.artist || ''), 24, y + 26, W - 90);
    if(o.heart){ const hx = W - 44, hy = y - 6; x.beginPath(); x.moveTo(hx, hy + 8); x.bezierCurveTo(hx - 16, hy - 6, hx - 6, hy - 18, hx, hy - 6); x.bezierCurveTo(hx + 6, hy - 18, hx + 16, hy - 6, hx, hy + 8); x.fill(); }
    y += 52; const [mm, ss] = String(o.len || '3:00').split(':').map(Number), tot = (mm || 0) * 60 + (ss || 0), cur = Math.round(tot * o.pos / 100), f = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
    x.lineWidth = 4; x.lineCap = 'round'; x.strokeStyle = '#bbb'; x.beginPath(); x.moveTo(24, y); x.lineTo(W - 24, y); x.stroke(); x.strokeStyle = '#000'; x.beginPath(); x.moveTo(24, y); x.lineTo(24 + (W - 48) * o.pos / 100, y); x.stroke(); x.beginPath(); x.arc(24 + (W - 48) * o.pos / 100, y, 7, 0, 7); x.fill();
    x.font = genFont(12, 'normal'); x.fillText(f(cur), 24, y + 22); x.textAlign = 'right'; x.fillText('-' + f(Math.max(0, tot - cur)), W - 24, y + 22);
    y += 62; const cx = W / 2; x.beginPath(); x.arc(cx, y, 26, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(cx - 9, y - 11, 6, 22); x.fillRect(cx + 3, y - 11, 6, 22); x.fillStyle = '#000';
    const tri = (X, dir) => { x.beginPath(); x.moveTo(X, y - 11); x.lineTo(X + dir * 16, y); x.lineTo(X, y + 11); x.fill(); x.fillRect(X + dir * 16 - (dir > 0 ? 0 : 4), y - 11, 4, 22); }; tri(cx - 90, -1); tri(cx + 90, 1);
    if(o.code){ y += 50; const r = genRnd([...(o.title + o.artist)].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 2147483646 + 1); for(let i = 0; i < 48; i++){ const h = 6 + r() * 34; x.fillRect(32 + i * 6.6, y + 20 - h / 2, 4, h); } }
    return c; }});

/* 9. 🧩 Jigsaw: a photo with puzzle cut lines (glue on card, cut, play) */
defineGen({id: 'jigsaw', icon: '🧩', name: 'Jigsaw puzzle', desc: 'Your photo with puzzle cut lines', photo: true,
  controls: [{k: 'cols', t: 'range', l: 'Columns', min: 2, max: 6, v: 3}, {k: 'rows', t: 'range', l: 'Rows', min: 2, max: 8, v: 4}, {k: 'line', t: 'range', l: 'Line', min: 1, max: 4, v: 2}],
  render(o, ph){ if(!ph){ log('Jigsaw: take or open a photo first.', 'warn'); return null; } const W = 384, H = Math.round(W * Math.min(1.6, ph.height / ph.width)), c = genCv(W, H), x = c.getContext('2d'); genCover(x, ph, 0, 0, W, H);
    const cw = W / o.cols, rh = H / o.rows, r = genRnd(o.cols * 97 + o.rows * 13 + 5), edge = (x0, y0, x1, y1, s) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, t = L * .22 * s;
      x.lineTo(x0 + dx * .38, y0 + dy * .38); x.bezierCurveTo(x0 + dx * .3 + nx * t, y0 + dy * .3 + ny * t, x0 + dx * .7 + nx * t, y0 + dy * .7 + ny * t, x0 + dx * .62, y0 + dy * .62); x.lineTo(x1, y1); };
    x.lineJoin = 'round'; const stroke = () => { x.strokeStyle = '#fff'; x.lineWidth = o.line + 3; x.stroke(); x.strokeStyle = '#000'; x.lineWidth = o.line; x.stroke(); };
    for(let i = 1; i < o.cols; i++){ x.beginPath(); x.moveTo(i * cw, 0); for(let j = 0; j < o.rows; j++) edge(i * cw, j * rh, i * cw, (j + 1) * rh, r() < .5 ? 1 : -1); stroke(); }
    for(let j = 1; j < o.rows; j++){ x.beginPath(); x.moveTo(0, j * rh); for(let i = 0; i < o.cols; i++) edge(i * cw, j * rh, (i + 1) * cw, j * rh, r() < .5 ? 1 : -1); stroke(); }
    x.lineWidth = 3; x.strokeRect(1.5, 1.5, W - 3, H - 3); return c; }});

/* 10. 🃏 Memory game: pairs of cards from symbols or your roll */
const MEM_SYM = ['☀', '☾', '★', '♥', '♣', '♠', '♦', '✿', '☂', '☕', '♫', '⚓', '✈', '☎', '✂', '⌛', '☘', '❄'];
defineGen({id: 'memory', icon: '🃏', name: 'Memory game', desc: 'Pairs to cut out: symbols or your own photos', go: '🎲 Shuffle',
  controls: [{k: 'pairs', t: 'select', l: 'Pairs', o: [['6', '6 pairs'], ['8', '8 pairs'], ['10', '10 pairs'], ['12', '12 pairs']], v: '8'}, {k: 'from', t: 'select', l: 'Pictures', o: [['sym', 'Symbols'], ['roll', 'My roll (latest pictures)']], v: 'sym'}],
  render(o){ const n = +o.pairs, cols = 4, rows = Math.ceil(n * 2 / cols), W = 384, cs = 92, H = rows * (cs + 4) + 40, c = genCv(W, H), x = c.getContext('2d');
    const rollPics = o.from === 'roll' ? historyQueue.slice(0, n).map(it => it.thumb).filter(Boolean) : []; if(o.from === 'roll' && rollPics.length < n) log('Memory: only ' + rollPics.length + ' pictures in your roll, symbols fill the rest.', 'warn');
    const items = genShuffle([...Array(n)].flatMap((_, i) => [i, i])); x.setLineDash([5, 4]); x.lineWidth = 1.5;
    items.forEach((v, k) => { const X = 4 + (k % cols) * (cs + 4), Y = 4 + Math.floor(k / cols) * (cs + 4); x.strokeRect(X, Y, cs, cs);
      if(rollPics[v]) genCover(x, rollPics[v], X + 6, Y + 6, cs - 12, cs - 12); else { x.font = '54px serif'; x.textAlign = 'center'; x.fillText(MEM_SYM[v % MEM_SYM.length], X + cs / 2, Y + cs / 2 + 19); } });
    x.setLineDash([]); x.font = genFont(12, 'normal'); x.textAlign = 'center'; x.fillText(T_('✂ cut on the dotted lines · turn them over · find the pairs'), W / 2, H - 14); return c; }});

/* 🧪 SHADER LAB: 10 effects that make their own black & white dots (the Look is skipped) */
const SHADERS = [['contour', 'Topographic contours'], ['stipple', 'Stipple dots'], ['hatch', 'Engraving cross-hatch'], ['spiral', 'One spiral line'], ['rings', 'Concentric rings'], ['wave', 'Wave lines'], ['truchet', 'Truchet tiles'], ['voronoi', 'Stained glass'], ['sort', 'Pixel sort glitch'], ['flow', 'Fingerprint flow'], ['maze', 'Maze']];
defineGen({id: 'shader', icon: '🧪', name: 'Shader Lab', desc: '11 wild dot effects, made directly (skips the Look)', photo: true, bypass: true,
  hint: 'These effects draw the black and white dots themselves: the Look (dither, brightness…) is skipped. Switch the mod off to get the Look back.',
  controls: [{k: 'fx', t: 'select', l: 'Effect', o: SHADERS, v: 'contour'}, {k: 'scale', t: 'range', l: 'Scale', min: 2, max: 20, v: 8}, {k: 'amt', t: 'range', l: 'Strength', min: 0, max: 100, v: 60}, {k: 'inv', t: 'check', l: 'Invert', v: false}],
  extra: [['🎲 Random effect', d => { const e = $('g_shader_fx'); e.value = SHADERS[Math.floor(Math.random() * SHADERS.length)][0]; }]],
  render(o, ph){ if(!ph){ log('Shader Lab: take or open a photo first.', 'warn'); return null; } const W = 384, H = Math.min(1600, Math.round(W * ph.height / ph.width)), c = genCv(W, H), x = c.getContext('2d'); x.drawImage(ph, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, L = new Float32Array(W * H); for(let i = 0; i < L.length; i++) L[i] = (.3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]) / 255;
    const lum = (X, Y) => L[Math.min(H - 1, Math.max(0, Y | 0)) * W + Math.min(W - 1, Math.max(0, X | 0))], m = new Uint8Array(W * H), S = o.scale, A = o.amt / 100, r = genRnd(12345);
    const put = (X, Y) => { X |= 0; Y |= 0; if(X >= 0 && Y >= 0 && X < W && Y < H) m[Y * W + X] = 1; }, dot = (X, Y, R) => { for(let yy = -R; yy <= R; yy++) for(let xx = -R; xx <= R; xx++) if(xx * xx + yy * yy <= R * R) put(X + xx, Y + yy); };
    const line = (x0, y0, x1, y1, w) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for(let i = 0; i <= n; i++){ const t = i / Math.max(1, n); if(w > 1) dot(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2); else put(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); } };
    const fx = o.fx;
    if(fx === 'contour'){ const lv = 4 + Math.round(A * 14); for(let Y = 0; Y < H - 1; Y++) for(let X = 0; X < W - 1; X++){ const a = Math.floor(lum(X, Y) * lv), b = Math.floor(lum(X + 1, Y) * lv), cc = Math.floor(lum(X, Y + 1) * lv); if(a !== b || a !== cc) m[Y * W + X] = 1; } }
    else if(fx === 'stipple'){ const n = Math.round(W * H / (S * 1.2)); for(let i = 0; i < n; i++){ const X = r() * W, Y = r() * H; if(r() > Math.pow(lum(X, Y), .6 + A)) put(X, Y); } }
    else if(fx === 'hatch'){ for(let Y = 0; Y < H; Y++) for(let X = 0; X < W; X++){ const v = lum(X, Y), s = S; let k = 0; if(v < .8 && (X + Y) % s === 0) k = 1; if(v < .55 && (X - Y + 9999) % s === 0) k = 1; if(v < .35 && X % s === 0) k = 1; if(v < .18 * (1 + A) && Y % Math.max(2, s >> 1) === 0) k = 1; m[Y * W + X] = k; } }
    else if(fx === 'spiral'){ const cx = W / 2, cy = H / 2, R = Math.hypot(cx, cy), step = S * .9; let px = cx, py = cy; for(let t = 0; ; t += .02){ const rr = step * t / (2 * Math.PI); if(rr > R) break; const X = cx + Math.cos(t) * rr, Y = cy + Math.sin(t) * rr, w = (1 - lum(X, Y)) * step * (.4 + A * .8); line(px, py, X, Y, Math.max(1, w)); px = X; py = Y; } }
    else if(fx === 'rings'){ const cx = W / 2, cy = H / 2; for(let Y = 0; Y < H; Y++) for(let X = 0; X < W; X++){ const rr = Math.hypot(X - cx, Y - cy) / S, f = rr - Math.floor(rr); m[Y * W + X] = f < (1 - lum(X, Y)) * (.5 + A * .5) ? 1 : 0; } }
    else if(fx === 'wave'){ for(let Y0 = 0; Y0 < H; Y0 += S){ for(let X = 0; X < W; X++){ const v = 1 - lum(X, Y0 + S / 2), amp = v * S * .5 * (.3 + A), Y = Y0 + S / 2 + Math.sin(X * (.15 + v * .5)) * amp; dot(X, Y, Math.max(.5, v * 1.6)); } } }
    else if(fx === 'truchet'){ const s = S * 2; for(let Y = 0; Y < H; Y += s) for(let X = 0; X < W; X += s){ const v = lum(X + s / 2, Y + s / 2), w = Math.max(1, Math.round((1 - v) * s * .45 * (.4 + A))); x.lineWidth = w; const flip = r() < .5;
        const arc = (ax, ay, a0) => { for(let t = 0; t <= 1; t += .04){ const a = a0 + t * Math.PI / 2; dot(ax + Math.cos(a) * s / 2, ay + Math.sin(a) * s / 2, w / 2); } };
        if(flip){ arc(X, Y, 0); arc(X + s, Y + s, Math.PI); } else { arc(X + s, Y, Math.PI / 2); arc(X, Y + s, -Math.PI / 2); } } }
    else if(fx === 'voronoi'){ const n = Math.round(W * H / (S * S * 6)), P = []; for(let i = 0; i < n; i++) P.push([r() * W, r() * H]); const id = new Int32Array(W * H);
      for(let Y = 0; Y < H; Y++) for(let X = 0; X < W; X++){ let b = 0, bd = 1e9; for(let i = 0; i < n; i++){ const dx = P[i][0] - X, dy = P[i][1] - Y, dd = dx * dx + dy * dy; if(dd < bd){ bd = dd; b = i; } } id[Y * W + X] = b; }
      const av = new Float32Array(n), cnt = new Float32Array(n); for(let i = 0; i < id.length; i++){ av[id[i]] += L[i]; cnt[id[i]]++; }
      for(let Y = 0; Y < H; Y++) for(let X = 0; X < W; X++){ const i = Y * W + X, k = id[i], edge = (X < W - 1 && id[i + 1] !== k) || (Y < H - 1 && id[i + W] !== k), v = av[k] / Math.max(1, cnt[k]); const bay = ((X & 3) * 4 + (Y & 3)) / 16; m[i] = edge ? 1 : (v < bay * (1 + A) - A * .2 ? 1 : 0); } }
    else if(fx === 'sort'){ const th = .25 + A * .5; for(let Y = 0; Y < H; Y++){ let X = 0; while(X < W){ if(lum(X, Y) > th){ let e = X; while(e < W && lum(e, Y) > th) e++; const seg = []; for(let k = X; k < e; k++) seg.push(L[Y * W + k]); seg.sort((a, b) => a - b); for(let k = X; k < e; k++) L[Y * W + k] = seg[k - X]; X = e; } else X++; } }
      for(let i = 0; i < L.length; i++){ const X = i % W, Y = (i / W) | 0; m[i] = L[i] < (((X & 7) * 8 + (Y & 7)) / 64) ? 1 : 0; } }
    else if(fx === 'flow'){ const n = Math.round(W * H / (S * S * 1.5)); for(let i = 0; i < n; i++){ let X = r() * W, Y = r() * H; for(let k = 0; k < 30; k++){ const gx = lum(X + 2, Y) - lum(X - 2, Y), gy = lum(X, Y + 2) - lum(X, Y - 2), a = Math.atan2(gy, gx) + Math.PI / 2 + Math.sin(X / 40) * A; if(r() > (1 - lum(X, Y)) * 1.4) break; put(X, Y); X += Math.cos(a) * 1.5; Y += Math.sin(a) * 1.5; } } }
    else if(fx === 'maze'){ const s = Math.max(4, S); for(let Y = 0; Y < H; Y += s) for(let X = 0; X < W; X += s){ const v = lum(X + s / 2, Y + s / 2), w = 1 + Math.round((1 - v) * (s / 2 - 1) * (.5 + A)); if(r() < .5) line(X, Y, X + s, Y + s, w); else line(X + s, Y, X, Y + s, w); } }
    const id2 = x.createImageData(W, H); for(let i = 0; i < m.length; i++){ const v = (m[i] ^ (o.inv ? 1 : 0)) ? 0 : 255; id2.data[i * 4] = id2.data[i * 4 + 1] = id2.data[i * 4 + 2] = v; id2.data[i * 4 + 3] = 255; } x.putImageData(id2, 0, 0); return c; }});
/* new BETA mods start switched off (Mods → 🧪 BETA LAB), like every BETA mod */
{ let seen = []; try{ seen = JSON.parse(localStorage.getItem('fotitasBetaSeen') || '[]') || []; }catch(_){}
  MODS.filter(m => m.beta && !seen.includes(m.id)).forEach(m => { if(!modsOff.includes(m.id)) modsOff.push(m.id); seen.push(m.id); });
  try{ localStorage.setItem('fotitasBetaSeen', JSON.stringify(seen)); localStorage.setItem('fotitasModsOff', JSON.stringify(modsOff)); }catch(_){} }
try{ modsApply(); }catch(_){}


/* ===================== V1.8.2 📏 PAPER & LABELS: one place for the paper in the printer =====================
   Drives the same settings the print job uses (labelSize → labelLock, labelMedia, nudges) plus orientation, safe margin and
   darkness compensation. ON = a label size is active; the switch turns it off (roll). */
function lpSetSize(w, h){ const sel = $('labelSize'), v = w + 'x' + h; if(![...sel.options].some(o => o.value === v)){ const o = document.createElement('option'); o.value = v; o.textContent = w + ' × ' + h + ' mm'; sel.appendChild(o); }
  sel.value = v; sel.dispatchEvent(new Event('change')); }
function lpSync(){
  const drv = $('printerModel').value, lab = LABEL_DRIVERS.includes(drv);
  $('lpBleedV').textContent = $('lpBleed').value + ' mm'; $('lpLightV').textContent = $('lpLight').value + ' %'; $('lpNxV').textContent = $('lpNx').value + ' mm'; $('lpNyV').textContent = $('lpNy').value + ' mm';
  document.querySelectorAll('.lp-orient .pill').forEach(b => b.classList.toggle('active', b.dataset.o === LBL.orient));
  $('btnOrient').hidden = !labelOn(); $('btnOrient').textContent = LBL.orient === 'L' ? '▭' : '▯';
  { const on = !!labelLock; $('lpLabelOnly').hidden = !on; document.querySelectorAll('#tabPaperBody .lp-lab').forEach(e => e.hidden = !on); }   /* V1.8.3: only the settings that do something right now */
  $('lpInfo').textContent = labelLock ? (lab ? 'Every print: one ' + labelLock.wMm + ' × ' + labelLock.hMm + ' mm label, ' + (LBL.orient === 'L' ? 'landscape' : 'portrait') + ', +' + LBL.bleed + ' mm safe margin. Labels wider than 48 mm keep a thin white edge (the head prints 48 mm).' : 'Labels are used by label printers (M110, Niimbot, D-series). This printer prints the roll.') : 'Roll: prints as long as the picture.';
}
function lpLoad(){ const ls = labelLock; $('lpPaper').value = !ls ? 'roll' : ([...$('lpPaper').options].some(o => o.value === ls.wMm + 'x' + ls.hMm) ? ls.wMm + 'x' + ls.hMm : 'custom'); $('lpCustom').hidden = $('lpPaper').value !== 'custom';
  if(ls){ $('lpW').value = ls.wMm; $('lpH').value = ls.hMm; } $('lpMedia').value = $('labelMedia').value === 'mark' ? 'mark' : 'gap'; $('lpNx').value = $('labelNudgeX').value; $('lpNy').value = $('labelNudgeY').value;
  $('lpBleed').value = LBL.bleed; $('lpLight').value = lighterFor($('printerModel').value); lpSync(); }
$('lpPaper').addEventListener('change', () => { const v = $('lpPaper').value; $('lpCustom').hidden = v !== 'custom';
  if(v === 'roll'){ $('labelSize').value = 'off'; $('labelSize').dispatchEvent(new Event('change')); $('labelMedia').value = 'continuous'; }
  else { if($('labelMedia').value !== 'mark') $('labelMedia').value = 'gap'; const [w, h] = v === 'custom' ? [+$('lpW').value || 40, +$('lpH').value || 30] : v.split('x').map(Number); lpSetSize(w, h); }
  $('labelMedia').dispatchEvent(new Event('change')); try{ saveLabelPrefs(); }catch(_){} lpLoad(); });
['lpW', 'lpH'].forEach(id => $(id).addEventListener('change', () => { if($('lpPaper').value === 'custom') lpSetSize(Math.max(10, Math.min(80, +$('lpW').value || 40)), Math.max(10, Math.min(200, +$('lpH').value || 30))); lpSync(); }));
$('lpMedia').addEventListener('change', () => { $('labelMedia').value = $('lpMedia').value; $('labelMedia').dispatchEvent(new Event('change')); try{ saveLabelPrefs(); }catch(_){} });
[['lpNx', 'labelNudgeX'], ['lpNy', 'labelNudgeY']].forEach(([a, b]) => $(a).addEventListener('input', () => { $(b).value = $(a).value; $(b).dispatchEvent(new Event('input')); lpSync(); if(lastArgs) renderBitmapToView(...lastArgs); }));
$('lpBleed').addEventListener('input', () => { LBL.bleed = +$('lpBleed').value; lblSave(); lpSync(); if(lastArgs) renderBitmapToView(...lastArgs); });
$('lpLight').addEventListener('input', () => { let v = {}; try{ v = JSON.parse(localStorage.getItem('fotitasLighter') || '{}'); }catch(_){} v[$('printerModel').value] = +$('lpLight').value; try{ localStorage.setItem('fotitasLighter', JSON.stringify(v)); }catch(_){} lpSync(); clearTimeout(lpLoad.t); lpLoad.t = setTimeout(() => { if(src) draw(); }, 120); });
const lpOrient = o => { LBL.orient = o; lblSave(); lpSync(); try{ applyZoom(); }catch(_){} if(lastArgs) renderBitmapToView(...lastArgs); };
document.querySelectorAll('.lp-orient .pill').forEach(b => b.addEventListener('click', () => lpOrient(b.dataset.o)));
$('btnOrient').addEventListener('click', () => lpOrient(LBL.orient === 'L' ? 'P' : 'L'));
/* alignment test: the label outline, a centre cross and ticks every 5 mm, through the normal label path (bleed hidden) */
$('lpTest').addEventListener('click', async () => {
  if(!labelLock){ log('Choose a label size first.', 'warn'); return; } if(!printerReady()){ log('Connect the printer first.', 'warn'); return; }
  const L = LBL.orient === 'L', W = Math.min(384, labelLock.wMm * 8), H = labelLock.hMm * 8, vw = L ? H : W, vh = L ? W : H, c = document.createElement('canvas'); c.width = vw; c.height = vh; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, vw, vh); x.strokeStyle = '#000';
  for(let k = 0; k <= 4; k++){ x.lineWidth = k ? 1 : 2; x.strokeRect(k * 8 + (k ? 0.5 : 1), k * 8 + (k ? 0.5 : 1), vw - k * 16 - (k ? 1 : 2), vh - k * 16 - (k ? 1 : 2)); }   /* V1.8.3: frames at 0, 1, 2, 3, 4 mm: count the missing lines on each side */
  x.lineWidth = 2; x.beginPath(); x.moveTo(vw / 2, vh / 2 - 20); x.lineTo(vw / 2, vh / 2 + 20); x.moveTo(vw / 2 - 20, vh / 2); x.lineTo(vw / 2 + 20, vh / 2); x.stroke();
  x.font = 'bold 14px monospace'; x.textAlign = 'center'; x.fillStyle = '#000'; x.fillText(labelLock.wMm + '×' + labelLock.hMm, vw / 2, vh / 2 + 40);
  const d = x.getImageData(0, 0, vw, vh).data, mono = new Uint8Array(vw * vh); for(let i = 0; i < mono.length; i++) mono[i] = d[i * 4] < 128 ? 1 : 0;
  const save = LBL.bleed; LBL.bleed = 0; const pr = labelFit({mono, w: vw, h: vh}); LBL.bleed = save;
  log('Alignment test: 5 frames, 1 mm apart. On each side, count the frames you cannot see: that is how many mm are cut there. Move the picture that many mm the other way, then raise the safe margin to hide the rest.', 'ok'); await doPrint(pr, true);
});
$('printerModel').addEventListener('change', () => setTimeout(lpLoad, 30));
{ const t = document.querySelector('#tabPaperCard > .tab-toggle'); if(t) t.addEventListener('click', () => setTimeout(lpLoad, 30)); }
{ const _sl = setLabelLock; setLabelLock = function(l){ const r = _sl.apply(this, arguments); try{ lpSync(); applyZoom(); }catch(_){} return r; }; }
setTimeout(() => { try{ lpLoad(); }catch(_){} }, 300);


/* ===================== V1.8.2 🔍 SEARCH: type to find a mod, a setting, an idea, a theme or an action ===================== */
const SRCH = {idx: null};
function srchNorm(t){ return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
function srchBuild(){
  const I = [], T = t => (window.__i18n ? window.__i18n.tr(t) : t), add = (kind, name, desc, go, icon) => I.push({kind, name: T(name), desc: T(desc || ''), en: name + ' ' + (desc || ''), go, icon: icon || ''});
  MODS.forEach(m => add('Mod', m.name, m.desc, () => { if(modsOff.includes(m.id)){ modsOff.splice(modsOff.indexOf(m.id), 1); try{ localStorage.setItem('fotitasModsOff', JSON.stringify(modsOff)); }catch(_){} modsApply(); log(m.name + ' added to your mods.', 'ok'); } chalOpenCard(m.id); }, m.icon));
  const adv = $('advConsoleBody'), openAdv = () => { if(adv.hidden) $('btnToggleConsole').click(); };
  const seen = new Set();
  document.querySelectorAll('#advConsoleBody label.sl, #advConsoleBody label.chk, #advConsoleBody label.cute-sw, #acctOverlay .pref-row label, #tabPaperBody label.sl').forEach(l => {
    const tx = (l.childNodes[0] && l.childNodes[0].nodeType === 3 ? l.childNodes[0].nodeValue : l.textContent).trim().replace(/\s+/g, ' ').slice(0, 70); if(!tx || seen.has(tx)) return; seen.add(tx);
    const inAdv = !!l.closest('#advConsoleBody'), inPaper = !!l.closest('#tabPaperBody');
    add('Setting', tx, inAdv ? 'Advanced & Debug' : inPaper ? 'Paper & labels' : 'Profile', () => { if(inAdv){ openAdv(); } else if(inPaper){ chalOpenCard('tabPaperCard'); } else { acctShow(); } setTimeout(() => { l.scrollIntoView({block: 'center'}); l.classList.add('flash-card'); setTimeout(() => l.classList.remove('flash-card'), 3200); }, 250); }, '⚙️'); });
  (typeof IDEAS !== 'undefined' ? IDEAS : []).forEach((it, i) => add('Idea', it.t, it.s, () => { commOpen(); $('commTabs').querySelector('[data-g="ideas"]').click(); setTimeout(() => { const c = document.querySelectorAll('#commList .idea-card')[i]; if(c){ c.hidden = false; c.scrollIntoView({block: 'center'}); c.classList.add('flash-card'); } }, 400); }, '💡'));
  document.querySelectorAll('#stylePanel [data-theme]').forEach(b => add('Theme', b.textContent.trim(), 'theme', () => { try{ setTheme(b.dataset.theme); }catch(_){ b.click(); } }, '🎨'));
  [['Connect the printer', 'Bluetooth', () => $('btnConnect').click(), '🔗'], ['Live camera', 'camera', () => $('btnLive').click(), '🔴'], ['Open a photo', 'library gallery picture', () => $('btnLib').click(), '🖼'],
   ['My roll', 'saved pictures history', () => chalGo('roll'), '🎞'], ['Community', 'share likes museum', () => commOpen(), '🌍'], ['Museum', 'slideshow full screen', () => { commOpen(); $('commTabs').querySelector('[data-g="museum"]').click(); }, '🏛'],
   ['Challenges', 'daily challenge', () => { commOpen(); $('commTabs').querySelector('[data-g="chal"]').click(); }, '🎯'], ['My cloud', 'saved online', () => $('btnCloud').click(), '☁'], ['Profile & settings', 'account language theme layout', () => acctShow(), '👤'],
   ['Advanced & Debug', 'log printer model heat memory', () => { if($('advConsoleBody').hidden) $('btnToggleConsole').click(); $('btnToggleConsole').scrollIntoView({block: 'start'}); }, '⚙️'], ['Mod store', 'add remove mods kits', () => chalOpenCard('tabModCard'), '🧩'],
   ['Photobooth', 'slit scan time camera crazy', () => pbOpen(), '🌀'], ['Record a video', '15 s live movie', () => chalOpenCard('tabVideoCard'), '⏺'], ['Welcome tour', 'onboarding intro help', () => obShow(true), '👋'],
   ['Guided tour', 'help tutorial how to learn start', () => tourStart(), '👣'],
   ['Stop everything', 'emergency stop', () => { try{ panicStop(); }catch(_){} }, '⏹']].forEach(([n, d, f, ic]) => add('Action', n, d, f, ic));
  I.forEach(o => o.key = srchNorm(o.name + ' ' + o.desc + ' ' + o.en)); return I;
}
function srchRender(){
  const q = srchNorm($('searchQ').value), box = $('searchRes'); box.innerHTML = ''; if(!SRCH.idx) SRCH.idx = srchBuild();
  const words = q.split(' ').filter(Boolean);
  let res = !words.length ? SRCH.idx.filter(o => o.kind === 'Action') : SRCH.idx.map(o => { let sc = 0; for(const w of words){ const i = o.key.indexOf(w); if(i < 0) return null; sc += (srchNorm(o.name).startsWith(w) ? 5 : 0) + (srchNorm(o.name).includes(w) ? 3 : 1); } return [sc + (o.kind === 'Mod' ? 2 : o.kind === 'Action' ? 1 : 0), o]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  res.slice(0, 40).forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'search-hit'; b.innerHTML = '<span class="sh-ic"></span><span class="sh-t"><b></b><small></small></span><i class="sh-k"></i>';
    b.querySelector('.sh-ic').textContent = o.icon; b.querySelector('b').textContent = o.name; b.querySelector('small').textContent = o.desc; b.querySelector('.sh-k').textContent = (window.__i18n ? window.__i18n.tr(o.kind) : o.kind);
    b.addEventListener('click', () => { srchClose(); setTimeout(o.go, 60); }); box.appendChild(b); });
  if(!res.length){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = (window.__i18n ? window.__i18n.tr('Nothing found. Try another word.') : 'Nothing found. Try another word.'); box.appendChild(p); }
}
function srchOpen(){ SRCH.idx = null; $('searchOverlay').hidden = false; $('searchQ').value = ''; srchRender(); setTimeout(() => $('searchQ').focus(), 50); }
function srchClose(){ $('searchOverlay').hidden = true; }
$('btnSearch').addEventListener('click', srchOpen); $('btnSearchClose').addEventListener('click', srchClose);
$('searchQ').addEventListener('input', srchRender);
$('searchQ').addEventListener('keydown', e => { if(e.key === 'Enter'){ const h = $('searchRes').querySelector('.search-hit'); if(h) h.click(); } if(e.key === 'Escape') srchClose(); });
$('searchOverlay').addEventListener('click', e => { if(e.target === $('searchOverlay')) srchClose(); });
document.addEventListener('keydown', e => { if((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'){ e.preventDefault(); srchOpen(); } });


/* V1.8.2 Museum: Basic (a good-looking default, 4 settings) / Advanced (everything) */
{ const P = $('museumPanel'), bar = document.createElement('div'); bar.className = 'row mus-mode'; bar.innerHTML = '<button type="button" class="pill" data-m="basic">✨ Basic</button><button type="button" class="pill" data-m="adv">🛠 Advanced</button>';
  const mini = $('musMini'); mini.after(bar);
  const ADV = ['musOrder', 'musOrient', 'musFit', 'musBW', 'musInfo', 'musClkType', 'musLcdCol', 'musClkBack', 'musHide', 'musTags', 'musTagsHint', 'musBgFile'];
  const rowOf = id => { const e = $(id); if(!e) return null; return e.closest('label') || e; };
  const setM = m => { let v = m; try{ localStorage.setItem('fotitasMusMode', v); }catch(_){} bar.querySelectorAll('.pill').forEach(b => b.classList.toggle('active', b.dataset.m === v));
    ADV.forEach(id => { const r = rowOf(id); if(r) r.classList.toggle('mus-hidden', v === 'basic'); });
    P.querySelectorAll('#musHide, #musTags').forEach(e => { const lab = e.previousElementSibling; if(lab && lab.classList.contains('label')) lab.classList.toggle('mus-hidden', v === 'basic'); });
    if(v === 'basic' && $('musClock').checked) $('musClkRow').hidden = true; else $('musClkRow').hidden = !$('musClock').checked; };
  bar.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if(b) setM(b.dataset.m); });
  let m0 = 'basic'; try{ m0 = localStorage.getItem('fotitasMusMode') || 'basic'; }catch(_){}
  setM(m0); $('musLcdCol').addEventListener('change', () => { try{ musPreviewStart(); }catch(_){} }); }


/* V1.8.2 3D: fine-tune sliders; "View for glasses" shows the card horizontal (the print stays as it is); full screen */
['stAdjY', 'stAdjR', 'stAdjX'].forEach(id => $(id).addEventListener('input', () => { if(stereoL && stereoR) autoAlignAndComposeStereo(false); }));
$('btnStAdj0').addEventListener('click', () => { ['stAdjY', 'stAdjR', 'stAdjX'].forEach(id => $(id).value = 0); if(stereoL && stereoR) autoAlignAndComposeStereo(false); });
function stCardCanvas(){
  /* the card as you look at it: the printed (sideways) card turned back to horizontal, dithered like the print */
  if(!(src && src.stereoCard)) return null;
  const b = (typeof lastArgs !== 'undefined' && lastArgs && lastArgs[0]) ? lastArgs[0] : null, c = document.createElement('canvas');
  if(b && b.mono && b.w && b.h){ const t = document.createElement('canvas'); t.width = b.w; t.height = b.h; const id = t.getContext('2d').createImageData(b.w, b.h);
    for(let i = 0; i < b.w * b.h; i++){ const v = b.mono[i] ? 0 : 255; id.data[i*4] = id.data[i*4+1] = id.data[i*4+2] = v; id.data[i*4+3] = 255; } t.getContext('2d').putImageData(id, 0, 0);
    c.width = b.h; c.height = b.w; const x = c.getContext('2d'); x.translate(0, c.height); x.rotate(-Math.PI / 2); x.drawImage(t, 0, 0); return c; }
  c.width = src.h; c.height = src.w; const x = c.getContext('2d'); x.translate(0, c.height); x.rotate(-Math.PI / 2); x.drawImage(src.el, 0, 0); return c;
}
function stShow(full){
  const c = stCardCanvas(); if(!c){ log('Build a 3D card first (🎯 Auto-Align & Build, Sideways card).', 'err'); return; }
  let ov = $('stViewOv'); if(!ov){ ov = document.createElement('div'); ov.id = 'stViewOv'; ov.className = 'st-view-ov';
    ov.innerHTML = '<button type="button" class="help-x" aria-label="Close">✕</button><div class="st-view-in"></div><p class="bhint st-view-tip"></p>';
    document.body.appendChild(ov); ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('.help-x')){ ov.hidden = true; if(document.fullscreenElement) document.exitFullscreen().catch(() => {}); } }); }
  const box = ov.querySelector('.st-view-in'); box.innerHTML = ''; c.className = 'st-view-cv'; box.appendChild(c);
  ov.querySelector('.st-view-tip').textContent = (window.__i18n ? window.__i18n.tr('Left eye on the left. Hold the phone at arm’s length, or use a stereo viewer.') : 'Left eye on the left. Hold the phone at arm’s length, or use a stereo viewer.');
  ov.classList.toggle('full', !!full); ov.hidden = false;
  if(full && ov.requestFullscreen) ov.requestFullscreen().catch(() => {});
}
$('btnStView').addEventListener('click', () => stShow(false));
$('btnStFull').addEventListener('click', () => stShow(true));

/* ===================== V1.8.2 BUILD YOUR OWN MOD (.fotitas) =====================
   A .fotitas file is plain JSON: a list of image steps from a fixed menu, plus up to 8 sliders/switches/choices.
   It is data, never code: no script, no web address, no picture from outside, no access to the app or the printer.
   The engine below is the only thing that runs, so a mod can only change the picture (format: docs/MOD-FORMAT.md). */
const UMOD = (() => {
  const LIM = {bytes: 65536, steps: 40, controls: 8, str: 200, side: 1000, heavy: 12};   /* review: 1000 px and 12 full-picture warps keep an iPhone responsive */
  const HEAVY = new Set(['sharpen', 'emboss', 'edges', 'kaleido', 'wave', 'swirl', 'halftone', 'blur']);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const COL = ['black', 'white'];
  const N = (min, max, def) => ({t: 'n', min, max, def}), E = (vals, def) => ({t: 'e', vals, def}), S = (max, def) => ({t: 's', max, def});
  const FONTS = ['mono', 'typewriter', 'courier', 'cutive', 'zmarker', 'scrawl', 'bangers', 'glitch', 'graffiti', 'scribble', 'dynamo', 'serif', 'sans'];
  /* the whole menu: op → its settings (anything else is refused) */
  const OPS = {
    grayscale: {}, invert: {}, emboss: {},
    brightness: {amount: N(-100, 100, 0)}, contrast: {amount: N(-100, 100, 0)}, gamma: {amount: N(0.2, 5, 1)},
    levels: {black: N(0, 254, 0), white: N(1, 255, 255)}, threshold: {level: N(0, 255, 128)}, posterize: {levels: N(2, 16, 4)},
    blur: {radius: N(0, 20, 2)}, sharpen: {amount: N(0, 300, 100)}, noise: {amount: N(0, 100, 20), seed: N(1, 99999, 7)},
    pixelate: {size: N(1, 64, 8)}, edges: {amount: N(0, 100, 100)},
    mirror: {side: E(['left', 'right', 'top', 'bottom'], 'left')}, flip: {axis: E(['h', 'v'], 'h')}, rotate: {deg: E([90, 180, 270], 90)},
    crop: {aspect: E(['square', '4:3', '3:4', '16:9', '9:16'], 'square')},
    vignette: {amount: N(0, 100, 50)}, scanlines: {gap: N(2, 20, 4), thickness: N(1, 10, 1), darkness: N(0, 100, 60)},
    halftone: {size: N(3, 24, 6)}, kaleido: {segments: N(2, 16, 6)},
    wave: {amp: N(0, 60, 10), freq: N(0.1, 20, 3), axis: E(['x', 'y'], 'x')}, swirl: {amount: N(-720, 720, 180)},
    tile: {n: N(1, 8, 2)}, shift: {x: N(-100, 100, 0), y: N(-100, 100, 0)},
    border: {size: N(0, 100, 10), color: E(COL, 'black')},
    mix: {with: E(['original', 'flip-h', 'flip-v'], 'original'), amount: N(0, 100, 50), mode: E(['normal', 'multiply', 'screen', 'difference'], 'normal')},
    text: {text: S(60, 'FOTITAS'), size: N(8, 200, 40), x: N(0, 100, 50), y: N(0, 100, 90), color: E(COL, 'white'), font: E(FONTS, 'mono'), outline: N(0, 20, 4)}
  };
  const bad = m => { const e = new Error(m); e.umod = true; throw e; };
  const str = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').slice(0, max);
  function parse(text){
    if(typeof text !== 'string') bad('Not a text file.');
    if(text.length > LIM.bytes) bad('The file is too big (64 KB max).');
    let j; try{ j = JSON.parse(text); }catch(_){ bad('This is not a .fotitas mod (it is not valid JSON).'); }
    if(!j || typeof j !== 'object' || j.fotitas_mod !== 1) bad('This is not a .fotitas mod (missing "fotitas_mod": 1).');
    const m = {fotitas_mod: 1, id: str(j.id, 40).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, ''), name: str(j.name, 40).trim(), icon: Array.from(str(j.icon || '🧩', 16)).slice(0, 2).join('') || '🧩',
      author: str(j.author || 'someone', 32), desc: str(j.desc, LIM.str), version: str(j.version || '1', 10), controls: [], steps: []};
    if(!m.id) bad('The mod needs an "id" (letters, numbers, dashes).'); if(!m.name) bad('The mod needs a "name".');
    const ctl = Array.isArray(j.controls) ? j.controls : [];
    if(ctl.length > LIM.controls) bad('Too many controls (8 max).');
    const seen = new Set(), RES = /^(__proto__|constructor|prototype|toString|valueOf|hasOwnProperty)$/;
    ctl.forEach((c, i) => { const id = str(c && c.id, 20).replace(/[^a-zA-Z0-9_]/g, ''); if(!id) bad('Control ' + (i + 1) + ' needs an "id".'); if(RES.test(id) || seen.has(id)) bad('Control id "' + id + '" is reserved or used twice.'); seen.add(id);
      const type = ['slider', 'toggle', 'choice'].includes(c.type) ? c.type : 'slider', o = {id, type, label: str(c.label || id, 40)};
      if(type === 'slider'){ o.min = num(c.min, 0); o.max = num(c.max, 100); if(o.max <= o.min) o.max = o.min + 1; o.step = Math.max(0.01, num(c.step, 1)); o.value = clamp(num(c.value, o.min), o.min, o.max); }
      else if(type === 'toggle') o.value = c.value ? 1 : 0;
      else { o.options = (Array.isArray(c.options) ? c.options : []).slice(0, 12).map(v => typeof v === 'number' ? v : str(v, 30)); if(!o.options.length) bad('Choice "' + id + '" needs "options".'); o.value = o.options.includes(c.value) ? c.value : o.options[0]; }
      m.controls.push(o); });
    const steps = Array.isArray(j.steps) ? j.steps : bad('The mod needs a "steps" list.');
    if(!steps.length) bad('The mod has no steps.'); if(steps.length > LIM.steps) bad('Too many steps (40 max).');
    const ids = new Set(m.controls.map(c => c.id));
    steps.forEach((s, i) => { const op = s && s.op, spec = typeof op === 'string' && has(OPS, op) ? OPS[op] : null; if(!spec) bad('Step ' + (i + 1) + ': unknown "' + str(op, 20) + '". Allowed: ' + Object.keys(OPS).join(', ') + '.');
      const o = {op};
      Object.keys(s).forEach(k => { if(k === 'op') return;
        if(k === 'if'){ const r = ref(s.if); if(!r || !ids.has(r.c)) bad('Step ' + (i + 1) + ': "if" must name a control.'); o.if = r; return; }
        const p = has(spec, k) ? spec[k] : null; if(!p) bad('Step ' + (i + 1) + ' (' + op + '): unknown setting "' + str(k, 20) + '".');
        const r = ref(s[k]); if(r){ if(!ids.has(r.c)) bad('Step ' + (i + 1) + ': no control called "' + r.c + '".'); o[k] = r; return; }
        if(p.t === 'n'){ if(typeof s[k] !== 'number' || !isFinite(s[k])) bad('Step ' + (i + 1) + ' (' + op + '): "' + k + '" must be a number.'); o[k] = clamp(s[k], p.min, p.max); }
        else if(p.t === 'e'){ if(!p.vals.includes(s[k])) bad('Step ' + (i + 1) + ' (' + op + '): "' + k + '" must be one of ' + p.vals.join(', ') + '.'); o[k] = s[k]; }
        else o[k] = str(s[k], p.max); });
      m.steps.push(o); });
    if(m.steps.filter(s => HEAVY.has(s.op)).length > LIM.heavy) bad('Too many heavy steps (blur, sharpen, emboss, edges, halftone, kaleido, wave, swirl): ' + LIM.heavy + ' max.');
    return m;
  }
  function num(v, d){ return typeof v === 'number' && isFinite(v) ? v : d; }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function ref(v){ if(typeof v === 'string' && /^\$[a-zA-Z0-9_]{1,20}$/.test(v)) return {c: v.slice(1), times: 1, plus: 0};
    if(v && typeof v === 'object' && typeof v.control === 'string') return {c: v.control.slice(0, 20), times: num(v.times, 1), plus: num(v.plus, 0)}; return null; }
  function val(step, k, vals){ const spec = OPS[step.op][k]; let v = step[k];
    if(v === undefined) v = spec.def;
    else if(v && typeof v === 'object' && v.c){ const x = has(vals, v.c) ? vals[v.c] : spec.def; v = typeof x === 'number' ? x * v.times + v.plus : x; }
    if(spec.t === 'n') return clamp(+v || 0, spec.min, spec.max);
    if(spec.t === 'e'){ if(spec.vals.includes(v)) return v; const n = +v; return spec.vals.includes(n) ? n : spec.def; }
    return str(v, spec.max);
  }
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const ctx = c => c.getContext('2d', {willReadFrequently: true});
  const px = (c, fn) => { const x = ctx(c), id = x.getImageData(0, 0, c.width, c.height); fn(id.data, c.width, c.height); x.putImageData(id, 0, 0); return c; };
  const lum = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  const lut = (c, f) => { const t = new Uint8ClampedArray(256); for(let i = 0; i < 256; i++) t[i] = f(i); return px(c, d => { for(let i = 0; i < d.length; i += 4){ d[i] = t[d[i]]; d[i + 1] = t[d[i + 1]]; d[i + 2] = t[d[i + 2]]; } }); };
  const conv = (c, k, add) => { const w = c.width, h = c.height, s = ctx(c).getImageData(0, 0, w, h).data, o = cv(w, h);
    return px(o, d => { for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ let r = 0, g = 0, b = 0, n = 0;
      for(let j = -1; j <= 1; j++) for(let i = -1; i <= 1; i++){ const q = ((clamp(y + j, 0, h - 1)) * w + clamp(x + i, 0, w - 1)) * 4, kk = k[n++]; r += s[q] * kk; g += s[q + 1] * kk; b += s[q + 2] * kk; }
      const p = (y * w + x) * 4; d[p] = r + add; d[p + 1] = g + add; d[p + 2] = b + add; d[p + 3] = 255; } }); };
  const remap = (c, f) => { const w = c.width, h = c.height, s = ctx(c).getImageData(0, 0, w, h).data, o = cv(w, h);
    return px(o, d => { for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const [u, v] = f(x, y, w, h), sx = clamp(Math.round(u), 0, w - 1), sy = clamp(Math.round(v), 0, h - 1), q = (sy * w + sx) * 4, p = (y * w + x) * 4;
      d[p] = s[q]; d[p + 1] = s[q + 1]; d[p + 2] = s[q + 2]; d[p + 3] = 255; } }); };
  const draw = (w, h, fn) => { const o = cv(w, h), x = o.getContext('2d'); fn(x, o); return o; };
  const RUN = {
    grayscale: c => px(c, d => { for(let i = 0; i < d.length; i += 4){ const v = lum(d, i); d[i] = d[i + 1] = d[i + 2] = v; } }),
    invert: c => lut(c, v => 255 - v),
    brightness: (c, p) => lut(c, v => v + p.amount * 2.55),
    contrast: (c, p) => { const f = (259 * (p.amount * 2.55 + 255)) / (255 * (259 - p.amount * 2.55)); return lut(c, v => f * (v - 128) + 128); },
    gamma: (c, p) => lut(c, v => 255 * Math.pow(v / 255, 1 / p.amount)),
    levels: (c, p) => { const a = Math.min(p.black, p.white - 1), b = Math.max(p.white, a + 1); return lut(c, v => (v - a) * 255 / (b - a)); },
    threshold: (c, p) => px(c, d => { for(let i = 0; i < d.length; i += 4){ const v = lum(d, i) >= p.level ? 255 : 0; d[i] = d[i + 1] = d[i + 2] = v; } }),
    posterize: (c, p) => { const n = Math.round(p.levels) - 1; return lut(c, v => Math.round(v / 255 * n) * 255 / n); },
    blur: (c, p) => { const r = Math.round(p.radius); if(r < 1) return c;   /* review: ctx.filter is missing on iPhone, so a hand box blur (3 passes ≈ gaussian) */
      return px(c, (d, w, h) => { const t = new Uint8ClampedArray(d.length); for(let pass = 0; pass < 3; pass++){ for(let y = 0; y < h; y++) for(let ch = 0; ch < 3; ch++){ let a = 0; for(let x = -r; x <= r; x++) a += d[(y * w + clamp(x, 0, w - 1)) * 4 + ch];
        for(let x = 0; x < w; x++){ t[(y * w + x) * 4 + ch] = a / (2 * r + 1); a += d[(y * w + Math.min(w - 1, x + r + 1)) * 4 + ch] - d[(y * w + Math.max(0, x - r)) * 4 + ch]; } }
        for(let x = 0; x < w; x++) for(let ch = 0; ch < 3; ch++){ let a = 0; for(let y = -r; y <= r; y++) a += t[(clamp(y, 0, h - 1) * w + x) * 4 + ch];
        for(let y = 0; y < h; y++){ d[(y * w + x) * 4 + ch] = a / (2 * r + 1); a += t[(Math.min(h - 1, y + r + 1) * w + x) * 4 + ch] - t[(Math.max(0, y - r) * w + x) * 4 + ch]; } } } }); },
    sharpen: (c, p) => { const a = p.amount / 100; return conv(c, [0, -a, 0, -a, 1 + 4 * a, -a, 0, -a, 0], 0); },
    emboss: c => conv(c, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 0),
    edges: (c, p) => { const e = conv(RUN.grayscale(c), [-1, -1, -1, -1, 8, -1, -1, -1, -1], 0), a = p.amount / 100; return px(e, d => { for(let i = 0; i < d.length; i += 4){ const v = 255 - d[i] * a; d[i] = d[i + 1] = d[i + 2] = v; } }); },
    noise: (c, p) => { let s = Math.round(p.seed) || 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const a = p.amount * 2.55;
      return px(c, d => { for(let i = 0; i < d.length; i += 4){ const n = (r() - 0.5) * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; } }); },
    pixelate: (c, p) => { const s = Math.max(1, Math.round(p.size)), t = cv(Math.ceil(c.width / s), Math.ceil(c.height / s)); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
      return draw(c.width, c.height, x => { x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, t.width * s, t.height * s); }); },
    mirror: (c, p) => draw(c.width, c.height, x => { const w = c.width, h = c.height; x.drawImage(c, 0, 0);
      if(p.side === 'left'){ x.translate(w, 0); x.scale(-1, 1); x.drawImage(c, 0, 0, w / 2, h, 0, 0, w / 2, h); }
      else if(p.side === 'right'){ x.translate(w, 0); x.scale(-1, 1); x.drawImage(c, w / 2, 0, w / 2, h, w / 2, 0, w / 2, h); }
      else if(p.side === 'top'){ x.translate(0, h); x.scale(1, -1); x.drawImage(c, 0, 0, w, h / 2, 0, 0, w, h / 2); }
      else { x.translate(0, h); x.scale(1, -1); x.drawImage(c, 0, h / 2, w, h / 2, 0, h / 2, w, h / 2); } }),
    flip: (c, p) => draw(c.width, c.height, x => { if(p.axis === 'h'){ x.translate(c.width, 0); x.scale(-1, 1); } else { x.translate(0, c.height); x.scale(1, -1); } x.drawImage(c, 0, 0); }),
    rotate: (c, p) => { const q = p.deg !== 180; return draw(q ? c.height : c.width, q ? c.width : c.height, (x, o) => { x.translate(o.width / 2, o.height / 2); x.rotate(p.deg * Math.PI / 180); x.drawImage(c, -c.width / 2, -c.height / 2); }); },
    crop: (c, p) => { const a = {square: 1, '4:3': 4 / 3, '3:4': 3 / 4, '16:9': 16 / 9, '9:16': 9 / 16}[p.aspect]; let w = c.width, h = c.height; if(w / h > a) w = h * a; else h = w / a;
      return draw(w, h, x => x.drawImage(c, (c.width - w) / 2, (c.height - h) / 2, w, h, 0, 0, w, h)); },
    vignette: (c, p) => draw(c.width, c.height, x => { const w = c.width, h = c.height; x.drawImage(c, 0, 0); const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.hypot(w, h) / 2);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + p.amount / 100 + ')'); x.fillStyle = g; x.fillRect(0, 0, w, h); }),
    scanlines: (c, p) => draw(c.width, c.height, x => { x.drawImage(c, 0, 0); x.fillStyle = 'rgba(0,0,0,' + p.darkness / 100 + ')'; const g = Math.round(p.gap), t = Math.min(g, Math.round(p.thickness)); for(let y = 0; y < c.height; y += g) x.fillRect(0, y, c.width, t); }),
    halftone: (c, p) => { const s = Math.round(p.size), d = ctx(c).getImageData(0, 0, c.width, c.height).data;
      return draw(c.width, c.height, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
        for(let y = 0; y < c.height; y += s) for(let X = 0; X < c.width; X += s){ const cx = Math.min(c.width - 1, X + s / 2 | 0), cy = Math.min(c.height - 1, y + s / 2 | 0), v = lum(d, (cy * c.width + cx) * 4), r = (1 - v / 255) * s * 0.72;
          if(r > 0.3){ x.beginPath(); x.arc(X + s / 2, y + s / 2, r, 0, Math.PI * 2); x.fill(); } } }); },
    kaleido: (c, p) => { const n = Math.round(p.segments), seg = Math.PI * 2 / n; return remap(c, (x, y, w, h) => { const dx = x - w / 2, dy = y - h / 2, r = Math.hypot(dx, dy); let a = Math.atan2(dy, dx); a = ((a % seg) + seg) % seg; if(a > seg / 2) a = seg - a; return [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)]; }); },
    wave: (c, p) => remap(c, (x, y, w, h) => p.axis === 'x' ? [x + Math.sin(y / h * Math.PI * 2 * p.freq) * p.amp, y] : [x, y + Math.sin(x / w * Math.PI * 2 * p.freq) * p.amp]),
    swirl: (c, p) => remap(c, (x, y, w, h) => { const dx = x - w / 2, dy = y - h / 2, R = Math.min(w, h) / 2, r = Math.hypot(dx, dy); if(r >= R) return [x, y]; const a = Math.atan2(dy, dx) + (1 - r / R) * p.amount * Math.PI / 180; return [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)]; }),
    tile: (c, p) => { const n = Math.round(p.n); return draw(c.width, c.height, x => { const w = c.width / n, h = c.height / n; for(let j = 0; j < n; j++) for(let i = 0; i < n; i++) x.drawImage(c, i * w, j * h, w, h); }); },
    shift: (c, p) => draw(c.width, c.height, x => { const dx = Math.round(c.width * p.x / 100), dy = Math.round(c.height * p.y / 100); for(let j = -1; j <= 1; j++) for(let i = -1; i <= 1; i++) x.drawImage(c, dx + i * c.width, dy + j * c.height); }),
    border: (c, p) => { const b = Math.round(Math.min(c.width, c.height) * p.size / 400); return draw(c.width, c.height, x => { x.fillStyle = p.color === 'white' ? '#fff' : '#000'; x.fillRect(0, 0, c.width, c.height); x.drawImage(c, b, b, c.width - 2 * b, c.height - 2 * b); }); },
    mix: (c, p, orig) => draw(c.width, c.height, x => { x.drawImage(c, 0, 0); x.globalAlpha = p.amount / 100; x.globalCompositeOperation = p.mode === 'normal' ? 'source-over' : p.mode;
      if(p.with === 'flip-h'){ x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); } else if(p.with === 'flip-v'){ x.translate(0, c.height); x.scale(1, -1); x.drawImage(c, 0, 0); } else { const s = Math.max(c.width / orig.width, c.height / orig.height), sw = c.width / s, sh = c.height / s; x.drawImage(orig, (orig.width - sw) / 2, (orig.height - sh) / 2, sw, sh, 0, 0, c.width, c.height); } }),   /* review: cover-fit after rotate / crop */
    text: (c, p) => draw(c.width, c.height, x => { x.drawImage(c, 0, 0); const s = Math.round(p.size * c.width / 384), fs = (typeof LBL_FONTS !== 'undefined' && LBL_FONTS[p.font]) || (p.font === 'serif' ? 'bold {s}px Georgia,serif' : 'bold {s}px Arial,sans-serif');
      x.font = fs.replace('{s}', s); x.textAlign = 'center'; x.textBaseline = 'middle'; const X = c.width * p.x / 100, Y = c.height * p.y / 100;
      if(p.outline > 0){ x.lineWidth = p.outline * c.width / 384; x.lineJoin = 'round'; x.strokeStyle = p.color === 'white' ? '#000' : '#fff'; x.strokeText(p.text, X, Y); }
      x.fillStyle = p.color === 'white' ? '#fff' : '#000'; x.fillText(p.text, X, Y); })
  };
  function run(m, img, vals){
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height, k = Math.min(1, LIM.side / Math.max(w0, h0));
    let c = cv(w0 * k, h0 * k); { const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); }
    const orig = c, V = Object.create(null); m.controls.forEach(ct => V[ct.id] = has(vals || {}, ct.id) ? vals[ct.id] : ct.value); vals = V;
    for(const s of m.steps){ if(s.if && !vals[s.if.c]) continue; if(!has(RUN, s.op)) continue; const p = {}; Object.keys(OPS[s.op]).forEach(kk => p[kk] = val(s, kk, vals)); const r = RUN[s.op](c, p, orig); if(r && r.getContext) c = r; }
    return c;
  }
  return {parse, run, OPS, LIM};
})();

const UMOD_SAMPLE = "{\n  \"fotitas_mod\": 1,\n  \"id\": \"zine-xerox\",\n  \"name\": \"Zine Xerox\",\n  \"icon\": \"📠\",\n  \"author\": \"FOTITAS\",\n  \"version\": \"1\",\n  \"desc\": \"A photocopy-of-a-photocopy look: crushed contrast, toner grain, a wobble and a stamped title.\",\n  \"controls\": [\n    {\"id\": \"crush\", \"label\": \"Toner (contrast)\", \"type\": \"slider\", \"min\": 0, \"max\": 90, \"value\": 55},\n    {\"id\": \"grain\", \"label\": \"Grain\", \"type\": \"slider\", \"min\": 0, \"max\": 80, \"value\": 30},\n    {\"id\": \"wobble\", \"label\": \"Copier wobble\", \"type\": \"slider\", \"min\": 0, \"max\": 12, \"value\": 3},\n    {\"id\": \"lines\", \"label\": \"Scan lines\", \"type\": \"toggle\", \"value\": 1},\n    {\"id\": \"title\", \"label\": \"Title\", \"type\": \"choice\", \"options\": [\"ZINE\", \"NO. 1\", \"COPY\", \"FOTITAS\"], \"value\": \"ZINE\"}\n  ],\n  \"steps\": [\n    {\"op\": \"grayscale\"},\n    {\"op\": \"contrast\", \"amount\": \"$crush\"},\n    {\"op\": \"noise\", \"amount\": \"$grain\", \"seed\": 42},\n    {\"op\": \"wave\", \"amp\": \"$wobble\", \"freq\": 2, \"axis\": \"x\"},\n    {\"op\": \"scanlines\", \"gap\": 5, \"thickness\": 1, \"darkness\": 35, \"if\": \"$lines\"},\n    {\"op\": \"border\", \"size\": 6, \"color\": \"white\"},\n    {\"op\": \"text\", \"text\": \"$title\", \"size\": 54, \"x\": 50, \"y\": 88, \"color\": \"black\", \"font\": \"typewriter\", \"outline\": 6}\n  ]\n}\n";
/* V1.8.2 My mods: install .fotitas files, run them on the picture, share them in Community → 🧩 Mods */
const UM = {list: [], cur: null, vals: {}, t: 0};
function umLoad(){ UM.list = []; let raw = []; try{ raw = JSON.parse(localStorage.getItem('fotitasUserMods') || '[]'); }catch(_){}
  raw.forEach(t => { try{ UM.list.push({text: t, mod: UMOD.parse(t)}); }catch(_){} }); }
function umSave(){ try{ localStorage.setItem('fotitasUserMods', JSON.stringify(UM.list.map(x => x.text))); }catch(e){ log('Could not save your mods: ' + errStr(e), 'err'); } }
function umInstall(text, quiet, fromCommunity){
  let m; try{ m = UMOD.parse(text); }catch(e){ log('Mod not installed: ' + (e.umod ? e.message : errStr(e)), 'err'); return null; }
  /* review: a community mod never silently replaces a different mod of yours with the same id: it gets its own id */
  const same = UM.list.find(x => x.mod.id === m.id);
  if(fromCommunity && same && same.text !== text && same.mod.author !== m.author){ try{ const j = JSON.parse(text); j.id = (m.id + '-' + m.author.toLowerCase().replace(/[^a-z0-9]/g, '')).slice(0, 40); text = JSON.stringify(j); }catch(_){} }
  try{ m = UMOD.parse(text); }catch(e){ log('Mod not installed: ' + (e.umod ? e.message : errStr(e)), 'err'); return null; }
  const i = UM.list.findIndex(x => x.mod.id === m.id); if(i >= 0) UM.list[i] = {text, mod: m}; else { if(UM.list.length >= 30){ log('30 mods max: remove one first.', 'err'); return null; } UM.list.push({text, mod: m}); }
  umSave(); umRender(); if(!quiet) log('🧩 ' + m.name + ' installed (by ' + m.author + ').', 'ok'); return m;
}
function umPick(id){ const x = UM.list.find(y => y.mod.id === id); UM.cur = x ? x.mod : null; UM.vals = {}; umRender(); }
function umRun(quiet){
  const m = UM.cur; if(!m) return; const base = genPhoto(); if(!base){ log('Open a photo first, then run the mod.', 'err'); return; }
  let c; try{ c = UMOD.run(m, base, UM.vals); }catch(e){ log(m.name + ': ' + errStr(e), 'err'); return; }
  try{ if(stream) stopCam(); }catch(_){} sidewaysBanner = false; rot = 0; src = {el: c, w: c.width, h: c.height, mod: 'umod:' + m.id}; draw(); try{ updTabDots(); }catch(_){}
  if(!quiet){ scrollToStage(); log('🧩 ' + m.name + ' applied.', 'ok'); }
}
function umRender(){
  const L = $('umList'), C = $('umCtl'), S = $('msMyMods'); if(!L) return;
  [L, S].forEach(box => { if(!box) return; box.innerHTML = ''; if(!UM.list.length){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'No mods yet: import a .fotitas file, or get one in Community → 🧩 Mods.'; box.appendChild(p); }
    UM.list.forEach(x => { const b = pillBtn(x.mod.icon + ' ' + x.mod.name); b.title = x.mod.desc + ' · by ' + x.mod.author; if(UM.cur && UM.cur.id === x.mod.id) b.classList.add('active');
      b.addEventListener('click', () => { umPick(x.mod.id); if(box === S) chalOpenCard('tabUserModCard'); umRun(false); }); box.appendChild(b); }); });
  C.innerHTML = ''; $('umBtns').hidden = !UM.cur; if(!UM.cur) return;
  const head = document.createElement('p'); head.className = 'bhint'; head.textContent = UM.cur.desc + ' · by ' + UM.cur.author; C.appendChild(head);
  UM.cur.controls.forEach(ct => { const v = UM.vals[ct.id] !== undefined ? UM.vals[ct.id] : ct.value, lab = document.createElement('label'); let inp;
    if(ct.type === 'toggle'){ lab.className = 'chk'; inp = document.createElement('input'); inp.type = 'checkbox'; inp.checked = !!v; lab.appendChild(inp); lab.append(' ' + ct.label); inp.addEventListener('change', () => { UM.vals[ct.id] = inp.checked ? 1 : 0; umLive(); }); }
    else if(ct.type === 'choice'){ lab.className = 'sl'; lab.textContent = ct.label; inp = document.createElement('select'); ct.options.forEach(o => { const op = document.createElement('option'); op.value = String(o); op.textContent = String(o); inp.appendChild(op); }); inp.value = String(v); lab.appendChild(inp);
      inp.addEventListener('change', () => { const o = ct.options.find(z => String(z) === inp.value); UM.vals[ct.id] = o; umLive(); }); }
    else { lab.className = 'sl'; lab.textContent = ct.label + ' '; const bv = document.createElement('b'); bv.textContent = v; lab.appendChild(bv); inp = document.createElement('input'); inp.type = 'range'; inp.min = ct.min; inp.max = ct.max; inp.step = ct.step; inp.value = v; lab.appendChild(inp);
      inp.addEventListener('input', () => { UM.vals[ct.id] = +inp.value; bv.textContent = inp.value; umLive(); }); }
    C.appendChild(lab); });
}
function umLive(){ if(!(src && UM.cur && src.mod === 'umod:' + UM.cur.id)) return; clearTimeout(UM.t); UM.t = setTimeout(() => umRun(true), 120); }
function umImportClick(){ $('fUserMod').click(); }
$('fUserMod').addEventListener('change', async e => { const fs = [...e.target.files]; e.target.value = ''; for(const f of fs){ if(f.size > UMOD.LIM.bytes){ log(f.name + ': too big for a mod (64 KB max).', 'err'); continue; } const m = umInstall(await f.text()); if(m){ umPick(m.id); umRun(false); } } });
['btnUmImport', 'btnMsImport'].forEach(id => $(id).addEventListener('click', umImportClick));
$('btnUmApply').addEventListener('click', () => umRun(false));
$('btnUmOff').addEventListener('click', () => modOff('tabUserModCard'));
armed($('btnUmDel'), 'Remove?', () => { if(!UM.cur) return; UM.list = UM.list.filter(x => x.mod.id !== UM.cur.id); UM.cur = null; umSave(); umRender(); });
$('btnUmExport').addEventListener('click', () => { const x = UM.list.find(y => UM.cur && y.mod.id === UM.cur.id); if(!x) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([x.text], {type: 'application/json'})); a.download = x.mod.id + '.fotitas'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
$('btnUmShare').addEventListener('click', () => umShare());
$('btnMsCommunity').addEventListener('click', () => { commOpen(); $('commTabs').querySelector('[data-g="cmods"]').click(); });
MOD_ON.tabUserModCard = () => !!(src && /^umod:/.test(src.mod || ''));
async function umShare(){
  const x = UM.list.find(y => UM.cur && y.mod.id === UM.cur.id); if(!x) return;
  if(!CLOUD.user){ log('Sign in (👤 → FOTITAS account) to share a mod with the community.', 'err'); return; }
  if(badWords(x.mod.name + ' ' + x.mod.desc)){ log('Please remove the rude words from the mod name or description.', 'err'); return; }
  try{ const sb = await cloud(); sbOk(await sb.from('community_mods').upsert({user_id: CLOUD.user.id, author: (CLOUD.display || x.mod.author).slice(0, 32), mod_id: x.mod.id, name: x.mod.name, icon: x.mod.icon, descr: x.mod.desc, body: x.text}, {onConflict: 'user_id,mod_id'}));   /* review: sharing again updates it */
    log('🌍 ' + x.mod.name + ' shared: it is in Community → 🧩 Mods.', 'ok'); }
  catch(e){ log(noServer(e) ? SERVER_SOON : errStr(e), 'err'); }
}
async function cmodsRender(list){
  const bar = document.createElement('div'); bar.className = 'row cmods-bar'; bar.innerHTML = '<select id="cmSort" aria-label="Sort"><option value="downloads">Most downloaded</option><option value="votes">Most voted</option><option value="new">Newest</option></select><button type="button" class="pill" id="cmImport">📥 Import a file</button>';
  list.appendChild(bar); bar.querySelector('#cmSort').value = UM.sort || 'downloads'; bar.querySelector('#cmSort').addEventListener('change', e => { UM.sort = e.target.value; commRender(); }); bar.querySelector('#cmImport').addEventListener('click', umImportClick);
  const note = document.createElement('p'); note.className = 'bhint'; note.textContent = 'Mods made by people using FOTITAS. A mod can only change the picture: it cannot read your photos, go online or touch the printer.'; list.appendChild(note);
  const box = document.createElement('div'); list.appendChild(box); const tok = COMM.tok;
  try{ const sb = await cloud(), col = {downloads: 'downloads', votes: 'votes', new: 'created_at'}[UM.sort || 'downloads'];
    const rows = sbOk(await sb.from('community_mods').select('id,user_id,author,mod_id,name,icon,descr,downloads,votes,created_at').order(col, {ascending: false}).limit(60)) || [];
    if(tok !== COMM.tok) return;
    const mine = new Set(); if(CLOUD.user && rows.length) (sbOk(await sb.from('community_mod_votes').select('mod_id').eq('user_id', CLOUD.user.id).in('mod_id', rows.map(r => r.id))) || []).forEach(r => mine.add(r.mod_id));
    if(!rows.length){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'No community mods yet: make one (see the guide) and share it from 🧩 DIY mods.'; box.appendChild(p); }
    rows.forEach(r => { const c = document.createElement('div'); c.className = 'card comm-card cmod-card'; c.innerHTML = '<p class="label"></p><p class="s-b"></p><span class="comm-by"></span><div class="row comm-actions"></div>';
      c.querySelector('.label').textContent = (r.icon || '🧩') + ' ' + r.name; c.querySelector('.s-b').textContent = r.descr || ''; c.querySelector('.comm-by').textContent = 'by ' + r.author + ' · ⬇ ' + r.downloads + ' · ▲ ' + r.votes;
      const act = c.querySelector('.comm-actions'), have = UM.list.some(x => x.mod.id === r.mod_id);
      const dl = pillBtn(have ? '✓ Installed · try' : '⬇ Get'); dl.classList.add('cap-start'); dl.addEventListener('click', async () => {
        try{ const one = sbOk(await sb.from('community_mods').select('body').eq('id', r.id).single()); const m = umInstall(one.body, false, true); if(!m) return; try{ await sb.rpc('community_mod_download', {m: r.id}); }catch(_){}
          umPick(m.id); commClose(); chalOpenCard('tabUserModCard'); umRun(false); }catch(e){ log(errStr(e), 'err'); } });
      const vt = pillBtn(mine.has(r.id) ? '▲ Voted' : '▲ Vote'); vt.addEventListener('click', async () => { if(!CLOUD.user){ log('Sign in to vote.', 'err'); return; }
        try{ if(mine.has(r.id)){ sbOk(await sb.from('community_mod_votes').delete().eq('mod_id', r.id).eq('user_id', CLOUD.user.id)); mine.delete(r.id); vt.textContent = '▲ Vote'; }
          else { sbOk(await sb.from('community_mod_votes').insert({mod_id: r.id, user_id: CLOUD.user.id})); mine.add(r.id); vt.textContent = '▲ Voted'; } }catch(e){ log(errStr(e), 'err'); } });
      act.appendChild(dl); act.appendChild(vt); box.appendChild(c); });
  }catch(e){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = noServer(e) ? SERVER_SOON : 'Could not load the community mods: ' + errStr(e); box.appendChild(p); }
}
umLoad();
if(!UM.list.length) umInstall(UMOD_SAMPLE, true);   /* one example so the card is never empty */
umRender();

/* ===================== V1.8.2 PHOTOBOOTH (slit-scan time machine) + 15 s VIDEO + ONBOARDING ===================== */
const PB = {on: false, stream: null, raf: 0, buf: [], N: 48, mode: 'down', w: 240, h: 320, out: null, vid: null, rec: null};
function pbBuild(){
  if($('pbOv')) return;
  const ov = document.createElement('div'); ov.id = 'pbOv'; ov.className = 'pb-ov'; ov.hidden = true;
  ov.innerHTML = '<div class="pb-top"><b>🌀 Photobooth</b><button type="button" class="help-x" id="pbX" aria-label="Close">✕</button></div>' +
    '<canvas id="pbCv" width="240" height="320"></canvas><p class="pb-rec" id="pbRec" hidden>● REC <span id="pbRecT">15</span></p>' +
    '<div class="pb-modes" id="pbModes"><button type="button" data-m="down" class="active">⬇ Time falls</button><button type="button" data-m="up">⬆ Time rises</button><button type="button" data-m="side">➡ Time slides</button><button type="button" data-m="mirror">🪞 Time mirror</button><button type="button" data-m="melt">🫠 Melt</button></div>' +
    '<label class="sl pb-sl">Time stretch <b id="pbNV">48</b><input id="pbN" type="range" min="8" max="90" value="48"></label>' +
    '<div class="pb-btns"><button type="button" id="pbFlip" class="pill">🔄</button><button type="button" id="pbSnap" class="shutter-cta">● SNAP</button><button type="button" id="pbVid" class="pill">⏺ 15 s</button></div>';
  document.body.appendChild(ov); PB.out = $('pbCv'); PB.vid = document.createElement('video'); PB.vid.playsInline = true; PB.vid.muted = true; PB.vid.setAttribute('playsinline', '');
  $('pbX').addEventListener('click', () => pbClose());
  $('pbModes').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if(!b) return; PB.mode = b.dataset.m; $('pbModes').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b)); });
  $('pbN').addEventListener('input', () => { PB.N = +$('pbN').value; $('pbNV').textContent = PB.N; });
  $('pbFlip').addEventListener('click', () => { PB.facing = PB.facing === 'environment' ? 'user' : 'environment'; pbCam(); });
  $('pbSnap').addEventListener('click', pbSnap);
  $('pbVid').addEventListener('click', () => PB.rec ? vrStop() : vrStart(PB.out, 'photobooth'));
}
async function pbCam(){
  if(PB.stream) PB.stream.getTracks().forEach(t => t.stop());
  try{ PB.stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: PB.facing || 'user'}, width: {ideal: 640}, height: {ideal: 480}}, audio: false}); PB.vid.srcObject = PB.stream; await PB.vid.play(); return true; }
  catch(e){ log('Photobooth: no camera (' + errStr(e) + '). It needs HTTPS and camera permission.', 'err'); return false; }
}
async function pbOpen(simple){
  pbBuild(); $('pbOv').classList.toggle('pb-simple', !!simple); if(simple){ PB.mode = 'down'; PB.N = 48; } try{ if(stream) stopCam(); }catch(_){}
  $('pbOv').hidden = false; document.body.classList.add('pb-open'); PB.on = true; PB.buf = [];
  if(!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || !(await pbCam())){ pbDemo(); return; }
  cancelAnimationFrame(PB.raf); PB.raf = requestAnimationFrame(pbTick);
}
function pbClose(){ PB.on = false; cancelAnimationFrame(PB.raf); if(PB.rec) vrStop(); if(PB.stream){ PB.stream.getTracks().forEach(t => t.stop()); PB.stream = null; } if($('pbOv')) $('pbOv').hidden = true; document.body.classList.remove('pb-open'); }
function pbFrame(srcEl, sw, sh){
  /* newest frame into the ring buffer, cover-cropped to 3:4, mirrored for the selfie camera */
  const f = PB.buf.length >= 96 ? PB.buf.shift() : document.createElement('canvas'); f.width = PB.w; f.height = PB.h; const x = f.getContext('2d');
  const k = Math.max(PB.w / sw, PB.h / sh), dw = sw * k, dh = sh * k; x.save(); if((PB.facing || 'user') === 'user'){ x.translate(PB.w, 0); x.scale(-1, 1); } x.drawImage(srcEl, (PB.w - dw) / 2, (PB.h - dh) / 2, dw, dh); x.restore(); PB.buf.push(f);
}
function pbCompose(){
  const o = PB.out.getContext('2d'), B = PB.buf, L = B.length; if(!L) return; const N = Math.min(PB.N, L), w = PB.w, h = PB.h, at = d => B[L - 1 - Math.min(L - 1, Math.max(0, Math.round(d)))];
  if(PB.mode === 'side'){ const st = Math.max(1, Math.ceil(w / N)); for(let x = 0; x < w; x += st) o.drawImage(at((x / w) * (N - 1)), x, 0, st, h, x, 0, st, h); return; }
  const st = Math.max(1, Math.ceil(h / N));
  for(let y = 0; y < h; y += st){ const t = y / h;
    const d = PB.mode === 'down' ? t * (N - 1) : PB.mode === 'up' ? (1 - t) * (N - 1) : PB.mode === 'mirror' ? Math.abs(t - 0.5) * 2 * (N - 1) : (Math.sin(t * Math.PI * 3 + performance.now() / 400) * 0.5 + 0.5) * (N - 1);
    o.drawImage(at(d), 0, y, w, st, 0, y, w, st); }
}
function pbTick(){
  if(!PB.on) return; PB.raf = requestAnimationFrame(pbTick);
  if(!PB.vid.videoWidth) return; pbFrame(PB.vid, PB.vid.videoWidth, PB.vid.videoHeight); pbCompose();
}
function pbDemo(){
  /* no camera (desktop file:// or refused): a moving demo scene so the effect still shows */
  const s = document.createElement('canvas'); s.width = PB.w; s.height = PB.h; const x = s.getContext('2d');
  const tick = () => { if(!PB.on) return; PB.raf = requestAnimationFrame(tick); const t = performance.now() / 1000;
    x.fillStyle = '#f4efe6'; x.fillRect(0, 0, PB.w, PB.h); x.fillStyle = '#111'; x.beginPath(); x.arc(PB.w / 2 + Math.sin(t * 2) * 70, PB.h / 2 + Math.cos(t * 1.3) * 40, 46, 0, 7); x.fill();
    x.fillStyle = '#f4efe6'; x.beginPath(); x.arc(PB.w / 2 + Math.sin(t * 2) * 70 - 16, PB.h / 2 + Math.cos(t * 1.3) * 40 - 10, 7, 0, 7); x.arc(PB.w / 2 + Math.sin(t * 2) * 70 + 16, PB.h / 2 + Math.cos(t * 1.3) * 40 - 10, 7, 0, 7); x.fill();
    pbFrame(s, PB.w, PB.h); pbCompose(); };
  PB.raf = requestAnimationFrame(tick); log('Photobooth demo (no camera here).', 'ok');
}
function pbSnap(){
  const c = document.createElement('canvas'); c.width = PB.w * 2; c.height = PB.h * 2; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(PB.out, 0, 0, c.width, c.height);
  pbClose(); sidewaysBanner = false; rot = 0; src = {el: c, w: c.width, h: c.height}; lastPlainSrc = src; draw(); scrollToStage();
  log('🌀 Photobooth picture ready: tap Print, or add mods.', 'ok');
}
/* ---- 15-second video from the live view (with the live mods) or the photobooth ---- */
const VR = {max: 15};
function vrStart(cvSrc, name){
  if(!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream){ log('Video recording is not supported in this browser.', 'err'); return; }
  const out = document.createElement('canvas'), live = !cvSrc; let srcEl = cvSrc;
  const pick = () => { if(!live) return srcEl; const fx = $('liveFxCv'); return fx && !fx.hidden ? fx : vid; };
  const s0 = pick(), w0 = s0.videoWidth || s0.width, h0 = s0.videoHeight || s0.height; if(!w0){ log('Start the LIVE camera first.', 'err'); return; }
  const k = Math.min(1, 720 / Math.max(w0, h0)); out.width = Math.round(w0 * k) & ~1; out.height = Math.round(h0 * k) & ~1; const x = out.getContext('2d');
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']; const type = types.find(t => { try{ return MediaRecorder.isTypeSupported(t); }catch(_){ return false; } }) || '';
  const st = out.captureStream(24), rec = new MediaRecorder(st, type ? {mimeType: type, videoBitsPerSecond: 2.5e6} : undefined), chunks = [];
  rec.ondataavailable = e => { if(e.data && e.data.size) chunks.push(e.data); };
  rec.onstop = () => { const blob = new Blob(chunks, {type: rec.mimeType || 'video/webm'}), ext = /mp4/.test(blob.type) ? 'mp4' : 'webm', file = 'fotitas-' + (name || 'live') + '-' + Date.now() + '.' + ext; vrDone(blob, file); };
  const t0 = performance.now(); VR.rec = rec; PB.rec = name === 'photobooth' ? rec : null;
  const loop = () => { if(VR.rec !== rec) return; const s = pick(); try{ x.save(); if(live && s === vid && /scaleX\(-1\)/.test(vid.style.transform || '')){ x.translate(out.width, 0); x.scale(-1, 1); } x.drawImage(s, 0, 0, out.width, out.height); x.restore(); }catch(_){}
    const left = VR.max - (performance.now() - t0) / 1000; vrBadge(Math.max(0, Math.ceil(left))); if(left <= 0){ vrStop(); return; } VR.raf = requestAnimationFrame(loop); };
  rec.start(500); loop(); log('⏺ Recording (15 s max)…', 'ok');
}
function vrStop(){ const r = VR.rec; if(!r) return; VR.rec = null; PB.rec = null; cancelAnimationFrame(VR.raf); try{ r.stop(); }catch(_){} vrBadge(null); }
function vrBadge(n){ ['pbRec', 'vrRec'].forEach(id => { const e = $(id); if(e){ e.hidden = n === null; const t = e.querySelector('span'); if(t && n !== null) t.textContent = n; } });
  const b = $('btnVidRec'); if(b) b.textContent = n === null ? '⏺ 15 s video' : '⏹ Stop (' + n + ')'; const p = $('pbVid'); if(p) p.textContent = n === null ? '⏺ 15 s' : '⏹ ' + n; }
async function vrDone(blob, file){
  log('🎬 Video ready: ' + Math.round(blob.size / 1024) + ' KB', 'ok');
  if(typeof vidKeep === 'function'){ try{ await vidKeep(blob, file); return; }catch(e){ log('Video: could not keep it on this device (' + errStr(e) + '), sharing it instead.', 'warn'); } }   /* V1.8.4: kept in My videos + Roll */
  try{ const f = new File([blob], file, {type: blob.type}); if(navigator.canShare && navigator.canShare({files: [f]})){ await navigator.share({files: [f], title: 'FOTITAS'}); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}
$('btnVidRec').addEventListener('click', () => VR.rec ? vrStop() : vrStart(null, 'live'));
$('btnPbCard').addEventListener('click', pbOpen);
$('btnVidCard').addEventListener('click', async () => { if(VR.rec){ vrStop(); return; } if(!stream){ await startCam(); } setTimeout(() => vrStart(null, 'live'), 400); });
MOD_ON.tabVideoCard = () => !!VR.rec || !!(window.VID && VID.on);
/* ---- first opening: something cool right away ---- */
function obDemo(cv, kind){
  const x = cv.getContext('2d'), w = cv.width, h = cv.height; let raf = 0; const B = [];
  const scene = (t, c) => { const g = c.getContext('2d'); g.fillStyle = '#efe7da'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8566c'; g.beginPath(); g.arc(w / 2 + Math.sin(t * 1.7) * w * 0.25, h * 0.45 + Math.cos(t) * h * 0.12, w * 0.2, 0, 7); g.fill();
    g.fillStyle = '#2d6cdf'; g.fillRect(w * 0.1 + Math.sin(t) * 20, h * 0.75, w * 0.8, h * 0.08); };
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
  const tick = () => { if(!document.body.contains(cv)) return; raf = requestAnimationFrame(tick); const t = performance.now() / 1000; scene(t, tmp);
    if(kind === 'dither'){ const d = tmp.getContext('2d').getImageData(0, 0, w, h), id = x.createImageData(w, h), split = (Math.sin(t * 0.9) * 0.5 + 0.5) * w;
      const M = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      for(let y = 0; y < h; y++) for(let X = 0; X < w; X++){ const i = (y * w + X) * 4; if(X < split){ const v = 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2], b = v / 255 * 16 > M[(y & 3) * 4 + (X & 3)] + 0.5 ? 255 : 20; id.data[i] = id.data[i + 1] = id.data[i + 2] = b; } else { id.data[i] = d.data[i]; id.data[i + 1] = d.data[i + 1]; id.data[i + 2] = d.data[i + 2]; } id.data[i + 3] = 255; }
      x.putImageData(id, 0, 0); x.fillStyle = '#000'; x.fillRect(split - 1, 0, 2, h); }
    else if(kind === 'slit'){ const f = B.length > 40 ? B.shift() : document.createElement('canvas'); f.width = w; f.height = h; f.getContext('2d').drawImage(tmp, 0, 0); B.push(f);
      for(let y = 0; y < h; y += 3){ const fr = B[Math.max(0, B.length - 1 - Math.round(y / h * (B.length - 1)))]; x.drawImage(fr, 0, y, w, 3, 0, y, w, 3); } }
    else { x.fillStyle = '#ddd'; x.fillRect(0, 0, w, h); const p = (t * 30) % (h + 60); x.fillStyle = '#fff'; x.fillRect(w * 0.2, h - p, w * 0.6, p); x.fillStyle = '#111'; x.fillRect(w * 0.12, h - 18, w * 0.76, 18);
      x.save(); x.beginPath(); x.rect(w * 0.2, h - p, w * 0.6, p); x.clip(); x.globalAlpha = 0.9; x.drawImage(tmp, w * 0.24, h - p + 8, w * 0.52, w * 0.52 * h / w); x.restore(); } };
  raf = requestAnimationFrame(tick);
}
function obShow(force){
  let seen = false; try{ seen = !!localStorage.getItem('fotitasOnboarded'); }catch(_){}
  if(seen && !force) return;
  const ov = document.createElement('div'); ov.id = 'obOv'; ov.className = 'ob-ov';
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t);
  ov.innerHTML = '<div class="ob-box"><div class="acct-langs ob-langs" id="obLangs" data-noi18n></div><h2 class="ob-h">FOTITAS</h2><p class="ob-sub"></p>' +
    '<button type="button" class="zinester-print ob-snap" id="obBooth"><span class="star-edge">✦</span><span>SNAP</span><span class="star-edge">★</span></button><div class="ob-cards">' +
    ['dither', 'slit', 'print'].map(k => '<figure class="ob-card"><canvas width="150" height="190" data-k="' + k + '"></canvas><figcaption></figcaption></figure>').join('') +
    '</div><div class="row ob-row"><button type="button" class="pill" id="obPhoto"></button><button type="button" class="pill" id="obSkip"></button></div></div>';
  document.body.appendChild(ov);
  ov.querySelector('.ob-sub').textContent = T('Small photos, big impressions.');
  const caps = ['Any photo becomes printer dots', 'Bend time with the photobooth', 'Out comes a real little print']; ov.querySelectorAll('figcaption').forEach((f, i) => f.textContent = T(caps[i]));
  $('obPhoto').textContent = T('🖼 Open a photo'); $('obSkip').textContent = T('Skip');
  { const box = $('obLangs'), names = {en: 'English', fr: 'Français', es: 'Español'}, draw = () => { box.innerHTML = ''; const cur = window.__i18n ? window.__i18n.lang : 'en';
      acctGuessLangs().forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (k === cur ? ' active' : ''); b.textContent = names[k];
        b.addEventListener('click', () => { if(window.__i18n) window.__i18n.setLang(k); draw(); ov.querySelector('.ob-sub').textContent = T('Small photos, big impressions.'); }); box.appendChild(b); }); }; draw(); }
  ov.querySelectorAll('canvas').forEach(c => obDemo(c, c.dataset.k));
  const done = () => { try{ localStorage.setItem('fotitasOnboarded', '1'); }catch(_){} ov.classList.add('ob-out'); setTimeout(() => ov.remove(), 350); const a = $('acctOverlay'); if(a && !force) a.hidden = true; };
  $('obBooth').addEventListener('click', () => { done(); try{ localStorage.setItem('fotitasTourAfterSnap', '1'); }catch(_){} pbOpen(true); });   /* V1.8.4: the guided tour starts when the first SNAP closes */   /* V1.8.3: one big SNAP, no options */
  $('obPhoto').addEventListener('click', () => { done(); $('btnLib').click(); });
  $('obSkip').addEventListener('click', done);
}
setTimeout(() => obShow(false), 400);


/* ===================== V1.8.3 SIGN-IN, STEP BY STEP: language → sign in / create / just try ===================== */
const ACF = {mode: 'home', step: 0};
function acctGuessLangs(){ const out = []; try{ (navigator.languages || [navigator.language || 'en']).forEach(l => { const k = String(l).slice(0, 2).toLowerCase(); if(['en', 'fr', 'es'].includes(k) && !out.includes(k)) out.push(k); }); }catch(_){}
  try{ const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; if(/Montreal|Paris|Brussels|Dakar|Abidjan|Algiers|Tunis|Casablanca/.test(tz) && !out.includes('fr')) out.unshift('fr'); if(/Madrid|Mexico|Bogota|Lima|Santiago|Buenos_Aires|Caracas/.test(tz) && !out.includes('es')) out.unshift('es'); }catch(_){}
  ['en', 'fr', 'es'].forEach(k => { if(!out.includes(k)) out.push(k); }); return out; }
function acctLangRender(){
  const box = $('acctLangs'); if(!box) return; box.innerHTML = ''; const cur = window.__i18n ? window.__i18n.lang : 'en', names = {en: 'English', fr: 'Français', es: 'Español'};
  acctGuessLangs().forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (k === cur ? ' active' : ''); b.textContent = names[k];
    b.addEventListener('click', () => { if(window.__i18n) window.__i18n.setLang(k); acctLangRender(); }); box.appendChild(b); });
}
function acctFlow(){
  const signed = !!ACCT.user, co = cloudOn(); if(signed){ ACF.mode = 'home'; ACF.step = 0; }
  $('acctLangStep').hidden = signed; $('acctLead').hidden = signed || ACF.mode !== 'home';
  $('acctHome').hidden = signed || ACF.mode !== 'home' || !co; $('cloudBox').hidden = signed || ACF.mode === 'home' || !co; $('acctLocal').hidden = co || signed;
  $('btnAcctSkip').hidden = !signed && co;   /* "Just try it" replaces it on the start screen */
  $('acctDelZone').hidden = !(signed && ACCT.user.cloud && CLOUD.user);
  if(!signed && ACF.mode !== 'home') acctStep();
  acctLangRender();
}
function acctStep(){
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t), cr = ACF.mode === 'new', st = ACF.step;
  $('cloudStepT').textContent = cr ? T('✨ Create my account') : T('🔑 Sign in');
  $('cloudDots').textContent = cr ? ['●○○', '●●○', '●●●'][st] : '';
  $('cloudUser').hidden = cr && st !== 0; $('cloudPass').hidden = cr && st !== 1; $('cloudRecovery').hidden = !(cr && st === 2); $('cloudAgeRow').hidden = !(cr && st === 2);
  $('cloudStepHint').textContent = !cr ? '' : [T('Step 1 of 3: pick a username. It is shown on what you share (letters, numbers, . - _).'), T('Step 2 of 3: a password, 8 characters or more.'), T('Step 3 of 3 (optional): an email, only to help you if you forget your password. Nobody else sees it.')][st];
  $('btnCloudIn').hidden = cr; $('btnCloudForgot').hidden = cr; $('btnCloudNext').hidden = !cr || st === 2; $('btnCloudNew').hidden = !cr || st !== 2;
  $('cloudPass').autocomplete = cr ? 'new-password' : 'current-password';
  setTimeout(() => { const f = cr ? [$('cloudUser'), $('cloudPass'), $('cloudRecovery')][st] : $('cloudUser'); try{ f.focus(); }catch(_){} }, 50);
}
$('btnGoIn').addEventListener('click', () => { ACF.mode = 'in'; ACF.step = 0; cloudCreating = false; cloudMsg(''); acctFlow(); });
$('btnGoNew').addEventListener('click', () => { ACF.mode = 'new'; ACF.step = 0; cloudCreating = true; cloudMsg(''); acctFlow(); });
$('btnGoTry').addEventListener('click', () => { $('acctOverlay').hidden = true; try{ localStorage.setItem('fotitaGuest', '1'); }catch(_){} log('Trying FOTITAS without an account: your pictures are not kept after you close the app.', 'ok'); });
$('btnCloudBack').addEventListener('click', () => { if(ACF.mode === 'new' && ACF.step > 0){ ACF.step--; acctStep(); return; } ACF.mode = 'home'; cloudCreating = false; cloudMsg(''); acctFlow(); });
$('btnCloudNext').addEventListener('click', () => { const T = t => (window.__i18n ? window.__i18n.tr(t) : t);
  if(ACF.step === 0 && !/^[a-z0-9_.-]{3,20}$/.test(cloudUname())){ cloudMsg(T('Username: 3 to 20 letters, numbers, dots, dashes or _')); return; }
  if(ACF.step === 1 && $('cloudPass').value.length < 8){ cloudMsg(T('Password: 8 characters or more.')); return; }
  cloudMsg(''); ACF.step++; acctStep(); });
['cloudUser', 'cloudPass', 'cloudRecovery'].forEach(id => $(id).addEventListener('keydown', e => { if(e.key !== 'Enter') return; e.preventDefault(); e.stopImmediatePropagation();
  if(ACF.mode === 'new'){ if(ACF.step < 2) $('btnCloudNext').click(); else $('btnCloudNew').click(); } else $('btnCloudIn').click(); }, true));


/* V1.8.3 DIY mods: the AI guide is inside the app (owner: download it, no GitHub link); ON / OFF button; mod switch on the card */
const UMOD_GUIDE = "# FOTITAS DIY mod guide (for an AI assistant)\n\nYou are helping someone make a **FOTITAS mod**: a small `.fotitas` file that changes a photo before it is printed on a tiny black-and-white thermal printer. The person will import your file in the FOTITAS app (🧩 DIY mods → 📥 Import). Follow this guide exactly: the app refuses any file that breaks a rule.\n\n## 1. Talk with the person first\n\nAsk only what you need, in plain words, one or two questions at a time:\n\n1. **The idea.** \"What should your mod do to a photo?\" (a mood, a style, an effect, a reference they like).\n2. **What they want to adjust.** \"Which things do you want to change with a slider or a switch?\" Suggest 2 to 4 controls that fit the idea (for example: strength, size, on/off for a texture, a choice of words). Maximum 8.\n3. **Name and emoji.** Propose a short name (max 40 characters) and one emoji; let them change it.\n4. **Text on the picture** (only if the idea needs it): which words, where, black or white.\n\nThen build the file. Do not ask about anything that is already decided by this guide (file format, size, safety).\n\n## 2. What a mod can and cannot do\n\n- It is **only a list of steps** chosen from the menu in section 4. FOTITAS runs its own code for each step.\n- It cannot run code, load pictures or fonts from the internet, read other photos, see the account, or talk to the printer.\n- The result is printed in **black and white dots** (384 dots across, about 48 mm). Strong shapes, contrast, lines and textures look best; subtle colour changes disappear.\n- Steps run from top to bottom. Each step changes the result of the step before it.\n- Pictures are worked on at up to 1000 px on the long side. A mod can have at most **12 heavy steps** (`blur`, `sharpen`, `emboss`, `edges`, `halftone`, `kaleido`, `wave`, `swirl`) and **40 steps** in total, so phones stay smooth.\n\n## 3. The file\n\nOutput **one JSON object** and nothing else inside the file:\n\n```json\n{\n  \"fotitas_mod\": 1,\n  \"id\": \"zine-xerox\",\n  \"name\": \"Zine Xerox\",\n  \"icon\": \"📠\",\n  \"author\": \"the person's name or nickname\",\n  \"version\": \"1\",\n  \"desc\": \"One sentence that says what it does (max 200 characters).\",\n  \"controls\": [ ... 0 to 8 controls ... ],\n  \"steps\": [ ... 1 to 40 steps ... ]\n}\n```\n\nRules:\n- `\"fotitas_mod\": 1` exactly.\n- `id`: lowercase letters, numbers and dashes only, max 40 (e.g. `\"neon-ghost\"`).\n- `name` max 40 characters, `icon` one emoji, `desc` max 200 characters. No `<` or `>` anywhere.\n- Max file size 64 KB. No URLs, no code, no pictures inside.\n\n### Controls (what the person moves in the app)\n\nThree kinds. Each `id` is letters, numbers or `_`, unique, and not `constructor`, `prototype`, `__proto__`, `toString`, `valueOf` or `hasOwnProperty`.\n\n```json\n{\"id\": \"strength\", \"label\": \"Strength\", \"type\": \"slider\", \"min\": 0, \"max\": 100, \"value\": 50, \"step\": 1}\n{\"id\": \"lines\", \"label\": \"Scan lines\", \"type\": \"toggle\", \"value\": 1}\n{\"id\": \"title\", \"label\": \"Title\", \"type\": \"choice\", \"options\": [\"ZINE\", \"NO. 1\", \"COPY\"], \"value\": \"ZINE\"}\n```\n\n- A slider shows `label` and its number; `value` is where it starts. Keep the slider range inside the range of the setting it drives (section 4), or use `times` / `plus` (below).\n- A toggle is a switch: `1` on, `0` off. Use it with `\"if\"` on a step.\n- A choice is a menu of up to 12 options (numbers or short words).\n\n### Steps (what happens to the picture)\n\nEach step is `{\"op\": \"<name>\", ...settings}` using only the settings listed for that op. A setting can be:\n- a fixed value: `\"amount\": 40`;\n- a control: `\"amount\": \"$strength\"`;\n- a scaled control: `\"amount\": {\"control\": \"strength\", \"times\": 2, \"plus\": -50}` (gives strength × 2 − 50).\n\nNumbers outside a range are clamped to it. Any step can have `\"if\": \"$toggleId\"` so it runs only while that switch is on.\n\n## 4. Steps menu\n\n| op | settings (range, default) | what it does |\n|---|---|---|\n| `grayscale` | none | black and white |\n| `invert` | none | negative |\n| `emboss` | none | raised relief look (heavy) |\n| `brightness` | `amount` −100…100 (0) | lighter / darker |\n| `contrast` | `amount` −100…100 (0) | more / less contrast |\n| `gamma` | `amount` 0.2…5 (1) | above 1 brightens mid-greys |\n| `levels` | `black` 0…254 (0), `white` 1…255 (255) | crush shadows / highlights |\n| `threshold` | `level` 0…255 (128) | pure black and white, no grey |\n| `posterize` | `levels` 2…16 (4) | flat bands of grey |\n| `blur` | `radius` 0…20 (2) | soft (heavy) |\n| `sharpen` | `amount` 0…300 (100) | crisper (heavy) |\n| `noise` | `amount` 0…100 (20), `seed` 1…99999 (7) | grain / toner speckle |\n| `pixelate` | `size` 1…64 (8) | big square pixels |\n| `edges` | `amount` 0…100 (100) | black outlines on white (heavy) |\n| `mirror` | `side` left / right / top / bottom (left) | copies one half onto the other |\n| `flip` | `axis` h / v (h) | flips the picture |\n| `rotate` | `deg` 90 / 180 / 270 (90) | turns the picture |\n| `crop` | `aspect` square / 4:3 / 3:4 / 16:9 / 9:16 (square) | cuts to a shape, centred |\n| `vignette` | `amount` 0…100 (50) | dark corners |\n| `scanlines` | `gap` 2…20 (4), `thickness` 1…10 (1), `darkness` 0…100 (60) | TV lines |\n| `halftone` | `size` 3…24 (6) | newspaper dots (heavy) |\n| `kaleido` | `segments` 2…16 (6) | kaleidoscope (heavy) |\n| `wave` | `amp` 0…60 (10), `freq` 0.1…20 (3), `axis` x / y (x) | wobbly lines (heavy) |\n| `swirl` | `amount` −720…720 (180) | twist from the centre (heavy) |\n| `tile` | `n` 1…8 (2) | repeats the picture n × n |\n| `shift` | `x` −100…100 (0), `y` −100…100 (0) | slides the picture (% of its size), wraps around |\n| `border` | `size` 0…100 (10), `color` black / white (black) | frame around |\n| `mix` | `with` original / flip-h / flip-v (original), `amount` 0…100 (50), `mode` normal / multiply / screen / difference (normal) | blends with the photo as it was before step 1, or with a flipped copy |\n| `text` | `text` (max 60), `size` 8…200 (40), `x` 0…100 (50), `y` 0…100 (90), `color` black / white (white), `font` mono / typewriter / courier / cutive / zmarker / scrawl / bangers / glitch / graffiti / scribble / dynamo / serif / sans (mono), `outline` 0…20 (4) | writes on the picture; `x`, `y` are % of width / height |\n\nSizes (text `size`, `border`, `outline`) are for a picture 384 dots wide and scale with the picture.\n\n## 5. Tips for mods that print well\n\n- Start with `grayscale`, then `contrast` (20 to 60). Thermal paper loves contrast.\n- For texture: `noise` (10 to 40), `scanlines`, `halftone`.\n- For a strong graphic look: `threshold` or `posterize` (2 to 4 levels) near the end.\n- Text reads best with `outline` 4 to 8 and `bangers`, `typewriter` or `dynamo`.\n- Put the heavy steps after `crop` / `pixelate` when possible.\n\n## 6. Check before you answer\n\n- [ ] Only ops and settings from section 4; every `\"$name\"` matches a control `id`.\n- [ ] `\"fotitas_mod\": 1`, a valid `id`, a `name`, 1 to 40 steps, max 12 heavy steps, max 8 controls.\n- [ ] No URL, no code, no `<` `>`.\n- [ ] Valid JSON (double quotes, no comments, no trailing commas).\n\n## 7. How to give the file\n\nGive the JSON in one code block and say: \"Save this as `<id>.fotitas` (or copy it into a text file with that name), then in FOTITAS open 🧩 DIY mods → 📥 Import.\" If your chat can create downloadable files, create the `.fotitas` file directly.\n\nAfter the person tries it, ask what to change (\"too dark?\", \"bigger dots?\") and send a corrected full file each time.\n\n## 8. Example\n\n```json\n{\n  \"fotitas_mod\": 1,\n  \"id\": \"zine-xerox\",\n  \"name\": \"Zine Xerox\",\n  \"icon\": \"📠\",\n  \"author\": \"FOTITAS\",\n  \"version\": \"1\",\n  \"desc\": \"A photocopy-of-a-photocopy look: crushed contrast, toner grain, a wobble and a stamped title.\",\n  \"controls\": [\n    {\"id\": \"crush\", \"label\": \"Toner (contrast)\", \"type\": \"slider\", \"min\": 0, \"max\": 90, \"value\": 55},\n    {\"id\": \"grain\", \"label\": \"Grain\", \"type\": \"slider\", \"min\": 0, \"max\": 80, \"value\": 30},\n    {\"id\": \"wobble\", \"label\": \"Copier wobble\", \"type\": \"slider\", \"min\": 0, \"max\": 12, \"value\": 3},\n    {\"id\": \"lines\", \"label\": \"Scan lines\", \"type\": \"toggle\", \"value\": 1},\n    {\"id\": \"title\", \"label\": \"Title\", \"type\": \"choice\", \"options\": [\"ZINE\", \"NO. 1\", \"COPY\", \"FOTITAS\"], \"value\": \"ZINE\"}\n  ],\n  \"steps\": [\n    {\"op\": \"grayscale\"},\n    {\"op\": \"contrast\", \"amount\": \"$crush\"},\n    {\"op\": \"noise\", \"amount\": \"$grain\", \"seed\": 42},\n    {\"op\": \"wave\", \"amp\": \"$wobble\", \"freq\": 2, \"axis\": \"x\"},\n    {\"op\": \"scanlines\", \"gap\": 5, \"thickness\": 1, \"darkness\": 35, \"if\": \"$lines\"},\n    {\"op\": \"border\", \"size\": 6, \"color\": \"white\"},\n    {\"op\": \"text\", \"text\": \"$title\", \"size\": 54, \"x\": 50, \"y\": 88, \"color\": \"black\", \"font\": \"typewriter\", \"outline\": 6}\n  ]\n}\n```\n\n---\nFor developers: the engine is `tools/umod-engine.js` (inlined in `index.html`); community sharing SQL is `docs/supabase/v182_community_mods.sql`. New steps can be added later; `fotitas_mod: 1` files keep their meaning.\n";
$('btnUmGuide').addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([UMOD_GUIDE], {type: 'text/markdown'})); a.download = 'FOTITAS-DIY-mod-guide.md'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
  log('📖 Guide downloaded: give it to any AI and tell it, in plain words, what your mod should do.', 'ok'); });
function umOnOffSync(){ const on = MOD_ON.tabUserModCard(); $('btnUmOnOff').textContent = on ? '⏻ Turn off' : '⏻ Turn on'; $('btnUmOnOff').classList.toggle('active', on); }
$('btnUmOnOff').addEventListener('click', () => { if(MOD_ON.tabUserModCard()){ modOff('tabUserModCard'); } else { if(!UM.cur && UM.list[0]) umPick(UM.list[0].mod.id); umRun(false); } umOnOffSync(); });
function addModSwitch(id){ const c = $(id), t = c && c.querySelector(':scope > .tab-toggle'); if(!t || t.querySelector('.mod-sw') || !MOD_ON[id]) return; const ch = t.querySelector('.chev');
  const sw = document.createElement('span'); sw.className = 'mod-sw'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', 'true'); sw.title = 'ON: tap to switch it off'; sw.innerHTML = '<i></i><b>ON</b>';
  sw.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); modOff(id); try{ umOnOffSync(); }catch(_){} }); (ch || t.firstChild).after(sw); }
['tabUserModCard', 'tabVideoCard'].forEach(addModSwitch); setInterval(() => { try{ umOnOffSync(); modSwSync(); }catch(_){} }, 1500);


/* V1.8.3 Community button: exactly as tall as 👤 and twice as wide, whatever the theme */
{ const a = $('btnAccount'), c = $('btnCommunity'), fit = () => { const h = a.offsetHeight, w = a.offsetWidth; if(!h || !w) return; c.style.setProperty('height', h + 'px', 'important'); c.style.setProperty('min-height', h + 'px', 'important'); c.style.setProperty('width', (2 * w) + 'px', 'important'); c.style.setProperty('flex', '0 0 ' + (2 * w) + 'px', 'important'); };
  fit(); try{ new ResizeObserver(fit).observe(a); }catch(_){ addEventListener('resize', fit); } }


/* ===================== V1.8.3 GUIDED TOUR: a spotlight on each part of the app, with a bubble that says what it does ===================== */
/* V1.8.4 guided tour: a bubble next to each part; for the mods it OPENS them (and closes them again) so you see how they work.
   Entry: [element, title, text, card to open (optional)]. Started after the first SNAP, from ? (About), the profile, Search and First print. */
const TOUR = [
  ['#btnConnect', '🔗 Connect', 'Tap here, then pick your printer in the list. Turn the printer on first, and close its own app.'],
  ['#btnLive', '🔴 LIVE', 'The camera, with your look and effects on top. Tap the big button again to take the picture.'],
  ['#btnLib', '🖼 Library', 'Or open a photo you already have.'],
  ['#view', '🎞 The stage', 'What you see here is exactly what prints: black and white dots. Pinch or use the side sliders to zoom and move.'],
  ['#btnPrint', '★ Print', 'Sends the picture to the printer. Long pictures print in one go; the ■ button stops everything.'],
  ['#tabLookBody', '🎨 Look', 'How the dots are made: contrast, brightness and the dither style. Try a few: it changes everything.', 'tabLookCard'],
  ['#tabFrameBody', '🖼 Frame', 'Add a frame, a date stamp or a caption around your picture.', 'tabFrameCard'],
  ['#tabGrid', '🧩 Mods', 'Each tile is a mod. Tap one: its settings open right under it. A green ON switch means it is still working.'],
  ['#tabZineBody', '🏷 A mod, open', 'This is the Sticker mod, open. Every mod works like this: choose, move the sliders, watch the stage, print.', 'tabZineCard'],
  ['#tabModBody', '🧩 Mod Store', 'Add or hide mods, install a kit, or make your own kit so the app shows only what you use.', 'tabModCard'],
  ['#histList', '🗂 Your Roll', 'Everything you saved or printed. Tap one to get it back exactly as it was.'],
  ['#btnCommunity', '🌍 Community', 'See what others print, like it, visit the Museum, get Ideas and Challenges, and share your own mods.'],
  ['#btnSearch', '🔍 Search', 'Type any word to find a mod, a setting or an idea.'],
  ['#btnAccount', '👤 Profile', 'Your account, language, theme, how the mods are laid out, and this tour again.'],
  ['#btnMasterStop', '■ Stop', 'Stops a print, the camera or anything running, right away.']
];
const TR = {i: 0, el: null, opened: null};
function tourCloseOpened(){ const id = TR.opened; TR.opened = null; if(!id) return; const c = $(id); if(c && c.classList.contains('open')){ const t = c.querySelector(':scope > .tab-toggle'); if(t) t.click(); }
  try{ if(!TR.wasOn && MOD_ON[id] && MOD_ON[id]()) modOff(id); }catch(_){} }   /* the tour only shows a mod: it leaves it OFF if it was OFF */
function tourStop(){ tourCloseOpened(); const o = $('tourOv'); if(o) o.remove(); document.removeEventListener('keydown', tourKey, true); }
function tourKey(e){ if(e.key === 'Escape') tourStop(); else if(e.key === 'ArrowRight') tourGo(TR.i + 1); else if(e.key === 'ArrowLeft') tourGo(TR.i - 1); }
function tourStart(){ $('aboutOverlay').hidden = true; ['acctOverlay', 'helpOverlay', 'searchOverlay', 'commPage', 'cloudPage'].forEach(id => { if($(id)) $(id).hidden = true; }); document.body.classList.remove('comm-open');
  try{ localStorage.removeItem('fotitasTourNext'); if($('prefTourNext')) $('prefTourNext').checked = false; }catch(_){}
  tourStop(); const o = document.createElement('div'); o.id = 'tourOv'; o.className = 'tour-ov';
  o.innerHTML = '<div class="tour-spot"></div><div class="tour-bub" role="dialog" aria-live="polite"><p class="tour-n"></p><h3></h3><p class="tour-t"></p><div class="tour-bar"><i></i></div><div class="row tour-btns"><button type="button" class="pill" data-a="skip">Skip</button><button type="button" class="pill" data-a="back">← Back</button><button type="button" class="pill cap-start" data-a="next">Next →</button></div></div>';
  document.body.appendChild(o); o.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if(!b) return; const a = b.dataset.a; if(a === 'skip') tourStop(); else tourGo(TR.i + (a === 'next' ? 1 : -1)); });
  document.addEventListener('keydown', tourKey, true); tourGo(0); }
function tourGo(i){
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t), o = $('tourOv'); if(!o) return;
  const back = i < TR.i;
  if(i >= TOUR.length){ tourStop(); log('🎉 Tour done. Tap ? any time to see it again.', 'ok'); return; } if(i < 0) i = 0;
  tourCloseOpened();
  let k = i, el = null;
  while(k >= 0 && k < TOUR.length){ const card = TOUR[k][3] ? $(TOUR[k][3]) : null;
    if(card && !card.hidden && !card.classList.contains('open')){ const t = card.querySelector(':scope > .tab-toggle'); if(t){ try{ TR.wasOn = !!(MOD_ON[TOUR[k][3]] && MOD_ON[TOUR[k][3]]()); }catch(_){ TR.wasOn = false; } t.click(); TR.opened = TOUR[k][3]; } }
    el = document.querySelector(TOUR[k][0]); if(el && el.offsetParent !== null && el.getClientRects().length) break;
    tourCloseOpened(); k += back ? -1 : 1; }
  if(k < 0 || k >= TOUR.length){ tourStop(); return; }
  TR.i = k; TR.el = TR.opened ? ($(TR.opened).querySelector(':scope > .tab-toggle') || el) : el; TR.body = TR.opened ? el : null;
  (TR.body || TR.el).scrollIntoView({block: TR.body ? 'start' : 'center', behavior: 'smooth'});
  const [, h, t] = TOUR[k]; o.querySelector('h3').textContent = T(h); o.querySelector('.tour-t').textContent = T(t); o.querySelector('.tour-n').textContent = (k + 1) + ' / ' + TOUR.length;
  o.querySelector('.tour-bar i').style.width = Math.round((k + 1) / TOUR.length * 100) + '%';
  o.querySelector('[data-a="back"]').disabled = k === 0; o.querySelector('[data-a="next"]').textContent = k === TOUR.length - 1 ? T('Done ✓') : T('Next →');
  setTimeout(tourPlace, 420);
}
function tourPlace(){ const o = $('tourOv'); if(!o || !TR.el) return; const p = 8, sp = o.querySelector('.tour-spot'), bub = o.querySelector('.tour-bub');
  let r = TR.el.getBoundingClientRect();
  if(TR.body){ const b = TR.body.getBoundingClientRect(); r = {left: Math.min(r.left, b.left), top: Math.min(r.top, b.top), right: Math.max(r.right, b.right), bottom: Math.max(r.bottom, b.bottom)}; r.width = r.right - r.left; r.height = r.bottom - r.top; }
  const hh = Math.min(r.height, innerHeight * .55);
  Object.assign(sp.style, {left: (r.left - p) + 'px', top: (r.top - p) + 'px', width: (r.width + 2 * p) + 'px', height: (hh + 2 * p) + 'px'});
  const bw = Math.min(330, innerWidth - 24); bub.style.width = bw + 'px';
  const side = innerWidth >= 900 && (r.left + r.width + 20 + bw < innerWidth || r.left - 20 - bw > 0);   /* wide screens: next to it */
  if(side){ const right = r.left + r.width + 20 + bw < innerWidth; bub.style.left = (right ? r.left + r.width + 20 : r.left - 20 - bw) + 'px'; bub.style.top = Math.max(12, Math.min(innerHeight - bub.offsetHeight - 12, r.top)) + 'px'; bub.classList.remove('up'); return; }
  const below = r.top + hh + 14 + bub.offsetHeight < innerHeight;
  bub.style.left = Math.max(12, Math.min(innerWidth - bw - 12, r.left + r.width / 2 - bw / 2)) + 'px';
  bub.style.top = below ? (r.top + hh + 14) + 'px' : Math.max(12, r.top - 14 - bub.offsetHeight) + 'px';
  if(!below && r.top - 14 - bub.offsetHeight < 12) bub.style.top = Math.max(12, innerHeight - bub.offsetHeight - 12) + 'px';   /* tall part: bubble at the bottom of the screen */
  bub.classList.toggle('up', !below); }
addEventListener('resize', () => tourPlace()); addEventListener('scroll', () => { if($('tourOv')) tourPlace(); }, {passive: true});
$('btnTourGo').addEventListener('click', tourStart);
if($('btnProfTour')) $('btnProfTour').addEventListener('click', tourStart);
if($('prefTourNext')){ try{ $('prefTourNext').checked = localStorage.getItem('fotitasTourNext') === '1'; }catch(_){} $('prefTourNext').addEventListener('change', e => { try{ e.target.checked ? localStorage.setItem('fotitasTourNext', '1') : localStorage.removeItem('fotitasTourNext'); }catch(_){} }); }
{ let want = false; try{ want = localStorage.getItem('fotitasTourNext') === '1'; }catch(_){}   /* "show the tour at the next start" */
  if(want) (function w(n){ if(document.querySelector('.ob-ov, #acctOverlay:not([hidden]), #fotiAsk:not([hidden])') && n < 60) return setTimeout(() => w(n + 1), 1000); tourStart(); })(0); }
{ const _pc = pbClose; pbClose = function(){ const r = _pc.apply(this, arguments); let t = false; try{ t = localStorage.getItem('fotitasTourAfterSnap') === '1'; localStorage.removeItem('fotitasTourAfterSnap'); }catch(_){} if(t) setTimeout(tourStart, 700); return r; }; }


/* ===================== V1.8.3 🦌 MASK & FAWN: local effects with your finger, a subject mask (AI or painted), backgrounds and layering =====================
   Non-destructive: the photo (MF.base) never changes. Each effect has its own painted alpha map; the result is rebuilt from the
   photo every time (effect images × their maps × the subject / background mask), then the background choice and the other picture. */
const MF = {base: null, w: 0, h: 0, tool: 'blur', maps: {}, fx: {}, mask: null, other: null, seg: null, segLoading: null, drawing: false, last: null, t: 0};
const MF_MAX = 1000;
const mfCv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
/* review: reuse scratch canvases (iPhone Safari has a small canvas memory budget) */
const MF_POOL = {}; function mfTmp(k){ let c = MF_POOL[k]; if(!c || c.width !== MF.w || c.height !== MF.h){ c = MF_POOL[k] = mfCv(MF.w, MF.h); } const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, c.width, c.height); return c; }
function mfLoadBase(){
  const im = genPhoto(); if(!im){ $('mfMsg').textContent = 'Open a photo first (Library or LIVE), then come back here.'; return false; }
  const w0 = im.naturalWidth || im.width, h0 = im.naturalHeight || im.height, k = Math.min(1, MF_MAX / Math.max(w0, h0));
  if(MF.base && (MF.src === im || (src && src.mod === 'maskfawn') || MF.srcKey === lastPlainSrc)) return true;   /* review: genPhoto() makes a new canvas each call */
  MF.srcKey = lastPlainSrc;
  MF.src = im; MF.w = Math.round(w0 * k); MF.h = Math.round(h0 * k); MF.base = mfCv(MF.w, MF.h); const x = MF.base.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, MF.w, MF.h); x.drawImage(im, 0, 0, MF.w, MF.h);
  MF.maps = {}; ['blur', 'dodge', 'burn', 'pix'].forEach(k2 => MF.maps[k2] = mfCv(MF.w, MF.h)); MF.mask = mfCv(MF.w, MF.h); MF.fx = {}; MF.hasMask = false;
  const cv = $('mfCv'), cw = Math.min(MF.w, 768); cv.width = cw; cv.height = Math.round(MF.h * cw / MF.w); $('mfMsg').textContent = '';
  return true;
}
/* the full-picture version of each effect, made once per setting */
function mfFxImg(kind){
  const amt = +$('mfAmt').value, key = kind + ':' + amt; if(MF.fx[kind] && MF.fx[kind].key === key) return MF.fx[kind].c;
  let c; const b = MF.base;
  if(kind === 'blur'){ c = mfCv(MF.w, MF.h); const x = c.getContext('2d'); const s = Math.max(1, Math.round(amt / 2)), t = mfCv(MF.w / s, MF.h / s); t.getContext('2d').drawImage(b, 0, 0, t.width, t.height);   /* down-up = blur that also works on iPhone */
    const t2 = mfCv(t.width / 2, t.height / 2); t2.getContext('2d').drawImage(t, 0, 0, t2.width, t2.height); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(t2, 0, 0, MF.w, MF.h); }
  else if(kind === 'pix'){ const s = Math.max(2, Math.round(amt * 1.5)), t = mfCv(Math.ceil(MF.w / s), Math.ceil(MF.h / s)); t.getContext('2d').drawImage(b, 0, 0, t.width, t.height); c = mfCv(MF.w, MF.h); const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, t.width * s, t.height * s); }
  else { c = mfCv(MF.w, MF.h); const x = c.getContext('2d'); x.drawImage(b, 0, 0); const id = x.getImageData(0, 0, MF.w, MF.h), d = id.data, k = 0.25 + amt / 40;
    for(let i = 0; i < d.length; i += 4) for(let j = 0; j < 3; j++){ const v = d[i + j] / 255; d[i + j] = 255 * (kind === 'dodge' ? 1 - Math.pow(1 - v, 1 + k) : Math.pow(v, 1 + k)); }
    x.putImageData(id, 0, 0); }
  MF.fx[kind] = {key, c}; return c;
}
function mfMaskSoft(){   /* the subject mask with edge softness */
  const f = +$('mfFeather').value; if(!f) return MF.mask; const c = mfTmp('soft'), x = c.getContext('2d'), s = Math.max(1, f / 2), t = mfCv(MF.w / s, MF.h / s);
  t.getContext('2d').drawImage(MF.mask, 0, 0, t.width, t.height); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, MF.w, MF.h); return c;
}
function mfCompose(keep){
  const out = keep ? mfCv(MF.w, MF.h) : mfTmp('out'), x = out.getContext('2d'), tgt = $('mfTarget').value, soft = MF.hasMask ? mfMaskSoft() : null;
  const limit = (c, mode) => { if(!soft || mode === 'all') return c; const t = mfTmp('lim'), y = t.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = mode === 'subj' ? 'destination-in' : 'destination-out'; y.drawImage(soft, 0, 0); return t; };
  x.drawImage(MF.base, 0, 0);
  ['blur', 'pix', 'dodge', 'burn'].forEach(k => { const m = MF.maps[k]; if(!m || !m.used) return; const t = mfTmp('fx'), y = t.getContext('2d'); y.drawImage(mfFxImg(k), 0, 0); y.globalCompositeOperation = 'destination-in'; y.drawImage(m, 0, 0); x.drawImage(limit(t, tgt), 0, 0); });
  /* background and the other picture */
  const bg = $('mfBg').value;
  if(soft && bg !== 'keep'){
    const subj = mfTmp('subj'), sx = subj.getContext('2d'); sx.drawImage(out, 0, 0); sx.globalCompositeOperation = 'destination-in'; sx.drawImage(soft, 0, 0);
    const back = mfTmp('back'), bx = back.getContext('2d');
    if(bg === 'white' || bg === 'black'){ bx.fillStyle = bg === 'white' ? '#fff' : '#000'; bx.fillRect(0, 0, MF.w, MF.h); }
    else if(bg === 'blur' || bg === 'pix'){ bx.drawImage(mfFxImg(bg), 0, 0); }
    else if(bg === 'dots'){ bx.fillStyle = '#fff'; bx.fillRect(0, 0, MF.w, MF.h); bx.fillStyle = '#000'; const g = Math.max(6, Math.round(MF.w / 48)); for(let yy = 0; yy < MF.h; yy += g) for(let xx = (yy / g) % 2 ? g / 2 : 0; xx < MF.w; xx += g){ bx.beginPath(); bx.arc(xx, yy, g * .22, 0, 7); bx.fill(); } }
    else if(bg === 'other' && MF.other){
      const o = MF.other, s = Math.max(MF.w / o.width, MF.h / o.height), ow = MF.w / s, oh = MF.h / s, cover = (c2) => c2.drawImage(o, (o.width - ow) / 2, (o.height - oh) / 2, ow, oh, 0, 0, MF.w, MF.h);
      if($('mfOrder').value === 'inside'){   /* the other picture fills the subject shape; my background stays */
        const ins = mfTmp('ins'), ix = ins.getContext('2d'); cover(ix); ix.globalCompositeOperation = 'destination-in'; ix.drawImage(soft, 0, 0); x.drawImage(ins, 0, 0); return out; }
      cover(bx);
    } else { return out; }
    x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, MF.w, MF.h); x.drawImage(back, 0, 0); x.drawImage(subj, 0, 0);
  }
  return out;
}
function mfShow(){
  const cv = $('mfCv'), x = cv.getContext('2d'), out = MF.lastOut || mfCompose(); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(out, 0, 0, cv.width, cv.height);
  const sm = $('mfShow').value, edit = MF.tool === 'subj' || MF.tool === 'bg';
  if(MF.hasMask && (sm === 'always' || (sm === 'edit' && edit))){ const t = MF.ovl && MF.ovl.width === cv.width && MF.ovl.height === cv.height ? MF.ovl : (MF.ovl = mfCv(cv.width, cv.height)); t.getContext('2d').globalCompositeOperation = 'source-over'; t.getContext('2d').clearRect(0, 0, t.width, t.height); { const y = t.getContext('2d'); y.fillStyle = 'rgba(236,72,153,.45)'; y.fillRect(0, 0, t.width, t.height); y.globalCompositeOperation = 'destination-out'; y.drawImage(MF.mask, 0, 0, t.width, t.height); y.globalCompositeOperation = 'source-over'; x.drawImage(t, 0, 0); } }
}
function mfApply(quiet){
  if(window.fotQuiet && Date.now() < window.fotQuiet) return;
  if(!MF.base && !mfLoadBase()) return;   /* V1.8.4: after OFF, any change turns it back on */ MF.lastOut = mfCompose(true); mfShow();   /* keep = its own canvas: it goes to the stage */
  clearTimeout(MF.t); MF.t = setTimeout(() => { try{ if(stream) stopCam(); }catch(_){} sidewaysBanner = false; src = {el: MF.lastOut, w: MF.w, h: MF.h, mod: 'maskfawn', keepView: true}; draw(); try{ updTabDots(); modSwSync(); }catch(_){} if(!quiet) scrollToStage(); }, 90);
}
/* painting */
function mfPt(e){ const cv = $('mfCv'), r = cv.getBoundingClientRect(); return {x: (e.clientX - r.left) / r.width * MF.w, y: (e.clientY - r.top) / r.height * MF.h}; }
function mfDab(p){
  const t = MF.tool, rad = +$('mfSize').value * MF.w / 768 / 2, a = +$('mfStr').value / 100;
  let c, mode = 'source-over', alpha = a * 0.35;
  if(t === 'subj' || t === 'bg'){ c = MF.mask; mode = t === 'subj' ? 'source-over' : 'destination-out'; alpha = 1; MF.hasMask = true; }
  else if(t === 'clean'){ ['blur', 'dodge', 'burn', 'pix'].forEach(k => { const y = MF.maps[k].getContext('2d'); y.globalCompositeOperation = 'destination-out'; y.globalAlpha = a; mfCircle(y, p, rad); }); return; }
  else { c = MF.maps[t]; c.used = true; }
  const y = c.getContext('2d'); y.globalCompositeOperation = mode; y.globalAlpha = alpha; mfCircle(y, p, rad);
}
function mfCircle(y, p, rad){ const g = y.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad); g.addColorStop(0, '#000'); g.addColorStop(.7, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.beginPath(); y.arc(p.x, p.y, rad, 0, 7); y.fill(); }
function mfStroke(p){ const l = MF.last; if(l){ const d = Math.hypot(p.x - l.x, p.y - l.y), st = Math.max(2, +$('mfSize').value * MF.w / 768 / 6); for(let s = st; s < d; s += st) mfDab({x: l.x + (p.x - l.x) * s / d, y: l.y + (p.y - l.y) * s / d}); } mfDab(p); MF.last = p; }
{ const cv = $('mfCv'); cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { if(!mfLoadBase()) return; cv.setPointerCapture(e.pointerId); MF.drawing = true; MF.last = null; mfStroke(mfPt(e)); MF.lastOut = mfCompose(); mfShow(); });
  cv.addEventListener('pointermove', e => { if(!MF.drawing) return; mfStroke(mfPt(e)); cancelAnimationFrame(MF.raf); MF.raf = requestAnimationFrame(() => { MF.lastOut = mfCompose(); mfShow(); }); });
  const up = () => { if(!MF.drawing) return; MF.drawing = false; MF.last = null; mfApply(true); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); }
$('mfTools').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if(!b) return; MF.tool = b.dataset.t; $('mfTools').querySelectorAll('[data-t]').forEach(o => o.classList.toggle('active', o === b)); if(MF.base) mfShow(); });
[['mfSize', 'mfSizeV'], ['mfStr', 'mfStrV'], ['mfAmt', 'mfAmtV'], ['mfFeather', 'mfFeatherV'], ['mfGrow', 'mfGrowV'], ['mfCut', 'mfCutV']].forEach(([a, b]) => $(a).addEventListener('input', () => { $(b).textContent = $(a).value; }));
['mfAmt', 'mfFeather', 'mfTarget', 'mfBg', 'mfOrder', 'mfShow'].forEach(id => $(id).addEventListener(id === 'mfAmt' || id === 'mfFeather' ? 'input' : 'change', () => { $('mfOtherBox').hidden = $('mfBg').value !== 'other'; if(MF.base) mfApply(true); if($('mfBg').value === 'other') mfRollRender(); }));
['mfGrow', 'mfCut'].forEach(id => $(id).addEventListener('change', () => { if(MF.segRaw) mfMaskFromSeg(); }));
$('mfAll').addEventListener('click', () => { if(!mfLoadBase()) return; const y = MF.mask.getContext('2d'); y.globalCompositeOperation = 'source-over'; y.globalAlpha = 1; y.fillStyle = '#000'; y.fillRect(0, 0, MF.w, MF.h); MF.hasMask = true; MF.segRaw = null; mfApply(true); });
$('mfNone').addEventListener('click', () => { if(!mfLoadBase()) return; MF.mask.getContext('2d').clearRect(0, 0, MF.w, MF.h); MF.hasMask = false; MF.segRaw = null; mfApply(true); });
$('mfInv').addEventListener('click', () => { if(!mfLoadBase() || !MF.hasMask) return; const t = mfCv(MF.w, MF.h), y = t.getContext('2d'); y.fillStyle = '#000'; y.fillRect(0, 0, MF.w, MF.h); y.globalCompositeOperation = 'destination-out'; y.drawImage(MF.mask, 0, 0);
  const m = MF.mask.getContext('2d'); m.globalCompositeOperation = 'copy'; m.globalAlpha = 1; m.drawImage(t, 0, 0); m.globalCompositeOperation = 'source-over'; MF.segRaw = null; mfApply(true); });
$('mfClear').addEventListener('click', () => { Object.values(MF.maps).forEach(m => { m.getContext('2d').clearRect(0, 0, MF.w, MF.h); m.used = false; }); mfApply(true); });
$('mfOff').addEventListener('click', () => modOff('tabMaskCard'));
/* AI subject (MediaPipe Selfie Segmentation, Apache-2.0, vendored in vendor/selfie; made for people) */
async function mfSegmenter(){
  if(MF.seg) return MF.seg; if(MF.segLoading) return MF.segLoading;
  MF.segLoading = (async () => { const base = new URL('vendor/selfie/', location.href).href;
    if(!window.SelfieSegmentation) await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = base + 'selfie_segmentation.js'; sc.onload = res; sc.onerror = () => rej(new Error('cannot load the AI (it needs the app online, not a local file)')); document.head.appendChild(sc); });
    const ss = new window.SelfieSegmentation({locateFile: f => base + f}); await ss.initialize(); MF.seg = ss; return ss; })();
  try{ return await MF.segLoading; }catch(e){ MF.segLoading = null; throw e; }
}
function mfMaskFromSeg(){
  const raw = MF.segRaw; if(!raw) return; const cut = +$('mfCut').value / 100 * 255, grow = +$('mfGrow').value * MF.w / 384;
  const t = mfCv(MF.w, MF.h), y = t.getContext('2d'), id = y.createImageData(MF.w, MF.h);
  for(let i = 0; i < raw.length; i++){ const v = raw[i], a = v >= cut ? 255 : Math.max(0, 255 - (cut - v) * 6); id.data[i * 4 + 3] = a; } y.putImageData(id, 0, 0);
  const m = MF.mask.getContext('2d'); m.globalCompositeOperation = 'copy'; m.globalAlpha = 1;
  if(grow){ m.clearRect(0, 0, MF.w, MF.h); m.globalCompositeOperation = grow > 0 ? 'source-over' : 'source-over'; const r = Math.abs(grow);
    if(grow > 0){ for(let a = 0; a < 6.28; a += .52) m.drawImage(t, Math.cos(a) * r, Math.sin(a) * r); }
    else { m.drawImage(t, 0, 0); m.globalCompositeOperation = 'destination-in'; for(let a = 0; a < 6.28; a += .52) m.drawImage(t, Math.cos(a) * r, Math.sin(a) * r); } }
  else m.drawImage(t, 0, 0);
  m.globalCompositeOperation = 'source-over'; MF.hasMask = true; mfApply(true);
}
$('mfAuto').addEventListener('click', async () => {
  if(!mfLoadBase()) return; const T = t => (window.__i18n ? window.__i18n.tr(t) : t); $('mfAuto').disabled = true; $('mfMsg').textContent = T('Looking for the subject… (first time: loading ≈ 6 MB)');
  try{ const ss = await mfSegmenter(); ss.setOptions({modelSelection: +$('mfModel').value}); let res = null; ss.onResults(r => { res = r; }); await ss.send({image: MF.base});
    if(!res || !res.segmentationMask) throw new Error('no mask');
    const t = mfCv(MF.w, MF.h), y = t.getContext('2d', {willReadFrequently: true}); y.drawImage(res.segmentationMask, 0, 0, MF.w, MF.h); const d = y.getImageData(0, 0, MF.w, MF.h).data, raw = new Uint8Array(MF.w * MF.h);
    let sum = 0; for(let i = 0; i < raw.length; i++){ raw[i] = Math.max(d[i * 4], d[i * 4 + 3]); sum += raw[i]; }
    MF.segRaw = raw; mfMaskFromSeg(); MF.tool = 'subj'; $('mfTools').querySelectorAll('[data-t]').forEach(o => o.classList.toggle('active', o.dataset.t === 'subj')); mfShow();
    $('mfMsg').textContent = sum / raw.length < 3 ? T('No person found. Paint the subject with 🖌, or try "People, wider".') : T('Subject found. Fix the edges with 🖌 Paint subject and ✂️ Paint background.');
  }catch(e){ $('mfMsg').textContent = T('The AI could not run here') + ' (' + errStr(e) + '). ' + T('Paint the subject with 🖌 instead.'); log('Mask & Fawn AI: ' + errStr(e), 'err'); }
  $('mfAuto').disabled = false;
});
/* the other picture: a photo, or one from the Roll */
function mfRollPic(it){ if(it.src && it.src.el) return it.src.el; if(it.mono && it.w){ const c = mfCv(it.w, it.h), x = c.getContext('2d'), id = x.createImageData(it.w, it.h); for(let i = 0; i < it.mono.length; i++){ const v = it.mono[i] ? 0 : 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; } x.putImageData(id, 0, 0); return c; } return it.thumb || null; }
function mfRollRender(){ const box = $('mfRoll'); box.innerHTML = ''; historyQueue.slice(0, 18).forEach(it => { if(!it.thumb) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'mf-th'; const c = it.thumb.cloneNode ? it.thumb : null;
    const im = document.createElement('canvas'); im.width = it.thumb.width; im.height = it.thumb.height; im.getContext('2d').drawImage(it.thumb, 0, 0); b.appendChild(im);
    b.addEventListener('click', () => { MF.other = mfRollPic(it); box.querySelectorAll('.mf-th').forEach(o => o.classList.toggle('active', o === b)); mfApply(true); }); box.appendChild(b); });
  if(!box.children.length){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'Your Roll is empty: pick a photo instead.'; box.appendChild(p); } }
$('mfOtherFile').addEventListener('click', () => $('mfOtherIn').click());
$('mfOtherIn').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if(!f) return; const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { MF.other = im; mfApply(true); }; im.src = u; });
MOD_ON.tabMaskCard = () => !!(src && src.mod === 'maskfawn'); addModSwitch('tabMaskCard');
document.querySelector('#tabMaskCard > .tab-toggle').addEventListener('click', () => setTimeout(() => { if(!$('tabMaskCard').classList.contains('open')) return; if(mfLoadBase()){ MF.lastOut = mfCompose(); mfShow(); if(MF.hasMask || Object.values(MF.maps).some(m => m && m.used)) mfApply(true); } }, 40));
['mfSize', 'mfStr', 'mfGrow', 'mfCut'].forEach(id => $(id).addEventListener('change', () => { if($('tabMaskCard').classList.contains('open') && !(src && src.mod === 'maskfawn') && (MF.hasMask || Object.values(MF.maps).some(m => m && m.used))) mfApply(true); }));   /* V1.8.4: sliders work again after OFF */

/* Ideas: the approved community ideas under the built-in ones */
{ const _cr3 = commRender; commRender = function(){ const r = _cr3.apply(this, arguments);
  if(COMM.gallery === 'ideas' && COMM.store.name === 'cloud'){ const tok = COMM.tok; (async () => { try{ const sb = await cloud();
      const rows = sbOk(await sb.from('suggestions').select('author,title,body,jump,created_at').eq('category', 'ideas').order('created_at', {ascending: false}).limit(30)) || [];
      if(tok !== COMM.tok || !rows.length) return; const list = $('commList'), h = document.createElement('p'); h.className = 'label'; h.textContent = '👥 From the community'; list.appendChild(h);
      rows.forEach(x => { const c = document.createElement('div'); c.className = 'card comm-card idea-card'; c.innerHTML = '<p class="label"></p><p class="c-bb"></p><span class="comm-by"></span>';
        c.querySelector('.label').textContent = x.title; c.querySelector('.c-bb').textContent = x.body || ''; c.querySelector('.comm-by').textContent = 'by ' + x.author;
        if(x.jump){ const go = pillBtn('▶ Take me there'); go.classList.add('idea-go', 'cap-start'); go.addEventListener('click', () => jumpApply(x.jump)); c.appendChild(go); }
        list.appendChild(c); }); }catch(_){} })(); }
  return r; }; }

