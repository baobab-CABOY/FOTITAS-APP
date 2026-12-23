
/* ===================== V1.9.0 (2026-12-15): owner list of Dec 15 =====================
   A · UI: Bluetooth button = connect / disconnect (or emergency stop while printing), no top Stop, colourful Community icon in every theme,
       outline profile icon, search opens a mod at its top, profile always saves, mods in pipeline order with dividers,
       Mod Store full screen with its own search, simple custom kits, minimal kit = 2 MAKE + 2 TRANSFORM + 2 EXPERIENCE, video player.
   Later sections of this block are added by the next batches (Paper & labels, Look presets, Roll = Cloud …). */
(() => {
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
  MOD_MIN.length = 0; MOD_MIN.push('tabZineCard', 'tabBannerCard', 'tabMirrorCard', 'tabSketchCard', 'tabVideoCard', 'tabBookletCard', 'tabBoothCard', 'tabPaperCard', 'tabFontCard', 'tabPrinterWizCard', 'tabSkinCard');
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

/* ---- video: smaller player, Share + Camera roll buttons, fresh start closes it, videos have their own Roll tag ---- */
{ const _pe = vidPlayerEl; vidPlayerEl = function(){ const fresh = !$('vidPlayer'); const p = _pe.apply(this, arguments);
    if(fresh){ const sh = p.querySelector('[data-v="share"]'); if(sh){ sh.textContent = '↗ ' + T('Share'); const cr = document.createElement('button'); cr.type = 'button'; cr.className = 'pill'; cr.dataset.v = 'roll'; cr.textContent = '📷 ' + T('Camera roll'); sh.after(cr);
        cr.addEventListener('click', async () => { const o = VID.cur; if(!o) return; const f = new File([o.blob], o.file, {type: o.type || o.blob.type});
          try{ if(navigator.canShare && navigator.canShare({files: [f]})){ toast('Choose “Save Video” to put it in your camera roll.'); await navigator.share({files: [f]}); return; } }catch(err){ if(err && err.name === 'AbortError') return; }
          const l = document.createElement('a'); l.href = URL.createObjectURL(o.blob); l.download = o.file; document.body.appendChild(l); l.click(); l.remove(); toast('Saved to your downloads.'); }); } }
    return p; };
  const _ar = appReset; appReset = function(){ try{ vidClose(); if(VID.on) vidMode(false); }catch(_){} return _ar.apply(this, arguments); };
  const _rt = rollAutoTags; rollAutoTags = function(it){ if(it && it.video) return ['videos']; return _rt.apply(this, arguments); }; }

/* ===================== V1.9.0 B · PAPER & LABELS: every standard roll, label and shape =====================
   PAPER_CAT: the media catalogue (sizes in mm, w = across the print head, h = along the feed; h 0 = continuous roll).
   Shapes: rect, round (circle / oval), flower (scalloped), heart, cloud, flag (cable flag: two zones + wrap spine, 2nd zone turned 180°),
   barbell (jewelry tag: two tabs + dead zone). Sensor: cont (roll), gap (die-cut), mark (black mark: clear labels).
   Sources: Phomemo, Niimbot, PeriPage, Paperang, Rongta shop listings + the owner's research summary (2026-12-15). Sizes are the
   seller's; zone splits of cable flags and jewelry tags are ESTIMATES until printed. docs/PAPER-CATALOG.md has the table. */
const PAPER_GROUPS = {roll: '🧻 Rolls (continuous)', tape: '🎗 Narrow tapes (D11, D30, H1)', rect: '🏷 Labels', square: '⬜ Squares', round: '⚪ Round & oval',
  fun: '🌸 Fun shapes', cable: '🔌 Cable flags', jewel: '💍 Jewelry tags', clear: '🫧 Clear (black mark)', ship: '📦 Shipping (4-inch printers)', band: '🎫 Wristbands'};
const PAPER_CAT = (() => { const L = [], add = (g, w, h, o) => L.push(Object.assign({g, w, h, s: 'rect', sen: h ? 'gap' : 'cont'}, o || {}));
  /* rolls: print width shown, the head decides the rest */
  add('roll', 58, 0, {n: '57–58 mm roll', fits: 'cat printers, M02, PeriPage A6, Paperang P1/P2, M110 continuous'}); add('roll', 53, 0, {n: '53 mm roll', fits: 'Phomemo M02 Pro'});
  add('roll', 50, 0, {n: '50 mm roll', fits: 'Phomemo M02S / T02, Niimbot continuous'}); add('roll', 25, 0, {n: '25 mm tape roll', fits: 'M02S / M02 Pro (left-aligned)', al: 'left'});
  add('roll', 15, 0, {n: '15 mm tape roll', fits: 'M02S / M02 Pro, Paperang LP15 (left-aligned)', al: 'left'}); add('roll', 80, 0, {n: '77–80 mm roll', fits: 'PeriPage A9, Paperang P3, 80 mm printers'});
  add('roll', 107, 0, {n: '4" roll', fits: 'PeriPage A40, Paperang C1 (110)'}); add('roll', 210, 0, {n: 'A4 roll / fanfold', fits: 'PeriPage A40, Paperang F1S/F2S, Phomemo M08F/M832'});
  /* narrow die-cut tapes (12–15 mm heads) */
  [[12, 22], [12, 30], [12, 40], [12, 50], [12, 75], [14, 22], [14, 30], [14, 40], [14, 50], [15, 30], [15, 40], [15, 50], [15, 60]].forEach(([w, h]) => add('tape', w, h, {fits: 'Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30'}));
  add('tape', 14, 28, {s: 'rect', r: 3, n: '14 × 28 rounded', fits: 'Niimbot D11 / D110 / N1'});
  /* rectangles */
  [[20, 10], [25, 15], [30, 15], [30, 20], [30, 40], [30, 50], [33, 15], [40, 20], [40, 30], [40, 50], [40, 60], [40, 70], [40, 80], [45, 15], [45, 60], [50, 15], [50, 20], [50, 25], [50, 30], [50, 40], [50, 70], [50, 80], [60, 40], [60, 80], [70, 80], [75, 50]]
    .forEach(([w, h]) => add('rect', w, h, {fits: w > 50 ? 'wide label printers (C1, PM241, RP410, B3S…)' : 'M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1'}));
  [[20, 20], [25, 25], [30, 30], [40, 40], [50, 50]].forEach(([w, h]) => add('square', w, h, {fits: 'M110 / M220, Niimbot B1 / B21'}));
  /* round & oval */
  [12, 14, 20, 21, 25, 30, 31, 35, 40, 45, 50, 60, 75].forEach(d => add('round', d, d, {s: 'round', n: '⌀ ' + d + ' mm circle', fits: d <= 15 ? 'Niimbot D11 / D110, D30' : d <= 50 ? 'M110 / M220, Niimbot B1 / B21, PeriPage A6' : 'wide label printers'}));
  [[40, 25], [50, 30], [40, 60], [30, 20]].forEach(([w, h]) => add('round', w, h, {s: 'round', n: w + ' × ' + h + ' oval', fits: 'M110 / M220, Niimbot B21'}));
  /* fun shapes (die-cut outlines; ESTIMATED geometry) */
  add('fun', 50, 50, {s: 'flower', n: 'Flower 50 × 50 (scalloped)', fits: 'Phomemo M110 / M220 / M221 flower rolls'}); add('fun', 40, 40, {s: 'flower', n: 'Flower 40 × 40', fits: 'M110 / M220'});
  add('fun', 40, 40, {s: 'heart', n: 'Heart 40 × 40', fits: 'M110 / M220, Niimbot B21'}); add('fun', 50, 45, {s: 'heart', n: 'Heart 50 × 45', fits: 'M110 / M220'});
  add('fun', 50, 35, {s: 'cloud', n: 'Cloud 50 × 35', fits: 'M110 / M220'}); add('fun', 40, 40, {s: 'star', n: 'Star 40 × 40', fits: 'M110 / M220'});
  /* cable flags: spine = the part that wraps the cable (estimate) */
  add('cable', 12.5, 109, {s: 'flag', spine: 39, n: 'Cable 12.5 × 109', fits: 'Niimbot D11 / D110 / D101 / H1'}); add('cable', 12.5, 74, {s: 'flag', spine: 24, n: 'Cable 12.5 × 74 (+35 tail)', fits: 'Niimbot D11 / D110'});
  add('cable', 14, 65, {s: 'flag', spine: 21, n: 'Cable 14 × 65', fits: 'Phomemo D30 / Q30'}); add('cable', 25, 76, {s: 'flag', spine: 26, n: 'Cable T 25 × 76', fits: 'Niimbot B21 / B1 / B3S'});
  add('cable', 30, 70, {s: 'flag', spine: 22, n: 'Cable 30 × 70', fits: 'M110 / M220'});
  /* jewelry tags (barbell): two tabs + a dead zone where the loop goes (estimate) */
  add('jewel', 30, 25, {s: 'barbell', spine: 5, n: 'Jewelry 30 × 25', fits: 'M110 / M220, Niimbot B21'}); add('jewel', 40, 25, {s: 'barbell', spine: 6, n: 'Jewelry 40 × 25', fits: 'M110 / M220'});
  add('jewel', 22, 60, {s: 'barbell', spine: 20, n: 'Jewelry barbell 22 × 60', fits: 'Niimbot B21 / B1'});
  /* clear stock needs black-mark sensing */
  [[40, 30], [50, 30], [40, 60], [50, 80]].forEach(([w, h]) => add('clear', w, h, {sen: 'mark', n: 'Clear ' + w + ' × ' + h, fits: 'M110 / M220, Niimbot B1 / B21 (black mark)'}));
  add('clear', 50, 50, {s: 'round', sen: 'mark', n: 'Clear ⌀ 50 round', fits: 'M110 / M220, Niimbot B1'}); add('clear', 12, 40, {sen: 'mark', n: 'Clear 12 × 40', fits: 'D30 / D11'});
  /* 4-inch shipping (head 104 mm: only 4-inch printers print all of it) */
  [[100, 150], [100, 100], [100, 50], [102, 152]].forEach(([w, h]) => add('ship', w, h, {n: w + ' × ' + h + (w === 100 && h === 150 ? ' (4×6")' : ''), fits: 'Phomemo PM241, Rongta RP410 / RP420, Paperang C1S (4-inch heads)', wide: 1}));
  add('band', 25, 254, {n: 'Wristband 25 × 254', fits: 'wristband printers (Rongta RPW210)'});
  L.forEach(p => { p.id = p.g === 'roll' ? 'roll' + p.w : p.w + 'x' + p.h + (p.s !== 'rect' ? ':' + p.s : '') + (p.r ? 'r' : '') + (p.sen === 'mark' ? ':mark' : ''); if(!p.n) p.n = p.w + ' × ' + p.h + ' mm'; });
  return L; })();
window.PAPER_CAT = PAPER_CAT;
/* most common per printer family, offered when a label printer connects */
const PAPER_CLASSIC = {
  m110: ['40x30', '50x30', '30x20', '50x50:round', '50x80'], niimbotB: ['50x30', '40x30', '30x15', '50x50:round', '40x60'], niimbotD: ['12x40', '14x30', '15x50', '12.5x109:flag'],
  dq: ['12x40', '14x40', '15x30', '14x22'], def: ['40x30', '50x30', '50x50:round']};
function paperById(id){ return PAPER_CAT.find(p => p.id === id) || null; }
function paperCurrent(){ if(!labelLock) return null; const sh = LBL.shape || 'rect'; return PAPER_CAT.find(p => p.h && p.w === labelLock.wMm && p.h === labelLock.hMm && p.s === sh && (!!p.r) === (!!LBL.rad) && (p.sen === 'mark') === ($('labelMedia').value === 'mark'))
  || PAPER_CAT.find(p => p.h && p.w === labelLock.wMm && p.h === labelLock.hMm && p.s === sh) || null; }
function paperApply(p){
  if(!p || !p.h){ $('labelSize').value = 'off'; $('labelSize').dispatchEvent(new Event('change')); $('labelMedia').value = 'continuous'; $('labelMedia').dispatchEvent(new Event('change'));
    LBL.shape = 'rect'; LBL.rad = 0; LBL.spine = 0; LBL.al = p && p.al || ''; lblSave(); try{ saveLabelPrefs(); }catch(_){} try{ lpLoad(); }catch(_){} if(src) draw(); return; }
  LBL.shape = p.s; LBL.rad = p.r || 0; LBL.spine = p.spine || 0; LBL.al = p.al || ''; if(LBL.zoom == null) LBL.zoom = 1; lblSave();
  $('labelMedia').value = p.sen === 'mark' ? 'mark' : 'gap'; lpSetSize(p.w, p.h); $('labelMedia').dispatchEvent(new Event('change'));
  try{ saveLabelPrefs(); }catch(_){} try{ lpLoad(); }catch(_){} if(src) draw();
}
window.paperApply = paperApply; window.paperById = paperById; window.paperCurrent = paperCurrent;

/* ---- shapes: inside test in label units (u, v in 0..1, upright) ---- */
function shapeIn(sh, u, v){
  const x = u - .5, y = v - .5;
  if(sh === 'round') return x * x / .25 + y * y / .25 <= 1;
  if(sh === 'flower'){ const d = Math.hypot(x, y) / .5, a = Math.atan2(y, x); return d <= .84 + .16 * Math.abs(Math.cos(4 * a)); }
  if(sh === 'heart'){ const X = x * 2.5, Y = (.08 - y) * 2.5; const q = X * X + Y * Y - 1; return q * q * q - X * X * Y * Y * Y <= 0; }
  if(sh === 'cloud'){ const C = [[-.27, .08, .2], [0, -.06, .27], [.27, .06, .21], [-.1, .16, .2], [.13, .17, .2]]; return C.some(([cx, cy, r]) => (x - cx) ** 2 + ((y - cy) * 1.15) ** 2 <= r * r); }
  if(sh === 'star'){ let c = false; for(let i = 0, j = 9; i < 10; j = i++){ const ai = -Math.PI / 2 + i * Math.PI / 5, aj = -Math.PI / 2 + j * Math.PI / 5, ri = i % 2 ? .21 : .5, rj = j % 2 ? .21 : .5;
      const xi = Math.cos(ai) * ri, yi = Math.sin(ai) * ri + .04, xj = Math.cos(aj) * rj, yj = Math.sin(aj) * rj + .04; if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  return true;
}
const SHAPED = s => /^(round|flower|heart|cloud|star)$/.test(s || '');
/* box-filtered sample of a 1-bit picture → 0..255 grey (255 = white), -1 = outside the picture */
function lfIntegral(o){ if(o.__I) return o.__I; const w = o.w, h = o.h, I = new Uint32Array((w + 1) * (h + 1));
  for(let y = 0; y < h; y++){ let r = 0; for(let x = 0; x < w; x++){ r += o.mono[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + r; } } o.__I = I; return I; }

/* labelFit (V1.9.0): replaces V1.8.2. The picture is fitted to the label (zoom 100 % = whole picture; zoom in to fill), can be
   zoomed out (white around), panned anywhere; the safe margin extends the label's own edge (a frame grows outwards instead of being cut);
   shapes mask the print; the view shows the margin and a red line on the label edge. Print bytes keep the same layout as before. */
labelFit = function(o, nat){
  if(!labelOn() || !o || o.color || o.labelFit) return o;
  const W = Math.min(384, Math.round(labelLock.wMm * 8 / 8) * 8), H = Math.max(8, Math.round(labelLock.hMm * 8)), bp = Math.round((+LBL.bleed || 0) * 8);
  const md = (typeof modelOf === 'function') ? modelOf(($('printerModel') || {}).value) : null, HW = Math.max(8, Math.floor(Math.min(384, md && md.w ? md.w * 203 / (md.dpi || 203) : 384) / 8) * 8);
  const PW = Math.min(HW, W + 2 * bp), PH = H, LH = H + 2 * bp, L = LBL.orient === 'L', CW = L ? LH : PW, CH = L ? PW : LH;
  const Wv = Math.min(W, PW), vb = Math.max(0, Math.round((PW - Wv) / 2));
  const I = L ? {x: bp, y: vb, w: H, h: Wv} : {x: vb, y: bp, w: Wv, h: H};   /* the real label inside the composition */
  const sh = LBL.shape || 'rect', zoned = sh === 'flag' || sh === 'barbell', len = L ? I.w : I.h, sp = Math.min(len - 16, Math.round((+LBL.spine || 0) * 8));
  const zl = zoned ? Math.max(8, Math.floor((len - sp) / 2)) : len;
  const B = zoned ? (L ? {x: I.x, y: I.y, w: zl, h: I.h} : {x: I.x, y: I.y, w: I.w, h: zl}) : I;   /* where the picture goes (zone A for flags / tags) */
  const zoom = Math.max(.2, Math.min(8, +LBL.zoom || 1)), sCon = Math.min(B.w / o.w, B.h / o.h), s = sCon * zoom;
  const sw = B.w / s, sh2 = B.h / s, x0 = (o.w - sw) * Math.min(1, Math.max(0, LBL.panX)), y0 = (o.h - sh2) * Math.min(1, Math.max(0, LBL.panY));
  const E = zoned ? B : {x: 0, y: 0, w: CW, h: CH};   /* the area filled from the picture before shapes / zones */
  let comp = null, native = false;
  /* 1. sharp path: dither straight from the photo at label size when the whole area is inside the photo and there is no frame / text */
  if(nat && labelNativeOK() && !zoned){ try{
    const ex0 = x0 + (E.x - B.x) / s, ey0 = y0 + (E.y - B.y) / s, ew = E.w / s, eh = E.h / s;
    if(ex0 >= -.5 && ey0 >= -.5 && ex0 + ew <= o.w + .5 && ey0 + eh <= o.h + .5){
      const R0 = cropRect(), kx = R0.w / o.w, ky = R0.h / o.h, R = {x: R0.x + ex0 * kx, y: R0.y + ey0 * ky, w: ew * kx, h: eh * ky};
      const g = computeGrayForSize(E.w, E.h, R); comp = ditherGrayToMono(g, E.w, E.h, $('mode').value, +$('th').value, +$('sf').value, 0, 1);
      if($('invert').checked) for(let i = 0; i < comp.length; i++) comp[i] ^= 1; native = true; } }catch(e){ comp = null; } }
  /* 2. from the finished dots: box-filter to grey when shrinking (no clumps), nearest when not; outside the label = its nearest edge */
  if(!comp){ const Ii = lfIntegral(o), ow = o.w + 1, g = new Float32Array(E.w * E.h), fp = 1 / s;
    for(let cy = 0; cy < E.h; cy++){ const py = E.y + cy, qy = Math.min(B.y + B.h - 1, Math.max(B.y, py));
      for(let cx = 0; cx < E.w; cx++){ const px = E.x + cx, qx = Math.min(B.x + B.w - 1, Math.max(B.x, px));
        let fx = x0 + (px - B.x) / s, fy = y0 + (py - B.y) / s;
        if(fx < 0 || fy < 0 || fx >= o.w || fy >= o.h){ if(qx === px && qy === py){ g[cy * E.w + cx] = 255; continue; } fx = x0 + (qx - B.x) / s; fy = y0 + (qy - B.y) / s;
          if(fx < 0 || fy < 0 || fx >= o.w || fy >= o.h){ g[cy * E.w + cx] = 255; continue; } }
        if(fp <= 1.05){ g[cy * E.w + cx] = o.mono[(fy | 0) * o.w + (fx | 0)] ? 0 : 255; continue; }
        const xa = Math.max(0, fx | 0), ya = Math.max(0, fy | 0), xb = Math.min(o.w, Math.max(xa + 1, Math.round(fx + fp))), yb = Math.min(o.h, Math.max(ya + 1, Math.round(fy + fp)));
        const n = (Ii[yb * ow + xb] - Ii[ya * ow + xb] - Ii[yb * ow + xa] + Ii[ya * ow + xa]) / ((xb - xa) * (yb - ya)); g[cy * E.w + cx] = 255 * (1 - n); } }
    if(1 / s > 1.05){ comp = ditherGrayToMono(g, E.w, E.h, ($('mode').value === 'off' ? 'atk' : $('mode').value), 128, +$('sf').value, 0, 1); }
    else { comp = new Uint8Array(E.w * E.h); for(let i = 0; i < g.length; i++) comp[i] = g[i] < 128 ? 1 : 0; } }
  /* 3. zones (cable flag / jewelry tag): zone B = zone A turned 180°, the spine stays blank */
  if(zoned){ const A = comp, F = new Uint8Array(CW * CH);
    for(let y = 0; y < B.h; y++) for(let x = 0; x < B.w; x++){ const v = A[y * B.w + x]; if(!v) continue;
      F[(B.y + y) * CW + B.x + x] = 1;
      const tx = L ? I.x + I.w - 1 - x : I.x + I.w - 1 - x, ty = L ? I.y + I.h - 1 - y : I.y + I.h - 1 - y; if(tx >= 0 && ty >= 0 && tx < CW && ty < CH) F[ty * CW + tx] = 1; }
    comp = F; }
  /* 4. shapes: clear what is outside the die-cut (grown by the safe margin so a small drift never shows white) */
  if(SHAPED(sh)){ const gx = (I.w + 2 * bp) / I.w, gy = (I.h + 2 * bp) / I.h;
    for(let y = 0; y < CH; y++) for(let x = 0; x < CW; x++){ const u = .5 + ((x + .5 - I.x) / I.w - .5) / gx, v = .5 + ((y + .5 - I.y) / I.h - .5) / gy; if(!(L ? shapeIn(sh, 1 - v, u) : shapeIn(sh, u, v))) comp[y * CW + x] = 0; } }
  /* 5. print buffer (same layout as V1.8.2): 384 wide, label length rows, landscape turned 90° for the head */
  const left = LBL.al === 'left' || (typeof LEFT_ALIGNED !== 'undefined' && LEFT_ALIGNED.includes(($('printerModel') || {}).value) && PW < HW);
  const m = new Uint8Array(384 * PH), ox = left ? 0 : (384 - PW) >> 1, nx = Math.round((+($('labelNudgeX') || {}).value || 0) * 8), ny = Math.round((+($('labelNudgeY') || {}).value || 0) * 8);
  for(let y = 0; y < PH; y++){ const ty = y + ny; if(ty < 0 || ty >= PH) continue;
    for(let x = 0; x < PW; x++){ const tx = ox + x + nx; if(tx < 0 || tx >= 384) continue; const yy = y + bp, v = L ? comp[(CH - 1 - x) * CW + yy] : comp[yy * CW + x]; m[ty * 384 + tx] = v; } }
  /* 6. the view: the whole composition with the margin, plus a guide (red label edge, dashed safe line, spine) */
  const guide = {I, bp, sh, zoned, L, sp, zl, safe: SHAPED(sh) ? 14 : 0, rad: Math.round((+LBL.rad || 0) * 8)};
  return {mono: m, w: 384, h: PH, labelFit: true, native, W: PW, view: {mono: comp, w: CW, h: CH, guide}};
};
function drawLabelGuide(x, G, vw, vh){
  const I = G.I, k = vw / Math.max(1, (G.I.x * 2 + G.I.w)); void k;
  x.save(); x.fillStyle = 'rgba(239,68,68,.16)';
  x.beginPath(); x.rect(0, 0, vw, vh); x.rect(I.x, I.y, I.w, I.h); x.fill('evenodd');   /* the margin: printed past the label edge */
  x.lineWidth = Math.max(2, Math.round(vw / 160)); x.strokeStyle = '#ef4444';
  const path = (inset) => { x.beginPath(); const N = 180;
    if(SHAPED(G.sh)){ /* trace the outline by marching around the centre */
      for(let i = 0; i <= N; i++){ const a = i / N * 2 * Math.PI; let lo = 0, hi = .75; for(let k2 = 0; k2 < 18; k2++){ const mid = (lo + hi) / 2, U = .5 + Math.cos(a) * mid, V0 = .5 + Math.sin(a) * mid; (G.L ? shapeIn(G.sh, 1 - V0, U) : shapeIn(G.sh, U, V0)) ? lo = mid : hi = mid; }
        const r = Math.max(0, lo - inset); const px = I.x + (.5 + Math.cos(a) * r) * I.w, py = I.y + (.5 + Math.sin(a) * r) * I.h; i ? x.lineTo(px, py) : x.moveTo(px, py); } }
    else { const ix = inset * I.w, iy = inset * I.h; if(x.roundRect && G.rad) x.roundRect(I.x + ix, I.y + iy, I.w - 2 * ix, I.h - 2 * iy, G.rad); else x.rect(I.x + ix, I.y + iy, I.w - 2 * ix, I.h - 2 * iy); }
    x.closePath(); };
  path(0); x.stroke();
  if(G.safe){ x.setLineDash([6, 5]); x.lineWidth = Math.max(1, x.lineWidth / 2); path(G.safe / Math.max(I.w, I.h)); x.stroke(); x.setLineDash([]); }
  if(G.zoned){ const s0 = G.zl, s1 = (G.L ? I.w : I.h) - G.zl; x.fillStyle = 'rgba(100,116,139,.22)'; if(G.L) x.fillRect(I.x + s0, I.y, s1 - s0, I.h); else x.fillRect(I.x, I.y + s0, I.w, s1 - s0);
    x.setLineDash([5, 4]); x.strokeStyle = '#64748b'; x.beginPath(); if(G.L){ x.moveTo(I.x + s0, I.y); x.lineTo(I.x + s0, I.y + I.h); x.moveTo(I.x + s1, I.y); x.lineTo(I.x + s1, I.y + I.h); } else { x.moveTo(I.x, I.y + s0); x.lineTo(I.x + I.w, I.y + s0); x.moveTo(I.x, I.y + s1); x.lineTo(I.x + I.w, I.y + s1); } x.stroke(); x.setLineDash([]); }
  x.restore();
}
window.drawLabelGuide = drawLabelGuide;
if(typeof LEFT_ALIGNED === 'undefined') window.LEFT_ALIGNED = [];   /* review: dq left-placement shrank D35/D50 prints in fitHead; layout stays centred as in V1.8.2 */   /* left-aligned heads (narrow media flush left): Phomemo D30 family; M02S narrow rolls via the catalogue (al: 'left') */

/* ---- zoom / pan on the label canvas: 100 % = whole picture, zoom out to 25 %, in to 800 %; pan always on; drag the stage ---- */
{ const zs = $('zoomSlider');
  const labMode = () => labelOn() && !canvasMode;
  zs.addEventListener('input', e => { if(!labMode()) return; e.stopImmediatePropagation(); LBL.zoom = Math.max(.25, Math.min(8, (+zs.value || 100) / 100)); lblSave(); $('zoomVal').textContent = Math.round(LBL.zoom * 100) + '%'; if(lastArgs) renderBitmapToView(...lastArgs); }, true);
  const _az = applyZoom; applyZoom = function(){ const r = _az.apply(this, arguments);
    if(labMode()){ if(currentZoom !== 100){ LBL._z0 = currentZoom; currentZoom = 100; } zs.min = 25; zs.max = 800; zs.value = Math.round((+LBL.zoom || 1) * 100); $('zoomVal').textContent = Math.round((+LBL.zoom || 1) * 100) + '%';
      $('panX').disabled = false; $('panY').disabled = false; $('panX').value = Math.round(LBL.panX * 1000); $('panY').value = Math.round(LBL.panY * 1000); }
    else if(+zs.min !== 100){ if(LBL._z0){ currentZoom = LBL._z0; LBL._z0 = 0; } zs.min = 100; zs.max = 400; zs.value = currentZoom; $('zoomVal').textContent = Math.round(currentZoom) + '%'; }
    return r; };
  /* drag the picture on the stage (label mode) */
  let d0 = null; const v = $('view');
  v.addEventListener('pointerdown', e => { if(!labMode() || !lastArgs) return; d0 = {x: e.clientX, y: e.clientY, px: LBL.panX, py: LBL.panY, w: v.clientWidth || 300, h: v.clientHeight || 300}; try{ v.setPointerCapture(e.pointerId); }catch(_){} });
  v.addEventListener('pointermove', e => { if(!d0) return; const z = +LBL.zoom || 1; LBL.panX = Math.min(1, Math.max(0, d0.px - (e.clientX - d0.x) / d0.w * Math.max(.4, z) * (z >= 1 ? 1 : -1)));
    LBL.panY = Math.min(1, Math.max(0, d0.py - (e.clientY - d0.y) / d0.h * Math.max(.4, z) * (z >= 1 ? 1 : -1))); cancelAnimationFrame(d0.raf); d0.raf = requestAnimationFrame(() => { if(lastArgs) renderBitmapToView(...lastArgs); $('panX').value = Math.round(LBL.panX * 1000); $('panY').value = Math.round(LBL.panY * 1000); }); });
  ['pointerup', 'pointercancel'].forEach(ev => v.addEventListener(ev, () => { if(d0){ d0 = null; lblSave(); } }));
  v.addEventListener('wheel', e => { if(!labMode()) return; e.preventDefault(); LBL.zoom = Math.max(.25, Math.min(8, (+LBL.zoom || 1) * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); lblSave(); applyZoom(); if(lastArgs) renderBitmapToView(...lastArgs); }, {passive: false}); }

{ const t = $('lpTest'); if(t) t.addEventListener('click', () => { const k = ['zoom', 'panX', 'panY', 'shape', 'spine'], keep = {}; k.forEach(x => keep[x] = LBL[x]);
    Object.assign(LBL, {zoom: 1, panX: .5, panY: .5, shape: 'rect', spine: 0}); window.__lpTest = true; setTimeout(() => { Object.assign(LBL, keep); window.__lpTest = false; }, 0); }, true); }   /* review: the 1 mm frames must not be zoomed, masked or mirrored */
/* ---- the frame follows the label: in label mode the photo is cropped to the label's shape so the frame sits on the label edge ---- */
{ let fk = 1; const _cv = cvF;
  cvF = function(){ const f = _cv.apply(this, arguments); if(!(labelOn() && src && canvasAllowed() && $('frame').value !== 'none' && !canvasMode && labelLock)) return f;
    const L = LBL.orient === 'L', la = L ? labelLock.hMm / labelLock.wMm : labelLock.wMm / labelLock.hMm, want = la / fk, {vw, vh} = viewDims(), a = vw / vh;
    return a > want ? {w: want / a, h: 1} : {w: 1, h: a / want}; };
  const _lf = labelFit; labelFit = function(o){ if(o && !o.labelFit && !window.__lpTest && labelOn() && $('frame').value !== 'none' && src){ try{ const R = cropRect(), ca = R.w / R.h, oa = o.w / o.h, nk = oa / ca;
      if(Math.abs(nk - fk) / fk > .02){ fk = nk; clearTimeout(labelFit.t); labelFit.t = setTimeout(() => { try{ clampCrop(); draw(); }catch(_){} }, 30); } }catch(_){} }
    return _lf.apply(this, arguments); }; }

/* ---- the view draws the guide on top of the dots ---- */
{ const _r = renderBitmapToView; renderBitmapToView = function(imgObj, tagNote, disp, ov){ const r = _r.apply(this, arguments);
    try{ const lf = last && last.labelFit && last.view && last.view.guide; if(lf && labelOn() && !ov){ const G = lf, vw = last.view.w, vh = last.view.h, cv = $('view'), sx = cv.width / vw, sy = cv.height / vh, x = cv.getContext('2d');
      const S = Object.assign({}, G, {I: {x: G.I.x * sx, y: G.I.y * sy, w: G.I.w * sx, h: G.I.h * sy}, zl: G.zl * (G.L ? sx : sy), rad: G.rad * sx}); drawLabelGuide(x, S, cv.width, cv.height); } }catch(e){}
    return r; }; }

/* ---- Paper & labels UI: groups, a tile per paper with its shape, sizes in mm and dots ---- */
function paperTileSvg(p){ const W = 46, H = 40, k = Math.min(W / Math.max(p.w, 1), H / Math.max(p.h || p.w * 1.6, 1)) * .9, w = Math.max(6, p.w * k), h = Math.max(6, (p.h || p.w * 1.6) * k), x = (W - w) / 2, y = (H - h) / 2;
  let sh = '';
  if(!p.h) sh = `<rect x="${x}" y="2" width="${w}" height="${H - 4}" rx="1" fill="#fff" stroke="#111" stroke-width="1.5"/><path d="M${x} ${H - 8}h${w}" stroke="#111" stroke-dasharray="2 2"/>`;
  else if(SHAPED(p.s)){ let d = ''; for(let i = 0; i <= 60; i++){ const a = i / 60 * 2 * Math.PI; let lo = 0, hi = .75; for(let q = 0; q < 14; q++){ const m = (lo + hi) / 2; shapeIn(p.s, .5 + Math.cos(a) * m, .5 + Math.sin(a) * m) ? lo = m : hi = m; } d += (i ? 'L' : 'M') + (x + (.5 + Math.cos(a) * lo) * w).toFixed(1) + ' ' + (y + (.5 + Math.sin(a) * lo) * h).toFixed(1); }
    sh = `<path d="${d}Z" fill="#fff" stroke="#111" stroke-width="1.5"/>`; }
  else if(p.s === 'flag' || p.s === 'barbell'){ const z = (h - (p.spine || 0) * k) / 2; sh = `<rect x="${x}" y="${y}" width="${w}" height="${z}" fill="#fff" stroke="#111" stroke-width="1.5"/><rect x="${x + w * .3}" y="${y + z}" width="${w * .4}" height="${h - 2 * z}" fill="#cbd5e1" stroke="#111"/><rect x="${x}" y="${y + h - z}" width="${w}" height="${z}" fill="#fff" stroke="#111" stroke-width="1.5"/>`; }
  else sh = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${p.r ? 3 : 1}" fill="${p.sen === 'mark' ? '#e0f2fe' : '#fff'}" stroke="#111" stroke-width="1.5"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${sh}</svg>`; }
{ const body = $('tabPaperBody'), old = $('lpPaper');
  /* new select (old listeners dropped): grouped options from the catalogue + Custom */
  const sel = old.cloneNode(false); sel.innerHTML = ''; old.replaceWith(sel);
  Object.entries(PAPER_GROUPS).forEach(([g, t]) => { const og = document.createElement('optgroup'); og.label = t; PAPER_CAT.filter(p => p.g === g).forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.n; og.appendChild(o); }); sel.appendChild(og); });
  { const o = document.createElement('option'); o.value = 'custom'; o.textContent = 'Custom…'; sel.appendChild(o); }
  const box = document.createElement('div'); box.className = 'pp-cat';
  box.innerHTML = '<div class="pp-groups" id="ppGroups"></div><div class="pp-tiles" id="ppTiles"></div><p class="bhint pp-now" id="ppNow"></p>';
  body.querySelector('.grid2').before(box);
  const cust = $('lpCustom'); if(cust && !$('lpShape')){ const l = document.createElement('label'); l.className = 'sl'; l.innerHTML = 'Shape<select id="lpShape"><option value="rect">Rectangle</option><option value="round">Circle / oval</option><option value="flower">Flower</option><option value="heart">Heart</option><option value="cloud">Cloud</option><option value="star">Star</option><option value="flag">Cable flag</option><option value="barbell">Jewelry tag</option></select>'; cust.appendChild(l); }
  let grp = 'rect';
  const tiles = () => { const g = $('ppGroups'), t = $('ppTiles'), cur = paperCurrent(), curId = labelLock ? (cur && cur.id) : ('roll' + (LBL.rollW || 58));
    g.innerHTML = ''; Object.entries(PAPER_GROUPS).forEach(([k, n]) => { const b = pillBtn(n.split(' ')[0] + ' ' + n.split(' ').slice(1).join(' ').replace(/\s*\(.*\)/, '')); b.classList.toggle('active', k === grp); b.addEventListener('click', () => { grp = k; tiles(); }); g.appendChild(b); });
    t.innerHTML = ''; PAPER_CAT.filter(p => p.g === grp).forEach(p => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pp-tile' + (p.id === curId ? ' on' : ''); b.title = p.n + ' · ' + p.fits;
      b.innerHTML = paperTileSvg(p) + '<b></b><small></small>'; b.querySelector('b').textContent = p.h ? (p.s === 'round' && p.w === p.h ? '⌀' + p.w : p.w + '×' + p.h) : p.w + ' mm'; b.querySelector('small').textContent = p.sen === 'mark' ? 'clear' : p.s === 'round' ? (p.w === p.h ? '' : 'oval') : p.s !== 'rect' ? p.s : p.h ? '' : 'roll';
      b.addEventListener('click', () => { if(!p.h) LBL.rollW = p.w; paperApply(p); tiles(); }); t.appendChild(b); });
    const c = cur; $('ppNow').textContent = labelLock ? '✓ ' + (c ? c.n : labelLock.wMm + ' × ' + labelLock.hMm + ' mm') + ' · ' + Math.round(Math.min(384, labelLock.wMm * 8)) + ' × ' + Math.round(labelLock.hMm * 8) + ' dots' + (c ? ' · fits ' + c.fits : '') + (c && c.wide ? ' · ⚠ only 48 mm print on a 2-inch head' : '') : '✓ Roll' + (LBL.rollW ? ' ' + LBL.rollW + ' mm' : '') + ': prints as long as the picture.'; };
  window.paperTiles = tiles;
  sel.addEventListener('change', () => { const v = sel.value; $('lpCustom').hidden = v !== 'custom'; if(v === 'custom'){ const w = +$('lpW').value || 40, h = +$('lpH').value || 30; LBL.shape = ($('lpShape') || {}).value || 'rect'; LBL.spine = LBL.shape === 'flag' ? Math.round(h * .32) : LBL.shape === 'barbell' ? 6 : 0; lblSave(); $('labelMedia').value = $('lpMedia').value === 'mark' ? 'mark' : 'gap'; lpSetSize(w, h); $('labelMedia').dispatchEvent(new Event('change')); try{ saveLabelPrefs(); }catch(_){} lpLoad(); if(src) draw(); return; }
    const p = paperById(v); if(p){ grp = p.g; paperApply(p); } tiles(); });
  if($('lpShape')) $('lpShape').addEventListener('change', () => { if(sel.value === 'custom') sel.dispatchEvent(new Event('change')); });
  const _ll = lpLoad; lpLoad = function(){ const r = (() => { try{ return _ll.apply(this, arguments); }catch(_){ } })(); try{ const c = paperCurrent(); sel.value = labelLock ? (c ? c.id : 'custom') : ('roll' + (LBL.rollW || 58)); if(!sel.value) sel.value = 'roll58'; $('lpCustom').hidden = sel.value !== 'custom'; if(c) grp = c.g; else if(!labelLock) grp = 'roll'; tiles(); }catch(_){} return r; };
  /* zoom / fit buttons on the paper card */
  const zr = document.createElement('div'); zr.className = 'row pp-zoom'; zr.id = 'ppZoom';
  zr.innerHTML = '<button type="button" class="pill" data-z="whole">🖼 Whole picture</button><button type="button" class="pill" data-z="fill">⬛ Fill the label</button><button type="button" class="pill" data-z="out">－ Zoom out</button><button type="button" class="pill" data-z="in">＋ Zoom in</button><button type="button" class="pill" data-z="c">◎ Centre</button>';
  $('lpLabelOnly').prepend(zr);
  zr.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if(!b || !labelLock) return; const k = b.dataset.z, o = last && last.labelFit ? null : null; void o;
    if(k === 'whole') LBL.zoom = 1; else if(k === 'fill'){ try{ const a = lastArgs && lastArgs[0], L = LBL.orient === 'L', lw = L ? labelLock.hMm : labelLock.wMm, lh = L ? labelLock.wMm : labelLock.hMm; if(a && a.w){ const sc = Math.min(lw / a.w, lh / a.h), sv = Math.max(lw / a.w, lh / a.h); LBL.zoom = sv / sc; } }catch(_){} }
    else if(k === 'out') LBL.zoom = Math.max(.25, (+LBL.zoom || 1) / 1.25); else if(k === 'in') LBL.zoom = Math.min(8, (+LBL.zoom || 1) * 1.25); else { LBL.panX = .5; LBL.panY = .5; }
    lblSave(); applyZoom(); if(lastArgs) renderBitmapToView(...lastArgs); });
  /* Paper OFF = back to the roll, no question (owner 2026-12-15) */
  const _mo = modOff; modOff = function(id){ if(id === 'tabPaperCard' && labelLock){ const _c = window.confirm; window.confirm = () => true; try{ return _mo.apply(this, arguments); } finally { window.confirm = _c; LBL.shape = 'rect'; LBL.zoom = 1; lblSave(); try{ tiles(); }catch(_){} } } return _mo.apply(this, arguments); };
  setTimeout(() => { try{ lpLoad(); }catch(_){} }, 400); }

/* ===================== V1.9.0 C · LOOK: 34 new shaders + your own saved looks =====================
   Every shader is a function (g = grey 0..255, 255 white, may be changed; w, h; t = Threshold slider; yOff = row offset so long
   prints made in blocks join up) → 1-bit Uint8Array (1 = black dot). Unknown names fall back to the original dither. */
Object.assign(KERNELS, {
  jarvis: [[1,0,7/48],[2,0,5/48],[-2,1,3/48],[-1,1,5/48],[0,1,7/48],[1,1,5/48],[2,1,3/48],[-2,2,1/48],[-1,2,3/48],[0,2,5/48],[1,2,3/48],[2,2,1/48]],
  burkes: [[1,0,8/32],[2,0,4/32],[-2,1,2/32],[-1,1,4/32],[0,1,8/32],[1,1,4/32],[2,1,2/32]],
  sierra: [[1,0,5/32],[2,0,3/32],[-2,1,2/32],[-1,1,4/32],[0,1,5/32],[1,1,4/32],[2,1,2/32],[-1,2,2/32],[0,2,3/32],[1,2,2/32]],
  sierra2: [[1,0,4/16],[2,0,3/16],[-2,1,1/16],[-1,1,2/16],[0,1,3/16],[1,1,2/16],[2,1,1/16]],
  sierralite: [[1,0,2/4],[-1,1,1/4],[0,1,1/4]],
  shiaufan: [[1,0,4/8],[-2,1,1/8],[-1,1,1/8],[0,1,2/8]]
});
const SHADERS = (() => {
  const S = {}, cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const V = (g, i, t) => cl((g[i] - (t - 128)) / 255);              /* 1 = white */
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const blur = (g, w, h, r) => { const o = new Float32Array(g.length), tmp = new Float32Array(g.length);
    for(let y = 0; y < h; y++){ let s = 0, n = 0; for(let x = -r; x < w + r; x++){ if(x + r < w){ s += g[y * w + x + r]; n++; } if(x - r - 1 >= 0){ s -= g[y * w + x - r - 1]; n--; } if(x >= 0 && x < w) tmp[y * w + x] = s / n; } }
    for(let x = 0; x < w; x++){ let s = 0, n = 0; for(let y = -r; y < h + r; y++){ if(y + r < h){ s += tmp[(y + r) * w + x]; n++; } if(y - r - 1 >= 0){ s -= tmp[(y - r - 1) * w + x]; n--; } if(y >= 0 && y < h) o[y * w + x] = s / n; } }
    return o; };
  const each = (w, h, f) => { const m = new Uint8Array(w * h); for(let y = 0; y < h; y++) for(let x = 0; x < w; x++) m[y * w + x] = f(x, y, y * w + x) ? 1 : 0; return m; };
  const ordered = (M, n) => (g, w, h, t, sf, yo) => each(w, h, (x, y, i) => V(g, i, t) < (M[((y + yo) % n) * n + (x % n)] + .5) / (n * n));
  const B2 = [0, 2, 3, 1], B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const CL = (() => { const n = 6, a = []; for(let y = 0; y < n; y++) for(let x = 0; x < n; x++) a.push([Math.hypot(x - 2.5, y - 2.5) + (x + y) * 1e-3, y * n + x]); a.sort((p, q) => p[0] - q[0]); const M = new Array(n * n); a.forEach(([, k], r) => M[k] = r); return M; })();
  /* --- classic --- */
  S.bayer2 = ordered(B2, 2); S.bayer4 = ordered(B4, 4); S.cluster = ordered(CL, 6);
  S.bluenoise = (g, w, h, t, sf, yo) => each(w, h, (x, y, i) => V(g, i, t) < (52.9829189 * ((0.06711056 * x + 0.00583715 * (y + yo)) % 1)) % 1);
  S.random = (g, w, h, t, sf, yo) => each(w, h, (x, y, i) => V(g, i, t) < hash(x, y + yo));
  S.serp = (g, w, h, t) => { const m = new Uint8Array(w * h); for(let y = 0; y < h; y++){ const r = y & 1, d = r ? -1 : 1; for(let k = 0; k < w; k++){ const x = r ? w - 1 - k : k, i = y * w + x, o = g[i], n = o < t ? 0 : 255, e = o - n; m[i] = n ? 0 : 1;
      if(x + d >= 0 && x + d < w) g[i + d] += e * 7 / 16; if(y + 1 < h){ if(x - d >= 0 && x - d < w) g[i + w - d] += e * 3 / 16; g[i + w] += e * 5 / 16; if(x + d >= 0 && x + d < w) g[i + w + d] += e / 16; } } } return m; };
  S.riemersma = (g, w, h, t) => { const m = new Uint8Array(w * h), Q = 16, W8 = []; for(let k = 0; k < Q; k++) W8.push(Math.pow(1 / 16, k / (Q - 1))); { const sm = W8.reduce((a, b) => a + b, 0); for(let k = 0; k < Q; k++) W8[k] /= sm; } const q = new Float32Array(Q); let qi = 0, N = 1; while(N < Math.max(w, h)) N <<= 1;
    const d2xy = d => { let x = 0, y = 0; for(let s = 1, tt = d; s < N; s <<= 1){ const rx = 1 & (tt >> 1), ry = 1 & (tt ^ rx); if(!ry){ if(rx){ x = s - 1 - x; y = s - 1 - y; } const tmp = x; x = y; y = tmp; } x += s * rx; y += s * ry; tt >>= 2; } return [x, y]; };
    for(let d = 0; d < N * N; d++){ const [x, y] = d2xy(d); if(x >= w || y >= h) continue; const i = y * w + x; let err = 0; for(let k = 0; k < Q; k++) err += q[(qi + k) % Q] * W8[Q - 1 - k];
      const v = g[i] + err, n = v < t ? 0 : 255; m[i] = n ? 0 : 1; q[qi] = v - n; qi = (qi + 1) % Q; } return m; };
  /* --- screens & patterns --- */
  const screen = (cell, f) => (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 1); return each(w, h, (x, y, i) => { const Y = y + yo, cx = ((x % cell) + cell) % cell - cell / 2 + .5, cy = ((Y % cell) + cell) % cell - cell / 2 + .5; return f(1 - V(b, i, t), cx / cell, cy / cell, x, Y); }); };
  S.dotmatrix = screen(6, (d, u, v) => Math.hypot(u, v) < Math.sqrt(d) * .58);
  S.diamonds = screen(8, (d, u, v) => Math.abs(u) + Math.abs(v) < Math.sqrt(d) * .72);
  S.squares = screen(6, (d, u, v) => Math.max(Math.abs(u), Math.abs(v)) < Math.sqrt(d) * .5);
  S.crossdots = screen(8, (d, u, v) => (Math.abs(u) < d * .3 || Math.abs(v) < d * .3) && Math.max(Math.abs(u), Math.abs(v)) < .15 + d * .4);
  S.triangles = screen(8, (d, u, v) => { const k = Math.sqrt(d) * .9; return v > -k / 2 && v < k / 2 && Math.abs(u) < (v + k / 2) / 2 * 1.15; });
  S.lineshalf = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 1); return each(w, h, (x, y, i) => { const p = (((x + y + yo) % 7) + 7) % 7 / 7; return Math.abs(p - .5) * 2 < 1 - V(b, i, t); }); };
  S.crosshatch = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 1); return each(w, h, (x, y, i) => { const d = 1 - V(b, i, t), Y = y + yo, j = hash(x >> 3, Y >> 3) < .5 ? 0 : 1;
    return (d > .15 && (x + Y + j) % 7 === 0) || (d > .38 && (((x - Y) % 7) + 7) % 7 === 0) || (d > .6 && Y % 4 === 0) || (d > .8 && x % 3 === 0) || d > .94; }); };
  S.stipple = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 1), m = new Uint8Array(w * h), c = 2;
    for(let gy = 0; gy < h + c; gy += c) for(let gx = 0; gx < w; gx += c){ const Y = gy + yo, px = gx + Math.floor(hash(gx, Y) * c), py = gy + Math.floor(hash(Y, gx + 7) * c); if(px >= w || py >= h) continue;
      const d = 1 - V(b, py * w + px, t); if(hash(px * 3 + 1, Y * 5 + 2) < Math.pow(d, 1.1) * 1.35){ m[py * w + px] = 1; if(d > .72){ if(px + 1 < w) m[py * w + px + 1] = 1; if(py + 1 < h) m[(py + 1) * w + px] = 1; } } } return m; };
  S.woodcut = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 2); return each(w, h, (x, y, i) => { const Y = y + yo, p = (((Y + 3.2 * Math.sin(x / 26 + Y / 90) + 2 * Math.sin(x / 9)) % 6) + 6) % 6 / 6; return Math.abs(p - .5) * 2 < 1.08 * (1 - V(b, i, t)); }); };
  S.waves = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 2); return each(w, h, (x, y, i) => { const v = V(b, i, t), Y = y + yo, p = (((Y + 9 * (1 - v) * Math.sin(x / 11)) % 7) + 7) % 7 / 7; return Math.abs(p - .5) * 2 < .18 + .6 * (1 - v); }); };
  S.circles = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 1); return each(w, h, (x, y, i) => { const r = Math.hypot(x - w / 2, y + yo - h / 2), p = (r % 6) / 6; return Math.abs(p - .5) * 2 < 1 - V(b, i, t); }); };
  S.spiral = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 1); return each(w, h, (x, y, i) => { const dx = x - w / 2, dy = y + yo - h / 2, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), p = ((((r - 6 * a / (2 * Math.PI)) % 6) + 6) % 6) / 6; return Math.abs(p - .5) * 2 < 1 - V(b, i, t); }); };
  S.thumb = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 3); return each(w, h, (x, y, i) => { const r = Math.hypot(x - w / 2, (y + yo - h / 2) * 1.2), p = (((r + 14 * V(b, i, t)) % 6) + 6) % 6 / 6; return Math.abs(p - .5) * 2 < .42; }); };
  S.truchet = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 2), c = 10; return each(w, h, (x, y, i) => { const Y = y + yo, tx = Math.floor(x / c), ty = Math.floor(Y / c), lx = x - tx * c, ly = Y - ty * c, f = hash(tx, ty) < .5;
    const ax = f ? 0 : c, d1 = Math.abs(Math.hypot(lx - ax, ly) - c / 2), d2 = Math.abs(Math.hypot(lx - (c - ax), ly - c) - c / 2), d = 1 - V(b, i, t); return Math.min(d1, d2) < .4 + d * 2.6; }); };
  S.contour = (g, w, h, t) => { const b = blur(g, w, h, 2), L = 9, q = i => Math.floor(V(b, i, t) * L); return each(w, h, (x, y, i) => x + 1 < w && y + 1 < h && (q(i) !== q(i + 1) || q(i) !== q(i + w))); };
  /* --- weird & creative --- */
  S.edges = (g, w, h, t) => { const b = blur(g, w, h, 1), k = 40 + (t - 128) * .5; return each(w, h, (x, y, i) => { if(!x || !y || x >= w - 1 || y >= h - 1) return false;
    const gx = b[i - w + 1] + 2 * b[i + 1] + b[i + w + 1] - b[i - w - 1] - 2 * b[i - 1] - b[i + w - 1], gy = b[i + w - 1] + 2 * b[i + w] + b[i + w + 1] - b[i - w - 1] - 2 * b[i - w] - b[i - w + 1]; return Math.hypot(gx, gy) > Math.max(12, k * 2); }); };
  S.relief = (g, w, h, t, sf, yo) => { const e = new Float32Array(g.length); for(let i = 0; i < g.length; i++){ const x = i % w, y = (i / w) | 0; e[i] = x > 1 && y > 1 ? 205 + (g[i] - g[i - 2 * w - 2]) * 2.4 : 255; }
    return ordered(B4, 4)(e, w, h, t, sf, yo); };
  S.noisegrain = (g, w, h, t, sf, yo) => each(w, h, (x, y, i) => { const n = (hash(x, y + yo) + hash(x + 99, y + yo + 7) + hash(x + 5, y + yo + 31) - 1.5) * .55; return V(g, i, t) + n < .5; });
  S.mezzotint = (g, w, h, t, sf, yo) => each(w, h, (x, y, i) => { const Y = y + yo, n = .55 * hash(x >> 1, Y >> 1) + .3 * hash(x, Y) + .15 * hash(x >> 2, Y >> 2); return V(g, i, t) < n; });
  S.vhs = (g, w, h, t, sf, yo) => { const o = new Float32Array(g.length); for(let y = 0; y < h; y++){ const Y = y + yo, sh = Math.round((hash(0, Y >> 2) - .5) * (hash(9, Y >> 5) < .2 ? 24 : 4)); for(let x = 0; x < w; x++){ const sx = Math.min(w - 1, Math.max(0, x - sh)); o[y * w + x] = g[y * w + sx] - (Y % 3 === 0 ? 40 : 0); } }
    return S.atkLike(o, w, h, t); };
  S.atkLike = (g, w, h, t) => { const m = new Uint8Array(w * h), K = KERNELS.atk; for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const i = y * w + x, o = g[i], n = o < t ? 0 : 255, e = o - n; m[i] = n ? 0 : 1; for(const k of K){ const X = x + k[0], Y = y + k[1]; if(X >= 0 && X < w && Y < h) g[Y * w + X] += e * k[2]; } } return m; };
  S.pixelsort = (g, w, h, t) => { const o = new Float32Array(g); for(let y = 0; y < h; y++){ let x = 0; while(x < w){ const v = o[y * w + x]; if(v > 60 && v < 215){ let e = x; while(e < w && o[y * w + e] > 60 && o[y * w + e] < 215) e++; const seg = Array.from(o.subarray(y * w + x, y * w + e)).sort((a, b) => a - b); o.set(seg, y * w + x); x = e; } else x++; } }
    return S.atkLike(o, w, h, t); };
  delete S.atkLikeName; return S; })();
window.FOTI_SHADERS = SHADERS;
{ const _d = ditherGrayToMono; ditherGrayToMono = function(g, w, h, mode, t, sf, yOff, dotScale){
    const f = SHADERS[mode]; if(!f || mode === 'atkLike') return _d.apply(this, arguments);
    if(Math.max(1, Math.round(dotScale || 1)) > 1) return _d.apply(this, arguments);   /* dotScale: the original averages, then calls back here at 1 */
    try{ return f(g, w, h, t == null ? 128 : t, sf || 0, yOff || 0); }catch(e){ return _d.call(this, g, w, h, 'fs', t, sf, yOff, 1); } }; }
/* the Shader list, in three families */
{ const sel = $('mode'), keep = sel.value; const og = (label, items) => { const g = document.createElement('optgroup'); g.label = label; items.forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; g.appendChild(o); }); return g; };
  const base = [...sel.options].map(o => [o.value, o.textContent]); sel.innerHTML = '';
  sel.appendChild(og('★ FOTITAS classics', base.filter(([v]) => v !== 'off')));
  sel.appendChild(og('Classic dithers', [['jarvis', 'Jarvis-Judice-Ninke (soft, wide)'], ['burkes', 'Burkes (clean)'], ['sierra', 'Sierra (smooth)'], ['sierra2', 'Sierra two-row'], ['sierralite', 'Sierra Lite (fast, gritty)'], ['shiaufan', 'Shiau-Fan'], ['serp', 'Serpentine Floyd-Steinberg'], ['riemersma', 'Riemersma (Hilbert curve)'], ['bayer4', 'Bayer 4×4 (chunky)'], ['bayer2', 'Bayer 2×2 (8-bit)'], ['bluenoise', 'Blue noise (film-like)'], ['random', 'Random noise'], ['cluster', 'Newsprint (clustered dots)']]));
  sel.appendChild(og('Screens & engraving', [['dotmatrix', 'Dot matrix'], ['diamonds', 'Diamond screen'], ['squares', 'Square mosaic'], ['crossdots', 'Plus signs'], ['triangles', 'Triangles'], ['lineshalf', 'Diagonal line screen'], ['crosshatch', 'Cross-hatching'], ['stipple', 'Stipple (pen dots)'], ['woodcut', 'Woodcut'], ['waves', 'Op-art waves'], ['circles', 'Concentric circles'], ['spiral', 'Spiral line'], ['contour', 'Topographic contours']]));
  sel.appendChild(og('Weird & creative', [['edges', 'Ink outline (edges)'], ['relief', 'Relief / emboss'], ['noisegrain', 'Film grain'], ['mezzotint', 'Mezzotint'], ['vhs', 'VHS glitch'], ['pixelsort', 'Pixel sort'], ['truchet', 'Truchet maze'], ['thumb', 'Fingerprint rings']]));
  sel.appendChild(og('—', base.filter(([v]) => v === 'off')));
  sel.value = keep || 'fs'; }
Object.assign(LOOKS, {
  newsprint: {mode: 'cluster', br: 6, ct: 12, gm: 1.05, th: 128, inv: false, inten: 84, coolPause: 0},
  woodcut: {mode: 'woodcut', br: 4, ct: 25, gm: 1.0, th: 128, inv: false, inten: 86, coolPause: 0},
  engraving: {mode: 'crosshatch', br: 8, ct: 18, gm: 1.0, th: 128, inv: false, inten: 84, coolPause: 0},
  stipple: {mode: 'stipple', br: 10, ct: 15, gm: 1.1, th: 128, inv: false, inten: 82, coolPause: 0},
  vortex: {mode: 'spiral', br: 0, ct: 20, gm: 1.0, th: 128, inv: false, inten: 86, coolPause: 0},
  glitch: {mode: 'vhs', br: 0, ct: 10, gm: 1.0, th: 128, inv: false, inten: 86, coolPause: 0},
  topo: {mode: 'contour', br: 0, ct: 10, gm: 1.0, th: 128, inv: false, inten: 80, coolPause: 0},
  ink: {mode: 'edges', br: 0, ct: 0, gm: 1.0, th: 128, inv: false, inten: 80, coolPause: 0}});
Object.assign(LOOK_NAMES, {newsprint: '📰 Newsprint', woodcut: '🪵 Woodcut', engraving: '✒️ Engraving', stipple: '🖊 Stipple', vortex: '🌀 Vortex', glitch: '📼 Glitch', topo: '🗺 Topo', ink: '🖋 Ink'});
{ const bar = $('presetBar'), off = bar.querySelector('[data-look="off"]');
  ['newsprint', 'woodcut', 'engraving', 'stipple', 'vortex', 'glitch', 'topo', 'ink'].forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.dataset.look = k; b.textContent = LOOK_NAMES[k]; bar.insertBefore(b, off); }); }

/* ---- my looks: save the current look (shader, sliders, invert, extras) with a name; synced with the account ---- */
const MYLOOK_KEYS = ['mode', 'br', 'ct', 'gm', 'th', 'sf', 'invert', 'lkSharp', 'lkShadow', 'lkHigh', 'lkVig', 'asciiSet', 'asciiSize', 'asciiGap', 'asciiText'];
function myLooks(){ try{ return JSON.parse(localStorage.getItem('fotitasMyLooks') || '[]') || []; }catch(_){ return []; } }
function myLooksSave(a){ try{ localStorage.setItem('fotitasMyLooks', JSON.stringify(a.slice(0, 30))); }catch(_){} try{ acctSettingsSoon(); }catch(_){} myLooksRender(); }
function myLookNow(){ const o = {}; MYLOOK_KEYS.forEach(k => { const e = $(k); if(!e) return; o[k] = e.type === 'checkbox' ? e.checked : e.value; }); return o; }
function myLookApply(L){ MYLOOK_KEYS.forEach(k => { const e = $(k); if(!e || L.v[k] == null) return; if(e.type === 'checkbox') e.checked = !!L.v[k]; else e.value = L.v[k]; });
  try{ setLookUI(); syncSoftSliderVisibility(); }catch(_){} ['br', 'ct', 'gm', 'th', 'sf', 'lkSharp', 'lkShadow', 'lkHigh', 'lkVig', 'asciiSize', 'asciiGap'].forEach(k => { const e = $(k); if(e) e.dispatchEvent(new Event('input', {bubbles: true})); });
  $('mode').dispatchEvent(new Event('change', {bubbles: true})); lookCustom = true; myLooks.cur = L.id; setLookUI(); myLooksRender(); schedule(); toast('🔖 ' + L.n); }
function myLooksRender(){ let row = $('myLooksRow'); if(!row){ row = document.createElement('div'); row.id = 'myLooksRow'; row.className = 'my-looks'; $('presetBar').after(row); }
  row.innerHTML = ''; const all = myLooks();
  const add = document.createElement('button'); add.type = 'button'; add.className = 'pill my-look-add'; add.textContent = '＋ ' + T('Save this look'); add.addEventListener('click', () => {
    const n = prompt(T('Name of your look'), T('My look') + ' ' + (all.length + 1)); if(n === null) return; const a = myLooks(); const L = {id: 'l' + Date.now().toString(36), n: String(n).trim().slice(0, 24) || T('My look'), v: myLookNow(), t: Date.now()}; a.unshift(L); myLooksSave(a); myLooks.cur = L.id; myLooksRender(); toast('🔖 ' + T('Saved:') + ' ' + L.n); });
  row.appendChild(add);
  all.forEach(L => { const w = document.createElement('span'); w.className = 'my-look' + (myLooks.cur === L.id ? ' on' : '');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = '🔖 ' + L.n; b.title = (L.v.mode || '') + ' · ' + T('tap to use'); b.addEventListener('click', () => myLookApply(L));
    const x = document.createElement('button'); x.type = 'button'; x.className = 'pill my-look-x'; x.textContent = '✕'; x.title = T('Delete this look'); x.addEventListener('click', () => fotiAsk('🗑 ' + L.n, T('Delete this saved look?'), [['🗑 ' + T('Delete'), () => myLooksSave(myLooks().filter(z => z.id !== L.id)), 'danger'], [T('Cancel')]]));
    w.append(b, x); row.appendChild(w); }); }
myLooksRender();
document.querySelectorAll('#presetBar').forEach(b => b.addEventListener('click', () => { myLooks.cur = null; setTimeout(myLooksRender, 0); }));
{ const _s = acctSettings; acctSettings = function(){ const o = _s.apply(this, arguments); o.myLooks = myLooks(); return o; };
  const use = st => { if(st && Array.isArray(st.myLooks)){ const mine = myLooks(), ids = new Set(mine.map(l => l.id)); const merged = mine.concat(st.myLooks.filter(l => l && l.id && !ids.has(l.id))); try{ localStorage.setItem('fotitasMyLooks', JSON.stringify(merged.slice(0, 30))); }catch(_){} myLooksRender(); } };
  const _l = acctLoad; acctLoad = async function(rec){ const r = await _l.apply(this, arguments); use(rec && rec.settings); return r; };
  const _c = cloudApply; cloudApply = function(st){ const r = _c.apply(this, arguments); use(st); return r; }; }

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
  if(on){ try{ $('acctWho').textContent = '⚠ ' + T('Not connected to your FOTITAS cloud'); $('acctInfo').textContent = T('Your Roll keeps only 10 pictures on this phone until you sign in again.'); }catch(_){}
    fotiAsk('⚠ ' + T('Not connected to your cloud'), T('Your account is remembered on this phone, but the FOTITAS cloud did not answer (sign-in expired or no internet). Until you sign in again, your Roll keeps only 10 pictures, on this phone.'), [['🔑 ' + T('Sign in again'), () => { try{ $('btnAcctOut').click(); }catch(_){} acctShow(); }], [T('Later')]]); }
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
  else if(!signedCloud()){ h.innerHTML = ''; const s = document.createElement('span'); s.textContent = '📱 ' + historyQueue.length + ' / 10 ' + T('on this phone only') + vid; h.appendChild(s);
    const b = pillBtn('✨ ' + T('Make a FOTITAS account')); b.addEventListener('click', () => acctShow()); h.appendChild(b); h.hidden = false; }
  else { h.textContent = vid ? vid.slice(3) : ''; h.hidden = !vid; } }
/* caps: 10 without the cloud; cloud full = no new picture (with the way out) */
{ const _sh = saveToHistory; saveToHistory = function(){
    if(signedCloud() && !(CLOUD.admin) && ROLL.used != null && ROLL.used >= CLOUD_LIMIT){
      fotiAsk('☁ ' + T('Your Free Cloud is full (10 MB)'), T('Delete a few pictures or videos in your Roll to make space. FOTITAS+ with unlimited cloud is coming.'), [['🎞 ' + T('Open my Roll'), () => rollFull(true)], [T('OK')]]); return; }
    const r = _sh.apply(this, arguments);
    if(!signedCloud() && historyQueue.length > 10){ historyQueue.length = 10; renderHistory();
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

/* ===================== V1.9.0 E · LIVE, STICKER, PIXEL ART, SHORT STORY, FRAME ===================== */
/* LIVE: while the camera is on, LIVE is also the shutter (📸); a small ■ stops the camera. What you see is what you get:
   the photo is cut to the part of the camera the live view shows, and the live filter uses the same look extras as the photo. */
{ const live = $('btnLive'); const stopB = document.createElement('button'); stopB.type = 'button'; stopB.id = 'btnLiveStop'; stopB.className = 'pill live-stop'; stopB.textContent = '■'; stopB.title = T('Stop the camera'); stopB.hidden = true; live.after(stopB);
  stopB.addEventListener('click', () => { try{ stopCam(); }catch(_){} });
  live.addEventListener('click', e => { if(!(stream && !slitActive) || capOpenSafe() || (window.VID && VID.on) || (typeof PX !== 'undefined' && PX.live)) return; e.preventDefault(); e.stopImmediatePropagation(); shot(); }, true);
  function capOpenSafe(){ try{ return !$('boothPanel').hidden || !$('scanPanel').hidden; }catch(_){ return false; } }
  setInterval(() => { const on = !!stream && !slitActive && !$('btnShot').hidden && !capOpenSafe(); live.classList.toggle('as-shot', on); stopB.hidden = !on; }, 300); }
{ const _g = grabFrameCanvas; grabFrameCanvas = function(forceLandscape){ const c = _g.apply(this, arguments); if(!c || forceLandscape) return c;
    try{ if(vidWrap.hidden) return c; const bw = vidWrap.clientWidth, bh = vidWrap.clientHeight; if(!bw || !bh) return c; const a = bw / bh, ca = c.width / c.height; if(Math.abs(a - ca) < .01) return c;
      const sw = ca > a ? Math.round(c.height * a) : c.width, sh = ca > a ? c.height : Math.round(c.width / a), o = document.createElement('canvas'); o.width = sw; o.height = sh;
      o.getContext('2d').drawImage(c, (c.width - sw) / 2, (c.height - sh) / 2, sw, sh, 0, 0, sw, sh); return o; }catch(_){ return c; } }; }   /* object-fit: cover = the visible part */
{ const _l = lumToMono; lumToMono = function(lum, w, h, yOff){ if(!(stream && !vidWrap.hidden)) return _l.apply(this, arguments);
    const br = +$('br').value * 2.55, ct = +$('ct').value * 2.55, gm = +$('gm').value, cf = (259 * (ct + 255)) / (255 * (259 - ct)), g = new Float32Array(w * h);
    for(let i = 0; i < g.length; i++){ let v = cf * (lum[i] + br - 128) + 128; v = v < 0 ? 0 : v > 255 ? 255 : v; g[i] = 255 * Math.pow(v / 255, 1 / gm); }
    try{ lookExtras(g, w, h); }catch(_){} { const lk = lighterNow(); if(lk > 0){ const e = 1 / (1 + 1.6 * lk); for(let i = 0; i < g.length; i++) g[i] = 255 * Math.pow(Math.max(0, Math.min(255, g[i])) / 255, e); } }
    const m = ditherGrayToMono(g, w, h, $('mode').value, +$('th').value, +$('sf').value, yOff || 0, 1); if($('invert').checked) for(let i = 0; i < m.length; i++) m[i] ^= 1; return m; }; }

/* STICKER: starts on Label; opened and closed without touching anything = no sticker (the photo comes back) */
{ const tabs = $('p3Tabs'), lb = tabs.querySelector('[data-tab="p3Type"]'); if(lb){ tabs.prepend(lb); }
  let touched = false; const body = $('tabZineBody') || document.querySelector('#tabZineCard > .tab-body');
  if(body){ ['input', 'change'].forEach(ev => body.addEventListener(ev, () => { touched = true; }, true)); body.addEventListener('click', e => { if(e.target.closest('button') && !e.target.closest('#p3Tabs')) touched = true; }, true); }
  document.querySelector('#tabZineCard > .tab-toggle').addEventListener('click', () => setTimeout(() => { const open = $('tabZineCard').classList.contains('open');
    if(open){ touched = false; if(!(src && src.mod === 'zine')){ try{ zineShowTab('p3Type'); activeZineSubTab = 'p3Type'; updateZineLivePreview(); }catch(_){} } }
    else if(!touched && src && src.mod === 'zine'){ try{ modOff('tabZineCard'); }catch(_){} } }, 60)); }

/* PIXEL ART: the photo's crop is kept (colour / B&W no longer re-crop it), reopening uses your new crop, Undo / Redo / Crop stay on the stage */
{ const snap = () => ({z: currentZoom, x: cropCx, y: cropCy, w: canvasW, h: canvasH, r: rot, m: mirror});
  const put = c => { currentZoom = c.z; cropCx = c.x; cropCy = c.y; canvasW = c.w; canvasH = c.h; rot = c.r; mirror = c.m; };
  const same = (a, b) => a && b && ['z', 'x', 'y', 'w', 'h', 'r', 'm'].every(k => Math.abs((+a[k] || 0) - (+b[k] || 0)) < 1e-6);
  const _gp = pxGrabPhoto; pxGrabPhoto = function(){ if(PX.live || !PX.crop) return _gp.apply(this, arguments); const now = snap(); put(PX.crop); PX.base = null; try{ return _gp.apply(this, arguments); } finally { put(now); } };
  const _pp = pxPower; pxPower = function(on){ if(on === PX.on) return _pp.apply(this, arguments);
    if(on){ const c = snap(); if(!same(c, PX.crop) || (PX.prevSrcRef && PX.prevSrcRef !== src)){ PX.crop = c; PX.base = null; if(PX.d) PX.d.fill(0); } PX.prevSrcRef = src; return _pp.apply(this, arguments); }
    const r = _pp.apply(this, arguments); if(PX.crop){ put(PX.crop); try{ applyZoom(); if(src) draw(); }catch(_){} } return r; };
  $('btnUndo').addEventListener('click', e => { if(!PX.on) return; e.stopImmediatePropagation(); $('pxUndo').click(); }, true);
  $('btnRedo').addEventListener('click', e => { if(!PX.on) return; e.stopImmediatePropagation(); $('pxRedo').click(); }, true);
  $('btnCanvas').addEventListener('click', e => { if(PX.on){ e.stopImmediatePropagation(); PX.cropBack = true; pxPower(false); canvasMode = true; applyZoom(); toast('⬚ ' + T('Crop the photo, then tap ⬚ again to go back to Pixel Art')); return; }
    if(PX.cropBack){ e.stopImmediatePropagation(); PX.cropBack = false; canvasMode = false; applyZoom(); pxPower(true); } }, true); }

/* SHORT STORY: "＋ This picture, as you see it" (crop, look and mods included); a story saved in the Roll comes back with all its pictures */
{ const b = $('ssAddCur'); if(b){ b.textContent = '＋ ' + T('This picture, as you see it');
    b.addEventListener('click', e => { if(!last || (src && src.mod === 'story')) return; e.stopImmediatePropagation();
      let c = null; if(last.canvas) c = last.canvas; else if(last.color) c = last.color; else if(last.mono){ c = document.createElement('canvas'); c.width = last.w; c.height = last.h; const x = c.getContext('2d'), id = x.createImageData(last.w, last.h); for(let i = 0; i < last.mono.length; i++){ const v = last.mono[i] ? 0 : 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; } x.putImageData(id, 0, 0); }
      if(!c) return; ssAddEl(c); log('Short story: picture ' + SS.items.length + ' = the stage, as you see it', 'ok'); }, true); }
  const _sh = saveToHistory; saveToHistory = function(){ const top = historyQueue[0], st = src && src.mod === 'story' ? SS.items.map(x => ({el: x.el, t1: x.t1, t2: x.t2})) : null; const r = _sh.apply(this, arguments); if(st && historyQueue[0] && historyQueue[0] !== top) historyQueue[0].story = st; return r; };
  const _se = serializeItem; serializeItem = async function(it){ const o = await _se.apply(this, arguments); if(it.story) o.story = it.story.map(s => ({d: encodeEl(s.el, s.el.width || s.el.naturalWidth, s.el.height || s.el.naturalHeight, 1000), t1: s.t1 || '', t2: s.t2 || ''})); return o; };
  const _de = deserializeItem; deserializeItem = async function(o){ const it = await _de.apply(this, arguments); if(it && Array.isArray(o.story)){ it.story = []; for(const s of o.story){ try{ it.story.push({el: canvasFrom(await loadImgEl(s.d)), t1: s.t1, t2: s.t2}); }catch(_){} } } return it; };
  const _lr = loadRollItem; loadRollItem = async function(it){ const r = await _lr.apply(this, arguments); if(it && it.story && it.story.length){ SS.items = it.story.map(s => ({el: s.el, t1: s.t1 || '', t2: s.t2 || '', th: ssThumb(s.el)})); try{ ssRender(); }catch(_){} log('Short story: ' + SS.items.length + ' pictures back, ready to print one by one.', 'ok'); } return r; }; }

/* FRAME (and Paper): OFF switches the effect off but keeps your settings; opening the mod again brings them back */
{ const FK = ['frame', 'stampOpt', 'caption', 'frameThick', 'frameSize', 'frameFont', 'frameAlign', 'framePos']; let mem = null;
  const _mo = modOff; modOff = function(id){ if(id === 'tabFrameCard'){ const m = {}; FK.forEach(k => { const e = $(k); if(e) m[k] = e.value; }); if(m.frame !== 'none' || m.stampOpt !== 'none' || (m.caption || '').trim()) mem = m; }
    let keep = null; if(id === 'tabPaperCard'){ keep = {nx: $('labelNudgeX').value, ny: $('labelNudgeY').value, bleed: LBL.bleed, light: (() => { try{ return localStorage.getItem('fotitasLighter'); }catch(_){ return null; } })(), panX: LBL.panX, panY: LBL.panY, zoom: LBL.zoom, orient: LBL.orient}; }
    const r = _mo.apply(this, arguments);
    if(keep){ $('labelNudgeX').value = keep.nx; $('labelNudgeY').value = keep.ny; Object.assign(LBL, {bleed: keep.bleed, panX: keep.panX, panY: keep.panY, zoom: keep.zoom, orient: keep.orient}); lblSave(); try{ if(keep.light != null) localStorage.setItem('fotitasLighter', keep.light); saveLabelPrefs(); lpLoad(); }catch(_){} }
    return r; };
  document.querySelector('#tabFrameCard > .tab-toggle').addEventListener('click', () => setTimeout(() => { if(!$('tabFrameCard').classList.contains('open') || !mem) return;
    if($('frame').value === 'none' && $('stampOpt').value === 'none' && !$('caption').value.trim()){ FK.forEach(k => { const e = $(k); if(e && mem[k] != null){ e.value = mem[k]; e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); } }); toast('↩ ' + T('Your frame is back')); } }, 60)); }
{ const v = $('btnVidRec'); if(v) v.classList.add('gone'); }   /* the 15 s video lives in 🎬 Video, not under the picture */

/* ===================== V1.9.0 F · PRINTERS: whole families, TSPL (Rongta…), Printer doctor with AI =====================
   All new driver code here is UNVERIFIED until a real print (AGENTS.md). Nothing below changes the M02X / MXW01 / M110 / Niimbot bytes. */
const fam = (id, label, drv, names, w, dpi, note) => { const m = {id, label, drv, names, w, dpi, ev: 'family', note: note || 'family match: same protocol as its siblings (unverified on this model)'}; m.res = names.map(n => ({len: n.length, re: new RegExp('^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[ _-]/g, '[ _-]?'), 'i')})); PRINTER_MODELS.push(m); MODEL_BY_ID[id] = m; return m; };
/* family fallbacks: a model we do not list by name still gets its brand's protocol (shortest prefixes = last resort) */
fam('pp_a9', 'PeriPage A9 / A9s / A9 Pro (80 mm)', 'peripage', ['PeriPage A9', 'PPG A9', 'PeriPage_A9'], 576, 203);
fam('pp_a40', 'PeriPage A40 (A4)', 'peripage', ['PeriPage A40', 'PPG A40'], 1728, 203, 'picture stays 48 mm wide, centred on A4 paper').v = 'a40';
fam('pp_any', 'PeriPage (other models)', 'peripage', ['PeriPage', 'PPG'], 384, 203);
fam('ph_m221', 'Phomemo M221 (labels)', 'm110', ['M221'], 576, 203, 'M110 family bytes, 72 mm head; labels up to 48 mm print as on the M110 (centred)');
fam('ph_q_any', 'Phomemo label printer (Q-name)', 'm110', ['Q0', 'Q1', 'Q2'], 384, 203);
/* review: no 'Mr.in_' family entry: it out-matched ph_m02 (m02x) for 'Mr.in_M02' names */
fam('pa_any', 'Paperang (other models)', 'paperang', ['Paperang', 'PAPERANG'], 384, 203);
fam('nb_any', 'Niimbot (other models)', 'niimbot', ['NIIMBOT', 'Niimbot'], 384, 203, 'model read from the printer (protocol), name only for the picker');
/* Rongta / Rekdom / TSPL label printers */
fam('rt_d1', 'Rongta D1 (labels, TSPL)', 'tspl', ['RT-D1', 'Rongta D1', 'RONGTA D1', 'D1-'], 384, 203, 'Rongta mini label printer: TSPL over BLE (unverified)');
fam('rt_rp4', 'Rongta RP410 / RP420 / RP425 (4-inch, TSPL)', 'tspl', ['RP410', 'RP420', 'RP421', 'RP425', 'RP4'], 832, 203);
fam('rt_any', 'Rongta / Rekdom label printer (TSPL)', 'tspl', ['RONGTA', 'Rongta', 'REKDOM', 'Rekdom', 'RT-L', 'RTL'], 384, 203);
fam('rt_rpp', 'Rongta RPP02 / RPP300 receipt (ESC/POS)', 'escpos', ['RPP02', 'RPP300', 'RPP2', 'RPP3'], 384, 203);
PRINTERS.push({id: 'tspl', label: 'Rongta / TSPL label printers', status: 'unverified', names: ['RONGTA', 'Rongta', 'REKDOM', 'Rekdom', 'RT-D1', 'RP410', 'RP420', 'RP425']});
{ const p = PRINTERS[PRINTERS.length - 1]; p.re = new RegExp('^(' + p.names.join('|') + ')', 'i');
  ['peripage', 'm110', 'paperang'].forEach(id => { const q = printerById(id); if(!q) return; ({peripage: ['PeriPage', 'PPG', 'PERIPAGE', 'Peripage'], m110: ['M221', 'Q0', 'Q1'], paperang: ['Paperang']})[id].forEach(n => { if(!q.names.includes(n)) q.names.push(n); }); q.re = new RegExp('^(' + q.names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'i'); }); }
{ const sel = $('printerModel'); if(sel && ![...sel.options].some(o => o.value === 'tspl')){ const o = document.createElement('option'); o.value = 'tspl'; o.textContent = 'Rongta / TSPL'; sel.appendChild(o); } }
if(!LABEL_DRIVERS.includes('tspl')) LABEL_DRIVERS.push('tspl');
/* TSPL: SIZE / GAP / DENSITY / CLS / BITMAP / PRINT. Bits: 0 = black on most TSPL printers (switch in Printer doctor if it prints inverted). */
const TSPL_PAIRS = [['ff00', 'ff02'], ['49535343-fe7d-4ae5-8fa9-9fafd205e455', '49535343-8841-43f4-a8d4-ecbe34729bb3'], ['18f0', '2af1'], ['ffe0', 'ffe1'], ['fff0', 'fff2'], ['e7810a71-73ae-499d-8c15-faa9aef0c3f2', 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f']];
const tsplInv = () => { try{ return localStorage.getItem('fotitasTsplInv') !== '0'; }catch(_){ return true; } };
REG.tspl = {name: 'TSPL label printer (Rongta…, unverified)', widthPx: 384, listen: [],
  find: () => { for(const [a, b] of TSPL_PAIRS){ const c = getC(a, b); if(c) return c; } return null; },
  async print(mono, w, h, jobId){
    const md = modelOf('tspl') || {w: 384, dpi: 203}, dpmm = (md.dpi || 203) / 25.4, c = REG.tspl.find(), sz = regChunk(), enc = s => new TextEncoder().encode(s);
    let m = regRot(mono), W0 = w, H0 = h;
    const tw = Math.max(8, Math.min(md.w || 384, Math.round((labelLock ? labelLock.wMm * dpmm : w * dpmm / 8) / 8) * 8));
    if(tw !== W0 && labelLock && (md.dpi || 203) === 203 && tw < W0){ const x0 = (W0 - tw) >> 1, o = new Uint8Array(tw * H0); for(let y = 0; y < H0; y++) o.set(m.subarray(y * W0 + x0, y * W0 + x0 + tw), y * tw); m = o; W0 = tw; }   /* the label was laid out centred at 203 dpi: cut, do not scale */
    else if(tw > W0 && (md.dpi || 203) === 203){ const x0 = (tw - W0) >> 1, o = new Uint8Array(tw * H0); for(let y = 0; y < H0; y++) o.set(m.subarray(y * W0, (y + 1) * W0), y * tw + x0); m = o; W0 = tw; }   /* review: wide heads get the 48 mm layout centred at true size */
    else if(tw !== W0){ const f = tw < W0 ? regFit(m, W0, H0, tw) : regResample(m, W0, H0, tw); m = f.m; W0 = f.w; H0 = f.h; }
    const wb = W0 >> 3, mmW = (W0 / dpmm).toFixed(1), mmH = labelLock ? labelLock.hMm : (H0 / dpmm).toFixed(1), med = labelMedia();
    const dens = Math.max(1, Math.min(15, Math.round(regInten() / 255 * 15)));
    const head = 'SIZE ' + mmW + ' mm,' + mmH + ' mm\r\n' + (med === 'mark' ? 'BLINE 2 mm,0 mm\r\n' : med === 'gap' ? 'GAP 2 mm,0 mm\r\n' : 'GAP 0 mm,0 mm\r\n') + 'DIRECTION 1,0\r\nREFERENCE 0,0\r\nDENSITY ' + dens + '\r\nSPEED 2\r\nCLS\r\n';
    log('TSPL print start: ' + W0 + ' × ' + H0 + ' dots, ' + mmW + ' × ' + mmH + ' mm, ' + med + ', density ' + dens + ', bits ' + (tsplInv() ? '0 = black' : '1 = black') + ' (unverified)');
    await regHeatGate(m, jobId);
    await regChunks(c, enc(head), sz, 20, 'tspl-head', jobId);
    const body = regPack(m, W0, 0, H0, false); if(tsplInv()) for(let i = 0; i < body.length; i++) body[i] ^= 255;
    const bh = enc('BITMAP 0,0,' + wb + ',' + H0 + ',0,'), all = new Uint8Array(bh.length + body.length); all.set(bh); all.set(body, bh.length);
    await regChunks(c, all, sz, 20, 'tspl-bitmap', jobId);
    await regChunks(c, enc('\r\nPRINT 1,1\r\n'), sz, 20, 'tspl-print', jobId);
  }};
REG.tspl.printBitmap = async function(mono, w, h, jobId){
  if(regStop(jobId) || !isPrintingSessionActive){ log('Aborting printBitmap: cancelled or stale job', 'err'); return; }
  if(!(dev && dev.gatt && dev.gatt.connected && REG.tspl.find())) throw new Error(REG.tspl.name + ': not connected or no writable TSPL characteristic found');
  { const top = modelMatches((dev && dev.name) || '')[0]; if(top && top.drv === 'm02x') throw new Error('TSPL refused: this printer\'s name says M02 / M02X.'); }
  regState.paused = false; if(regDry()) log('DRY RUN: nothing will be sent to the printer', 'ok');
  await REG.tspl.print(mono, w, h, jobId); regDryEnd(); log(REG.tspl.name + ': job sent' + (regStop(jobId) ? ' (stopped early)' : ''), 'ok'); };
['ff00', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2'].forEach(u => { const f = u.length === 4 ? f16(u) : u; if(!SERVICES.map(x => String(x).toLowerCase()).includes(f)) SERVICES.push(f); });
/* detection: a TSPL-family name with a writable pair → tspl */
{ const _dm = detectModel; detectModel = function(){ const r = _dm.apply(this, arguments); try{ const n = (dev && dev.name) || '', top = modelMatches(n)[0];
    if(top && top.drv === 'tspl' && REG.tspl.find()){ curModel = top; return 'tspl'; } }catch(_){} return r; }; }

/* ---- the paper question when a label printer connects: the classics for that printer + Custom (→ 📏 Paper & labels) ---- */
askPaper = function(){
  const e = $('printerNote'); if(!e || !dev) return;
  const drv = $('printerModel').value, md = (typeof modelOf === 'function') ? modelOf(drv) : null, narrow = md && md.w && md.w <= 128;
  const key = drv === 'm110' ? 'm110' : drv === 'niimbot' ? (narrow ? 'niimbotD' : 'niimbotB') : drv === 'dq' ? 'dq' : 'def';
  const list = PAPER_CLASSIC[key].map(id => paperById(id)).filter(Boolean), lk = 'fotitasPaper:' + (dev.name || '?'), last = (() => { try{ return localStorage.getItem(lk); }catch(_){ return null; } })();
  e.innerHTML = ''; const t = document.createElement('b'); t.textContent = '🏷 ' + T('What is in the printer?') + ' '; e.appendChild(t);
  const chip = (txt, v, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = txt; b.style.margin = '2px'; if(v === last) b.style.outline = '2px solid #ec4899'; b.addEventListener('click', () => { try{ localStorage.setItem(lk, v); }catch(_){} fn(); }); e.appendChild(b); };
  list.forEach(p => chip(p.s === 'round' && p.w === p.h ? '⚪ ⌀' + p.w : p.s === 'flag' ? '🔌 ' + p.w + '×' + p.h : p.w + '×' + p.h, p.id, () => { paperApply(p); setPrinterNote('🏷 ' + p.n + ': ' + T('every print fits one label.')); }));
  chip('🧻 ' + T('Continuous roll'), 'roll', () => { paperApply(null); setPrinterNote('🧻 ' + T('Continuous roll: prints are not cut to a label.')); });
  chip('✏️ ' + T('Custom…'), 'custom', () => { setPrinterNote(''); chalOpenCard('tabPaperCard'); });
  e.hidden = false;
};

/* ---- 🩺 Printer doctor + AI: copy a ready-made question for Claude (or any AI), paste its answer back, the app applies it safely ---- */
{ const host = $('tabPrinterWizBody'); if(host){ const box = document.createElement('div'); box.className = 'sub-box pd-ai'; box.id = 'pdAi';
    box.innerHTML = '<p class="label">🩺 ' + T('Printer doctor + AI') + '</p><p class="bhint">' + T('1. Connect the printer (tick ALL if it is not listed) and try a test print. 2. Tap Copy and paste it to Claude. 3. Paste Claude\'s answer here and tap Apply. Repeat until it prints. Nothing is sent without your tap; heat guard and Stop stay on.') + '</p>' +
      '<div class="row"><button type="button" class="pill cap-start" id="pdCopy">📋 ' + T('Copy for the AI') + '</button><button type="button" class="pill" id="pdTry">🧪 ' + T('Test print with this driver') + '</button><button type="button" class="pill" id="pdInv">◐ ' + T('TSPL: swap black / white') + '</button></div>' +
      '<textarea id="pdAnswer" rows="4" placeholder="' + T('Paste the AI answer here (the part between ```json and ```)') + '"></textarea><div class="row"><button type="button" class="pill" id="pdApply">✓ ' + T('Apply the fix') + '</button></div><p class="bhint" id="pdMsg" aria-live="polite"></p>';
    host.prepend(box);
    const msg = t => { $('pdMsg').textContent = t; };
    const gattTree = () => { const out = []; try{ Object.keys(gatt).forEach(s => { out.push('service ' + s); Object.keys(gatt[s]).forEach(c => { const ch = gatt[s][c], p = ch && ch.properties ? PROPS.filter(k => ch.properties[k]).join(',') : ''; out.push('  char ' + c + ' [' + p + ']'); }); }); }catch(_){} return out.join('\n') || '(not connected)'; };
    $('pdCopy').addEventListener('click', async () => {
      const n = (dev && dev.name) || '(not connected)', cands = modelMatches(n).slice(0, 5).map(m => m.id + ' → ' + m.drv + ' (' + (m.w || '?') + ' dots, ' + (m.dpi || '?') + ' dpi, evidence ' + m.ev + ')').join('\n') || '(no name match)';
      const drivers = Object.keys(REG).concat(['m02x', 'cat']).map(d => d + (d === 'm02x' ? (m02xChar ? ' [writable found]' : '') : d === 'cat' ? '' : (REG[d] && REG[d].find && REG[d].find() ? ' [writable found]' : ''))).join(', ');
      let rep = ''; try{ rep = window.fotiBuildReport ? await window.fotiBuildReport() : ''; }catch(_){}
      const logTail = rep ? rep.slice(-9000) : (($('log') || {}).innerText || '').split('\n').slice(-150).join('\n');
      const q = 'I use FOTITAS (web app for small Bluetooth thermal printers). My printer does not print right. Please find the fix.\n' +
        'Answer with ONE json block, no other code: ```json {"fotitas_fix":1, "driver":"<one of the drivers below>", "variant":"<optional>", "tsplInvert":true|false, "profile":{optional custom profile: name, service, writeChar, notifyChar, widthPx (multiple of 8, ≤ 832), chunk, delayMs, mode ("band"|"row"), bandRows, init, bandHeader, rowPrefix, rowSuffix, footer (hex, tokens {wb} {rows} {row} {h} {wb8} {rows8}), lsbFirst, invert}, "say":"one sentence for me: what to try and what to look at"} ```\n' +
        'Keep bytes safe: no repeated density/heat commands, no firmware or settings commands.\n\n' +
        '--- printer ---\nBLE name: ' + n + '\nPicked driver: ' + $('printerModel').value + (curModel ? ' / model ' + curModel.id : '') + '\nName matches:\n' + cands + '\nDrivers in the app: ' + drivers + '\nPaper: ' + (labelLock ? labelLock.wMm + '×' + labelLock.hMm + ' mm ' + (LBL.shape || 'rect') + ', ' + labelMedia() : 'roll') + '\n\n--- GATT ---\n' + gattTree() + '\n\n--- report / log ---\n' + logTail + '\n\nWhat I saw on the paper: ';
      try{ await navigator.clipboard.writeText(q); msg('📋 ' + T('Copied. Paste it to Claude, add what you saw on the paper, then paste the answer below.')); }
      catch(_){ $('pdAnswer').value = q; $('pdAnswer').select(); msg(T('Copy blocked: the text is in the box, copy it from there.')); } });
    $('pdApply').addEventListener('click', () => { const raw = $('pdAnswer').value; let j = null;
      try{ const mm = raw.match(/\{[\s\S]*\}/); j = JSON.parse(mm ? mm[0] : raw); }catch(e){ msg('⚠ ' + T('Could not read the answer: paste only the json block.')); return; }
      if(!j || j.fotitas_fix !== 1){ msg('⚠ ' + T('This is not a FOTITAS fix (needs "fotitas_fix":1).')); return; }
      const done = [];
      if(j.profile && typeof j.profile === 'object'){ const o = Object.assign({}, PL_TEMPLATES.escpos); PL_FIELDS.forEach(k => { if(j.profile[k] != null) o[k] = j.profile[k]; }); o.name = String(o.name || 'AI fix').slice(0, 30); o.note = 'from Printer doctor + AI, ' + new Date().toISOString().slice(0, 10) + ' (unverified)';
        const er = plCheck(o); if(er.length){ msg('⚠ ' + T('The profile is missing') + ' ' + er.join(', ')); return; }
        const bytes = ['init', 'bandHeader', 'rowPrefix', 'rowSuffix', 'footer'].reduce((s, k) => s + String(o[k] || '').length / 2, 0); if(bytes > 400){ msg('⚠ ' + T('Refused: too many command bytes for a safe test.')); return; }
        const all = plAll(), k = 'ai' + Date.now().toString(36); all[k] = o; plSaveAll(all); try{ localStorage.setItem('fotitasPrinterProfile', k); }catch(_){} plApplyActive(); $('printerModel').value = 'custom'; $('printerModel').dispatchEvent(new Event('change')); done.push('profile "' + o.name + '"'); }
      else if(j.driver && [...$('printerModel').options].some(o => o.value === j.driver)){ $('printerModel').value = j.driver; $('printerModel').dispatchEvent(new Event('change')); done.push('driver ' + j.driver);
        if(j.variant && $('printerVariant')){ try{ $('printerVariant').value = j.variant; $('printerVariant').dispatchEvent(new Event('change')); done.push('variant ' + j.variant); }catch(_){} } }
      if(typeof j.tsplInvert === 'boolean'){ try{ localStorage.setItem('fotitasTsplInv', j.tsplInvert ? '1' : '0'); }catch(_){} done.push('TSPL bits ' + (j.tsplInvert ? '0 = black' : '1 = black')); }
      log('🩺 Printer doctor + AI applied: ' + (done.join(', ') || 'nothing') + (j.say ? ' · ' + String(j.say).slice(0, 200) : '') + ' (unverified until it prints)', 'ok');
      msg(done.length ? '✓ ' + done.join(', ') + (j.say ? ' — ' + String(j.say).slice(0, 200) : '') + ' · ' + T('Now tap Test print.') : T('Nothing to apply.')); });
    $('pdTry').addEventListener('click', async () => { if(!printerReady()){ msg(T('Connect the printer first.')); return; } try{ const c = window.__dec9 && window.__dec9.wzTest ? window.__dec9.wzTest() : null; if(c){ if(stream) stopCam(); src = {el: c, w: c.width, h: c.height, mod: 'wizard'}; rot = 0; draw(); await new Promise(r => setTimeout(r, 400)); $('btnPrint').click(); msg(T('Test card sent: what came out? Tell the AI.')); } }catch(e){ msg(errStr(e)); } });
    $('pdInv').addEventListener('click', () => { const v = !tsplInv(); try{ localStorage.setItem('fotitasTsplInv', v ? '1' : '0'); }catch(_){} msg('TSPL: ' + (v ? '0 = black' : '1 = black')); }); } }

/* ===================== V1.9.0 G · GUIDED TOUR, reviewed =====================
   The tour locks the page (no scrolling by hand), puts each part in view itself, uses a demo picture (two simple 3D faces)
   so the looks and mods show something, and follows: connect · live · library · the canvas · print · looks · a mod (Funny Mirror ON) ·
   its ON switch · the families · Mod Store · Roll (cloud) · Community · Profile. */
function tourDemo(){ const W0 = 960, H0 = 720, c = document.createElement('canvas'); c.width = W0; c.height = H0; const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 0, H0); bg.addColorStop(0, '#f1f1ee'); bg.addColorStop(1, '#bdbdb8'); x.fillStyle = bg; x.fillRect(0, 0, W0, H0);
  const sphere = (cx, cy, r, base) => { const g = x.createRadialGradient(cx - r * .38, cy - r * .42, r * .08, cx, cy, r * 1.05); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, base); g.addColorStop(1, '#1d1d1f'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const person = (cx, cy, r, base, tilt) => { x.save(); x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(cx + r * .15, H0 - 30, r * 1.5, 26, 0, 0, 7); x.fill();
    const g = x.createLinearGradient(cx - r * 1.5, 0, cx + r * 1.5, 0); g.addColorStop(0, '#d8d8d4'); g.addColorStop(.5, base); g.addColorStop(1, '#2a2a2c'); x.fillStyle = g; x.beginPath(); x.ellipse(cx, H0 + r * .35, r * 1.55, r * 1.25, 0, Math.PI, 0); x.fill();
    sphere(cx, cy + r * 1.05, r * .38, base); x.translate(cx, cy); x.rotate(tilt); sphere(0, 0, r, base);
    x.fillStyle = '#111'; [[-.34, -.08], [.3, -.08]].forEach(([ex, ey]) => { x.beginPath(); x.ellipse(ex * r, ey * r, r * .07, r * .1, 0, 0, 7); x.fill(); });
    x.strokeStyle = '#111'; x.lineWidth = r * .05; x.lineCap = 'round'; x.beginPath(); x.arc(0, r * .2, r * .28, .2 * Math.PI, .8 * Math.PI); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-r * .42, -r * .5, r * .16, r * .09, -.6, 0, 7); x.fill(); x.restore(); };
  person(330, 330, 150, '#9a9a96', -.08); person(650, 360, 128, '#6e6e6b', .1);
  return c; }
window.tourDemo = tourDemo;
TOUR.length = 0;
[['#btnConnect', '🔗 Connect', 'Turn the printer on, close its own app, then tap here and pick it in the list. Tap again to disconnect.'],
 ['#btnLive', '🔴 LIVE', 'The camera, with your look on top. While it is on, LIVE becomes 📸: tap it (or the big button) to take the photo.'],
 ['#btnLib', 'Library', 'Or open a photo you already have, with this button.', null, '#btnLib svg'],
 ['#view', '🎞 The canvas', 'What you see here is exactly what prints: black and white dots. The side sliders zoom and move the picture.'],
 ['#btnPrint', '★ Print', 'Sends the canvas to the printer. The Bluetooth button stops everything while it prints.'],
 ['#presetBar', '🎨 Looks', 'Tap a look: the demo picture changes at once. ＋ Save this look keeps your own settings.', 'tabLookCard'],
 ['#tabMirrorBody', '🪞 A mod: Funny Mirror', 'Opening a mod switches it ON. Here Funny Mirror bends the demo picture. Move a slider and watch the canvas.', 'tabMirrorCard'],
 ['#tabMirrorCard > .tab-toggle', '🟢 Still ON', 'Closed, a mod keeps working: the green ON switch says so. Tap the switch to turn it off (your settings stay).', null, null, 'mirrorClosed'],
 ['#tabGrid > .mod-div[data-c="make"]', '📷 MAKE · 🔁 TRANSFORM · 🖼 SHAPE · 🎨 EXPERIENCES', 'MAKE builds a new picture (stickers, banners…). TRANSFORM changes your photo (mirror, sketch…). SHAPE lays it out (sheets, haiku). EXPERIENCES are bigger things (zine, video, kid mode). ROOT = paper, fonts, printers.'],
 ['#modGrid', '🧩 Mod Store', 'Tap a mod to hide it or add it back. Kits switch many at once; ✏ makes your own kit.', 'tabModCard'],
 ['#histList', '🎞 Your Roll', 'Everything you save or print, with all its settings. Signed in, it is also saved in your cloud by itself.'],
 ['#btnCommunity', '🌍 Community', 'See what others print, like it, visit the Museum, get Ideas and Challenges, share your own.'],
 ['#btnAccount', '👤 Profile', 'Your account, language, theme, layout, and this tour again (at the top).']].forEach(s => TOUR.push(s));
{ const _ts = tourStart; tourStart = function(){ const lk = currentLookKey; const r = _ts.apply(this, arguments); TR.demoPrevLook = lk;   /* _ts calls tourStop first: set the demo after it */
    if(!src){ if(stream) try{ stopCam(); }catch(_){} const d = tourDemo(); src = {el: d, w: d.width, h: d.height, mod: 'demo'}; rot = 0; mirror = false; draw(); TR.demo = src; } else TR.demo = null;
    document.body.classList.add('tour-lock'); return r; };
  const _st = tourStop; tourStop = function(){ const r = _st.apply(this, arguments); document.body.classList.remove('tour-lock');
    if(TR.demo){ if(src === TR.demo || (src && src.mod === 'demo')){ src = null; last = null; try{ schedule(); }catch(_){} } TR.demo = null; }
    try{ if(TR.demoPrevLook && currentLookKey !== TR.demoPrevLook) applyLook(TR.demoPrevLook); }catch(_){} return r; };
  tourGo = function(i){
    const o = $('tourOv'); if(!o) return; const back = i < TR.i;
    if(i >= TOUR.length){ tourStop(); log('🎉 Tour done. Tap ? or 👤 to see it again.', 'ok'); return; } if(i < 0) i = 0;
    if(TR.closeMod && !(TOUR[i] && TOUR[i][5] === 'mirrorClosed')){ try{ if(MOD_ON.tabMirrorCard && MOD_ON.tabMirrorCard() && !TR.mirrorWasOn) modOff('tabMirrorCard'); }catch(_){} TR.closeMod = false; }
    const step = TOUR[i];
    if(step[5] === 'mirrorClosed'){ const c = $('tabMirrorCard'); if(c && c.classList.contains('open')){ TR.opened = null; c.querySelector(':scope > .tab-toggle').click(); } TR.closeMod = true; }
    else tourCloseOpened();
    let k = i, el = null;
    while(k >= 0 && k < TOUR.length){ const st = TOUR[k], card = st[3] ? $(st[3]) : null;
      if(card && !card.hidden && !card.classList.contains('open')){ const t = card.querySelector(':scope > .tab-toggle'); if(t){ try{ TR.wasOn = !!(MOD_ON[st[3]] && MOD_ON[st[3]]()); }catch(_){ TR.wasOn = false; } if(st[3] === 'tabMirrorCard') TR.mirrorWasOn = TR.wasOn; t.click(); TR.opened = st[3] === 'tabMirrorCard' ? null : st[3]; if(st[3] === 'tabMirrorCard') TR.mirrorOpen = true; } }
      el = document.querySelector(st[0]); if(el && el.getClientRects().length) break;
      k += back ? -1 : 1; }
    if(k < 0 || k >= TOUR.length){ tourStop(); return; }
    TR.i = k; TR.el = el; TR.body = null;
    const T2 = t => (window.__i18n ? window.__i18n.tr(t) : t), st = TOUR[k], h3 = o.querySelector('h3'); h3.textContent = '';
    if(st[4]){ const ic = document.querySelector(st[4]); if(ic){ const c = ic.cloneNode(true); c.setAttribute('width', 22); c.setAttribute('height', 22); c.style.verticalAlign = '-4px'; c.style.marginRight = '6px'; h3.appendChild(c); } }
    h3.appendChild(document.createTextNode(T2(st[1]))); o.querySelector('.tour-t').textContent = T2(st[2]); o.querySelector('.tour-n').textContent = (k + 1) + ' / ' + TOUR.length;
    o.querySelector('.tour-bar i').style.width = Math.round((k + 1) / TOUR.length * 100) + '%';
    o.querySelector('[data-a="back"]').disabled = k === 0; o.querySelector('[data-a="next"]').textContent = k === TOUR.length - 1 ? T2('Done ✓') : T2('Next →');
    const put = () => { const r = el.getBoundingClientRect(), y = scrollY + r.top - Math.max(70, (innerHeight - Math.min(r.height, innerHeight * .5)) * .3); window.scrollTo({top: Math.max(0, y), behavior: 'instant'}); tourPlace(); };
    put(); [80, 350, 800, 1400].forEach(t => setTimeout(() => { if(TR.i === k && $('tourOv')) put(); }, t)); };
  /* the step that closes Funny Mirror leaves it as it was before the tour */
  const _tc = tourCloseOpened; tourCloseOpened = function(){ const r = _tc.apply(this, arguments); return r; }; }

/* ===================== V1.9.0 H · iPhone stickers → My stickers =====================
   iOS: touch and hold a sticker (Messages sticker drawer, or a subject lifted from a photo) → Copy, then 📲 iPhone sticker.
   The PNG keeps its transparent background and joins 📁 Mine (same path as ＋ My PNG). Paste (⌘V / long press → Paste) also works while Sticker is open. */
{ const feed = file => { const f = $('fStkPng'); if(!f) return false; try{ const dt = new DataTransfer(); dt.items.add(file); f.files = dt.files; f.dispatchEvent(new Event('change')); return true; }catch(_){ return false; } };
  const fromBlob = (b, n) => feed(new File([b], (n || 'iphone-sticker') + '.png', {type: b.type || 'image/png'}));
  const add = () => { const png = $('stkPng'); if(!png || $('stkIos')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.id = 'stkIos'; b.textContent = '📲 ' + T('iPhone sticker'); b.title = T('Copy a sticker on your iPhone (touch and hold → Copy), then tap here'); png.after(b);
    b.addEventListener('click', async () => {
      try{ if(navigator.clipboard && navigator.clipboard.read){ const items = await navigator.clipboard.read(); for(const it of items){ const ty = it.types.find(t => /^image\//.test(t)); if(ty){ const bl = await it.getType(ty); if(fromBlob(bl)){ toast('📲 ' + T('Sticker added to 📁 Mine')); return; } } } } }catch(_){}
      fotiAsk('📲 ' + T('iPhone sticker'), T('On your iPhone: open the stickers (Messages → ＋ → Stickers) or a photo, touch and hold the sticker or the subject → Copy. Come back and tap 📲 again, or paste it here. You can also pick a PNG with ＋ My PNG.'), [[T('OK')]]); }); };
  add(); setTimeout(add, 1500);
  document.addEventListener('paste', e => { const c = $('tabZineCard'); if(!c || !c.classList.contains('open')) return; const it = [...((e.clipboardData && e.clipboardData.items) || [])].find(i => /^image\//.test(i.type)); if(!it) return; const bl = it.getAsFile(); if(bl && fromBlob(bl)){ e.preventDefault(); toast('📲 ' + T('Sticker added to 📁 Mine')); } }); }

})();
