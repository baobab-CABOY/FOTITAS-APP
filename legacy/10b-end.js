/* ===================== V1.8.5 ☁ AUTO-SAVE THE ROLL TO THE CLOUD (owner 2026-12-15) =====================
   Signed in + switch on (👤 profile, default on): every new Roll picture goes to Free Cloud SD in the background,
   and older Roll pictures without ☁ follow, newest first, one at a time, until the cloud is full (then it stops and says so once). */
const AUTOC = {q: [], busy: false, full: false, warned: false};
const autoCloudOn = () => { try{ return localStorage.getItem('fotitasAutoCloud') !== '0'; }catch(_){ return true; } };
/* the auto-save itself: src/library/sync.js */
{ const box = $('prefTourNext') && $('prefTourNext').closest('.pref-row'); if(box){ const row = document.createElement('div'); row.className = 'pref-row'; row.innerHTML = '<label class="chk" style="margin-top:0"><input type="checkbox" id="prefAutoCloud"> ☁ Auto-save my Roll to my cloud (while there is space)</label>'; box.after(row);
  $('prefAutoCloud').checked = autoCloudOn(); $('prefAutoCloud').addEventListener('change', e => { try{ localStorage.setItem('fotitasAutoCloud', e.target.checked ? '1' : '0'); }catch(_){} AUTOC.full = false; AUTOC.warned = false; if(e.target.checked) autoCloudRun(); }); } }
{ const _cr = cloudRender; cloudRender = async function(){ AUTOC.full = false; return _cr.apply(this, arguments); }; }   /* after deleting in My cloud, try again */

/* ---------- Community: Ideas & challenges in one tab ---------- */
{ const sw = $('ideasSwitch'); if(sw && $('commTools')) $('commTools').after(sw); if(sw) sw.addEventListener('click', e => { const b = e.target.closest('[data-is]'); if(!b) return; COMM.ideasSub = b.dataset.is; COMM.gallery = 'ideas'; commRender(); }); }

/* ---------- profile: a tap outside the card closes it ---------- */
{ const ao = $('acctOverlay'); if(ao) ao.addEventListener('click', e => { if(e.target !== ao) return; ao.hidden = true; try{ if(!ACCT.user && !(typeof CLOUD !== 'undefined' && CLOUD.user)) localStorage.setItem('fotitaGuest', '1'); }catch(_){} }); }
