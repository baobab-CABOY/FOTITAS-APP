'use strict';
/* THE SIGN-IN, KEPT TRUE (2026-12-30): the app notices when the sign-in ends, comes back by itself when there is internet again, and looks again at the cloud when
   you come back to the app. The sign-in itself: legacy/01n-cloud.js. Plain script, loaded after roll.js. */
{ let told = null, started = null, tries = 0, last = 0;
  { const c = cloud; cloud = async function(){ const sb = await c.apply(this, arguments);
      if(told !== sb){ told = sb; if(sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(e => { if(e === 'SIGNED_OUT') setTimeout(ended, 0); }); }   /* never call the cloud from inside this event */
      return sb; }; }
  { const s = cloudStart; cloudStart = async function(user){ started = null; const r = await s.apply(this, arguments); started = user.id; tries = 0; return r; }; }
  /* expired, or signed out in another tab: not "cloud full", and nothing is sent any more */
  function ended(){ if(CLOUD.leaving || !CLOUD.user) return; CLOUD.user = null; CLOUD.admin = false; started = null; $('commAdminTab').hidden = true; if(ACCT.user && String(ACCT.user.key).startsWith('cloud:')) cloudLostSet(true); else renderHistory(); }
  async function wake(){ if(document.visibilityState === 'hidden' || CLOUD.leaving || !ACCT.user || !String(ACCT.user.key).startsWith('cloud:')) return;
    if(CLOUD.user && started === CLOUD.user.id){ rollRefresh(); return; }
    if(Date.now() - last < Math.min(300000, 5000 * 2 ** tries)) return; last = Date.now(); tries++;
    try{ const d = sbOk(await (await cloud()).auth.getSession()), u = d && d.session && d.session.user; if(u && ACCT.user && ACCT.user.key === 'cloud:' + u.id) await cloudStart(u, '', true); }catch(e){ log('Cloud: ' + errStr(e) + ' (tries again)', 'warn'); } }
  window.addEventListener('online', () => { last = 0; wake(); }); document.addEventListener('visibilitychange', wake); }
