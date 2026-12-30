'use strict';
/* ---------- Profiles (V1.3.7): name + password, settings and Roll saved on THIS device (IndexedDB) ----------
   No server: nothing leaves the phone. The password is checked with a salted PBKDF2 hash; data is not encrypted. */
const ACCT = {db: null, user: null, saved: new Set(), syncing: false, timer: 0, setTimer: 0};
function acctDb(){
  if(ACCT.db) return Promise.resolve(ACCT.db);
  return new Promise((res, rej) => {
    if(!window.indexedDB){ rej(new Error('No IndexedDB in this browser')); return; }
    const r = indexedDB.open('fotita', 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('profiles', {keyPath: 'name'}); d.createObjectStore('roll', {keyPath: ['name', 't']}).createIndex('byName', 'name'); };
    r.onsuccess = () => { ACCT.db = r.result; res(ACCT.db); };
    r.onerror = () => rej(r.error);
  });
}
function idb(store, mode, fn){
  return acctDb().then(d => new Promise((res, rej) => { const tx = d.transaction(store, mode), st = tx.objectStore(store); const out = fn(st); tx.oncomplete = () => res(out && typeof out === 'object' && 'readyState' in out ? out.result : out); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }));
}
const acctGet = name => idb('profiles', 'readonly', st => st.get(name));
const acctPut = rec => idb('profiles', 'readwrite', st => st.put(rec));
async function acctHash(pass, salt){
  const enc = new TextEncoder(), c = (window.crypto && crypto.subtle) ? crypto.subtle : null;
  if(!c) throw new Error('This browser cannot hash passwords (needs HTTPS)');
  const k = await c.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await c.deriveBits({name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256'}, k, 256);
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
}
const acctKey = n => String(n || '').trim().toLowerCase();
/* V1.7.3: text and frame belong to one picture (kept in its Roll item), not to the account: a fresh start is blank */
const PER_PICTURE = ['caption', 'frame', 'stampOpt', 'stCap'];
/* V1.8.3: an account keeps only app-wide settings (Look, printer, Advanced). Mod controls stayed in it before, so signing in
   brought back a sticker, a Funny Mirror or a filter on start-up (owner report 2026-12-13). Old saved settings are filtered too. */
function acctKeep(id){ const el = $(id); if(!el || el.type === 'password' || /pass|recovery|^del/i.test(id)) return false; if(/^(fnGlobal|posterRes|posterScaleMode)$/.test(id)) return true; const card = el.closest('.tab-card'); return !card || card.id === 'tabLookCard'; }
function acctForm(f){ f = Object.assign({}, f || {}); PER_PICTURE.forEach(k => delete f[k]); Object.keys(f).forEach(k => { if(!acctKeep(k)) delete f[k]; }); return f; }
function acctSettings(){
  let theme = 'zine'; try{ theme = localStorage.getItem('fotitasTheme') || 'zine'; }catch(_){}
  return {form: acctForm(collectForm()), theme, modsOff: modsOff.slice(), printerModel: $('printerModel').value, look: currentLookKey};
}
const sorted = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x);   /* the server returns the names in another order */
async function acctSaveSettings(){
  if(!ACCT.user) return;
  const rec = await acctGet(ACCT.user.key); if(!rec) return;
  const st = acctSettings(); ACCT.stamp = rec.updated; if(rec.updated && sorted(st) === sorted(rec.settings)) return;
  rec.settings = st; if(!(CLOUD.user && CLOUD.sent === setKey(st))) rec.updated = ACCT.stamp = Date.now();   /* what came from the account is not newer than the account */
  await acctPut(rec);
}
/* acctSyncRoll: src/library/sync.js */
function acctSoon(){ if(!ACCT.user) return; clearTimeout(ACCT.timer); ACCT.timer = setTimeout(() => acctSyncRoll(), 900); }
function acctSettingsSoon(){ if(!ACCT.user) return; clearTimeout(ACCT.setTimer); ACCT.setTimer = setTimeout(() => acctSaveSettings().catch(()=>{}), 1500); }
async function acctLoad(rec){
  ACCT.user = {key: rec.name, display: rec.display || rec.name}; ACCT.saved = new Set();
  const st = rec.settings;
  if(st){
    if(st.form) applyForm(acctForm(st.form));
    if(st.theme) setTheme(st.theme, true);
    if(Array.isArray(st.modsOff)){ modsOff = st.modsOff.slice(); modsApply(); }
    if(st.printerModel && printerById(st.printerModel)) $('printerModel').value = st.printerModel;
    if(st.look && LOOKS[st.look] && typeof applyLook === 'function'){ try{ applyLook(st.look); if(st.form) applyForm(acctForm(st.form)); }catch(_){} }
  }
  const items = await idb('roll', 'readonly', s2 => s2.index('byName').getAll(rec.name));
  historyQueue.length = 0;
  for(const o of (items || []).reverse()){ if(!memAllow(MEM_ITEM_EST, 'the rest of your saved Roll')) break; try{ const it = await deserializeItem(o); if(it){ it.t = o.t; historyQueue.push(it); ACCT.saved.add(o.t); } }catch(_){} }
  historyQueue.sort((a, b) => b.t - a.t);
  renderHistory(); if(typeof schedule === 'function') schedule();
  try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist().then(ok => log('Profile storage '+(ok ? 'marked persistent' : 'may be cleared by the browser if space runs low'), ok ? 'ok' : 'err')); }catch(_){}
  $('btnAccount').classList.add('on'); $('btnAccount').title = 'Signed in: '+ACCT.user.display;
  try{ allModsOff(); }catch(_){}
  log('Signed in as '+ACCT.user.display+' · '+historyQueue.length+' roll items restored', 'ok');
  acctInfo();
}
function acctInfo(){
  if(!ACCT.user) return;
  $('acctWho').textContent = 'Signed in as ' + ACCT.user.display;
  $('acctInfo').textContent = historyQueue.length + ' roll items and your settings are saved on this device. Changes save by themselves.';
}
function acctShow(){
  const on = !!ACCT.user;
  $('acctForm').hidden = on; $('acctSigned').hidden = !on; $('btnAcctSkip').textContent = on ? 'Close' : 'Continue without signing in';
  $('acctMsg').textContent = ''; acctInfo();
  $('acctOverlay').hidden = false;
}
const acctMsg = t => { $('acctMsg').textContent = t; };
async function acctSignIn(create){
  const display = $('acctName').value.trim(), key = acctKey(display), pass = $('acctPass').value;
  if(!key){ acctMsg('Type a name.'); return; }
  if(pass.length < 4){ acctMsg('Password: 4 characters or more.'); return; }
  try{
    const rec = await acctGet(key);
    if(create){
      if(rec){ acctMsg('That name is taken on this device. Sign in instead.'); return; }
      const salt = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
      const nrec = {name: key, display, salt, hash: await acctHash(pass, salt), created: Date.now(), updated: Date.now(), settings: acctSettings()};
      await acctPut(nrec);
      await acctLoad(nrec); await acctSyncRoll();
      log('Profile created: '+display+' (current settings and Roll kept)', 'ok');
    } else {
      if(!rec){ acctMsg('No profile with that name on this device.'); return; }
      if(await acctHash(pass, rec.salt) !== rec.hash){ acctMsg('Wrong password.'); return; }
      CLOUD.gen++;
      await acctLoad(rec);
    }
    try{ if($('acctStay').checked) localStorage.setItem('fotitaUser', key); else localStorage.removeItem('fotitaUser'); localStorage.removeItem('fotitaGuest'); }catch(_){}
    $('acctPass').value = ''; $('acctOverlay').hidden = true;
  }catch(e){ acctMsg(errStr(e)); log('Profile error: '+errStr(e), 'err'); }
}
async function acctSignOut(){
  if(!ACCT.user) return;
  await acctSaveSettings().catch(()=>{}); await acctSyncRoll();
  log('Signed out: '+ACCT.user.display, 'ok');
  ACCT.user = null; ACCT.saved = new Set(); try{ sessionClear(); }catch(_){}
  historyQueue.length = 0; renderHistory();
  try{ localStorage.removeItem('fotitaUser'); }catch(_){}
  $('btnAccount').classList.remove('on'); $('btnAccount').title = 'Your profile';
  acctShow();
}
async function acctDelete(){
  if(!ACCT.user) return;
  const key = ACCT.user.key;
  await idb('profiles', 'readwrite', st => st.delete(key));
  await rollWipe(key);
  log('Profile deleted: '+ACCT.user.display+' (the Roll on screen is kept until you reload)', 'ok');
  ACCT.user = null; ACCT.saved = new Set(); try{ sessionClear(); }catch(_){}
  try{ localStorage.removeItem('fotitaUser'); }catch(_){}
  $('btnAccount').classList.remove('on'); acctShow();
}
  $('prefCompact').checked = localStorage.getItem('fotitasCompactMode') !== '0';
  document.body.classList.toggle('compact-mode', $('prefCompact').checked);
  $('prefCompact').addEventListener('change', e => { document.body.classList.toggle('compact-mode', e.target.checked); try{localStorage.setItem('fotitasCompactMode',e.target.checked?'1':'0');}catch(_){} });
  /* V1.8.2: three layouts; minimal = 4 icons per line, the green ON stays visible */
  { let lay = 'compact'; try{ lay = localStorage.getItem('fotitasLayout') || ($('prefCompact').checked ? 'compact' : 'normal'); }catch(_){}
    const setLay = v => { $('prefLayout').value = v; document.body.classList.toggle('minimal-mode', v === 'minimal'); $('prefCompact').checked = v !== 'normal'; document.body.classList.toggle('compact-mode', v !== 'normal'); try{ localStorage.setItem('fotitasLayout', v); localStorage.setItem('fotitasCompactMode', v !== 'normal' ? '1' : '0'); }catch(_){} };
    setLay(lay); $('prefLayout').addEventListener('change', e => setLay(e.target.value)); }
$('btnAccount').addEventListener('click', acctShow);
$('btnAcctIn').addEventListener('click', () => acctSignIn(false));
$('btnAcctNew').addEventListener('click', () => acctSignIn(true));
$('acctPass').addEventListener('keydown', e => { if(e.key === 'Enter') acctSignIn(false); });
$('btnAcctOut').addEventListener('click', acctSignOut);
$('btnAcctSaveNow').addEventListener('click', async () => { await acctSaveSettings().catch(()=>{}); await acctSyncRoll(); log('Profile saved', 'ok'); });
let acctDelArmed = 0;
$('btnAcctDel').addEventListener('click', () => {
  if(Date.now() - acctDelArmed > 4000){ acctDelArmed = Date.now(); $('btnAcctDel').textContent = 'Tap again to delete for good'; return; }
  $('btnAcctDel').textContent = 'Delete this profile'; acctDelete();
});
$('btnAcctSkip').addEventListener('click', () => { $('acctOverlay').hidden = true; if(!ACCT.user){ try{ localStorage.setItem('fotitaGuest', '1'); }catch(_){} } });
/* save on every change */
{ const _rh = renderHistory; renderHistory = function(){ _rh.apply(this, arguments); acctSoon(); }; }
document.addEventListener('change', e => { if(e.target && e.target.closest && e.target.closest('#acctOverlay')) return; acctSettingsSoon(); }, true);
document.addEventListener('click', e => { if(e.target && e.target.closest && e.target.closest('#stylePanel,#modGrid,.look-pill,[data-look]')) acctSettingsSoon(); }, true);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden' && ACCT.user){ acctSaveSettings().catch(()=>{}); acctSyncRoll(); } });
/* start: remembered profile → sign in silently; first visit → show the sign-in card */
/* a slow phone: the disk can answer before the later scripts are there; pictures read then lose their id and come back as new ones */
const appReady = new Promise(r => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r, {once: true}) : r());
(async () => {
  let u = null, guest = false; try{ u = localStorage.getItem('fotitaUser'); guest = !!localStorage.getItem('fotitaGuest'); }catch(_){}
  if(u){ try{ await appReady; const rec = await acctGet(u); if(rec){ await acctLoad(rec); return; } }catch(e){ log('Profile: could not open saved profile: '+errStr(e), 'err'); } }
  if(!guest) acctShow();
})();

