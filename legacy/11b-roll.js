/* ===================== V1.9.0 D · ROLL = CLOUD =====================
   One Roll. Signed in and connected: every picture also goes to your cloud (auto-save always on), the Roll header shows the space used
   (Free: 10 MB, owner 2026-12-15, videos stay on the phone and count apart). Not signed in (or the cloud is not reachable): 10 pictures, on this phone only.
   The Roll shows the last few; ⤢ opens it full screen with everything in the cloud and the tag filters. */
const ROLL = {full: false, used: null, warnedGuest: false, cloudLost: false};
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
  { const n = rollCloud.used(); if(n != null) ROLL.used = n; }   /* added up from the list of the cloud: no question to the server */
  try{ ROLL.vid = (await vidAll()).reduce((s, o) => s + ((o.blob && o.blob.size) || 0), 0); }catch(_){}
  rollHead(); }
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
/* compact Roll (last few) ↔ full screen Roll */
function rollFull(on){ ROLL.full = on; const card = $('histList').closest('.card'); card.classList.toggle('roll-full', on); document.body.classList.toggle('roll-open', on);
  $('btnRollFull').textContent = on ? '✕' : '⤢ ' + T('All'); if(on){ card.scrollTop = 0; rollUsage(); } renderHistory(); }
window.rollFull = rollFull;
{ const btns = document.querySelector('.roll-btns'); if(btns){ const b = document.createElement('button'); b.id = 'btnRollFull'; b.type = 'button'; b.className = 'pill roll-full-btn'; b.textContent = '⤢ ' + T('All'); b.title = T('Open the whole Roll (and your cloud)'); b.addEventListener('click', () => rollFull(!ROLL.full)); btns.prepend(b); } }
{ const lbl = document.querySelector('.roll-btns') && document.querySelector('.roll-btns').parentElement.querySelector('.label'); if(lbl) lbl.textContent = '🎞 ' + T('Roll'); }
setTimeout(rollUsage, 3000);
