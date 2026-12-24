
/* ===================== V1.9.0 (2026-12-15): owner list of Dec 15 =====================
   A · UI: Bluetooth button = connect / disconnect (or emergency stop while printing), no top Stop, colourful Community icon in every theme,
       outline profile icon, search opens a mod at its top, profile always saves, mods in pipeline order with dividers,
       Mod Store full screen with its own search, simple custom kits, minimal kit = 2 MAKE + 2 TRANSFORM + 2 EXPERIENCE, video player.
   Later sections of this block are added by the next batches (Paper & labels, Look presets, Roll = Cloud …). */

const T = t => (window.__i18n ? window.__i18n.tr(t) : t);
function toast(msg, kind){ let t = $('fotiToast'); if(!t){ t = document.createElement('div'); t.id = 'fotiToast'; t.className = 'foti-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = T(msg); t.dataset.k = kind || ''; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2400); }
window.fotiToast = toast;

/* ---- Bluetooth button: tap = connect; tap when connected = disconnect (+ message); tap while printing = emergency stop ---- */
{ const bt = $('btnConnect'); try{ bt.removeEventListener('click', connect); }catch(_){}
  bt.addEventListener('click', e => {
    const on = !!(dev && dev.gatt && dev.gatt.connected);
    const busy = printing || isPrintingSessionActive || (typeof SS !== 'undefined' && SS.printing) || (typeof SO !== 'undefined' && SO.on) || (typeof slitActive !== 'undefined' && slitActive) || Date.now() - (window.__lastPrintEnd || 0) < 5000;
    if(busy){ window.__btIntent = 'stop'; panicStop(); toast('⏹ Stopped. The printer is disconnected.', 'warn'); return; }
    if(on){ window.__btIntent = 'disconnect'; disconnect(); toast('🔌 Disconnected :)'); log('Bluetooth: disconnected (tap again to connect).', 'ok'); return; }
    window.__btIntent = 'connect'; connect();
  }, true);   /* capture: runs before the other listeners on this button, which read __btIntent */
  { const _dp = doPrint; doPrint = async function(){ try{ return await _dp.apply(this, arguments); } finally { window.__lastPrintEnd = Date.now(); } }; }
  const _u = updateCamSign; updateCamSign = function(c){ const r = _u.apply(this, arguments); const b = $('btnConnect');
    b.title = T((printing || isPrintingSessionActive) ? 'Printing · tap to STOP everything' : c ? 'Connected · tap to disconnect' : 'Connect a printer (Bluetooth)'); return r; };
  try{ updateCamSign(!!(dev && dev.gatt && dev.gatt.connected)); }catch(_){} }

/* ---- profile: always saving (no Save now); the daily challenge switch is remembered (device + account) ---- */
{ const _k = acctKeep; acctKeep = function(id){ if(/^(chalOn|chalOnAcct|prefTourNext)$/.test(id)) return false; return _k.apply(this, arguments); };
  const _s = acctSettings; acctSettings = function(){ const o = _s.apply(this, arguments); try{ o.chal = localStorage.getItem('fotitasChallenges') || '1'; o.help = localStorage.getItem('fotitaHelp') || 'on'; }catch(_){} return o; };
  const useChal = st => { if(!st) return; try{ if(st.chal) localStorage.setItem('fotitasChallenges', st.chal); if(st.help){ localStorage.setItem('fotitaHelp', st.help); helpOn = st.help !== 'off'; helpApply(); } }catch(_){} try{ chalRender(); chReminder(); }catch(_){} };
  const _l = acctLoad; acctLoad = async function(rec){ const r = await _l.apply(this, arguments); useChal(rec && rec.settings); return r; };
  const _c = cloudApply; cloudApply = function(st){ const r = _c.apply(this, arguments); useChal(st); return r; };
  document.addEventListener('change', e => { const t = e.target; if(!t || !t.id || t.type === 'file' || t.type === 'password') return; try{ acctSettingsSoon(); }catch(_){} }, true);
  const _ma = modsApply; modsApply = function(){ const r = _ma.apply(this, arguments); try{ acctSettingsSoon(); }catch(_){} return r; };
  { const p = $('prefTourNext'); if(p){ p.checked = false; try{ localStorage.removeItem('fotitasTourNext'); }catch(_){} } } }

/* ---- search: a mod opens with its title at the top (smooth scrolling was cancelled by the mod's own scroll) ---- */
{ const _co = chalOpenCard; chalOpenCard = function(id){ const r = _co.apply(this, arguments); const c = $(id); if(!c) return r;
    const tgt = c.querySelector(':scope > .tab-toggle') || c; let user = false; const stop = () => { user = true; };
    setTimeout(() => ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(ev => addEventListener(ev, stop, {capture: true, once: true})), 200);
    const go = () => { if(user) return; const y = Math.max(0, scrollY + tgt.getBoundingClientRect().top - 70); window.scrollTo({top: y, behavior: 'instant'}); };
    [150, 500, 900, 1500, 2300, 3300, 3800].forEach(t => setTimeout(go, t)); return r; }; }

/* ---- mods in pipeline order: MAKE · TRANSFORM · SHAPE · EXPERIENCES · ROOT (BETA mods sit with their family, orange) ---- */
const CAT_ORDER = ['make', 'transform', 'shape', 'experience', 'root', 'diy'];
const CAT_NAME = {make: '📷 MAKE', transform: '🔁 TRANSFORM', shape: '🖼 SHAPE', experience: '🎨 EXPERIENCES', root: '⚙️ ROOT', diy: '🧩 DIY'};
function modOrder(){
  const g = $('tabGrid'); if(!g) return;
  CAT_ORDER.forEach((k, i) => { let d = g.querySelector(':scope > .mod-div[data-c="' + k + '"]'); if(!d){ d = document.createElement('div'); d.className = 'mod-div'; d.dataset.c = k; d.textContent = T(CAT_NAME[k]); g.prepend(d); }
    d.style.order = String(i * 10); });
  [...g.querySelectorAll(':scope > .mod-div')].sort((a, b) => +a.style.order - +b.style.order).reverse().forEach(d => g.prepend(d));
  const seen = {};
  g.querySelectorAll(':scope > .tab-card').forEach(c => { const m = (typeof MODS !== 'undefined') && MODS.find(x => x.id === c.id); let k = c.id === 'tabModCard' ? 'store' : (m && m.cat) || c.dataset.cat || 'make'; if(k === 'beta' || k === 'creative') k = 'experience';
    const o = k === 'store' ? 99 : CAT_ORDER.indexOf(k) * 10 + 1; [...c.children].forEach(ch => { if(ch.classList.contains('tab-toggle') || ch.classList.contains('tab-body')) ch.style.order = String(o); });
    c.classList.toggle('is-beta', !!(m && m.beta)); if(!c.hidden && k !== 'store') seen[k] = 1; });
  g.querySelectorAll(':scope > .mod-div').forEach(d => d.hidden = !seen[d.dataset.c]);
}
window.modOrder = modOrder;
{ const _ma = modsApply; modsApply = function(){ const r = _ma.apply(this, arguments); try{ modOrder(); }catch(_){} return r; }; }
setTimeout(modOrder, 50); setTimeout(modOrder, 1500);

/* ---- Mod Store: full screen while open, own search, minimal kit, simple custom kits ---- */
{ const card = $('tabModCard'), body = $('tabModBody');
  const bar = document.createElement('div'); bar.className = 'ms-bar';
  bar.innerHTML = '<b>🧩 Mod Store</b><input id="msSearch" type="search" placeholder="Search mods…" aria-label="Search mods" autocomplete="off"><button type="button" class="pill" id="btnMsClose">✕</button>';
  body.prepend(bar);
  const filt = () => { const q = srchNorm($('msSearch').value); document.querySelectorAll('#modGrid .mod-item').forEach(b => { b.hidden = !!q && !srchNorm(b.textContent).includes(q); }); };
  $('msSearch').addEventListener('input', filt);
  $('btnMsClose').addEventListener('click', () => { const tg = card.querySelector(':scope > .tab-toggle'); if(card.classList.contains('open')) tg.click(); else body.hidden = true; document.body.classList.remove('ms-open'); });
  new MutationObserver(() => { const open = card.classList.contains('open') && !body.hidden; document.body.classList.toggle('ms-open', open); if(open){ $('msSearch').value = ''; filt(); body.scrollTop = 0; } }).observe(card, {attributes: true, attributeFilter: ['class']});
  new MutationObserver(() => { const open = card.classList.contains('open') && !body.hidden; document.body.classList.toggle('ms-open', open); }).observe(body, {attributes: true, attributeFilter: ['hidden']});
  const _ma = modsApply; modsApply = function(){ const r = _ma.apply(this, arguments); try{ if($('msSearch').value) filt(); }catch(_){} return r; };
  /* minimal kit: 2 MAKE + 2 TRANSFORM + 2 EXPERIENCES, ROOT always kept (owner 2026-12-15) */
  MOD_MIN.length = 0; MOD_MIN.push('tabFrameCard', 'tabStripCard', 'tabZineCard', 'tabBannerCard', 'tabMirrorCard', 'tabSketchCard', 'tabVideoCard', 'tabBookletCard', 'tabBoothCard', 'tabPaperCard', 'tabFontCard', 'tabPrinterWizCard', 'tabSkinCard');
  /* custom kit: tap the mods you want; the app shows them at once and the kit is saved at every tap */
  $('modGrid').addEventListener('click', e => { if(!KIT_EDIT || !e.target.closest('[data-mod]') || e.target.closest('[data-q]')) return; setTimeout(() => { if(!KIT_EDIT) return; modsOff = MODS.map(m => m.id).filter(id => !KIT_EDIT.ids.includes(id)); modsApply(); }, 0); });
  kitsRender = function(){
    const h = $('modKits'); h.innerHTML = '';
    MOD_KITS.forEach((k, i) => { const w = document.createElement('span'); w.className = 'kit-pill';
      const a = document.createElement('button'); a.type = 'button'; a.className = 'pill'; a.textContent = k.name + (k.ids.length ? ' (' + k.ids.length + ')' : ' ＋');
      a.addEventListener('click', () => { if(!k.ids.length){ kitEdit(i); return; } modsOff = MODS.map(m => m.id).filter(id => !k.ids.includes(id)); modsApply(); toast('🧩 ' + k.name); log('Mod Store: kit ' + k.name, 'ok'); });
      const ed = document.createElement('button'); ed.type = 'button'; ed.className = 'pill kit-edit'; ed.textContent = '✏'; ed.title = T('Edit this kit'); ed.addEventListener('click', () => kitEdit(i));
      w.append(a, ed); h.appendChild(w); });
  };
  { const _ke = kitEdit; kitEdit = function(i){ const r = _ke.apply(this, arguments); try{ modsOff = MODS.map(m => m.id).filter(id => !KIT_EDIT.ids.includes(id)); modsApply(); }catch(_){} return r; }; }
  { const c = $('btnKitCancel'); if(c) c.hidden = true; const s = $('btnKitSave'); if(s) s.textContent = '✓ ' + T('Done'); }
  kitsRender(); }

