/* ===================== V1.9.0 D · ROLL = CLOUD =====================
   One Roll. Signed in and connected: every picture also goes to your cloud (auto-save always on), the Roll header shows the space used
   (Free: 10 MB, owner 2026-12-15, videos stay on the phone and count apart). Not signed in (or the cloud is not reachable): 10 pictures, on this phone only.
   The Roll shows the last few; ⤢ opens it full screen with everything in the cloud and the tag filters. */
const ROLL = {full: false, used: null, sizes: new Map(), warnedGuest: false, cloudLost: false};
const signedCloud = () => !!(typeof CLOUD !== 'undefined' && CLOUD.user);
const rollCap = () => signedCloud() ? ROLL_MAX : 10;
window.ROLLV = ROLL;
/* login check: a remembered cloud profile counts as signed in only once the cloud answers */
function cloudLostSet(on){ ROLL.cloudLost = on; document.body.classList.toggle('cloud-lost', on);
  const b = $('btnAccount'); if(b){ b.classList.toggle('lost', on); if(on){ b.classList.remove('on'); b.title = T('Not connected to your cloud · tap to sign in again'); } }
  if(on){ try{ $('acctWho').textContent = '⚠ ' + T('Not connected to your FOTITAS cloud'); $('acctInfo').textContent = T('New pictures stay on this phone until you sign in again.'); }catch(_){}
    fotiAsk('⚠ ' + T('Not connected to your cloud'), T('Your account is remembered on this phone, but the FOTITAS cloud did not answer (sign-in expired or no internet). New pictures stay on this phone until you sign in again.'), [['🔑 ' + T('Sign in again'), () => { try{ $('btnAcctOut').click(); }catch(_){} acctShow(); }], [T('Later')]]); }
  renderHistory(); }
{ const _cs = cloudStart; cloudStart = async function(){ const r = await _cs.apply(this, arguments); if(ROLL.cloudLost) cloudLostSet(false); try{ $('btnAccount').classList.add('on'); }catch(_){} rollUsage(); return r; };
  setTimeout(() => { try{ if(ACCT.user && String(ACCT.user.key).startsWith('cloud:') && !signedCloud()) cloudLostSet(true); }catch(_){} }, 9000);
  const _ai = acctInfo; acctInfo = function(){ const r = _ai.apply(this, arguments); if(ROLL.cloudLost){ $('acctWho').textContent = '⚠ ' + T('Not connected to your FOTITAS cloud'); } else if(signedCloud() && !/cloud by itself/.test($('acctInfo').textContent)){ $('acctInfo').textContent += ' ' + T('Your Roll is saved in your cloud by itself.'); } return r; }; }
/* the Roll is always auto-saved to the cloud (no switch) */
try{ localStorage.setItem('fotitasAutoCloud', '1'); }catch(_){} { const p = $('prefAutoCloud'); if(p){ const row = p.closest('.pref-row'); if(row) row.hidden = true; } }
/* space used */
async function rollUsage(){ if(!signedCloud()){ ROLL.used = null; rollHead(); return; }
  try{ const sb = await cloud(); ROLL.used = sbOk(await sb.rpc('cloud_used')) || 0;
    if(ROLL.full){ const files = (sbOk(await sb.storage.from('cloud').list(CLOUD.user.id, {limit: 1000})) || []); ROLL.sizes.clear();
      files.forEach(f => { const stem = f.name.replace(/(\.src)?\.[a-z]+$/i, ''), k = CLOUD.user.id + '/' + stem; ROLL.sizes.set(k, (ROLL.sizes.get(k) || 0) + ((f.metadata && f.metadata.size) || 0)); }); } }catch(_){}
  try{ const v = await vidAll(); ROLL.vid = v.reduce((s, o) => s + ((o.blob && o.blob.size) || 0), 0); ROLL.vidSizes = new Map(v.map(o => [o.id, (o.blob && o.blob.size) || 0])); }catch(_){}
  rollHead(); if(ROLL.full) renderHistory(); }
function rollHead(){ let h = $('rollSpace'); if(!h){ h = document.createElement('div'); h.id = 'rollSpace'; h.className = 'roll-space'; $('histList').before(h); }
  const vid = ROLL.vid ? ' · 📱 ' + T('videos') + ' ' + mb(ROLL.vid) : '';
  if(signedCloud() && !(typeof CLOUD !== 'undefined' && CLOUD.admin) && ROLL.used != null){ const p = Math.min(1, ROLL.used / CLOUD_LIMIT);
    h.innerHTML = '<span></span><i class="roll-meter"><b></b></i>'; h.querySelector('span').textContent = '☁ ' + mb(ROLL.used) + ' ' + T('of') + ' 10 MB' + vid; h.querySelector('b').style.width = (p * 100).toFixed(1) + '%'; h.classList.toggle('hot', p > .9); h.hidden = false; }
  else if(!signedCloud()){ h.innerHTML = ''; const s = document.createElement('span'); s.textContent = '📱 ' + historyQueue.length + ' / ' + (ACCT.user ? ROLL_MAX : 10) + ' ' + T('on this phone only') + vid; h.appendChild(s);
    const b = pillBtn('✨ ' + T('Make a FOTITAS account')); b.addEventListener('click', () => acctShow()); h.appendChild(b); h.hidden = false; }
  else { h.textContent = vid ? vid.slice(3) : ''; h.hidden = !vid; } }
/* caps: 10 without the cloud; cloud full = saved on the phone only, said once */
{ const _sh = saveToHistory; saveToHistory = function(){
    const r = _sh.apply(this, arguments);
    if(signedCloud() && !CLOUD.admin && ROLL.used >= CLOUD_LIMIT && !ROLL.warnedFull){ ROLL.warnedFull = true;
      fotiAsk('☁ ' + T('Your Free Cloud is full (10 MB)'), T('Your new pictures are saved on this phone, not in your cloud. Delete a few pictures in My cloud to make space.'), [['🎞 ' + T('Open my Roll'), () => rollFull(true)], [T('OK')]]); }
    if(!ACCT.user && historyQueue.length > 10){ historyQueue.length = 10; renderHistory();
      if(!ROLL.warnedGuest){ ROLL.warnedGuest = true; fotiAsk('📱 ' + T('Your Roll is full (10 pictures)'), T('Without an account the Roll keeps your last 10 pictures, only on this phone, and they are gone when the app is closed. Make a free FOTITAS account to keep everything in your cloud.'), [['✨ ' + T('Make my account'), () => acctShow()], [T('OK')]]); } }
    setTimeout(rollUsage, 4000); return r; }; }
/* the old lines go: no "Show my cloud pictures here", no "ONLY stored on this device" (kept only in "Just try it" mode) */
/* #rollCloudRow is hidden by CSS (the old code still writes to it) */
{ const _rh = renderHistory; renderHistory = function(){ const r = _rh.apply(this, arguments);
    const w = $('rollWarn'); let guest = false; try{ guest = !!localStorage.getItem('fotitaGuest') && !ACCT.user; }catch(_){} if(w) w.hidden = !(guest && historyQueue.length);
    if(ROLL.full && signedCloud() && !$('histList').querySelector('.roll-cloud-h')){ const mark = document.createElement('i'); mark.className = 'roll-cloud-h'; mark.hidden = true; $('histList').appendChild(mark); rollCloudList($('histList')); }
    if(ROLL.full){ $('histList').querySelectorAll('.hitem').forEach((el, i) => { const it = historyQueue[i]; if(!it || el.querySelector('.hsize')) return; let n = 0;
        if(it.video && ROLL.vidSizes) n = ROLL.vidSizes.get(it.video) || 0; else if(it.cloud) n = ROLL.sizes.get(String(it.cloud).replace(/(\.src)?\.[a-z]+$/i, '')) || 0;
        if(n){ const s = document.createElement('span'); s.className = 'hsize'; s.textContent = mb(n) + (it.video ? ' 📱' : ''); el.appendChild(s); } }); }
    rollHead(); return r; }; }
let rollShowCloudKeep = rollShowCloud; void rollShowCloudKeep;
/* compact Roll (last few) ↔ full screen Roll */
function rollFull(on){ ROLL.full = on; const card = $('histList').closest('.card'); card.classList.toggle('roll-full', on); document.body.classList.toggle('roll-open', on);
  $('btnRollFull').textContent = on ? '✕' : '⤢ ' + T('All'); if(on){ card.scrollTop = 0; rollUsage(); } renderHistory(); }
window.rollFull = rollFull;
{ const btns = document.querySelector('.roll-btns'); if(btns){ const b = document.createElement('button'); b.id = 'btnRollFull'; b.type = 'button'; b.className = 'pill roll-full-btn'; b.textContent = '⤢ ' + T('All'); b.title = T('Open the whole Roll (and your cloud)'); b.addEventListener('click', () => rollFull(!ROLL.full)); btns.prepend(b); } }
{ const lbl = document.querySelector('.roll-btns') && document.querySelector('.roll-btns').parentElement.querySelector('.label'); if(lbl) lbl.textContent = '🎞 ' + T('Roll'); }
setTimeout(rollUsage, 3000); setInterval(() => { if(signedCloud()) rollUsage(); }, 60000);

/* ---- My cloud: tiny = squares, tap to see it big, ✕ or outside closes; My gallery: what is public, in or out with one tap ---- */
{ const ov = document.createElement('div'); ov.id = 'cloudZoom'; ov.className = 'cloud-zoom'; ov.hidden = true; ov.innerHTML = '<img alt=""><button type="button" class="pill" aria-label="Close">✕</button><div class="row cz-acts"></div>'; document.body.appendChild(ov);
  const close = () => { ov.hidden = true; }; ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('button[aria-label="Close"]')) close(); });
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && !ov.hidden) close(); });
  $('cloudList').addEventListener('click', e => { const img = e.target.closest('.cloud-card .comm-img'); if(!img) return; const card = img.closest('.cloud-card'); ov.querySelector('img').src = img.src;
    const acts = ov.querySelector('.cz-acts'); acts.innerHTML = ''; card.querySelectorAll('.comm-actions > button').forEach(b => { const c = b.cloneNode(true); c.addEventListener('click', ev => { ev.stopPropagation(); b.click(); if(!/🗑|★/.test(b.textContent)) close(); }); acts.appendChild(c); });
    ov.hidden = false; });
  const head = $('cloudPage').querySelector('.comm-tools'); if(head){ const g = pillBtn('★ ' + T('My gallery')); g.id = 'btnMyGallery'; g.addEventListener('click', () => myGallery()); head.appendChild(g); } }
async function myGallery(){ const list = $('cloudList'); list.className = 'comm-list cloud-list comm-view-small'; list.innerHTML = '<p class="bhint">…</p>';
  if(!signedCloud()){ list.innerHTML = ''; return; }
  try{ const posts = await COMM.store.list('art', {user: CLOUD.user.id, sort: 'new', limit: 120}); list.innerHTML = '';
    const top = document.createElement('div'); top.className = 'row'; top.style.gridColumn = '1/-1'; const back = pillBtn('← ' + T('My cloud')); back.addEventListener('click', () => cloudRender()); top.appendChild(back);
    const n = document.createElement('p'); n.className = 'bhint'; n.textContent = T('Your shared pictures. ★ = in the gallery on your public profile. Tap ★ to put one in or take it out.'); top.appendChild(n); list.appendChild(top);
    if(!posts.length){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = T('Nothing shared yet: use 🌍 or ★ on a cloud picture.'); list.appendChild(p); return; }
    posts.forEach(p => { const c = document.createElement('div'); c.className = 'card comm-card cloud-card' + (p.inGallery ? ' in-gal' : ''); const im = document.createElement('img'); im.className = 'comm-img'; im.alt = p.caption || ''; im.src = p.url || p.image || ''; c.appendChild(im);
      const row = document.createElement('div'); row.className = 'row comm-actions'; const st = pillBtn(p.inGallery ? '★' : '☆'); st.title = T('In my gallery');
      st.addEventListener('click', async () => { try{ await COMM.store.setGallery(p.id, !p.inGallery); p.inGallery = !p.inGallery; st.textContent = p.inGallery ? '★' : '☆'; c.classList.toggle('in-gal', p.inGallery); toast(p.inGallery ? '★ ' + T('In your gallery') : T('Out of your gallery')); }catch(e){ log('Gallery: ' + errStr(e), 'err'); } });
      row.appendChild(st); c.appendChild(row); list.appendChild(c); }); }
  catch(e){ list.innerHTML = ''; const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'Gallery: ' + errStr(e); list.appendChild(p); } }
window.myGallery = myGallery;

