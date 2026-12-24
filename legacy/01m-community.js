'use strict';
/* ---------- Community: Art, Gifts, Gatherings, Ideas ----------
   Backend is pluggable. Today: COMM_LOCAL (IndexedDB on this phone). A server backend (shared by everyone) needs the owner's go-ahead. */
const COMM_LOCAL = {
  name: 'local',
  db(){ return new Promise((res, rej) => { const r = indexedDB.open('fotita-community', 1); r.onupgradeneeded = () => { r.result.createObjectStore('posts', {keyPath: 'id'}); r.result.createObjectStore('mine', {keyPath: 'id'}); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async tx(store, mode, fn){ const d = await this.db(); return new Promise((res, rej) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => res(q && 'readyState' in q ? q.result : q); t.onerror = () => rej(t.error); }); },
  async list(g, o){ o = o || {}; let all = (await this.tx('posts', 'readonly', s => s.getAll()) || []).filter(p => p.gallery === 'art' || p.gallery === 'gift');
    if(o.fav){ const keep = []; for(const p of all){ const m = await this.mine(p.id) || {}; if(m.liked) keep.push(p); } all = keep; }
    if(o.tag) all = all.filter(p => (p.mods || '').toLowerCase().includes(o.tag.toLowerCase()));
    if(o.since) all = all.filter(p => (p.created || 0) >= o.since);
    all.sort(o.sort === 'top' ? (a, b) => (b.likes || 0) - (a.likes || 0) || b.created - a.created : (a, b) => b.created - a.created);
    return all.slice(o.offset || 0, (o.offset || 0) + (o.limit || 24)); },
  post(p){ return this.tx('posts', 'readwrite', s => s.put(p)); },
  async get(id){ return this.tx('posts', 'readonly', s => s.get(id)); },
  async mine(id){ return this.tx('mine', 'readonly', s => s.get(id)); },
  async setMine(id, v){ return this.tx('mine', 'readwrite', s => s.put(Object.assign({id}, v))); },
  async like(id){ const m = await this.mine(id) || {}; const p = await this.get(id); if(!p) return; const on = !m.liked; p.likes = Math.max(0, (p.likes || 0) + (on ? 1 : -1)); await this.post(p); await this.setMine(id, Object.assign(m, {liked: on})); return p; },
  async report(id, why){ const m = await this.mine(id) || {}; const p = await this.get(id); if(!p) return; if(!m.reported){ p.reports = (p.reports || 0) + 1; await this.post(p); } await this.setMine(id, Object.assign(m, {reported: true, why})); return p; },
  async remove(id){ return this.tx('posts', 'readwrite', s => s.delete(id)); }
};
const COMM = {store: COMM_LOCAL, gallery: 'art', share: null, photo: null};
/* V1.7.3: a classic word filter for names and public profile text (not perfect; reports and admins do the rest) */
const BAD_WORDS = ['fuck', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'nigg', 'fag', 'retard', 'rape', 'nazi', 'hitler', 'porn', 'dick', 'pussy', 'cock', 'kike', 'spic', 'chink', 'tranny', 'sex', 'nude', 'kill', 'putain', 'salope', 'connard', 'encule', 'pute', 'merde'];
function badWords(t){ const x = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[0@]/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/[4]/g, 'a').replace(/[5$]/g, 's').replace(/[^a-z]/g, ''); return BAD_WORDS.some(w => x.includes(w)); }
const IDEAS = [
  {t: 'Party photomaton', s: 'A booth guests run themselves.', steps: ['Open 🤳 Selfomaton, pick "Booth strip ×3".', 'Type the party name as caption.', 'Wait between prints: 20 s.', 'Tap Ready. Guests tap PRINT ME.', 'Stick the strips on a wall as a guest book.'], need: 'Phone on a stand, printer, 2 paper rolls'},
  {t: 'Kids gathering', s: 'Stickers and cut-outs for small artists.', steps: ['Selfomaton in "Cut-out sticker" mode.', 'Each kid takes a photo.', 'Cut along the thick outline.', 'Glue on paper, draw a world around it.', 'Print cat-eye stickers from Zine Maker for everyone.'], need: 'Scissors, glue sticks, paper, crayons'},
  {t: 'Portrait gifts', s: 'Photograph people, give them the print.', steps: ['Look: High-key portrait, Polaroid frame.', 'Ask before you shoot.', 'Write their name as the caption.', 'Print and hand it over.', 'Share to Gifts (if they agree).'], need: 'A bag for the printer, spare paper'},
  {t: 'Mandala together', s: 'One round artwork made by everyone.', steps: ['Draw a big circle on a table sheet.', 'Everyone prints a small detail (a hand, an eye, a leaf).', 'Arrange the prints in rings from the centre.', 'Repeat the same image around each ring.', 'Photograph the result: share to Gatherings.'], need: 'Big paper, tape, a centre object'},
  {t: 'Photowalk', s: 'Walk slowly, print as you go, leave a trail of pictures.', steps: ['Pick a route of about 1 hour with friends.', 'Every 10 minutes, everyone takes one photo.', 'Print on the spot and tape the print where it was taken, or keep them in a little book.', 'At the end, lay all the prints out in walking order.'], need: 'Charged phone and printer, a roll of paper, tape.'},
  {t: 'Crops', s: 'Crop hard on one picture and see what appears.', steps: ['Take one busy photo (a market, a messy desk, a crowd).', 'Use ⬚ Crop to zoom into tiny corners: 5 different crops.', 'Print all 5 side by side with the full photo.', 'Ask people to guess where each crop comes from.'], need: 'One detailed photo, curiosity.'},
  {t: 'Cheap macro', s: 'A magnifying glass (or your glasses) on the camera = macro lens.', steps: ['Hold a magnifying glass or reading glasses in front of the phone lens.', 'Get very close to a leaf, a fabric, an eye, a coin.', 'Move slowly until it is sharp, then take the photo.', 'Print with a high-contrast look: tiny worlds become huge.'], need: 'A magnifying glass or glasses, steady hands.'},
  {t: 'Festival gifting', s: 'Give strangers a little print at a festival or gathering.', steps: ['Ask: "Can I take your portrait and give you the print?"', 'Use a frame with the event name and date.', 'Print and hand it over right away.', 'Never post someone\'s face without their OK.'], need: 'Printer, extra paper rolls, a smile.'},
  {t: 'Texture hunt', s: 'Collect 12 textures and make a sample sheet.', steps: ['Photograph bark, brick, fabric, water, rust, skin of fruit…', 'Use the same look for all of them.', 'Make a sticker sheet or a 12-picture collage.', 'Swap sheets with friends.'], need: 'A neighbourhood, 30 minutes.'},
  {t: 'Postcard chain', s: 'Mail a print, ask the next person to add one and pass it on.', steps: ['Print a picture and glue it on a card.', 'Write: "add a print and send me on".', 'Mail it to a friend in another city.', 'After 5 stops, it comes back to you.'], need: 'Cards, stamps, patient friends.'},
  {t: 'Print swap', s: 'Everyone brings prints, everyone leaves with someone else\'s.', steps: ['Ask each person to bring 5 small prints.', 'Lay them all on a table.', 'Take turns picking one that is not yours.', 'Sign the back of each print.'], need: 'A table, a group, prints.'},
  {t: 'Golden-hour silhouettes', s: 'Strong backlight makes perfect thermal shapes.', steps: ['Go out 30 minutes before sunset.', 'Put people or objects between you and the sun.', 'Use a high-contrast look (Bold, Halftone).', 'Print a series of 6 silhouettes as a strip.'], need: 'Sunset, a clear horizon.'},
  {t: 'One-minute portraits', s: 'A portrait studio where every portrait takes one minute.', steps: ['Set a chair and a plain wall.', 'Kitchen timer: 1 minute per person, no retakes.', 'Print immediately, write the name and time on it.', 'Hang them in a line: the day\'s visitors.'], need: 'A chair, a wall, a timer.'},
  {t: 'Collage day', s: 'Bring images you love, print, cut, glue.', steps: ['Ask people to bring photos on their phones.', 'Library → Collage → Cut out.', 'Print with a thick outline.', 'Cut, mix, glue on one shared board.', 'Make a zine with the leftovers.'], need: 'Scissors, glue, a board or a notebook'}
];
function ideaOnePager(idea){
  const c = document.createElement('canvas'); c.width = W; c.height = 760;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#000'; x.strokeStyle = '#000';
  const mono = (px, b) => (b ? 'bold ' : '') + px + 'px Courier New, monospace';
  x.fillRect(0, 0, W, 58); x.fillStyle = '#fff'; x.font = mono(14, true); x.textAlign = 'center'; x.fillText('FOTITAS · HOW TO', W / 2, 22); x.font = mono(24, true); x.fillText(idea.t.toUpperCase(), W / 2, 48, W - 20);
  x.fillStyle = '#000'; x.textAlign = 'left'; x.font = mono(15, false);
  const wrap = (t, y, max, lh) => { const words = t.replace(/\p{Extended_Pictographic}\uFE0F?\s?/gu, '').split(' '); let line = ''; for(const w of words){ const tt = line ? line + ' ' + w : w; if(x.measureText(tt).width > max){ x.fillText(line, 22, y); y += lh; line = w; } else line = tt; } if(line){ x.fillText(line, 22, y); y += lh; } return y; };
  let y = wrap(idea.s, 88, W - 44, 20) + 8;
  idea.steps.forEach((st, i) => {
    x.beginPath(); x.arc(34, y + 4, 13, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff'; x.font = mono(16, true); x.textAlign = 'center'; x.fillText(String(i + 1), 34, y + 10);
    x.fillStyle = '#000'; x.textAlign = 'left'; x.font = mono(15, false);
    const save = 22; x.save(); x.translate(34, 0); y = wrap(st, y + 9, W - 80, 20) + 14; x.restore();
  });
  const top = y;
  x.font = mono(13, true); x.fillText('YOU NEED', 26, y + 22); x.font = mono(14, false);
  x.save(); x.translate(4, 0); y = wrap(idea.need, y + 44, W - 60, 18); x.restore();
  x.setLineDash([6, 5]); x.lineWidth = 2; x.strokeRect(14, top, W - 28, y - top + 4); x.setLineDash([]);
  y += 30; x.textAlign = 'center'; x.font = mono(13, false); x.fillText('Print · share · together', W / 2, y);
  const out = document.createElement('canvas'); out.width = W; out.height = y + 20; out.getContext('2d').drawImage(c, 0, 0); return out;
}
function commSettingsText(){
  const f = collectForm(), look = (typeof LOOK_NAMES !== 'undefined' && LOOK_NAMES[currentLookKey]) || currentLookKey || 'custom';
  const bits = ['Mode: ' + ((src && MOD_LABEL[src.mod]) || 'Photo'), 'Look: ' + look];
  if(f.br && +f.br) bits.push('Bright ' + f.br); if(f.ct && +f.ct) bits.push('Contrast ' + f.ct);
  if(f.frame && f.frame !== 'none') bits.push('Frame ' + f.frame); if(selectedStrips > 1) bits.push('Poster ×' + selectedStrips);
  return bits.join(' · ');
}
async function commOpenShare(){
  const g = COMM.gallery = 'art';
  if(!ACCT.user || (COMM.store.name === 'cloud' && !CLOUD.user)){ log(COMM.store.name === 'cloud' ? 'Sign in to your FOTITAS account (👤) to share with the community.' : 'Sign in (👤) to share with the community.', 'err'); acctShow(); return; }
  if(!(await agreeHas()) && !(await agreeAsk())){ log('Sharing needs the agreement. Nothing was shared.', 'warn'); return; }
  $('commShareTitle').textContent = 'Share to Art';
  $('commMsg').textContent = ''; $('commRules').checked = false; $('commCaption').value = '';
  COMM.mods = activeModNames(); $('commModsLine').textContent = COMM.mods ? 'Made with ' + COMM.mods + ' · ' + commDate(Date.now()) : commDate(Date.now());
  COMM.photo = null; $('commSharePreview').innerHTML = '';
  {
    if(COMM.zineDraft && COMM.zineDraft.kind === 'fotitas-zine'){
      const im=document.createElement('img');im.className='comm-img';im.src=COMM.zineDraft.pages[0];im.alt='Zine cover';$('commSharePreview').appendChild(im);
      $('commCaption').value=COMM.zineDraft.title;
    }else if(!last){ $('commMsg').textContent = 'Make something first, then come back to share it.'; }
    else { const c = monoToCanvas(last); c.className = 'comm-img'; $('commSharePreview').appendChild(c); }
  }
  $('commShareBox').hidden = false;
}
async function commPost(){
  const g = COMM.gallery;
  if(!$('commRules').checked){ $('commMsg').textContent = 'Please confirm you may share it.'; return; }
  let image, gift = null, settings = '';
  if(COMM.zineDraft && COMM.zineDraft.kind === 'fotitas-zine' && g !== 'gathering'){
    image=COMM.zineDraft.pages[0];gift=COMM.zineDraft;settings='8-page zine · flip to read';
  } else {
    if(!last){ $('commMsg').textContent = 'Nothing to share yet.'; return; }
    const c = monoToCanvas(last); image = (c.height > 2400 ? fitCanvas(c, 2400) : c).toDataURL('image/png'); settings = commSettingsText();
    /* V1.7.3: the final picture only; the original photo and settings are never uploaded */
  }
  const p = {id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), gallery: g, author: ACCT.user.display, authorKey: ACCT.user.key,
    caption: $('commCaption').value.trim(), settings, mods: COMM.mods || '', image, gift, likes: 0, reports: 0, created: Date.now()};
  $('btnCommPost').disabled = true; $('commMsg').textContent = COMM.store.name === 'cloud' ? 'Uploading…' : '';
  try{ await COMM.store.post(p); $('btnCommPost').disabled = false; log('Shared to Art.', 'ok'); COMM.zineDraft=null; $('commShareBox').hidden = true; commRender(); }
  catch(e){ $('btnCommPost').disabled = false; $('commMsg').textContent = 'Could not share: ' + errStr(e); }
}
function commOpen(){ $('commPage').hidden = false; document.body.classList.add('comm-open'); window.scrollTo(0, 0); commRender(); }
function commClose(){ $('commPage').hidden = true; document.body.classList.remove('comm-open'); }
$('btnCommunity').addEventListener('click', commOpen);
$('btnCommBack').addEventListener('click', commClose);
$('commTabs').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if(!b) return; COMM.gallery = b.dataset.g; $('commTabs').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b)); commRender(); });
$('commSort').addEventListener('change', commRender);
/* ====================== V1.7.3 (Dec 7): Community 2 — Art · Museum · Ideas · Favorites · Vote ====================== */
const COMM_PAGE = 24;
COMM.view = (() => { try{ if(!localStorage.getItem('fotitasCommView180')){ localStorage.setItem('fotitasCommView180', '1'); localStorage.setItem('fotitasCommView', 'tiny'); } return localStorage.getItem('fotitasCommView') || 'tiny'; }catch(_){ return 'tiny'; } })();   /* V1.8.0: tiny by default */
COMM.items = []; COMM.offset = 0; COMM.done = false; COMM.loading = false;
function commDate(t){ try{ return new Date(t).toLocaleDateString(undefined, {month: 'short', year: 'numeric'}); }catch(_){ return ''; } }
function activeModNames(){
  const out = [];
  try{ Object.keys(MOD_ON).forEach(id => { const c = $(id); if(!c || c.hidden || id === 'tabFrameCard') return; let on = false; try{ on = MOD_ON[id](); }catch(_){} if(!on) return; const m = MODS.find(x => x.id === id); out.push(m ? m.name : ((c.querySelector('.tn') || c).textContent || '').trim()); }); }catch(_){}   /* Dec 9b: every mod that is ON tags the picture */
  try{ if($('frame').value !== 'none') out.push('Frame: ' + ($('frame').selectedOptions[0] || {}).textContent); }catch(_){}
  document.querySelectorAll('#lfGrid>.tab-card, #tabGrid>.tab-card').forEach(c => {
    const d = c.querySelector('.tab-toggle .tab-dot'); if(!d || !d.classList.contains('on') || c.hidden) return;
    const t = (c.querySelector('.chev') || {}).textContent || ''; out.push(t.replace(/[\p{Extended_Pictographic}️]/gu, '').trim());
  });
  const look = (typeof LOOK_NAMES !== 'undefined' && LOOK_NAMES[currentLookKey]) || '';
  if(look && currentLookKey !== 'off') out.unshift('Look: ' + look);
  for(let i = out.length - 1; i >= 0; i--) if(out.indexOf(out[i]) !== i) out.splice(i, 1);
  if(src && src.mod && typeof MOD_LABEL !== 'undefined' && MOD_LABEL[src.mod] && !out.includes(MOD_LABEL[src.mod])) out.push(MOD_LABEL[src.mod]);
  return out.filter(Boolean).join(' · ').slice(0, 200);
}
/* Add to my Roll = the final picture only (never the settings or the original photo underneath) */
async function commToRoll(url){
  if(!memAllow(MEM_ITEM_EST, 'this picture')) return;
  const b = await (await fetch(url)).blob(), c = await blobToCanvas(b);
  if(stream) stopCam(); src = {el: c, w: c.width, h: c.height, mod: 'community'}; rot = 0; mirror = false; draw(); if(last) saveToHistory(last);
  log('Added to your Roll (the final picture only).', 'ok');
}
function commReportPicker(row, p, done){
  if(row.querySelector('.comm-why')) return;
  const box = document.createElement('div'); box.className = 'comm-why';
  const lab = document.createElement('span'); lab.textContent = 'Why?'; box.appendChild(lab);
  [['spam', 'Spam'], ['nudity', 'Nudity'], ['hate', 'Hate'], ['other', 'Other']].forEach(([k, t]) => {
    const b = pillBtn(t, 'comm-report'); b.addEventListener('click', async () => { try{ await COMM.store.report(p.id, k); done(); }catch(e){ log('Report: ' + errStr(e), 'err'); } }); box.appendChild(b);
  });
  const x = pillBtn('✕'); x.addEventListener('click', () => box.remove()); box.appendChild(x);
  row.after(box);
}
function commCard(p, mine){
  const cloudComm = COMM.store.name === 'cloud';
  const card = document.createElement('div'); card.className = 'card comm-card'; card.dataset.id = p.id;
  const isZine = !!(p.gift && p.gift.kind === 'fotitas-zine' && Array.isArray(p.gift.pages) && p.gift.pages.length === 8);
  const img = document.createElement('img'); img.loading = 'lazy'; img.src = isZine ? p.gift.pages[0] : p.image; img.alt = p.caption || 'Community picture'; img.className = 'comm-img';
  if(isZine){
    let page = 0; const nav = document.createElement('div'); nav.className = 'comm-zine-nav';
    const prev = pillBtn('←'), next = pillBtn('→'), count = document.createElement('span');
    const paint = () => { img.src = p.gift.pages[page]; count.textContent = (page + 1) + ' / 8'; };
    prev.addEventListener('click', () => { page = Math.max(0, page - 1); paint(); }); next.addEventListener('click', () => { page = Math.min(7, page + 1); paint(); });
    card.appendChild(img); nav.append(prev, count, next); card.appendChild(nav); paint();
  } else card.appendChild(img);
  const meta = document.createElement('div'); meta.className = 'comm-meta';
  meta.innerHTML = '<b></b><span class="comm-by"></span><span class="comm-settings"></span>';
  meta.querySelector('b').textContent = p.caption || '';
  const by = meta.querySelector('.comm-by'); by.textContent = 'by ' + (p.author || 'someone') + ' · ' + commDate(p.created);
  if(p.authorId && typeof profileOpen === 'function'){ by.classList.add('comm-author'); by.addEventListener('click', () => profileOpen(p.authorId)); }
  meta.querySelector('.comm-settings').textContent = p.mods ? 'Made with ' + p.mods : (p.settings || '');
  card.appendChild(meta);
  const row = document.createElement('div'); row.className = 'row comm-actions';
  /* like: update in place (no reload, the list never jumps) */
  const like = pillBtn('♥ ' + (p.likes || 0)); like.classList.toggle('active', !!mine.liked);
  like.addEventListener('click', async () => {
    if(like.disabled) return; like.disabled = true;
    try{ await COMM.store.like(p.id); mine.liked = !mine.liked; p.likes = Math.max(0, (p.likes || 0) + (mine.liked ? 1 : -1));
      if(COMM.store.cache && COMM.store.cache[p.id]) COMM.store.cache[p.id].liked = mine.liked;
      like.textContent = '♥ ' + p.likes; like.classList.toggle('active', mine.liked); }
    catch(e){ log('Like: ' + errStr(e), 'err'); if(cloudComm && !CLOUD.user) acctShow(); }
    like.disabled = false;
  });
  row.appendChild(like);
  if(!isZine && p.image){ const imp = pillBtn('⤓ Roll'); imp.title = 'Add the final picture to my Roll'; imp.addEventListener('click', () => commToRoll(p.image).catch(e => log('Roll: ' + errStr(e), 'err'))); row.appendChild(imp); }
  const own = (ACCT.user && p.authorKey === ACCT.user.key) || (CLOUD.user && p.authorId === CLOUD.user.id);
  if(!own){
    const rep = pillBtn('⚑', 'comm-report'); rep.title = 'Report';
    rep.addEventListener('click', () => commReportPicker(row, p, () => { card.remove(); log(cloudComm ? 'Reported. Hidden for you; reports go to the admins.' : 'Reported and hidden for you.', 'ok'); }));
    row.appendChild(rep);
    if(COMM.store.block && p.authorId){ const blk = pillBtn('🚫', 'comm-report'); blk.title = 'Block this person';
      armed(blk, 'Block?', async () => { try{ await COMM.store.block(p.authorId); log('Blocked ' + (p.author || 'that person') + ': you will not see their posts.', 'ok'); commRender(); }catch(e){ log('Block: ' + errStr(e), 'err'); } }); row.appendChild(blk); }
  } else {
    if(COMM.store.setGallery){ const gal = pillBtn(p.inGallery ? '★' : '☆'); gal.title = 'My gallery'; gal.classList.toggle('active', !!p.inGallery); gal.addEventListener('click', async () => { try{ await COMM.store.setGallery(p.id, !p.inGallery); p.inGallery = !p.inGallery; gal.textContent = p.inGallery ? '★' : '☆'; gal.classList.toggle('active', p.inGallery); }catch(e){ log('Gallery: ' + errStr(e), 'err'); } }); row.appendChild(gal); }
    const del = pillBtn('🗑'); del.title = 'Delete my post'; armed(del, 'Delete?', async () => { try{ await COMM.store.remove(p.id); card.remove(); }catch(e){ log('Delete: ' + errStr(e), 'err'); } }); row.appendChild(del);
  }
  card.appendChild(row);
  return card;
}
async function commLoadMore(){
  if(COMM.loading || COMM.done) return; COMM.loading = true;
  const list = $('commList'), g = COMM.gallery, tok = COMM.tok;
  try{
    const sv = $('commSort').value, since = sv === 'topw' ? Date.now() - 7 * 864e5 : sv === 'topm' ? Date.now() - 30 * 864e5 : 0;   /* V1.8.0: most liked this week / month / ever */
    const page = await COMM.store.list(g === 'favs' ? 'art' : g, {offset: COMM.offset, limit: COMM_PAGE, fav: g === 'favs', sort: sv.startsWith('top') ? 'top' : 'new', since, tag: $('commTag').value});
    if(tok !== COMM.tok || !$('commMore')){ COMM.loading = false; return; }   /* the tab changed while loading */
    COMM.offset += page.length; if(page.length < COMM_PAGE) COMM.done = true;
    for(const p of page){
      if(tok !== COMM.tok) break;
      let m = {}; try{ m = await COMM.store.mine(p.id) || {}; }catch(_){}
      if(m.reported || (p.reports || 0) >= 3) continue;
      list.insertBefore(commCard(p, m), $('commMore'));
    }
    if(!list.querySelector('.comm-card')){ const e = document.createElement('p'); e.className = 'bhint'; e.textContent = g === 'favs' ? 'Nothing here yet: tap ♥ on pictures you love.' : 'Nothing here yet. Be the first: make something and tap ＋ Share.'; list.insertBefore(e, $('commMore')); }
  }catch(e){ const t = document.createElement('p'); t.className = 'bhint'; t.textContent = 'Community unavailable: ' + errStr(e); list.insertBefore(t, $('commMore')); COMM.done = true; }
  if($('commMore')) $('commMore').hidden = COMM.done || COMM.view === 'infinite'; COMM.loading = false;
}
let commIO = null;
async function commRender(){
  COMM.tok = (COMM.tok || 0) + 1;
  if(COMM.gallery === 'chal'){ COMM.gallery = 'ideas'; COMM.ideasSub = 'chal'; }   /* V1.8.4: Ideas and Challenges share one tab */
  const g = COMM.gallery, list = $('commList'); list.innerHTML = '';
  { const sw = $('ideasSwitch'); if(sw){ sw.hidden = g !== 'ideas'; sw.querySelectorAll('[data-is]').forEach(b => b.classList.toggle('active', b.dataset.is === (COMM.ideasSub || 'ideas'))); } }
  ['adminPanel', 'votePanel', 'museumPanel', 'chalPanel'].forEach(id => $(id).hidden = true); musPreviewStop();
  $('commShareBox').hidden = true; list.hidden = false;
  $('commTabs').querySelectorAll('[data-g]').forEach(b => b.classList.toggle('active', b.dataset.g === g));
  $('commWho').textContent = ACCT.user ? '👤 ' + ACCT.user.display : 'not signed in';
  const cloudComm = COMM.store.name === 'cloud', feed = g === 'art' || g === 'favs';
  $('commTools').hidden = !feed; $('commNote').hidden = g === 'ideas' || g === 'admin';
  $('btnCommShare').hidden = g !== 'art';
  $('commNote').textContent = cloudComm ? (CLOUD.user ? 'Shared with everyone using FOTITAS (public domain, CC0). Be kind: report or block anything that is not OK.' : 'Shared with everyone using FOTITAS. Sign in (👤) to post, like, report or block.') : 'Preview: posts are saved on this phone only.';
  if(g === 'admin'){ list.hidden = true; $('adminPanel').hidden = false; return adminRender(); }
  if(g === 'chal'){ list.hidden = true; $('commNote').hidden = true; const cb = $('chalBox'); if(cb && cb.parentNode !== $('chalPanel')) $('chalPanel').appendChild(cb); if(cb) cb.hidden = false; $('chalPanel').hidden = false; return; }   /* Dec 9: challenges live in Community */
  if(g === 'cmods') return cmodsRender(list);
  if(g === 'vote'){ list.hidden = true; $('votePanel').hidden = false; if(typeof voteRender === 'function') voteRender(); return; }
  if(g === 'museum'){ list.hidden = true; $('museumPanel').hidden = false; $('musClkRow').hidden = !$('musClock').checked; musTagsRender(); musHideRender(); musPreviewStart(true); return; }
  if(g === 'ideas' && COMM.ideasSub === 'chal'){ list.hidden = true; $('commNote').hidden = true; const cb = $('chalBox'); if(cb && cb.parentNode !== $('chalPanel')) $('chalPanel').appendChild(cb); if(cb) cb.hidden = false; $('chalPanel').hidden = false; return; }
  if(g === 'ideas'){
    list.className = 'comm-list ideas-list';   /* V1.8.4: its own layout (it kept the Art "tiny" columns: text was cut) */
    IDEAS.forEach(idea => {
      const card = document.createElement('div'); card.className = 'card comm-card idea-card';
      card.innerHTML = '<p class="label"></p><p class="idea-s"></p><ol></ol><p class="bhint"></p>';
      card.querySelector('.label').textContent = idea.t; card.querySelector('.idea-s').textContent = idea.s; card.querySelector('.bhint').textContent = 'You need: ' + idea.need;
      idea.steps.forEach(st => { const li = document.createElement('li'); li.textContent = st; card.querySelector('ol').appendChild(li); });
      const b = pillBtn('🖨 Print the 1-pager');
      b.addEventListener('click', () => { const c = ideaOnePager(idea); src = {el: c, w: c.width, h: c.height, mod: 'zine'}; commClose(); schedule(); log('1-pager ready: ' + idea.t + '. Tap Print.', 'ok'); });
      card.appendChild(b); list.appendChild(card);
    });
    return;
  }
  list.className = 'comm-list comm-view-' + COMM.view;
  COMM.offset = 0; COMM.done = false; COMM.loading = false;
  const more = pillBtn('Show more'); more.id = 'commMore'; more.hidden = true; more.addEventListener('click', commLoadMore); list.appendChild(more);
  if(commIO) commIO.disconnect();
  if(COMM.view === 'infinite' && 'IntersectionObserver' in window){ commIO = new IntersectionObserver(es => { if(es.some(e => e.isIntersecting)) commLoadMore(); }, {rootMargin: '600px'}); commIO.observe(more); more.hidden = false; more.style.visibility = 'hidden'; }
  await commLoadMore();
}
$('commView').value = COMM.view;
$('commView').addEventListener('change', () => { COMM.view = $('commView').value; try{ localStorage.setItem('fotitasCommView', COMM.view); }catch(_){} commRender(); });

/* ---------- Museum: full screen, one picture every few seconds ---------- */
/* ---------- Museum (V1.8.0 rewrite): two picture layers so every change animates (owner: only the first slide moved),
   real fade / slide / slow zoom, show-only tags you switch on and off, 6 clocks with a backing, and a live mini preview. ---------- */
const MUS = {items: [], i: 0, t: 0, playing: true, hideT: 0, clk: 0, prev: {items: [], i: 0, t: 0, clk: 0}};
function musOpts(){ return {fit: $('musFit').value, fx: $('musFx').value, orient: $('musOrient').value, bw: $('musBW').checked, bg: $('musBg').value, info: $('musInfo').checked,
  clock: $('musClock').checked, clkType: $('musClkType').value, clkBack: $('musClkBack').value, speed: (+$('musSpeed').value || 5)}; }
const MUS_DARK = new Set(['#0d0d0d', 'velvet', 'wood', 'night', 'concrete']);
function musApply(root, o){
  root.dataset.fit = o.fit; root.dataset.fx = o.fx; root.dataset.orient = o.orient; root.classList.toggle('mus-bw', o.bw);
  root.dataset.bg = o.bg.startsWith('#') ? '' : o.bg; root.style.background = o.bg.startsWith('#') ? o.bg : ''; root.style.backgroundImage = o.bg === 'custom' && MUS.bgImg ? 'url(' + MUS.bgImg + ')' : '';
  const cap = root.querySelector('.mus-cap'); if(cap){ cap.style.color = MUS_DARK.has(o.bg) || (o.bg === 'custom') ? '#eee' : '#222'; cap.hidden = !o.info; }
}
/* show item p in root (cross-over between the two layers) */
function musShow(root, p, o){
  const stage = root.querySelector('.mus-stage'); if(!stage || !p) return;
  const n = new Image();
  n.onload = () => {
    const old = [...stage.querySelectorAll('img.mus-pic')];
    n.className = 'mus-pic enter-' + o.fx; stage.appendChild(n);
    void n.offsetWidth;   /* commit the start state, so the transition really runs every time */
    n.classList.remove('enter-' + o.fx); n.classList.add('on');
    if(o.fx === 'zoom'){ n.style.animationDuration = (o.speed + 1.5) + 's'; n.classList.add('kb'); }
    old.forEach(e => { e.classList.remove('on'); e.classList.add('leave-' + o.fx); setTimeout(() => e.remove(), o.fx === 'cut' ? 0 : 1300); });
  };
  n.src = p.image;
  const cap = root.querySelector('.mus-cap'); if(cap) cap.textContent = (p.caption ? '“' + p.caption + '” · ' : '') + (p.author || '') + (p.created ? ' · ' + commDate(p.created) : '');
}
/* clocks: digital, digital + seconds, quartz (ticking second hand), minimal hands, words, flip */
const MUS_WORDS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
function musClockDraw(root, o){
  let ck = root.querySelector('.mus-clock'); if(!o.clock){ if(ck) ck.hidden = true; return; }
  if(!ck){ ck = document.createElement('div'); ck.className = 'mus-clock'; root.appendChild(ck); }
  ck.hidden = false; ck.className = 'mus-clock back-' + o.clkBack + ' type-' + o.clkType + (root.classList.contains('mus-mini') ? ' mini' : '');
  const d = new Date(), h = d.getHours(), m = d.getMinutes(), s = d.getSeconds(), pad = x => String(x).padStart(2, '0');
  if(o.clkType === 'bedside' || o.clkType === 'lcd'){ musSevenSeg(ck, o, h, m, s); return; }
  if(o.clkType === 'digital' || o.clkType === 'digsec'){ ck.textContent = pad(h) + ':' + pad(m) + (o.clkType === 'digsec' ? ':' + pad(s) : ''); return; }
  if(o.clkType === 'flip'){ ck.innerHTML = [pad(h), pad(m)].map(t => '<b>' + t[0] + '</b><b>' + t[1] + '</b>').join('<i>:</i>'); return; }
  if(o.clkType === 'words'){ const mm = Math.round(m / 5) * 5, hh = (h + (mm > 30 ? 1 : 0)) % 12, nm = {0: '', 5: 'five past', 10: 'ten past', 15: 'quarter past', 20: 'twenty past', 25: 'twenty-five past', 30: 'half past', 35: 'twenty-five to', 40: 'twenty to', 45: 'quarter to', 50: 'ten to', 55: 'five to', 60: ''}[mm];
    ck.textContent = 'it is ' + (nm ? nm + ' ' : '') + MUS_WORDS[hh] + (mm === 0 || mm === 60 ? " o'clock" : ''); return; }
  let cv = ck.querySelector('canvas.an'); if(!cv){ ck.innerHTML = ''; cv = document.createElement('canvas'); cv.className = 'an'; cv.width = cv.height = 240; ck.appendChild(cv); }
  const x = cv.getContext('2d'), R = 112, dark = o.clkBack === 'dark' || (o.clkBack === 'none' && o.bg === '#0d0d0d'), ink = dark ? '#eee' : '#111';
  x.clearRect(0, 0, 240, 240); x.save(); x.translate(120, 120); x.strokeStyle = ink; x.fillStyle = ink; x.lineCap = 'round';
  if(o.clkType === 'quartz'){ x.lineWidth = 4; x.beginPath(); x.arc(0, 0, R, 0, 7); x.stroke();
    for(let i = 0; i < 60; i++){ const a = i * Math.PI / 30, l = i % 5 ? 6 : 14; x.lineWidth = i % 5 ? 2 : 5; x.beginPath(); x.moveTo(Math.sin(a) * (R - 6), -Math.cos(a) * (R - 6)); x.lineTo(Math.sin(a) * (R - 6 - l), -Math.cos(a) * (R - 6 - l)); x.stroke(); }
    x.font = 'bold 22px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for(let i = 1; i <= 12; i++){ const a = i * Math.PI / 6; x.fillText(String(i), Math.sin(a) * (R - 36), -Math.cos(a) * (R - 36)); } }
  else { x.lineWidth = 3; x.beginPath(); x.arc(0, 0, R, 0, 7); x.stroke(); for(let i = 0; i < 12; i += 3){ const a = i * Math.PI / 6; x.beginPath(); x.arc(Math.sin(a) * (R - 14), -Math.cos(a) * (R - 14), 5, 0, 7); x.fill(); } }
  const hand = (a, len, w, col) => { x.save(); x.rotate(a); x.strokeStyle = col || ink; x.lineWidth = w; x.beginPath(); x.moveTo(0, len * .18); x.lineTo(0, -len); x.stroke(); x.restore(); };
  hand((h % 12 + m / 60) * Math.PI / 6, R * .55, 8); hand((m + s / 60) * Math.PI / 30, R * .82, 5);
  if(o.clkType === 'quartz'){ hand(s * Math.PI / 30, R * .88, 2, '#dc2626'); x.fillStyle = '#dc2626'; }
  x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill(); x.restore();
}
/* V1.8.1 hide chips: colour / black & white are measured on the picture (cached), the rest come from the "Made with" tags */
const MUS_HIDE = [['colour', '🌈 Colour pictures'], ['bw', '⚫ Black & white pictures'], ['frame', '🖼 Framed pictures'], ['zine', '📖 Zines'], ['pixel art', '👾 Pixel art'], ['mural', '🧩 Murals'], ['doodle', '🖍 Doodles'], ['receipt', '🧾 Receipts & text'], ['long', '📜 Very long strips']];
function musHideOn(){ try{ return JSON.parse(localStorage.getItem('fotitasMusHide') || '[]') || []; }catch(_){ return []; } }
const MUS_COL = new Map();
function musIsColour(p){ if(MUS_COL.has(p.image)) return MUS_COL.get(p.image); const pr = new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { try{ const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data; let sat = 0;
      for(let i = 0; i < d.length; i += 4){ const mx = Math.max(d[i], d[i+1], d[i+2]), mn = Math.min(d[i], d[i+1], d[i+2]); if(mx - mn > 40) sat++; } p._h = im.naturalHeight / Math.max(1, im.naturalWidth); res(sat > 40); }catch(_){ res(false); } };
    im.onerror = () => res(false); im.src = p.image; }); MUS_COL.set(p.image, pr); return pr; }
async function musItemsFilterAsync(all){
  const hide = new Set(musHideOn()), base = musItemsFilter(all); if(!hide.size) return base;
  const out = []; for(const p of base){ const m = (p.mods || '').toLowerCase();
    if(hide.has('frame') && /frame/.test(m)) continue; if(hide.has('zine') && (/zine/.test(m) || p.gallery === 'zine' || p.zine)) continue;
    if(hide.has('pixel art') && /pixel/.test(m)) continue; if(hide.has('mural') && /mural/.test(m)) continue; if(hide.has('doodle') && /doodle/.test(m)) continue; if(hide.has('receipt') && /receipt|haiku|label/.test(m)) continue;
    if(hide.has('colour') || hide.has('bw') || hide.has('long')){ const col = await musIsColour(p); if(hide.has('colour') && col) continue; if(hide.has('bw') && !col) continue; if(hide.has('long') && p._h > 3) continue; }
    out.push(p); } return out; }
function musHideRender(){ const box = $('musHide'); if(!box) return; const on = new Set(musHideOn()); box.innerHTML = '';
  MUS_HIDE.forEach(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill mus-hide' + (on.has(k) ? ' active' : ''); b.textContent = (on.has(k) ? '🚫 ' : '') + t;
    b.addEventListener('click', () => { on.has(k) ? on.delete(k) : on.add(k); if(k === 'colour' && on.has('colour')) on.delete('bw'); if(k === 'bw' && on.has('bw')) on.delete('colour'); try{ localStorage.setItem('fotitasMusHide', JSON.stringify([...on])); }catch(_){} musHideRender(); musPreviewStart(true); }); box.appendChild(b); }); }
function musItemsFilter(all){
  const on = musTagsOn();
  return all.filter(p => !(p.reports >= 3) && p.image && (!on.length || on.some(t => (p.mods || '').toLowerCase().includes(t.toLowerCase()))));
}
/* 7-segment bedside clock (red LED or grey LCD), drawn on a canvas */
const MUS_LCD = {red: ['#ff2b1c', '#ff3b2a'], green: ['#3dff6e', '#3dff6e'], blue: ['#36b7ff', '#36b7ff'], amber: ['#ffb000', '#ffb000'], white: ['#f4f4f4', '#ffffff']};
function musSevenSeg(ck, o, h, m, s){
  let cv = ck.querySelector('canvas.ss'); if(!cv){ ck.innerHTML = ''; cv = document.createElement('canvas'); cv.className = 'ss'; cv.width = 400; cv.height = 150; ck.appendChild(cv); }
  const col = MUS_LCD[($('musLcdCol') || {}).value || 'red'] || MUS_LCD.red, lcd = o.clkType === 'lcd', bare = o.clkBack === 'none', x = cv.getContext('2d'), on = lcd && !bare ? '#1d2a1d' : col[0], off = lcd && !bare ? 'rgba(0,0,0,.07)' : col[0] + '14', glow = col[1];   /* V1.8.2: backing or not, any colour */
  x.clearRect(0, 0, 400, 150); if(bare){} else if(lcd){ x.fillStyle = '#b9c7a3'; x.beginPath(); x.roundRect ? x.roundRect(6, 6, 388, 138, 14) : x.rect(6, 6, 388, 138); x.fill(); } else { x.fillStyle = '#0b0b0b'; x.beginPath(); x.roundRect ? x.roundRect(6, 6, 388, 138, 18) : x.rect(6, 6, 388, 138); x.fill(); }
  const SEG = {0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg'};
  const dig = (n, ox) => { const w = 62, hh = 100, t = 11, y0 = 25, seg = {a: [ox + t, y0, w - 2 * t, t], d: [ox + t, y0 + hh - t, w - 2 * t, t], g: [ox + t, y0 + hh / 2 - t / 2, w - 2 * t, t], f: [ox, y0 + t, t, hh / 2 - 1.5 * t], b: [ox + w - t, y0 + t, t, hh / 2 - 1.5 * t], e: [ox, y0 + hh / 2 + t / 2, t, hh / 2 - 1.5 * t], c: [ox + w - t, y0 + hh / 2 + t / 2, t, hh / 2 - 1.5 * t]};
    Object.entries(seg).forEach(([k, r]) => { const lit = n !== null && SEG[n].includes(k); x.fillStyle = lit ? on : off; if(lit && (!lcd || bare)){ x.shadowColor = glow; x.shadowBlur = 10; } else x.shadowBlur = 0;
      const [a, b, c, d] = r, k2 = Math.min(c, d) / 2; x.beginPath(); if(c > d){ x.moveTo(a, b + k2); x.lineTo(a + k2, b); x.lineTo(a + c - k2, b); x.lineTo(a + c, b + k2); x.lineTo(a + c - k2, b + d); x.lineTo(a + k2, b + d); } else { x.moveTo(a + k2, b); x.lineTo(a + c, b + k2); x.lineTo(a + c, b + d - k2); x.lineTo(a + k2, b + d); x.lineTo(a, b + d - k2); x.lineTo(a, b + k2); } x.closePath(); x.fill(); }); x.shadowBlur = 0; };
  const H12 = h % 12 || 12; dig(H12 >= 10 ? 1 : null, 30); dig(H12 % 10, 105); dig(Math.floor(m / 10), 215); dig(m % 10, 290);
  x.fillStyle = s % 2 ? on : off; [[190, 55], [190, 95]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); });
  x.fillStyle = on; x.font = 'bold 16px sans-serif'; x.fillText(h < 12 ? 'AM' : 'PM', 360, 40);
}
async function museumStart(){
  try{ MUS.items = await musItemsFilterAsync(await COMM.store.list('art', {offset: 0, limit: 200, sort: $('musOrder').value === 'liked' ? 'top' : 'new'})); }
  catch(e){ log('Museum: ' + errStr(e), 'err'); return; }
  if(!MUS.items.length){ log('Museum: no pictures with these tags yet.', 'err'); return; }
  if($('musOrder').value === 'random') MUS.items.sort(() => Math.random() - 0.5);
  musPreviewStop();
  MUS.i = 0; MUS.playing = true; const M = $('museum'); M.hidden = false; document.body.classList.add('museum-on');
  M.querySelectorAll('img.mus-pic').forEach(e => e.remove());
  const o = musOpts(); musApply(M, o);
  clearInterval(MUS.clk); musClockDraw(M, o); if(o.clock) MUS.clk = setInterval(() => musClockDraw(M, musOpts()), 1000);
  try{ (M.requestFullscreen || M.webkitRequestFullscreen || (() => {})).call(M); }catch(_){}
  museumShow(); museumBar();
}
function museumShow(){
  const p = MUS.items[MUS.i]; if(!p) return; const o = musOpts();
  musShow($('museum'), p, o);
  clearTimeout(MUS.t); if(MUS.playing) MUS.t = setTimeout(() => { MUS.i = (MUS.i + 1) % MUS.items.length; museumShow(); }, o.speed * 1000);
  $('musPlay').textContent = MUS.playing ? '❚❚' : '▶';
}
function museumBar(){ $('musBar').classList.add('show'); clearTimeout(MUS.hideT); MUS.hideT = setTimeout(() => $('musBar').classList.remove('show'), 3000); }
function museumStop(){ clearTimeout(MUS.t); clearInterval(MUS.clk); $('museum').hidden = true; document.body.classList.remove('museum-on'); try{ if(document.fullscreenElement) document.exitFullscreen(); else if(document.webkitFullscreenElement) document.webkitExitFullscreen(); }catch(_){} if(COMM.gallery === 'museum' && !$('commPage').hidden) musPreviewStart(); }
/* show-only tags: switches (owner: "show only should be tags you turn on / off") */
function musTagsOn(){ try{ return JSON.parse(localStorage.getItem('fotitasMusTags') || '[]') || []; }catch(_){ return []; } }
function musTagsRender(){
  const box = $('musTags'); if(!box) return; const on = new Set(musTagsOn()); box.innerHTML = '';
  const all = (typeof tagList === 'function' ? tagList() : []).filter(t => !/^Look: |^Frame$/.test(t));
  { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill mus-all' + (on.size ? '' : ' active'); b.textContent = on.size ? '✱ ALL (show everything)' : '✱ ALL ✓';
    b.addEventListener('click', () => { try{ localStorage.setItem('fotitasMusTags', '[]'); }catch(_){} musTagsRender(); musPreviewStart(true); }); box.appendChild(b); }
  all.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (on.has(t) ? ' active' : ''); b.textContent = (on.has(t) ? '✓ ' : '') + t;
    b.addEventListener('click', () => { on.has(t) ? on.delete(t) : on.add(t); try{ localStorage.setItem('fotitasMusTags', JSON.stringify([...on])); }catch(_){} musTagsRender(); musPreviewStart(true); }); box.appendChild(b); });
  const hint = $('musTagsHint'); if(hint) hint.textContent = on.size ? 'Showing only: ' + [...on].join(', ') : 'Showing everything (switch tags on to narrow it down)';
}
/* mini preview: the same view, small, with your settings, cycling through the first pictures */
function musDemo(i){ const c = document.createElement('canvas'); c.width = 384; c.height = 288; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 384, 288); x.fillStyle = '#111';
  for(let k = 0; k < 9; k++){ x.beginPath(); x.arc(40 + ((k * 97 + i * 53) % 320), 40 + ((k * 61 + i * 29) % 210), 10 + (k * 7 + i * 5) % 34, 0, 7); x.fill(); }
  x.font = 'bold 28px monospace'; x.fillText('picture ' + (i + 1), 110, 270); return {image: c.toDataURL(), caption: 'example', author: 'FOTITAS'}; }
async function musPreviewStart(refetch){
  const R = $('musMini'); if(!R || R.closest('[hidden]')) return;
  if(refetch || !MUS.prev.items.length){
    if(!MUS.prev.items.length) MUS.prev.items = [0, 1, 2].map(musDemo);   /* V1.8.1: samples at once, real pictures when they arrive */
    const tk = (MUS.prev.tk = (MUS.prev.tk || 0) + 1);
    (async () => { try{ const it = (await musItemsFilterAsync(await COMM.store.list('art', {offset: 0, limit: 40, sort: $('musOrder').value === 'liked' ? 'top' : 'new'}))).slice(0, 6); if(tk === MUS.prev.tk && it.length) MUS.prev.items = it; }catch(_){} })();
  }
  const step = () => { if(R.closest('[hidden]')){ musPreviewStop(); return; } const o = musOpts(); musApply(R, o); musShow(R, MUS.prev.items[MUS.prev.i % MUS.prev.items.length], Object.assign({}, o, {speed: Math.min(o.speed, 3)})); MUS.prev.i++; clearTimeout(MUS.prev.t); MUS.prev.t = setTimeout(step, Math.min(o.speed, 3) * 1000); };
  clearInterval(MUS.prev.clk); MUS.prev.clk = setInterval(() => musClockDraw(R, musOpts()), 1000); musClockDraw(R, musOpts());
  step();
}
function musPreviewStop(){ clearTimeout(MUS.prev.t); clearInterval(MUS.prev.clk); }
$('musBgFile').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if(!f) return; const r = new FileReader(); r.onload = () => { MUS.bgImg = r.result; try{ localStorage.setItem('fotitasMusBgImg', r.result.length < 1500000 ? r.result : ''); }catch(_){} musPreviewStart(); }; r.readAsDataURL(f); });
try{ MUS.bgImg = localStorage.getItem('fotitasMusBgImg') || ''; }catch(_){}
$('musBg').addEventListener('change', () => { if($('musBg').value === 'custom' && !MUS.bgImg) $('musBgFile').click(); });
['musSpeed', 'musOrder', 'musOrient', 'musFit', 'musNot', 'musBg', 'musFx', 'musBW', 'musInfo', 'musClock', 'musClkType', 'musClkBack'].forEach(id => { const e = $(id); if(e) e.addEventListener('change', () => { $('musClkRow').hidden = !$('musClock').checked; musPreviewStart(id === 'musOrder' || id === 'musNot'); }); });
$('btnMuseum').addEventListener('click', museumStart);
$('museum').addEventListener('pointerdown', museumBar);
$('musMini').addEventListener('click', museumStart);
$('musPrevBtn').addEventListener('click', () => { MUS.i = (MUS.i - 1 + MUS.items.length) % MUS.items.length; museumShow(); });
$('musNext').addEventListener('click', () => { MUS.i = (MUS.i + 1) % MUS.items.length; museumShow(); });
$('musPlay').addEventListener('click', () => { MUS.playing = !MUS.playing; museumShow(); });
$('musExit').addEventListener('click', museumStop);
document.addEventListener('keydown', e => { if(!$('museum').hidden){ if(e.key === 'Escape') museumStop(); if(e.key === 'ArrowRight') $('musNext').click(); if(e.key === 'ArrowLeft') $('musPrevBtn').click(); } });


/* ---------- Sharing agreement (v1), asked once before the first post ---------- */
const AGREE_V = 'v1';
function agreeKey(){ return 'fotitasAgree:' + AGREE_V + ':' + ((CLOUD.user && CLOUD.user.id) || (ACCT.user && ACCT.user.key) || 'guest'); }
async function agreeHas(){
  try{ if(localStorage.getItem(agreeKey())) return true; }catch(_){}
  if(COMM.store.name === 'cloud' && CLOUD.user){ try{ const sb = await cloud(); const r = sbOk(await sb.from('agreements').select('version').eq('user_id', CLOUD.user.id).maybeSingle()); if(r && r.version === AGREE_V){ try{ localStorage.setItem(agreeKey(), '1'); }catch(_){} return true; } }catch(_){} }
  return false;
}
function agreeAsk(){ return new Promise(res => {
  $('agreeChk').checked = false; $('btnAgree').disabled = true; $('agreeBox').hidden = false;
  const done = async ok => { $('agreeBox').hidden = true; $('btnAgree').onclick = $('btnAgreeNo').onclick = null;
    if(ok){ try{ localStorage.setItem(agreeKey(), '1'); }catch(_){}
      if(COMM.store.name === 'cloud' && CLOUD.user){ try{ const sb = await cloud(); sbOk(await sb.from('agreements').upsert({user_id: CLOUD.user.id, version: AGREE_V, accepted_at: new Date().toISOString()})); }catch(e){ log('Agreement saved on this device (server: ' + errStr(e) + ')', 'warn'); } } }
    res(ok); };
  $('btnAgree').onclick = () => done(true); $('btnAgreeNo').onclick = () => done(false);
}); }
$('agreeChk').addEventListener('change', () => { $('btnAgree').disabled = !$('agreeChk').checked; });
/* ====================== V1.7.3 (Dec 7): public profiles, follow, saved / pinned, challenges, Suggest · Vote · Poll ====================== */
function noServer(e){ return /does not exist|relation|schema cache|42P01|PGRST20/i.test(errStr(e)); }
const SERVER_SOON = 'This part of the Community is being switched on on the server. Try again soon.';
function needCloudUser(){ if(COMM.store.name !== 'cloud' || !CLOUD.user){ log('Sign in to your FOTITAS account (👤) first.', 'err'); acctShow(); return false; } return true; }
const TIER = {free: '', member: '💎 Member', contributor: '🌟 Contributor', team: '🛠 FOTITAS team'};

/* ---------- Public profile page ---------- */
const PROF = {id: null, filter: 'gallery'};
async function profileOpen(uid){
  if(COMM.store.name !== 'cloud'){ log('Profiles need the FOTITAS account server.', 'err'); return; }
  PROF.id = uid; $('profPage').hidden = false; document.body.classList.add('comm-open'); window.scrollTo(0, 0);
  $('profFilter').value = PROF.filter = 'gallery'; await profileRender();
}
async function profileRender(){
  const uid = PROF.id, me = CLOUD.user && CLOUD.user.id === uid, sb = await cloud();
  $('profHead').innerHTML = '<p class="bhint">Loading…</p>'; $('profList').innerHTML = '';
  try{
    const st = (sbOk(await sb.rpc('profile_stats', {u: uid})) || [])[0];
    if(!st) throw new Error('This profile does not exist any more.');
    const h = $('profHead'); h.innerHTML = ''; h.className = 'card prof-head tier-' + (st.tier || 'free');
    const n = document.createElement('h3'); n.textContent = st.display + (TIER[st.tier] ? '  ' : ''); h.appendChild(n);
    if(TIER[st.tier]){ const t = document.createElement('span'); t.className = 'prof-tier'; t.textContent = TIER[st.tier]; n.appendChild(t); }
    const where = [st.city, st.country].filter(Boolean).join(', ');
    const l = document.createElement('p'); l.className = 'bhint'; l.textContent = 'Since ' + commDate(st.joined) + (where ? ' · ' + where : ''); h.appendChild(l);
    if(st.bio){ const b = document.createElement('p'); b.textContent = st.bio; h.appendChild(b); }
    const s = document.createElement('div'); s.className = 'prof-stats';
    [['🖼', st.shared, 'shared'], ['🗳', st.votes, 'votes'], ['👥', st.followers, 'followers'], ['➜', st.following, 'following'], ['🎉', '—', 'gatherings (soon)']].forEach(([i, v, t]) => { const d = document.createElement('div'); d.innerHTML = '<b></b><span></span>'; d.querySelector('b').textContent = i + ' ' + v; d.querySelector('span').textContent = t; s.appendChild(d); });
    h.appendChild(s);
    const row = document.createElement('div'); row.className = 'row';
    if(!me && CLOUD.user){
      const fol = !!(sbOk(await sb.from('follows').select('followee').eq('follower', CLOUD.user.id).eq('followee', uid).maybeSingle()));
      const fb = pillBtn(fol ? '✓ Following' : '＋ Follow'); fb.addEventListener('click', async () => { try{ if(fol) sbOk(await sb.from('follows').delete().eq('follower', CLOUD.user.id).eq('followee', uid)); else sbOk(await sb.from('follows').insert({follower: CLOUD.user.id, followee: uid}), ['23505']); profileRender(); }catch(e){ log('Follow: ' + errStr(e), 'err'); } }); row.appendChild(fb);
      const sv = sbOk(await sb.from('saved_profiles').select('pinned').eq('user_id', CLOUD.user.id).eq('target', uid).maybeSingle());
      const sb1 = pillBtn(sv ? '★ Saved' : '☆ Save'); sb1.addEventListener('click', async () => { try{ if(sv) sbOk(await sb.from('saved_profiles').delete().eq('user_id', CLOUD.user.id).eq('target', uid)); else sbOk(await sb.from('saved_profiles').insert({user_id: CLOUD.user.id, target: uid})); profileRender(); }catch(e){ log('Save: ' + errStr(e), 'err'); } }); row.appendChild(sb1);
      const pin = pillBtn(sv && sv.pinned ? '📌 Pinned' : '📌 Pin'); pin.addEventListener('click', async () => { try{ sbOk(await sb.from('saved_profiles').upsert({user_id: CLOUD.user.id, target: uid, pinned: !(sv && sv.pinned)})); profileRender(); }catch(e){ log('Pin: ' + errStr(e), 'err'); } }); row.appendChild(pin);
      const rep = pillBtn('⚑ Report', 'comm-report'); rep.addEventListener('click', () => {
        if(h.querySelector('.comm-why')) return; const box = document.createElement('div'); box.className = 'comm-why'; box.appendChild(document.createTextNode('Why? '));
        [['spam', 'Spam'], ['nudity', 'Nudity'], ['hate', 'Hate'], ['impersonation', 'Fake / impersonation'], ['other', 'Other']].forEach(([k, t]) => { const b = pillBtn(t, 'comm-report'); b.addEventListener('click', async () => { try{ sbOk(await sb.from('account_reports').insert({target: uid, reporter: CLOUD.user.id, reason: k}), ['23505']); box.remove(); log('Reported. The admins will look at it.', 'ok'); }catch(e){ log('Report: ' + errStr(e), 'err'); } }); box.appendChild(b); });
        h.appendChild(box); });
      row.appendChild(rep);
    }
    if(me){ const ed = pillBtn('✏ Edit my public profile'); ed.addEventListener('click', () => { profClose(); commOpen(); $('commTabs').querySelector('[data-g="you"]').click(); }); row.appendChild(ed); }
    h.appendChild(row);
    const f = PROF.filter, posts = await COMM.store.list('art', {user: uid, gallery: f === 'gallery', sort: f === 'liked' ? 'top' : 'new', limit: 60});
    const list = $('profList');
    if(!posts.length){ list.innerHTML = '<p class="bhint">' + (f === 'gallery' ? 'No gallery yet' + (me ? ': tap ☆ To my gallery on your pictures.' : '.') : 'No pictures yet.') + '</p>'; return; }
    for(const p of posts){ let m = {}; try{ m = await COMM.store.mine(p.id) || {}; }catch(_){} list.appendChild(commCard(p, m)); }
  }catch(e){ $('profHead').innerHTML = ''; const t = document.createElement('p'); t.className = 'bhint'; t.textContent = noServer(e) ? SERVER_SOON : errStr(e); $('profHead').appendChild(t); }
}
function profClose(){ $('profPage').hidden = true; document.body.classList.remove('comm-open'); }
$('btnProfBack').addEventListener('click', () => { profClose(); if(!$('commPage').hidden || true) commOpen(); });
$('profFilter').addEventListener('change', () => { PROF.filter = $('profFilter').value; profileRender(); });

/* ---------- my PUBLIC profile (in 👤) + saved profiles ---------- */
async function pubLoad(){
  $('pubBox').hidden = !(COMM.store.name === 'cloud' && CLOUD.user); if($('pubBox').hidden) return;
  try{ const sb = await cloud(), r = sbOk(await sb.from('profiles').select('bio,city,country').eq('user_id', CLOUD.user.id).maybeSingle()) || {};
    $('pubBio').value = r.bio || ''; $('pubCity').value = r.city || ''; $('pubCountry').value = r.country || ''; $('pubMsg').textContent = ''; }
  catch(e){ $('pubMsg').textContent = noServer(e) || /column/.test(errStr(e)) ? SERVER_SOON : errStr(e); }
  savedRender();
}
$('btnPubSave').addEventListener('click', async () => {
  const v = {bio: $('pubBio').value.trim().slice(0, 200), city: $('pubCity').value.trim().slice(0, 40), country: $('pubCountry').value.trim().slice(0, 40)};
  if(badWords(v.bio + ' ' + v.city + ' ' + v.country)){ $('pubMsg').textContent = 'Please remove the rude or inappropriate words first.'; return; }
  try{ const sb = await cloud(); sbOk(await sb.from('profiles').update(v).eq('user_id', CLOUD.user.id)); $('pubMsg').textContent = 'Saved ✓'; }
  catch(e){ $('pubMsg').textContent = /column|does not exist/.test(errStr(e)) ? SERVER_SOON : errStr(e); }
});
$('btnPubView').addEventListener('click', () => { if(CLOUD.user){ $('acctOverlay').hidden = true; profileOpen(CLOUD.user.id); } });
async function savedRender(){
  const box = $('savedList'); box.innerHTML = '';
  try{ const sb = await cloud(), rows = sbOk(await sb.from('saved_profiles').select('target,pinned,created_at').eq('user_id', CLOUD.user.id).order('pinned', {ascending: false}).order('created_at', {ascending: false})) || [];
    if(!rows.length){ box.innerHTML = '<p class="bhint">No saved profiles yet: open someone\'s profile (tap their name) and tap ☆ Save.</p>'; return; }
    const names = sbOk(await sb.from('profiles').select('user_id,display').in('user_id', rows.map(r => r.target))) || [], nm = {}; names.forEach(n => nm[n.user_id] = n.display);
    rows.forEach(r => { const b = pillBtn((r.pinned ? '📌 ' : '') + (nm[r.target] || 'someone')); b.addEventListener('click', () => { $('acctOverlay').hidden = true; profileOpen(r.target); }); box.appendChild(b); });
  }catch(e){ box.innerHTML = '<p class="bhint">' + (noServer(e) ? SERVER_SOON : 'Saved profiles: ' + errStr(e)) + '</p>'; }
}
{ const _s = acctShow; acctShow = function(){ _s.apply(this, arguments); pubLoad(); chalRender(); }; }

/* ---------- Challenges (daily / weekly / monthly), switch on in 👤 ---------- */
const CHAL_DAY = [
  ['Write a haiku about what you see right now and print it', 'haiku'], ['Do a scanline of something moving', 'scan'], ['Try a pixel art of your breakfast', 'pixel'],
  ['Take a picture of a stranger and give them the print', 'live'], ['Take a picture of someone you like and gift it to them', 'live'],
  ['Photograph an animal. A pet? Give it to the owner. Outside? Leave it in a mailbox as a gift', 'live'], ['Make a zine about your day', 'zine'],
  ['Make a short zine about your surroundings right now: 8 pictures and some text', 'zine'], ['Make a double exposure of a face and a plant', 'dexp'], ['Print a sticker that says how you feel', 'icons'],
  ['Make a label for something in your fridge', 'label'], ['Photograph only shadows today', 'live'], ['Find a perfect circle outside', 'live'], ['A self-portrait without your face', 'live'],
  ['Print a tiny map of your street', 'doodle'], ['Make a receipt of your day', 'receipts'], ['Turn a selfie into ASCII', 'look:ascii'], ['Make a sketch of a chair', 'sketch'],
  ['Photograph something blue and print it in black & white', 'live'], ['Do a photobooth strip with a friend', 'booth'], ['Make a mural of a long wall', 'mural'],
  ['Make an op-art pattern and use it as a bookmark', 'optic'], ['A portrait in Instant Film frame with a one-word caption', 'frame'], ['Find letters in the city and spell your name', 'live'],
  ['Photograph your hands doing something', 'live'], ['Make a 3-strip poster of the sky', 'strip'], ['Cut out a person with Decoupage and stick them somewhere funny', 'decoupage'],
  ['Mirror your face in the funny mirror', 'mirror'], ['Stereoscopic picture of a plant', 'stereo'], ['Pixel art of your favourite object at 16 pixels across', 'pixel'],
  ['Make a "WOW" sticker and give it to someone who deserves it', 'icons'], ['Photograph the inside of a cup', 'live'], ['Something old next to something new', 'live'],
  ['A picture that sounds loud', 'live'], ['A picture that smells good', 'live'], ['Print 3 textures and stick them in your notebook', 'live'], ['Photograph a door you have never noticed', 'live'],
  ['Make a label that says "I love you" and hide it', 'label'], ['A haiku about the weather', 'haiku'], ['Scanline your own face slowly turning', 'scan'],
  ['Find a reflection and photograph only the reflection', 'live'], ['A to-do list for the perfect lazy day', 'useful'], ['A 3-picture story of your morning: wake up, breakfast, out the door', 'booth'],
  ['A double exposure of two friends', 'dexp'], ['Doodle a monster on a photo of your room', 'doodle'], ['Time smear something that spins', 'timesmear'], ['Make a cheap macro of a leaf with a magnifying glass', 'live'],
  ['Print a picture and leave it in a library book', 'live'], ['A portrait of a shop owner, gift the print', 'live'], ['Photograph your shoes in 3 different places', 'booth'],
  ['A zine titled "small things"', 'zine'], ['Make a ticket for an event that does not exist', 'useful'], ['A name tag for your plant', 'useful'], ['Sketch a building', 'sketch'],
  ['Pixel art in Game Boy colours', 'pixel'], ['A Kid mode party with a little one', 'kid'], ['Make a sticker sheet of 12 friends', 'stickersheet'], ['A receipt for a gift you gave', 'receipts'],
  ['Halftone portrait of someone laughing', 'look:halftone'], ['Scanlines look on a moving bus', 'look:lines'], ['Comic panel frame for a dramatic moment', 'frame'], ['Torn paper frame around a memory', 'frame'],
  ['Photograph only things above your head', 'live'], ['Photograph only things at your feet', 'live'], ['A picture with exactly 3 objects', 'live'], ['A picture with no straight lines', 'live'],
  ['Crop hard: find a tiny world inside a big photo', 'crop'], ['A portrait through a window', 'live'], ['Your street at night', 'live'], ['A sign that made you smile', 'live'],
  ['A double exposure of you and your city', 'dexp'], ['A zine of 8 colours you found (printed in black & white)', 'zine'], ['A haiku for someone far away, mail it', 'haiku'],
  ['A sticker that says "THX" for a neighbour', 'icons'], ['The view from where you sit right now', 'live'], ['A picture of steam, smoke or fog', 'live'], ['Pixel art of your pet', 'pixel'],
  ['A label for your keys', 'label'], ['A receipt of everything you drank today', 'receipts'], ['The oldest thing in your home', 'live'], ['A face in an object (pareidolia)', 'live'],
  ['A strip of 4 moments of the same tree', 'booth'], ['Symmetry: find it or make it with the mirror', 'mirror'], ['An ASCII portrait at the smallest letter size', 'look:ascii'],
  ['Sketch your favourite mug', 'sketch'], ['A doodle frame around a friend', 'doodle'], ['A zine of 8 hands', 'zine'], ['Photograph light on a wall', 'live'],
  ['A picture that tells a secret', 'live'], ['A picture of a queue', 'live'], ['Make a "free hugs" label and wear it', 'label'], ['A long optical strip as a party streamer', 'optic'],
  ['Blend your face with a statue (Face Blend)', 'blend'], ['Make a museum: run the Museum mode for a friend', 'museum'], ['A picture of music', 'live'], ['A stranger\'s shoes (ask first!)', 'live'],
  ['Print a picture and give it to the first person who smiles at you', 'live'], ['Make an 8-page how-to zine of something you know', 'zine'], ['One-minute portrait: no retakes', 'live'],
  ['A pixel art self-portrait in 24 pixels', 'pixel'], ['A sticker of the moon for a child', 'icons'], ['A haiku about your shoes', 'haiku'], ['Decoupage your pet into a postcard', 'decoupage']
];
const CHAL_WEEK = [['Make a zine with someone you just met', 'zine'], ['Photowalk: 1 picture every 10 minutes for an hour', 'live'], ['Gift 5 portraits to 5 people', 'live'], ['A sticker sheet for your whole family', 'stickersheet'],
  ['Make a 7-day receipt diary', 'receipts'], ['A poster of 6 strips for your wall', 'strip'], ['A pixel-art comic of 4 panels', 'pixel'], ['Teach someone FOTITAS in Kid mode', 'kid'],
  ['Postcard chain: mail one print to a friend', 'live'], ['Texture hunt: 12 textures, one sheet', 'live'], ['A zine of the same place at 8 different times', 'zine'], ['Golden-hour silhouettes, 6 of them', 'live']];
const CHAL_MONTH = [['Leave 10 prints in public places for strangers to find', 'live'], ['Make a 24-page zine (3 Zine Maker zines) and photocopy it', 'zine'], ['Run a print swap with friends', 'live'],
  ['A portrait of everyone in your building or street', 'live'], ['Fill a notebook with one print a day', 'live'], ['Organise a tiny exhibition at home with Museum mode', 'museum']];
function chalPick(list, n){ return list[((n % list.length) + list.length) % list.length]; }
function chalToday(){ const d = new Date(), day = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5), wk = Math.floor((day + 3) / 7), mo = d.getFullYear() * 12 + d.getMonth();
  return {day: chalPick(CHAL_DAY, day * 37), week: chalPick(CHAL_WEEK, wk), month: chalPick(CHAL_MONTH, mo), keys: {day, wk, mo}}; }
function chalOpenCard(id){ const c = $(id); if(!c) return false; if(c.hidden){ c.hidden = false; } let p = c.parentElement; while(p && p !== document.body){ if(p.hidden && p.id !== 'commPage') p.hidden = false; if(p.tagName === 'DETAILS') p.open = true; p = p.parentElement; }
  const b = c.querySelector('.tab-body'); if(b && b.hidden){ const tg = c.querySelector('.tab-toggle'); if(tg) tg.click(); else b.hidden = false; }
  const tgt = c.querySelector(':scope > .tab-toggle') || c, go = () => { if(chalOpenCard.user) return; const r = tgt.getBoundingClientRect(); window.scrollTo({top: Math.max(0, scrollY + r.top - 70), behavior: 'auto'}); };   /* V1.8.1: .tab-card is display:contents (no box), so scroll to its button */
  chalOpenCard.user = false; const stop = () => { chalOpenCard.user = true; ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(ev => removeEventListener(ev, stop, true)); };
  setTimeout(() => ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(ev => addEventListener(ev, stop, true)), 150);
  [120, 600, 1200, 2000, 3000].forEach(t => setTimeout(go, t)); setTimeout(stop, 3200);   /* V1.8.2: keep the title on top while the mod's own action (which may scroll to the stage) finishes */   /* V1.8.0: second pass after images and the comm page settle */
  document.querySelectorAll('.flash-card').forEach(x => x.classList.remove('flash-card')); void tgt.offsetWidth; tgt.classList.add('flash-card'); setTimeout(() => tgt.classList.remove('flash-card'), 3400); return true; }
function chalGo(action){
  ['acctOverlay'].forEach(id => $(id).hidden = true); if(!$('commPage').hidden) commClose();
  const [k, v] = action.split(':');
  const cards = {haiku: 'tabHaikuCard', pixel: 'tabPixelCard', zine: 'tabBookletCard', dexp: 'tabDexpCard', icons: 'tabZineCard', label: 'tabZineCard', useful: 'tabZineCard', optic: 'tabOpticCard', mural: 'tabPanoCard',
    strip: 'tabStripCard', frame: 'tabFrameCard', decoupage: 'tabCollageCard', stereo: 'tabStereoCard', kid: 'tabKidCard', mirror: 'tabMirrorCard', receipts: 'tabReceiptCard', selfo: 'tabSelfoCard',
    sketch: 'tabSketchCard', blend: 'tabBlendCard', banner: 'tabBannerCard', useful: 'tabUsefulCard', doodle: 'tabDoodleCard', timesmear: 'tabSmearCard', stickersheet: 'tabStickerSheetCard'};
  if(k === 'look'){ applyLook(v); chalOpenCard('tabLookCard'); }
  else if(k === 'live'){ if(!stream) $('btnLive').click(); scrollToStage(); }
  else if(k === 'scan'){ $('btnScanMenu').click(); $('tabCaptureCard') && $('tabCaptureCard').scrollIntoView({block: 'start'}); }
  else if(k === 'booth'){ $('btnBoothMenu').click(); $('tabCaptureCard') && $('tabCaptureCard').scrollIntoView({block: 'start'}); }
  else if(k === 'crop'){ if(!$('btnCanvas').classList.contains('on')) $('btnCanvas').click(); scrollToStage(); }
  else if(k === 'museum'){ commOpen(); COMM.gallery = 'museum'; commRender(); }
  else if(cards[k]){ if(!chalOpenCard(cards[k])) log('That module is not installed: open the 🧩 Mod Store.', 'warn');
    if(k === 'label' || k === 'icons' || k === 'useful') setTimeout(() => zineShowTab(k === 'label' ? 'p3Type' : 'p3Sticker', k === 'label' ? null : k), 120);
    if(k === 'pixel' && typeof pxPower === 'function') setTimeout(() => pxPower(true), 150); }
  log('🎯 Challenge on! Have fun.', 'ok');
}
function chalOn(){ try{ return localStorage.getItem('fotitasChallenges') !== '0'; }catch(_){ return true; } }
function chalDone(kind, key){ try{ return localStorage.getItem('fotitasChal:' + kind + ':' + key) === '1'; }catch(_){ return false; } }
function chalRender(){
  const on = chalOn(); $('chalOn').checked = on; $('chalList').hidden = false;   /* V1.8.0: the switch is only the reminder above the picture */
  const t = chalToday(), box = $('chalList'); box.innerHTML = '';
  [['day', '☀ Today', t.day, t.keys.day], ['week', '📅 This week', t.week, t.keys.wk], ['month', '🌙 This month', t.month, t.keys.mo]].forEach(([kind, lab, c, key]) => {
    const card = document.createElement('div'); card.className = 'chal-card' + (chalDone(kind, key) ? ' done' : '');
    const h = document.createElement('p'); h.className = 'label'; h.textContent = lab; card.appendChild(h);
    const p = document.createElement('p'); p.textContent = c[0]; card.appendChild(p);
    const row = document.createElement('div'); row.className = 'row';
    const go = pillBtn('▶ ' + (typeof chActLabel === 'function' ? chActLabel(c[1]) : 'Start')); go.addEventListener('click', () => chalGo(c[1]));
    const rl = pillBtn('🎞 My roll'); rl.addEventListener('click', () => { if(!$('commPage').hidden) commClose(); rollShow(); }); row.appendChild(rl);
    const dn = pillBtn(chalDone(kind, key) ? '✓ Done' : '☐ Done'); dn.addEventListener('click', () => { try{ localStorage.setItem('fotitasChal:' + kind + ':' + key, chalDone(kind, key) ? '0' : '1'); }catch(_){} chalRender(); });
    row.prepend(go); row.append(dn); card.appendChild(row); box.appendChild(card);
  });
}
$('chalOn').addEventListener('change', () => { try{ localStorage.setItem('fotitasChallenges', $('chalOn').checked ? '1' : '0'); }catch(_){} chalRender(); });
$('chalOnAcct').addEventListener('change', () => { $('chalOn').checked = $('chalOnAcct').checked; $('chalOn').dispatchEvent(new Event('change')); });
setInterval(() => { const a = $('chalOnAcct'); if(a) a.checked = chalOn(); }, 1000);

/* ---------- Vote: Suggest · Vote · Poll ---------- */
const SUG_CAT = {ideas: '💡 Ideas', mods: '🧩 Mods', bugs: '🐞 Bug fixes', printers: '🖨 Printers', improvements: '✨ Improvements', misc: '🎲 Misc', community: '👥 Community'};
const SUG_WHAT = {ideas: 'A new idea for something to make or do with FOTITAS (an activity, a party game, a project). Tick "my settings" so people can try it in one tap.', mods: 'A new mod, or an upgrade to a mod that exists.', bugs: 'Something that does not work: say what you did, what happened and on which phone.',
  printers: 'A printer you want FOTITAS to support (name and model, a photo of its label helps).', improvements: 'Make something that exists easier, faster or nicer.', misc: 'Anything else.', community: 'Ideas for the community: galleries, challenges, events, rules.'};
const VOTE = {tab: 'vote'};
function voteRender(){
  const P = $('votePanel'); P.innerHTML = '';
  const tabs = document.createElement('div'); tabs.className = 'comm-tabs';
  [['suggest', '💡 Suggest'], ['vote', '🗳 Vote'], ['poll', '📊 Poll']].forEach(([k, t]) => { const b = pillBtn(t); b.classList.toggle('active', VOTE.tab === k); b.addEventListener('click', () => { VOTE.tab = k; voteRender(); }); tabs.appendChild(b); });
  P.appendChild(tabs);
  const body = document.createElement('div'); body.className = 'comm-list'; P.appendChild(body);
  if(COMM.store.name !== 'cloud'){ body.innerHTML = '<p class="bhint">Suggestions, votes and polls need the FOTITAS account server.</p>'; return; }
  ({suggest: voteSuggest, vote: voteList, poll: votePoll})[VOTE.tab](body).catch(e => { body.innerHTML = ''; const t = document.createElement('p'); t.className = 'bhint'; t.textContent = noServer(e) ? SERVER_SOON : errStr(e); body.appendChild(t); });
}
async function voteSuggest(body){
  const f = document.createElement('div'); f.className = 'card comm-card';
  f.innerHTML = '<p class="label">Suggest something</p><select class="s-cat"></select><p class="bhint s-what"></p><input class="s-title" maxlength="80" placeholder="Short title"><textarea class="s-body" rows="3" maxlength="500" placeholder="Explain your idea (optional)"></textarea><div class="row"></div><p class="bhint s-msg"></p>';
  Object.entries(SUG_CAT).forEach(([k, t]) => { const o = document.createElement('option'); o.value = k; o.textContent = t; f.querySelector('.s-cat').appendChild(o); });
  /* Dec 9b: what each kind is for, up to 4 pictures, and (for ideas) your current settings so people can try it */
  const sw = () => { f.querySelector('.s-what').textContent = SUG_WHAT[f.querySelector('.s-cat').value] || ''; }; f.querySelector('.s-cat').addEventListener('change', sw); sw();
  const extra = document.createElement('div'); extra.className = 's-extra';
  extra.innerHTML = '<div class="row"><button type="button" class="pill s-pic">📷 Add pictures (max 4)</button><button type="button" class="pill s-stage">＋ The picture on the stage</button></div><div class="s-thumbs"></div><label class="cute-sw"><input type="checkbox" class="s-jump"><i></i>Attach my settings (look, frame, mods on)</label><input type="file" accept="image/*" multiple hidden class="s-file">';
  f.querySelector('.s-body').after(extra);
  const pics = []; const thumbs = () => { const t = extra.querySelector('.s-thumbs'); t.innerHTML = ''; pics.forEach((c, i) => { const im = document.createElement('img'); im.src = c.toDataURL('image/jpeg', .6); im.title = 'Tap to remove'; im.addEventListener('click', () => { pics.splice(i, 1); thumbs(); }); t.appendChild(im); }); };
  const addC = c => { if(pics.length >= 4) return; const k = Math.min(1, 1024 / Math.max(c.width, c.height)), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); pics.push(o); thumbs(); };
  extra.querySelector('.s-pic').addEventListener('click', () => extra.querySelector('.s-file').click());
  extra.querySelector('.s-file').addEventListener('change', async e => { for(const fl of [...e.target.files].slice(0, 4)){ try{ addC(await blobToCanvas(fl)); }catch(_){} } e.target.value = ''; });
  extra.querySelector('.s-stage').addEventListener('click', () => { const c = typeof stagePhoto === 'function' ? stagePhoto() : null; const el = c || (src && src.el); if(el){ const o = document.createElement('canvas'); o.width = el.width || el.videoWidth; o.height = el.height || el.videoHeight; o.getContext('2d').drawImage(el, 0, 0); addC(o); } });
  const go = pillBtn('Send'); go.addEventListener('click', async () => {
    if(!needCloudUser()) return; const title = f.querySelector('.s-title').value.trim(), txt = f.querySelector('.s-body').value.trim();
    if(title.length < 3){ f.querySelector('.s-msg').textContent = 'A title of 3 letters or more, please.'; return; }
    if(badWords(title + ' ' + txt)){ f.querySelector('.s-msg').textContent = 'Please remove the rude words.'; return; }
    try{ const sb = await cloud(), images = [];
      for(let i = 0; i < pics.length; i++){ const blob = await new Promise(r => pics[i].toBlob(r, 'image/jpeg', .82)), path = CLOUD.user.id + '/sug-' + Date.now() + '-' + i + '.jpg';
        sbOk(await sb.storage.from('community').upload(path, blob, {contentType: 'image/jpeg', upsert: false})); images.push(sb.storage.from('community').getPublicUrl(path).data.publicUrl); }
      const jump = extra.querySelector('.s-jump').checked ? jumpSnap() : null;
      sbOk(await sb.from('suggestions').insert({user_id: CLOUD.user.id, author: (CLOUD.display || 'artist').slice(0, 32), category: f.querySelector('.s-cat').value, title, body: txt, images, jump}));
      f.querySelector('.s-msg').textContent = 'Thank you! It is in the Vote tab now.'; f.querySelector('.s-title').value = ''; f.querySelector('.s-body').value = ''; pics.length = 0; thumbs(); }
    catch(e){ f.querySelector('.s-msg').textContent = noServer(e) ? SERVER_SOON : errStr(e); }
  });
  f.querySelector('.row').appendChild(go); body.appendChild(f);
}
async function voteList(body){
  const sb = await cloud(), d = new Date(), start = new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
  const rows = sbOk(await sb.from('suggestions').select('id,user_id,author,category,title,body,votes,created_at,images,jump').gte('created_at', start).order('votes', {ascending: false}).limit(100)) || [];
  const mine = new Set(); if(CLOUD.user && rows.length) (sbOk(await sb.from('suggestion_votes').select('suggestion_id').eq('user_id', CLOUD.user.id).in('suggestion_id', rows.map(r => r.id))) || []).forEach(r => mine.add(r.suggestion_id));
  const h = document.createElement('p'); h.className = 'bhint'; h.textContent = 'Ideas from this month, most voted first. Vote for the ones you want built next.'; body.appendChild(h);
  if(!rows.length){ const e = document.createElement('p'); e.className = 'bhint'; e.textContent = 'No suggestions yet this month: be the first in 💡 Suggest.'; body.appendChild(e); return; }
  rows.forEach(r => {
    const c = document.createElement('div'); c.className = 'card comm-card';
    c.innerHTML = '<span class="sug-cat"></span><p class="label"></p><p class="s-b"></p><span class="comm-by"></span><div class="row comm-actions"></div>';
    c.querySelector('.sug-cat').textContent = SUG_CAT[r.category] || r.category; c.querySelector('.label').textContent = r.title; c.querySelector('.s-b').textContent = r.body; c.querySelector('.comm-by').textContent = 'by ' + r.author + ' · ' + commDate(r.created_at);
    if(r.images && r.images.length){ const g = document.createElement('div'); g.className = 's-thumbs'; r.images.forEach(u => { const im = document.createElement('img'); im.src = u; im.loading = 'lazy'; im.addEventListener('click', () => window.open(u, '_blank')); g.appendChild(im); }); c.querySelector('.s-b').after(g); }
    let on = mine.has(r.id), n = r.votes;
    const v = pillBtn((on ? '✓ ' : '▲ ') + n); v.classList.toggle('active', on);
    v.addEventListener('click', async () => { if(!needCloudUser()) return; try{ if(on) sbOk(await sb.from('suggestion_votes').delete().eq('suggestion_id', r.id).eq('user_id', CLOUD.user.id)); else sbOk(await sb.from('suggestion_votes').insert({suggestion_id: r.id, user_id: CLOUD.user.id}), ['23505']); on = !on; n += on ? 1 : -1; v.textContent = (on ? '✓ ' : '▲ ') + n; v.classList.toggle('active', on); }catch(e){ log('Vote: ' + errStr(e), 'err'); } });
    const row = c.querySelector('.row'); row.appendChild(v);
    if(r.jump){ const t = pillBtn('▶ Try it'); t.title = 'Open the same look, frame and mods'; t.addEventListener('click', () => jumpApply(r.jump)); row.appendChild(t); }
    if(!(CLOUD.user && r.user_id === CLOUD.user.id)){ const rep = pillBtn('⚑', 'comm-report'); rep.title = 'Report'; rep.addEventListener('click', () => {
      if(c.querySelector('.comm-why')) return; const box = document.createElement('div'); box.className = 'comm-why';
      [['spam', 'Spam'], ['nudity', 'Nudity'], ['hate', 'Hate'], ['other', 'Other']].forEach(([k, t]) => { const b = pillBtn(t, 'comm-report'); b.addEventListener('click', async () => { if(!needCloudUser()) return; try{ sbOk(await sb.from('suggestion_reports').insert({suggestion_id: r.id, user_id: CLOUD.user.id, reason: k}), ['23505']); c.remove(); }catch(e){ log('Report: ' + errStr(e), 'err'); } }); box.appendChild(b); });
      c.appendChild(box); }); row.appendChild(rep); }
    else { const del = pillBtn('🗑'); armed(del, 'Delete?', async () => { try{ sbOk(await sb.from('suggestions').delete().eq('id', r.id)); c.remove(); }catch(e){ log(errStr(e), 'err'); } }); row.appendChild(del); }
    body.appendChild(c);
  });
}
async function votePoll(body){
  const sb = await cloud(), d = new Date(), month = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  const poll = sbOk(await sb.from('polls').select('id,question,options').eq('month', month).maybeSingle());
  if(!poll){
    const e = document.createElement('p'); e.className = 'bhint'; e.textContent = 'No poll this month yet.'; body.appendChild(e);
    if(CLOUD.admin){ const f = document.createElement('div'); f.className = 'card comm-card'; f.innerHTML = '<p class="label">🛡 New poll for ' + month + '</p><input class="p-q" maxlength="200" placeholder="Question"><textarea class="p-o" rows="4" placeholder="One answer per line (2 to 6)"></textarea><div class="row"></div>';
      const go = pillBtn('Publish the poll'); go.addEventListener('click', async () => { const q = f.querySelector('.p-q').value.trim(), opts = f.querySelector('.p-o').value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 6);
        if(q.length < 3 || opts.length < 2){ log('Poll: a question and 2 to 6 answers.', 'err'); return; }
        try{ sbOk(await sb.from('polls').insert({month, question: q, options: opts})); voteRender(); }catch(err){ log('Poll: ' + errStr(err), 'err'); } });
      f.querySelector('.row').appendChild(go); body.appendChild(f); }
    return;
  }
  const c = document.createElement('div'); c.className = 'card comm-card'; const q = document.createElement('p'); q.className = 'label'; q.textContent = '📊 ' + poll.question; c.appendChild(q);
  const my = CLOUD.user ? sbOk(await sb.from('poll_votes').select('choice').eq('poll_id', poll.id).eq('user_id', CLOUD.user.id).maybeSingle()) : null;
  const res = {}; let total = 0; (sbOk(await sb.rpc('poll_results', {p: poll.id})) || []).forEach(r => { res[r.choice] = +r.n; total += +r.n; });
  poll.options.forEach((o, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'poll-opt' + (my && my.choice === i ? ' active' : '');
    const pct = total ? Math.round((res[i] || 0) * 100 / total) : 0; b.style.setProperty('--p', (my ? pct : 0) + '%');
    b.textContent = o + (my ? '  ·  ' + pct + '%' : '');
    b.addEventListener('click', async () => { if(!needCloudUser()) return; try{ sbOk(await sb.from('poll_votes').upsert({poll_id: poll.id, user_id: CLOUD.user.id, choice: i})); voteRender(); }catch(e){ log('Poll: ' + errStr(e), 'err'); } });
    c.appendChild(b);
  });
  const n = document.createElement('p'); n.className = 'bhint'; n.textContent = total + ' vote' + (total === 1 ? '' : 's') + (my ? ' · you can change your vote until the end of the month' : ' · vote to see the results'); c.appendChild(n);
  body.appendChild(c);
}

$('btnAgreeRead').addEventListener('click', () => { $('agreeChk').checked = false; $('btnAgree').disabled = true; $('agreeBox').hidden = false; $('btnAgree').onclick = $('btnAgreeNo').onclick = () => { $('agreeBox').hidden = true; }; });

$('btnCommShare').addEventListener('click', commOpenShare);
$('btnCommCancel').addEventListener('click', () => { $('commShareBox').hidden = true; });
$('btnCommPost').addEventListener('click', commPost);

