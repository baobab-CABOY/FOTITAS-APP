
/* ===================== V1.8.4 (2026-12-14): clean start, Reset, session save, profile click-outside =====================
   allModsOff(): every image mod OFF (Funny Mirror, Optical, Sketch, Pixel Art, Doodle, Mask & Fawn, generated pictures).
   Called by Reset, after sign-in / cloud settings, and once at start-up, so nothing from the last visit comes back by itself.
   Session: the picture you are working on (+ its settings and the open mod) is saved on this device every few seconds.
   On the next start a pop-up asks "Continue where you left off?" (never restored without asking; Reset clears it). */
function allModsOff(){
  window.fotQuiet = Math.max(window.fotQuiet || 0, Date.now() + 400);
  try{ preFx = null; }catch(_){}
  try{ betaFx = null; }catch(_){}
  try{ activeZineSubTab = 'p3Sticker'; }catch(_){}
  try{ if(typeof PX !== 'undefined' && PX.on){ if(PX.live && typeof pxLiveStop === 'function') pxLiveStop(); pxPower(false); } }catch(_){}
  try{ if(typeof DP2_noKeep === 'function'){ DP2_noKeep(); dpShow(false); } document.body.classList.remove('doodling'); }catch(_){}
  try{ clearTimeout(MF.t); cancelAnimationFrame(MF.raf); MF.base = null; MF.lastOut = null; MF.hasMask = false; MF.maps = {}; MF.srcKey = null; MF.src = null; }catch(_){}
  try{ if(typeof SS !== 'undefined' && SS && SS.reset) SS.reset(); }catch(_){}
  try{ if(window.VID && VID.on) vidMode(false); }catch(_){}
  try{ if(src && src.mod){ src = null; last = null; blank(); } }catch(_){}
  try{ if(stream) liveFxStart(); }catch(_){}
  try{ modSwSync(); updTabDots(); }catch(_){}
}
/* start-up: whatever a saved profile or old setting did, the stage starts clean */
setTimeout(() => { if(!src) allModsOff(); }, 1200);

/* ---------- session: keep the work in progress ---------- */
const SESSION_KEY = ['\u0001session', 0];
let sessSig = '', sessEnc = null, sessBusy = false, sessOff = false; const sessIds = new WeakMap(); let sessN = 0;
const sessId = o => { if(!o || typeof o !== 'object') return 0; if(!sessIds.has(o)) sessIds.set(o, ++sessN); return sessIds.get(o); };
const sessHash = t => { let h = 0; for(let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return h; };
function sessionOpenCards(){ return [...document.querySelectorAll('#tabGrid > .tab-card.open, #lfGrid > .tab-card.open')].map(c => c.id).filter(Boolean); }
async function sessionSave(force){
  if(sessOff && $('fotiAsk').hidden) sessOff = false;   /* the pop-up was replaced by another one */
  if((sessBusy && !force) || sessOff || !last || !src) return;
  if(document.querySelector('#kiosk:not([hidden]), .pb-ov:not([hidden])')) return;
  const open = sessionOpenCards(), sig = [historyQueue.length, sessId(src), sessId(src && src.el), sessHash(JSON.stringify(collectForm())), open.join(','), rot, mirror, currentZoom, cropCx, cropCy, selectedStrips].join('|');
  if(!force && sig === sessSig) return;
  sessBusy = true;
  try{
    const it = snapshotState(); if(!it) return; it.t = Date.now();
    let o;   /* the picture is encoded once; only the settings change between saves */
    if(it.kind === 'image' && !it.mods && sessEnc && sessEnc.src === it.src) o = {t: it.t, ts: it.ts, label: it.label, form: it.form, st: it.st, kind: 'image', w: it.w, h: it.h, tags: [], cloud: null, src: sessEnc.data, thumb: sessEnc.thumb};
    else { o = await serializeItem(it); if(it.kind === 'image') sessEnc = {src: it.src, data: o.src, thumb: o.thumb}; }
    o.name = SESSION_KEY[0]; o.t = SESSION_KEY[1]; o.saved = Date.now(); o.open = open; o.user = (typeof ACCT !== 'undefined' && ACCT.user) ? ACCT.user.key : '';
    await idb('roll', 'readwrite', st => st.put(o)); sessSig = sig;
  }catch(e){ /* best effort: never disturb the work */ }
  finally{ sessBusy = false; }
}
async function sessionClear(){ sessSig = ''; sessEnc = null; try{ await idb('roll', 'readwrite', st => st.delete(SESSION_KEY)); }catch(_){} }
async function sessionGet(){ try{ return await idb('roll', 'readonly', st => st.get(SESSION_KEY)); }catch(_){ return null; } }
setInterval(() => { sessionSave(false); }, 5000);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden') sessionSave(true); });
window.addEventListener('pagehide', () => { sessionSave(true); });
async function sessionOffer(){
  const o = await sessionGet(); if(!o || !o.kind || !o.saved) return;
  if(Date.now() - o.saved > 1000 * 3600 * 24 * 14){ sessionClear(); return; }   /* older than two weeks: drop it */
  if(src) return;   /* already working on something */
  const me = (typeof ACCT !== 'undefined' && ACCT.user) ? ACCT.user.key : ''; if((o.user || '') !== me) return;   /* review: never offer another profile's picture */
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t);
  sessOff = true;
  fotiAsk('↩ ' + T('Continue where you left off?'), T('Your last picture and its settings were saved on this phone.'), [
    ['↩ ' + T('Continue'), async () => { sessOff = false; try{ const it = await deserializeItem(o); if(!it) return; await loadRollItem(it);
        (o.open || []).filter(id => { const c = $(id); return c && c.closest('#lfGrid'); }).forEach(id => { const c = $(id); const t = c.querySelector(':scope > .tab-toggle'); if(t && !c.classList.contains('open')) t.click(); });   /* review: only Look / Frame / Strip reopen; a mod reopened by a click would re-run and replace the restored picture */
        log('Session restored: back where you left off.', 'ok'); }catch(e){ log('Could not restore the last session: ' + errStr(e), 'err'); } }],
    ['✨ ' + T('Fresh start'), () => { sessOff = false; sessionClear(); }]]);
}
(function sessionWait(n){   /* after the welcome screens and the sign-in card */
  const busy = document.querySelector('.ob-ov, #acctOverlay:not([hidden]), .tour-ov, #fotiAsk:not([hidden])');
  if(busy && n < 120) return setTimeout(() => sessionWait(n + 1), 1000);
  setTimeout(sessionOffer, 600);
})(0);

