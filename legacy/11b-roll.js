/* ===================== V1.9.0 D · ROLL = CLOUD =====================
   One Roll. Signed in and connected: every picture also goes to your cloud (auto-save always on), the Roll header shows the space used
   (Free: 10 MB, owner 2026-12-15, videos stay on the phone and count apart). Not signed in (or the cloud is not reachable): 10 pictures, on this phone only.
   The Roll shows the last few; ⤢ opens it full screen with everything in the cloud and the tag filters. */
const ROLL = {full: false, used: null, limit: undefined, warnedGuest: false, cloudLost: false};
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
async function rollUsage(){ if(!signedCloud()){ ROLL.used = null; window.rollHead(); return; }
  { const n = rollCloud.used(); if(n != null) ROLL.used = n; }   /* added up from the list of the cloud: no question to the server */
  try{ ROLL.vid = (await vidAll()).reduce((s, o) => s + ((o.blob && o.blob.size) || 0), 0); }catch(_){}
  window.rollHead(); }
/* caps: 10 without the cloud; cloud full = saved on the phone only, said once */
{ const _sh = saveToHistory; saveToHistory = function(){
    const r = _sh.apply(this, arguments);
    if(signedCloud() && ROLL.limit > 0 && ROLL.used >= ROLL.limit && !ROLL.warnedFull){ ROLL.warnedFull = true;
      fotiAsk('☁ ' + T('Your cloud is full'), T('New pictures are only on this phone until there is space. Delete a few pictures.'), [['🎞 ' + T('Open my Roll'), () => rollFull(true)], [T('OK')]]); }
    if(!ACCT.user && historyQueue.length > 10){ historyQueue.length = 10; renderHistory();
      if(!ROLL.warnedGuest){ ROLL.warnedGuest = true; fotiAsk('📱 ' + T('Your Roll is full (10 pictures)'), T('Without an account the Roll keeps your last 10 pictures, only on this phone, and they are gone when the app is closed. Make a free FOTITAS account to keep everything in your cloud.'), [['✨ ' + T('Make my account'), () => acctShow()], [T('OK')]]); } }
    setTimeout(rollUsage, 4000); return r; }; }
setTimeout(rollUsage, 3000);
