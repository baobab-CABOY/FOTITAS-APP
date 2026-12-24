'use strict';
/* ====================== V1.5.0: email sign-in (settings on every device) + Community on Supabase ======================
   Owner approved Supabase on 2026-12-01. The key below is the PUBLIC (publishable) key: Row Level Security in
   docs/supabase/schema.sql decides what it may do. Never put the service_role / secret key in this file.
   Synced now: settings (look, form, theme, mods, printer model). The Roll stays on this device for now. */
const CLOUD_CFG = {url: 'https://licbayemstksbuuetezs.supabase.co', key: 'sb_publishable__BCxZ4KgbPk1PBvx3Ydaqg_PuF53UKt', lib: 'vendor/supabase-2.120.0.js'};
const CLOUD = {sb: null, user: null, loading: null, username: '', display: ''};
const cloudOn = () => !!(CLOUD_CFG.url && CLOUD_CFG.key);
function cloudLib(){
  if(window.supabase && window.supabase.createClient) return Promise.resolve(window.supabase);
  const tries = [CLOUD_CFG.lib, '../../' + CLOUD_CFG.lib];
  return new Promise((res, rej) => {
    const next = i => {
      if(i >= tries.length){ rej(new Error('Could not load the cloud library (offline?)')); return; }
      const s = document.createElement('script'); s.src = tries[i];
      s.onload = () => (window.supabase && window.supabase.createClient) ? res(window.supabase) : next(i + 1);
      s.onerror = () => { s.remove(); next(i + 1); };
      document.head.appendChild(s);
    };
    next(0);
  });
}
async function cloud(){
  if(!cloudOn()) throw new Error('Cloud is not set up');
  if(CLOUD.sb) return CLOUD.sb;
  if(!CLOUD.loading) CLOUD.loading = cloudLib().then(lib => (CLOUD.sb = lib.createClient(CLOUD_CFG.url, CLOUD_CFG.key, {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'fotitaCloudAuth'}})));
  try{ return await CLOUD.loading; }catch(e){ CLOUD.loading = null; throw e; }
}
function sbOk(r, okCodes){ if(r && r.error){ if(okCodes && okCodes.includes(r.error.code)) return null; throw new Error(r.error.message || String(r.error)); } return r ? r.data : null; }
function dataUrlBlob(u){ const i = u.indexOf(','), type = (u.slice(5, i).split(';')[0]) || 'application/octet-stream', bin = atob(u.slice(i + 1)), a = new Uint8Array(bin.length); for(let k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k); return new Blob([a], {type}); }
const cloudUuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = crypto.getRandomValues(new Uint8Array(1))[0] & 15; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
const cloudMsg = t => { $('cloudMsg').textContent = t; };
function cloudApply(st){
  if(!st) return;
  if(st.form) applyForm(acctForm(st.form));
  if(st.theme) setTheme(st.theme, true);
  if(Array.isArray(st.modsOff)){ modsOff = st.modsOff.slice(); modsApply(); }
  if(st.printerModel && printerById(st.printerModel)) $('printerModel').value = st.printerModel;
  if(st.look && LOOKS[st.look] && typeof applyLook === 'function'){ try{ applyLook(st.look); if(st.form) applyForm(acctForm(st.form)); }catch(_){} }
  try{ allModsOff(); }catch(_){}
  if(typeof schedule === 'function') schedule();
}
async function cloudPushSettings(){
  if(!CLOUD.user) return;
  const sb = await cloud();
  sbOk(await sb.from('settings').upsert({user_id: CLOUD.user.id, data: acctSettings(), updated_at: new Date().toISOString()}));
}
/* ====================== V1.7.3: ☁ My cloud (final images only) + 🛡 Admin (moderation) ====================== */
const CLOUD_LIMIT = 10 * 1024 * 1024;   /* Free Cloud: 10 MB per person (server policy fotitas_v185_free_cloud_sd; owner 2026-12-15: keep 10 MB for now) */
function mb(n){ return (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB'; }
function blobToCanvas(blob){ return new Promise((res, rej) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); URL.revokeObjectURL(u); res(c); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Could not open the image')); }; im.src = u; }); }
/* ---------- My cloud ---------- */
async function cloudSaveCurrent(){
  if(!last){ log('Cloud: make something first.', 'err'); return; }
  if(!CLOUD.user){ log('Sign in to your FOTITAS account (👤) to use your cloud.', 'err'); acctShow(); return; }
  try{
    const it = snapshotState(); const re = it && it.kind === 'image' && it.src && it.src.el;   /* re-editable: the source picture + its settings */
    const cv = re ? it.src.el : exportCanvas(false).sc;
    const path = await cloudUploadCanvas(cv, it ? rollTags(it) : [], re ? cloudItemSettings(it) : null, re ? cloudMonoCanvas(last) : null);
    if(path && !$('cloudPage').hidden) cloudRender();
  }catch(e){ log('Cloud: ' + (/row-level|policy/i.test(errStr(e)) ? 'your Free Cloud is full (10 MB).' : errStr(e)), 'err'); }
}
async function cloudRender(){
  const list = $('cloudList'); list.innerHTML = ''; list.className = 'comm-list cloud-list comm-view-' + ($('cloudView') ? $('cloudView').value : 'small');   /* V1.8.4: same views as Community → Art */
  if(!CLOUD.user){ $('cloudUse').textContent = 'Sign in to your FOTITAS account (👤) to keep your images here.'; return; }
  $('cloudUse').textContent = 'Loading…';
  try{
    const sb = await cloud(), uid = CLOUD.user.id;
    const all = (sbOk(await sb.storage.from('cloud').list(uid, {limit: 1000, sortBy: {column: 'created_at', order: 'desc'}})) || []).filter(f => f.name && f.id);
    const files = all.filter(f => !/\.json$|\.src\.[a-z]+$/i.test(f.name)), metas = new Set(all.filter(f => /\.json$|\.src\.[a-z]+$/i.test(f.name)).map(f => f.name));
    const used = all.reduce((s, f) => s + ((f.metadata && f.metadata.size) || 0), 0);
    $('cloudUse').textContent = files.length + ' image' + (files.length === 1 ? '' : 's') + ' · ' + mb(used) + (CLOUD.admin ? ' · admin: no limit' : ' of 10 MB · Free Cloud');
    $('cloudMeter').style.setProperty('--p', CLOUD.admin ? 0 : Math.min(1, used / CLOUD_LIMIT));
    if(!files.length){ list.innerHTML = '<p class="bhint">Nothing here yet. Export (box with ↑) → ☁ Save to my cloud.</p>'; return; }
    const paths = files.map(f => uid + '/' + f.name);
    const signed = sbOk(await sb.storage.from('cloud').createSignedUrls(paths, 3600)) || [];
    files.forEach((f, i) => {
      const url = signed[i] && signed[i].signedUrl, path = paths[i], stem = f.name.replace(/\.[a-z]+$/i, ''), metaName = metas.has(stem + '.json') ? stem + '.json' : null, srcName = ['.src.webp', '.src.jpg'].map(e => stem + e).find(n => metas.has(n)) || null;
      const card = document.createElement('div'); card.className = 'card comm-card cloud-card';
      const img = document.createElement('img'); img.className = 'comm-img'; img.alt = 'Saved image'; if(url) img.src = url; card.appendChild(img);
      const meta = document.createElement('p'); meta.className = 'bhint'; meta.textContent = new Date(f.created_at).toLocaleString() + ' · ' + mb((f.metadata && f.metadata.size) || 0); card.appendChild(meta);
      const row = document.createElement('div'); row.className = 'row comm-actions';
      const toRoll = pillBtn('→ Roll'); toRoll.addEventListener('click', async () => {
        try{ const b = sbOk(await sb.storage.from('cloud').download(srcName && metaName ? uid + '/' + srcName : path)); const c = await blobToCanvas(b);   /* the source when there is one: re-editable */
          let set = null; if(metaName){ try{ set = JSON.parse(await sbOk(await sb.storage.from('cloud').download(uid + '/' + metaName)).text()); }catch(_){ set = null; } }
          if(set && set.fotitas_cloud && set.form){ await loadRollItem({kind: 'image', src: {el: c, w: c.width, h: c.height}, form: set.form, st: set.st, label: set.label, w: c.width, h: c.height}); }   /* re-editable, with its settings */
          else { if(stream) stopCam(); src = {el: c, w: c.width, h: c.height, mod: 'cloud'}; rot = 0; mirror = false; draw(); }
          if(last) saveToHistory(last); if(set && set.form && srcName) cloudFrom(path, c);
          log('☁ → Roll: added (and on the stage)' + (set ? ' with its settings' : '') + '.', 'ok'); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } });
      const dl = pillBtn('↓'); dl.title = 'Download'; dl.addEventListener('click', async () => {
        try{ const b = sbOk(await sb.storage.from('cloud').download(path)); const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'fotitas-cloud-' + f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } });
      const del = pillBtn('🗑'); del.title = 'Delete'; armed(del, 'Delete?', async () => { try{ sbOk(await sb.storage.from('cloud').remove([path, metaName && uid + '/' + metaName, srcName && uid + '/' + srcName].filter(Boolean))); cloudGone(path); cloudRender(); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } });
      const getC = async () => blobToCanvas(sbOk(await sb.storage.from('cloud').download(path)));
      const toComm = pillBtn('🌍'); toComm.title = 'Share to Community (Art)'; toComm.addEventListener('click', async () => {   /* V1.8.4 */
        try{ const c = await getC(); if(stream) stopCam(); src = {el: c, w: c.width, h: c.height, mod: 'cloud'}; rot = 0; mirror = false; draw(); cloudClose(); commOpen(); $('commTabs').querySelector('[data-g="art"]').click(); setTimeout(() => { const b = $('btnCommShare'); if(b && !b.hidden) b.click(); }, 200); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } });
      const toGal = pillBtn('★'); toGal.title = 'Put it in the gallery on your public profile'; armed(toGal, 'Public?', async () => { try{ const c = await getC(); if(typeof youStar === 'function') await youStar(c, ['cloud'], toGal); }catch(e){ log('Cloud: ' + errStr(e), 'err'); } });
      row.append(toRoll, toComm, toGal, dl, del); card.appendChild(row); list.appendChild(card);
    });
  }catch(e){ $('cloudUse').textContent = 'Could not load your cloud: ' + errStr(e); }
}
function cloudOpen(){ if(!$('commPage').hidden) commClose(); $('cloudPage').hidden = false; document.body.classList.add('comm-open'); window.scrollTo(0, 0); cloudRender(); }
function cloudClose(){ $('cloudPage').hidden = true; document.body.classList.remove('comm-open'); }
$('btnCloud').addEventListener('click', cloudOpen);
$('btnCloudPageBack').addEventListener('click', cloudClose);
{ const cv = $('cloudView'); try{ cv.value = localStorage.getItem('fotitasCloudView') || 'small'; }catch(_){} cv.addEventListener('change', () => { try{ localStorage.setItem('fotitasCloudView', cv.value); }catch(_){} cloudRender(); }); }
$('btnExportCloud').addEventListener('click', () => { $('exportMenu').hidden = true; cloudSaveCurrent(); });

/* ---------- Ban notice + admin check at sign-in ---------- */
async function cloudRoles(){
  CLOUD.admin = false; $('commAdminTab').hidden = true;
  if(!CLOUD.user) return;
  try{
    const sb = await cloud();
    CLOUD.admin = !!sbOk(await sb.rpc('is_admin'));
    $('commAdminTab').hidden = !CLOUD.admin;
    const ban = sbOk(await sb.from('bans').select('message,reason,created_at').eq('user_id', CLOUD.user.id).maybeSingle());
    if(ban){ $('banMsg').textContent = ban.message || 'An admin has stopped this account from posting to the Community.'; $('banNotice').hidden = false; }
    try{ const w = sbOk(await sb.from('warnings').select('id,message').eq('user_id', CLOUD.user.id).eq('seen', false));
      if(w && w.length){ $('banTitle').textContent = '⚠ Warning from the FOTITAS team'; $('banMsg').textContent = w.map(x => x.message).join('\n\n'); $('banNotice').hidden = false;
        await sb.from('warnings').update({seen: true}).in('id', w.map(x => x.id)); } }catch(_){}
  }catch(e){ log('Account roles: ' + errStr(e), 'err'); }
}
$('btnBanOk').addEventListener('click', () => { $('banNotice').hidden = true; });

/* ---------- Admin ---------- */
const ADM = {tab: 'review', sort: 'new', open: null};
function admUrl(p){ return p ? CLOUD.sb.storage.from('community').getPublicUrl(p).data.publicUrl : ''; }
function admPostCard(p, reasons, redraw){
  const card = document.createElement('div'); card.className = 'card comm-card adm-card' + (p.hidden ? ' adm-hidden' : '');
  const img = document.createElement('img'); img.className = 'comm-img'; img.loading = 'lazy'; img.alt = p.caption || p.gallery; img.src = admUrl(p.image_path); card.appendChild(img);
  const meta = document.createElement('div'); meta.className = 'comm-meta';
  const t = document.createElement('b'); t.textContent = p.caption || '(no caption)'; meta.appendChild(t);
  const by = document.createElement('span'); by.className = 'comm-by'; by.textContent = p.author + ' · ' + p.gallery + ' · ' + new Date(p.created_at).toLocaleString(); meta.appendChild(by);
  const st = document.createElement('span'); st.className = 'comm-settings'; st.textContent = '♥ ' + p.likes + ' · ⚑ ' + p.reports + (p.hidden ? ' · HIDDEN' : '') + (reasons && reasons.length ? ' · reasons: ' + reasons.join(', ') : ''); meta.appendChild(st);
  card.appendChild(meta);
  const row = document.createElement('div'); row.className = 'row comm-actions';
  const sb = CLOUD.sb;
  if(p.reports > 0 || p.hidden){ const u = pillBtn('✓ Unreport'); u.title = 'Clear the reports and put it back live'; u.addEventListener('click', async () => { try{ sbOk(await sb.rpc('admin_unflag', {p: p.id})); redraw(); }catch(e){ log('Admin: ' + errStr(e), 'err'); } }); row.appendChild(u); }
  const h = pillBtn(p.hidden ? '👁 Show' : '🙈 Hide'); h.addEventListener('click', async () => { try{ sbOk(await sb.rpc('admin_hide', {p: p.id, h: !p.hidden})); redraw(); }catch(e){ log('Admin: ' + errStr(e), 'err'); } }); row.appendChild(h);
  const d = pillBtn('🗑 Delete + warn', 'comm-report'); d.title = 'Delete the picture and send its author a warning'; armed(d, 'Delete + warn?', async () => {
    try{ let r = await sb.rpc('admin_delete_warn', {p: p.id, msg: 'One of your posts was removed because it broke the community rules (' + ((reasons && reasons[0]) || 'reported') + ').'});
      if(r.error && /admin_delete_warn|function/i.test(r.error.message || '')) r = await sb.rpc('admin_delete_post', {p: p.id});
      const paths = sbOk(r); const list = String(paths || '').split(',').filter(Boolean);
      if(list.length){ try{ sbOk(await sb.storage.from('community').remove(list)); }catch(e){ log('Admin: post deleted, file cleanup failed: ' + errStr(e), 'err'); } }
      redraw(); }catch(e){ log('Admin: ' + errStr(e), 'err'); } }); row.appendChild(d);
  if(!(CLOUD.user && p.user_id === CLOUD.user.id)){ const b = pillBtn('⛔ Ban ' + p.author, 'comm-report'); b.addEventListener('click', () => admBanForm(card, p.user_id, p.author, redraw)); row.appendChild(b); }
  card.appendChild(row); return card;
}
function admBanForm(card, uid, name, redraw){
  if(card.querySelector('.adm-ban')) return;
  const f = document.createElement('div'); f.className = 'adm-ban';
  f.innerHTML = '<p class="label"></p><p class="bhint">Banning deletes the account and every picture it shared. It cannot be undone. Admins cannot be banned.</p><div class="row"></div>';
  f.querySelector('.label').textContent = '⛔ Ban ' + name + '?';
  f.querySelector('.adm-msg').value = 'Your account can no longer post to the FOTITAS Community because a post broke the rules. Contact the team if you think this is a mistake.';
  const go = pillBtn('⛔ Yes, ban', 'comm-report'), no = pillBtn('Cancel');
  /* asked twice: this form, then "Tap again" on the button */
  armed(go, 'Tap again: delete ' + name + ' for good', async () => {
    try{ const paths = String(sbOk(await CLOUD.sb.rpc('admin_ban_delete', {u: uid})) || '').split(',').filter(Boolean);
      if(paths.length){ try{ sbOk(await CLOUD.sb.storage.from('community').remove(paths)); }catch(e){ log('Admin: account deleted, file cleanup failed: ' + errStr(e), 'err'); } }
      log('Banned: ' + name + ' and their pictures are deleted.', 'ok'); redraw(); }catch(e){ log('Admin: ' + errStr(e), 'err'); } });
  no.addEventListener('click', () => f.remove());
  f.querySelector('.row').append(go, no); card.appendChild(f);
}
async function admPosts(filter){
  const sb = await cloud();
  let q = sb.from('posts').select('id,user_id,gallery,author,caption,image_path,gift_path,likes,reports,hidden,created_at');
  if(filter === 'flag') q = q.or('reports.gt.0,hidden.eq.true').order('reports', {ascending: false});
  if(filter && filter.user) q = q.eq('user_id', filter.user);
  return sbOk(await q.order('created_at', {ascending: false}).limit(80)) || [];
}

/* V1.8.2 admin 📈 Stats: counts from the tables the Community already has (no new tracking, nothing about what people photograph) */
async function admStats(box){
  box.innerHTML = '<p class="bhint">Counting…</p>'; const sb = CLOUD.sb, now = Date.now(), iso = d => new Date(now - d * 864e5).toISOString();
  const T = [['profiles', '👥 Accounts', 'created_at'], ['posts', '🎨 Shared pictures', 'created_at'], ['likes', '♥ Likes', 'created_at'], ['suggestions', '💡 Suggestions', 'created_at'],
    ['printer_reports', '🖨 Printer reports', 'created_at'], ['community_mods', '🧩 Community mods', 'created_at'], ['user_challenges', '🎯 Challenges done', 'created_at']];
  const cnt = async (t, col, since) => { try{ let q = sb.from(t).select('*', {count: 'exact', head: true}); if(since) q = q.gte(col, since); const r = await q; if(r.error) throw r.error; return r.count || 0; }catch(e){ return null; } };
  const rows = await Promise.all(T.map(async ([t, label, col]) => [label, await cnt(t, col), await cnt(t, col, iso(1)), await cnt(t, col, iso(7)), await cnt(t, col, iso(30))]));
  const tbl = document.createElement('table'); tbl.className = 'adm-stats'; tbl.innerHTML = '<thead><tr><th></th><th>All</th><th>24 h</th><th>7 d</th><th>30 d</th></tr></thead><tbody></tbody>';
  rows.forEach(r => { const tr = document.createElement('tr'); r.forEach((v, i) => { const td = document.createElement(i ? 'td' : 'th'); td.textContent = v === null ? '–' : v; tr.appendChild(td); }); tbl.querySelector('tbody').appendChild(tr); });
  box.innerHTML = ''; box.appendChild(tbl);
  /* posts per day, last 14 days */
  try{ const r = sbOk(await sb.from('posts').select('created_at').gte('created_at', iso(14)).limit(5000)) || [], days = Array(14).fill(0);
    r.forEach(p => { const d = Math.floor((now - new Date(p.created_at)) / 864e5); if(d >= 0 && d < 14) days[13 - d]++; });
    const c = document.createElement('canvas'); c.width = 340; c.height = 110; c.className = 'adm-chart'; const x = c.getContext('2d'), mx = Math.max(1, ...days);
    x.fillStyle = getComputedStyle(document.body).color || '#111'; x.font = '10px monospace'; days.forEach((v, i) => { const h = Math.round(v / mx * 80); x.fillRect(8 + i * 23, 90 - h, 16, h); x.fillText(String(v), 8 + i * 23, 86 - h); });
    x.fillText('shared pictures per day · last 14 days', 8, 106); box.appendChild(c); }catch(_){}
  const n = document.createElement('p'); n.className = 'bhint'; n.textContent = '“–” = that table is not on the server yet (run its SQL in docs/supabase). Counts only: no tracking of what people do in the app.'; box.appendChild(n);
}
async function adminRender(){
  const box = $('adminBody'); box.innerHTML = '<p class="bhint">Loading…</p>';
  $('adminTabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.a === ADM.tab));
  $('admSortRow').hidden = ADM.tab !== 'accounts';
  try{
    if(!CLOUD.admin) throw new Error('Admins only');
    const redraw = () => adminRender();
    if(ADM.tab === 'stats') return admStats(box);
    if(ADM.tab === 'review' || ADM.tab === 'flag'){
      const posts = await admPosts(ADM.tab === 'flag' ? 'flag' : null); box.innerHTML = '';
      let reasons = {};
      if(ADM.tab === 'flag' && posts.length){ (sbOk(await CLOUD.sb.from('reports').select('post_id,reason').in('post_id', posts.map(p => p.id))) || []).forEach(r => (reasons[r.post_id] = reasons[r.post_id] || []).push(r.reason)); }
      if(!posts.length){ box.innerHTML = '<p class="bhint">' + (ADM.tab === 'flag' ? 'Nothing flagged. 🎉' : 'No posts yet.') + '</p>'; return; }
      posts.forEach(p => box.appendChild(admPostCard(p, reasons[p.id], redraw)));
      return;
    }
    const rows = sbOk(await CLOUD.sb.rpc('admin_accounts')) || []; box.innerHTML = '';
    const k = {reports: (a, b) => ((b.post_reports || 0) + (b.account_reports || 0)) - ((a.post_reports || 0) + (a.account_reports || 0)), new: (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at), old: (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at),
      big: (a, b) => b.cloud_bytes - a.cloud_bytes, d1: (a, b) => b.posts_24h - a.posts_24h, d7: (a, b) => b.posts_7d - a.posts_7d, d30: (a, b) => b.posts_30d - a.posts_30d}[ADM.sort];
    rows.sort(k).forEach(a => {
      const card = document.createElement('div'); card.className = 'card comm-card adm-acct';
      const h = document.createElement('p'); h.className = 'label'; h.textContent = a.display + (a.is_admin ? ' 🛡' : '') + (a.banned ? ' ⛔ banned' : ''); card.appendChild(h);
      const m = document.createElement('p'); m.className = 'bhint';
      m.textContent = 'Joined ' + new Date(a.created_at).toLocaleDateString() + ' · last seen ' + (a.last_sign_in_at ? new Date(a.last_sign_in_at).toLocaleDateString() : '—') +
        ' · ' + a.posts + ' posts (24 h ' + a.posts_24h + ', week ' + a.posts_7d + ', month ' + a.posts_30d + ') · storage ' + mb(a.cloud_bytes) +
        (a.warnings != null ? ' · ⚠ ' + a.warnings + ' warnings · ⚑ ' + (a.post_reports || 0) + ' post reports · 👤⚑ ' + (a.account_reports || 0) + ' account reports' : '');
      card.appendChild(m);
      const row = document.createElement('div'); row.className = 'row comm-actions';
      const see = pillBtn(ADM.open === a.user_id ? 'Hide posts' : 'See posts'); see.addEventListener('click', () => { ADM.open = ADM.open === a.user_id ? null : a.user_id; adminRender(); }); row.appendChild(see);
      if(!a.is_admin){
        const b = pillBtn('⛔ Ban', 'comm-report'); b.addEventListener('click', () => admBanForm(card, a.user_id, a.display, redraw)); row.appendChild(b);
      }
      card.appendChild(row); box.appendChild(card);
      if(ADM.open === a.user_id){
        const sub = document.createElement('div'); sub.className = 'adm-sub'; sub.textContent = 'Loading posts…'; card.appendChild(sub);
        admPosts({user: a.user_id}).then(ps => { sub.textContent = ps.length ? '' : 'No posts.'; ps.forEach(p => sub.appendChild(admPostCard(p, null, redraw))); }).catch(e => { sub.textContent = errStr(e); });
      }
    });
  }catch(e){ box.innerHTML = ''; const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'Admin: ' + errStr(e); box.appendChild(p); }
}
$('adminTabs').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if(!b) return; ADM.tab = b.dataset.a; ADM.open = null; adminRender(); });
$('admSort').addEventListener('change', () => { ADM.sort = $('admSort').value; adminRender(); });

/* link the signed-in Supabase user to a local profile 'cloud:<id>' (no password: the email code is the lock) */
async function cloudStart(user, wantDisplay, quiet){
  const sb = await cloud();
  CLOUD.user = user; CLOUD.username = (user.user_metadata && user.user_metadata.username) || String(user.email || '').split('@')[0];
  const prof = sbOk(await sb.from('profiles').select('display').eq('user_id', user.id).maybeSingle());
  let display = prof && prof.display;
  if(!display){ display = (wantDisplay || CLOUD.username || 'artist').slice(0, 32); sbOk(await sb.from('profiles').upsert({user_id: user.id, display})); }
  CLOUD.display = display;
  const key = 'cloud:' + user.id;
  let rec = await acctGet(key);
  if(!rec) rec = {name: key, display, cloud: true, created: Date.now(), updated: 0, settings: acctSettings()};
  rec.display = display; rec.cloud = true;
  const row = sbOk(await sb.from('settings').select('data,updated_at').eq('user_id', user.id).maybeSingle());
  const rT = row ? Date.parse(row.updated_at) : 0, pulled = !!(row && rT > (rec.updated || 0));
  if(pulled){ rec.settings = row.data; rec.updated = rT; }
  await acctPut(rec);
  if(!ACCT.user || ACCT.user.key !== key){
    await acctLoad(rec);
  } else if(pulled){ cloudApply(rec.settings); }
  ACCT.user.cloud = true;
  if(!row || !pulled) await cloudPushSettings().catch(e => log('Cloud: settings upload failed: '+errStr(e), 'err'));
  try{ localStorage.setItem('fotitaUser', key); localStorage.removeItem('fotitaGuest'); }catch(_){}
  if(!quiet) log('Signed in as '+display+(pulled ? ' · settings loaded from your account' : ' · settings saved to your account'), 'ok');
  await cloudRoles();
  acctInfo(); if(!$('commPage').hidden) commRender();
}
/* V1.5.2: username + password. Supabase needs an email, so the account email is <username>@CLOUD_USER_DOMAIN
   (never mailed: "Confirm email" must be OFF in Supabase). An optional real recovery email is kept private in public.recovery. */
const CLOUD_USER_DOMAIN = 'users.baobab-caboy.github.io';
const cloudUname = () => $('cloudUser').value.trim().toLowerCase();
let cloudCreating = false;
async function cloudAuth(create){
  const u = cloudUname(), pass = $('cloudPass').value, rec = $('cloudRecovery').value.trim();
  if(create && !cloudCreating){ cloudCreating = true; $('cloudRecovery').hidden = false; $('btnCloudNew').textContent = 'Create it'; cloudMsg('Choose a username (shown on your posts) and a password. Add an email only if you want help getting back in later.'); return; }
  if(!/^[a-z0-9_.-]{3,20}$/.test(u)){ cloudMsg('Username: 3 to 20 letters, numbers, dots, dashes or _'); return; }
  if(pass.length < 8){ cloudMsg('Password: 8 characters or more.'); return; }
  if(create && !$('cloudAge').checked){ cloudMsg(T_('You must be 14 or older to create an account. You can still use the whole app on this device without one.')); return; }   /* V1.9.1 owner decision 2026-12-17: accounts 14+ only (terms v2.1 §2) */
  if(create && rec && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rec)){ cloudMsg('That recovery email looks wrong (or leave it empty).'); return; }
  const b = create ? $('btnCloudNew') : $('btnCloudIn'); b.disabled = true; cloudMsg(create ? 'Creating…' : 'Signing in…');
  try{
    const sb = await cloud(), email = u + '@' + CLOUD_USER_DOMAIN;
    let d;
    if(create){
      if(badWords(u)) throw new Error('Please choose another username.');
      try{ const bn = (await sb.from('banned_names').select('display').eq('display', u.toLowerCase()).maybeSingle()).data; if(bn) throw new Error('That username cannot be used.'); }catch(e){ if(/cannot be used/.test(e.message)) throw e; }
      const r = await sb.auth.signUp({email, password: pass, options: {data: {username: u}}});
      if(r.error && /already|registered|exists/i.test(r.error.message)) throw new Error('That username is taken.');
      d = sbOk(r);
      if(!d || !d.session) throw new Error('Account made, but Supabase is waiting for an email confirmation. Owner: turn off "Confirm email" in Supabase → Authentication → Sign In / Providers → Email.');
    } else {
      const r = await sb.auth.signInWithPassword({email, password: pass});
      if(r.error && /invalid login|credentials/i.test(r.error.message)) throw new Error('Wrong username or password.');
      d = sbOk(r);
    }
    const user = (d && d.user) || (d && d.session && d.session.user);
    if(!user) throw new Error('No user returned');
    await cloudStart(user, u);
    if(create && rec){ try{ sbOk(await sb.from('recovery').upsert({user_id: user.id, email: rec})); }catch(e){ log('Recovery email not saved: '+errStr(e), 'err'); } }
    $('cloudPass').value = ''; $('cloudRecovery').value = ''; $('cloudRecovery').hidden = true; $('cloudAge').checked = false; cloudCreating = false; $('btnCloudNew').textContent = 'Create account'; cloudMsg('');
    $('acctOverlay').hidden = true;
  }catch(e){ cloudMsg(errStr(e).replace(/^Error:\s*/, '')); log('Account: '+errStr(e), 'err'); }
  b.disabled = false;
}
async function cloudSignOut(){
  if(!CLOUD.user) return;
  try{ const sb = await cloud(); await sb.auth.signOut(); }catch(_){}
  CLOUD.user = null; CLOUD.admin = false; $('commAdminTab').hidden = true; if(COMM.gallery === 'admin') COMM.gallery = 'art';
  log('Signed out of your FOTITAS account', 'ok');
}
async function cloudDeleteAccount(){
  if(!CLOUD.user) return;
  const sb = await cloud(), uid = CLOUD.user.id;
  try{   /* V1.8.4 owner decision: your Community posts stay after you delete your account (docs/supabase/v184_keep_posts.sql); their images are kept */
    const keep = new Set(), rows = sbOk(await sb.from('posts').select('image_path,gift_path').eq('user_id', uid).limit(5000)) || []; rows.forEach(r => { if(r.image_path) keep.add(r.image_path); if(r.gift_path) keep.add(r.gift_path); });   /* review: if this query fails we remove nothing (the catch below) */
    const files = (sbOk(await sb.storage.from('community').list(uid, {limit: 1000})) || []).map(f => uid + '/' + f.name).filter(f => !keep.has(f));
    if(files.length) sbOk(await sb.storage.from('community').remove(files));
  }catch(e){ log('Cloud: could not remove all your images: '+errStr(e), 'err'); }
  sbOk(await sb.rpc('delete_me'));
  const key = 'cloud:' + uid;
  try{ await idb('profiles', 'readwrite', st => st.delete(key)); await rollWipe(key); }catch(_){}
  try{ await sb.auth.signOut(); }catch(_){}
  CLOUD.user = null; ACCT.user = null; ACCT.saved = new Set(); try{ sessionClear(); }catch(_){}
  try{ localStorage.removeItem('fotitaUser'); }catch(_){}
  $('btnAccount').classList.remove('on');
  log('Cloud account deleted (settings, likes and private images removed; your Community posts stay).', 'ok');
  acctShow();
}
/* Community on the server: same interface as COMM_LOCAL + block() */
const COMM_CLOUD = {
  name: 'cloud', cache: {},
  url(path){ return CLOUD.sb.storage.from('community').getPublicUrl(path).data.publicUrl; },
  needUser(){ if(!CLOUD.user) throw new Error('Sign in to your FOTITAS account (👤) first'); },
  cols: 'id,user_id,gallery,author,caption,settings,image_path,gift_path,likes,reports,created_at,mods,in_gallery',
  async query(build){
    const sb = await cloud(); let r = await build(sb.from('posts').select(this.cols));
    if(r.error && /mods|in_gallery/.test(r.error.message || '')){ this.cols = this.cols.replace(',mods,in_gallery', ''); r = await build(sb.from('posts').select(this.cols)); }
    return sbOk(r) || [];
  },
  async list(g, o){
    o = o || {}; const sb = await cloud(), off = o.offset || 0, lim = o.limit || 24;
    let ids = null;
    if(o.fav){ this.needUser(); ids = (sbOk(await sb.from('likes').select('post_id').eq('user_id', CLOUD.user.id)) || []).map(r => r.post_id); if(!ids.length) return []; }
    const rows = await this.query(q => { q = o.user ? q.eq('user_id', o.user) : q.in('gallery', ['art', 'gift']); if(ids) q = q.in('id', ids); if(o.gallery) q = q.eq('in_gallery', true);
      if(o.tag) q = q.ilike('mods', '%' + o.tag.replace(/[%_]/g, '') + '%');   /* Dec 9b: tag filter */
      if(o.since) q = q.gte('created_at', new Date(o.since).toISOString());
      if(o.sort === 'top') q = q.order('likes', {ascending: false}); return q.order('created_at', {ascending: false}).range(off, off + lim - 1); });
    const liked = new Set(), reported = new Set(), blocked = new Set();
    if(CLOUD.user){
      const uid = CLOUD.user.id, ids = rows.map(r => r.id);
      (sbOk(await sb.from('blocks').select('blocked').eq('user_id', uid)) || []).forEach(r => blocked.add(r.blocked));
      if(ids.length){
        (sbOk(await sb.from('likes').select('post_id').eq('user_id', uid).in('post_id', ids)) || []).forEach(r => liked.add(r.post_id));
        (sbOk(await sb.from('reports').select('post_id').eq('user_id', uid).in('post_id', ids)) || []).forEach(r => reported.add(r.post_id));
      }
    }
    this.cache = {};
    return rows.filter(r => !blocked.has(r.user_id)).map(r => {
      const p = {id: r.id, gallery: r.gallery, author: r.author, authorKey: r.user_id ? 'cloud:' + r.user_id : '', authorId: r.user_id || null,   /* V1.8.4: user_id null = account deleted, post kept */ caption: r.caption, settings: r.settings,
        image: this.url(r.image_path), giftUrl: r.gift_path && String(r.settings || '').startsWith('8-page zine') ? this.url(r.gift_path) : null, gift: null, likes: r.likes || 0, reports: 0,
        mods: r.mods || '', inGallery: !!r.in_gallery,
        created: Date.parse(r.created_at), paths: [r.image_path, r.gift_path].filter(Boolean)};
      this.cache[r.id] = {post: p, liked: liked.has(r.id), reported: reported.has(r.id)};
      return p;
    });
  },
  async mine(id){ const c = this.cache[id]; return c ? {liked: c.liked, reported: c.reported} : {}; },
  async get(id){ const c = this.cache[id]; return c ? c.post : null; },
  async like(id){
    this.needUser(); const sb = await cloud(), uid = CLOUD.user.id, c = this.cache[id] || {};
    if(c.liked) sbOk(await sb.from('likes').delete().eq('post_id', id).eq('user_id', uid));
    else sbOk(await sb.from('likes').insert({post_id: id, user_id: uid}), ['23505']);
  },
  async report(id, why){ this.needUser(); const sb = await cloud(); sbOk(await sb.from('reports').insert({post_id: id, user_id: CLOUD.user.id, reason: why || 'other'}), ['23505']); if(this.cache[id]) this.cache[id].reported = true; },
  async setGallery(id, on){ this.needUser(); const sb = await cloud(); sbOk(await sb.from('posts').update({in_gallery: !!on}).eq('id', id).eq('user_id', CLOUD.user.id)); },
  async block(authorId){ this.needUser(); const sb = await cloud(); sbOk(await sb.from('blocks').insert({user_id: CLOUD.user.id, blocked: authorId}), ['23505']); },
  async remove(id){
    this.needUser(); const sb = await cloud(), c = this.cache[id];
    sbOk(await sb.from('posts').delete().eq('id', id));
    if(c && c.post.paths.length){ try{ sbOk(await sb.storage.from('community').remove(c.post.paths)); }catch(e){ log('Post deleted; image cleanup failed: '+errStr(e), 'err'); } }
  },
  async post(p){
    this.needUser(); const sb = await cloud(), uid = CLOUD.user.id, id = cloudUuid(), bucket = sb.storage.from('community');
    const blob = dataUrlBlob(p.image), ext = blob.type === 'image/jpeg' ? 'jpg' : 'png', imgPath = uid + '/' + id + '.' + ext;
    sbOk(await bucket.upload(imgPath, blob, {contentType: blob.type, upsert: false}));
    let giftPath = null;
    if(p.gift){
      const gp = uid + '/' + id + '.fotitas.json';
      try{ sbOk(await bucket.upload(gp, new Blob([JSON.stringify(p.gift)], {type: 'application/json'}), {contentType: 'application/json', upsert: false})); giftPath = gp; }
      catch(e){ log('Gift file too big or refused, posting the picture only: '+errStr(e), 'err'); }
    }
    try{
      const row = {id, user_id: uid, gallery: 'art', author: (CLOUD.display || p.author || 'artist').slice(0, 32), caption: (p.caption || '').slice(0, 120), settings: (p.settings || '').slice(0, 300), image_path: imgPath, gift_path: giftPath, mods: (p.mods || '').slice(0, 200)};
      let r = await sb.from('posts').insert(row);
      if(r.error && /mods/.test(r.error.message || '')){ delete row.mods; r = await sb.from('posts').insert(row); }   /* server not updated yet */
      sbOk(r);
    }
    catch(e){ try{ await bucket.remove([imgPath, giftPath].filter(Boolean)); }catch(_){} throw e; }
    return id;
  }
};
/* hook into the device profiles */
{ const _save = acctSaveSettings; acctSaveSettings = async function(){ await _save.apply(this, arguments); if(ACCT.user && ACCT.user.cloud && CLOUD.user) await cloudPushSettings().catch(e => log('Cloud: settings not synced: '+errStr(e), 'err')); }; }
{ const _load = acctLoad; acctLoad = async function(rec){ await _load.apply(this, arguments); if(rec && rec.cloud && ACCT.user) ACCT.user.cloud = true; }; }
{ const _info = acctInfo; acctInfo = function(){ _info.apply(this, arguments); if(ACCT.user && ACCT.user.cloud) $('acctInfo').textContent = (CLOUD.user ? 'FOTITAS account @' + CLOUD.username + ': your settings sync to every device you sign in on. ' : 'FOTITAS account (offline or signed out: changes sync next time). ') + historyQueue.length + ' roll items are saved on this device only for now.'; $('cloudDelRow').hidden = !(ACCT.user && ACCT.user.cloud && CLOUD.user); }; }
{ const _show = acctShow; acctShow = function(){ _show.apply(this, arguments); $('cloudDelRow').hidden = true; if(!ACCT.user && !$('acctOverlay').dataset.flowOpen){ ACF.mode = 'home'; ACF.step = 0; } acctFlow(); if(false)
  if(cloudOn()) $('acctFoot').textContent = 'A FOTITAS account keeps your settings on our server (Supabase) so they load on any device; your username and community posts are public; the recovery email is private. A profile on this phone only stays in this browser (nothing uploaded). Your Roll stays on this device: use Roll → Export as a backup.'; }; }
$('btnAccount').addEventListener('click', () => acctShow());
$('btnAcctOut').addEventListener('click', () => { cloudSignOut(); });
$('btnCloudIn').addEventListener('click', () => cloudAuth(false));
$('btnCloudNew').addEventListener('click', () => cloudAuth(true));
$('cloudPass').addEventListener('keydown', e => { if(e.key === 'Enter') cloudAuth(cloudCreating); });
$('btnCloudForgot').addEventListener('click', () => cloudMsg('Automatic reset by email is coming. For now, contact the FOTITAS team with your username and the recovery email you saved; we reset it by hand.'));
/* V1.8.3: delete my account: password + the word DELETE (accounts have no real email to send a code to) */
$('btnCloudDel').addEventListener('click', () => { $('acctDelBox').hidden = false; $('btnCloudDel').hidden = true; $('delPass').value = ''; $('delWord').value = ''; $('delMsg').textContent = ''; $('delPass').focus(); });
$('btnDelCancel').addEventListener('click', () => { $('acctDelBox').hidden = true; $('btnCloudDel').hidden = false; });
$('btnDelGo').addEventListener('click', async () => {
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t);
  if($('delWord').value.trim().toUpperCase() !== 'DELETE'){ $('delMsg').textContent = T('Type DELETE to confirm.'); return; }
  if(!CLOUD.user){ $('delMsg').textContent = T('Sign in first.'); return; }
  $('btnDelGo').disabled = true; $('delMsg').textContent = T('Checking your password…');
  try{ const sb = await cloud(), r = await sb.auth.signInWithPassword({email: CLOUD.username + '@' + CLOUD_USER_DOMAIN, password: $('delPass').value});
    if(r.error) throw new Error(T('Wrong password.'));
    await cloudDeleteAccount(); $('acctDelBox').hidden = true; $('btnCloudDel').hidden = false; }
  catch(e){ $('delMsg').textContent = errStr(e).replace(/^Error:\s*/, ''); }
  $('btnDelGo').disabled = false;
});
if(cloudOn()){
  COMM.store = COMM_CLOUD;
  $('cloudBox').hidden = false;
  /* resume: an existing Supabase session (also after tapping a magic link) */
  setTimeout(async () => {
    let remembered = null; try{ remembered = localStorage.getItem('fotitaUser'); }catch(_){}
    let hasAuth = false; try{ hasAuth = !!localStorage.getItem('fotitaCloudAuth') || /access_token|code=/.test(location.hash + location.search); }catch(_){}
    if(!hasAuth && !(remembered && remembered.startsWith('cloud:'))) return;
    try{
      const sb = await cloud(), d = sbOk(await sb.auth.getSession()), user = d && d.session && d.session.user;
      if(user){ await cloudStart(user, '', true); log('Email account: '+CLOUD.display+' (settings synced)', 'ok'); }
      else if(remembered && remembered.startsWith('cloud:')) log('Email sign-in expired: tap 👤 to sign in again. Your settings here are kept.', 'err');
    }catch(e){ log('Cloud: '+errStr(e)+' (working offline with the settings on this device)', 'err'); }
  }, 600);
}

