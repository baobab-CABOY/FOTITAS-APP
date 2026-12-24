'use strict';
/* ---------- Wiring & Initialization ---------- */
function restoreLabelPrefs(){ try{ const p = JSON.parse(localStorage.getItem('fotitasLabelPrefs') || '{}'); if(p.nx !== undefined){ $('labelNudgeX').value = p.nx; $('lnxv').textContent = p.nx; } if(p.ny !== undefined){ $('labelNudgeY').value = p.ny; $('lnyv').textContent = p.ny; } if(p.media && $('labelMedia')) $('labelMedia').value = p.media; if(p.size && p.size !== 'off' && p.size !== 'printer'){ const [w, h] = p.size.split('x').map(Number); $('labelSize').value = p.size; setLabelLock({wMm: w, hMm: h, src: 'manual'}); } }catch(_){} }
function saveLabelPrefs(){ try{ localStorage.setItem('fotitasLabelPrefs', JSON.stringify({media: $('labelMedia').value, size: $('labelSize').value, nx: $('labelNudgeX').value, ny: $('labelNudgeY').value})); }catch(_){} }
$('labelSize') && $('labelSize').addEventListener('change', () => { const v = $('labelSize').value; if(v === 'off') setLabelLock(null); else if(v !== 'printer'){ const [w, h] = v.split('x').map(Number); setLabelLock({wMm: w, hMm: h, src: 'manual', any: true}); } saveLabelPrefs(); });
$('labelMedia') && $('labelMedia').addEventListener('change', saveLabelPrefs);
['labelNudgeX', 'labelNudgeY'].forEach(id => $(id) && $(id).addEventListener('input', () => { $(id === 'labelNudgeX' ? 'lnxv' : 'lnyv').textContent = $(id).value; saveLabelPrefs(); if(labelLock) setLabelLock(labelLock); }));
restoreLabelPrefs();
try{ if(!localStorage.getItem('fotitasHeatDefaults179')){ localStorage.setItem('fotitasHeatDefaults179', '1');
  setTimeout(() => { if(+$('heatBudget').value === 200) $('heatBudget').value = 500; if(+$('heatHalf').value === 40) $('heatHalf').value = 20; if(+$('coolPause').value === 1){ $('coolPause').value = 0; $('cpv').textContent = '0s'; } ['heatBudget', 'heatHalf'].forEach(id => $(id).dispatchEvent(new Event('input'))); }, 1500); } }catch(_){}
$('printerModel').addEventListener('change', () => { try{ if(lastArgs) renderBitmapToView(...lastArgs); }catch(_){} });
$('printerVariant') && $('printerVariant').addEventListener('change', () => { curModel = MODEL_BY_ID[$('printerVariant').value] || curModel; fillVariant(); log('Printer model set by hand: '+(curModel ? curModel.label : '?'), 'ok'); });
$('printerModel').addEventListener('change', async () => {
  fillVariant();
  const p = printerById($('printerModel').value) || {id: 'custom', label: (REG.custom && REG.custom.name) || 'My printer profile', status: 'unverified'};
  if(dev && dev.gatt && dev.gatt.connected){
    log('Driver set by hand: '+p.label+' ['+p.status+']'+(modelReady(p.id) ? '' : ' — its characteristics are MISSING on this printer'), modelReady(p.id) ? 'ok' : 'err');
    await regListen();
  }
  fillWritable();
  updPrint();
});
$('btnConnect').addEventListener('click', connect);
$('btnSend').addEventListener('click', sendHex);
$('btnCopy').addEventListener('click', copyLog);
$('btnClear').addEventListener('click', () => { logEl.textContent = ''; });

renderPanoFrames();
syncSoftSliderVisibility();
updateCamSign(false);
log('FOTITAS V1.9.7 BETA ready ['+self.FOTITAS_CHANNEL+'] UA: '+navigator.userAgent);
log('Secure context: '+window.isSecureContext+' | Web Bluetooth: '+!!navigator.bluetooth);
autoReconnectKnown();

/* ---------- Styling (5 looks) ---------- */
function setTheme(t, quiet){
  if(t === 'zine') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
  document.querySelectorAll('#stylePanel button').forEach(b => b.classList.toggle('active', b.dataset.theme === t));
  try{ localStorage.setItem('fotitasTheme', t); }catch(_){}
  if(!quiet) log('Styling: '+t,'ok');
}
$('btnStyling').addEventListener('click', () => { $('stylePanel').hidden = !$('stylePanel').hidden; });
$('stylePanel').addEventListener('click', e => { const b = e.target.closest('button[data-theme]'); if(b) setTheme(b.dataset.theme); });
{ let t = 'zine'; try{ t = localStorage.getItem('fotitasTheme') || 'zine'; }catch(_){} setTheme(t, true); }

/* ---------- Mod Store (BETA, V1.3.4): show / hide modules. Hiding never deletes anything. ---------- */
const MODS = [
  {id: 'tabFrameCard',    icon: '🖼', name: 'Frame',            desc: 'Borders, stamps and your text around the picture', cat: 'transform'},
  {id: 'tabStripCard',    icon: '🎞', name: 'Strip',            desc: 'One picture in 2 to 10 strips: a big poster', cat: 'shape'},
  {id: 'tabPanoCard',     icon: '🌅', name: 'Mural',            desc: 'Stitch photos into one long print', cat: 'make'},
  {id: 'tabDexpCard',     icon: '🎞', name: 'Double Exposure',  desc: 'Blend two photos', cat: 'make'},
  {id: 'tabZineCard',     icon: '🏷', name: 'Sticker',          desc: 'Useful, cute, labels, QR, favorites', cat: 'make'},
  {id: 'tabOpticCard',    icon: '🌀', name: 'Optical',          desc: 'Op-art patterns and long strips', cat: 'make'},
  {id: 'tabBookletCard',  icon: '📖', name: 'Zine Maker',       desc: '8-page mini-book from one sheet', cat: 'experience'},
  {id: 'tabCollageCard',  icon: '✂️', name: 'Decoupage',        desc: 'Cut out a person, a shape or a sticker outline', cat: 'transform'},
  {id: 'tabWeirdCard',    icon: '〰', name: 'Endless',          desc: 'Endless live scanner', cat: 'make'},
  {id: 'tabStereoCard',   icon: '👓', name: 'Stereoscopic 3D',  desc: '3D card from two shots', cat: 'experience'},
  {id: 'tabSelfoCard',    icon: '🤳', name: 'Selfomaton',       desc: 'Self-service photo booth for parties', cat: 'experience'},
  {id: 'tabPixelCard',    icon: '👾', name: 'Pixel Art',        desc: 'Draw pixel by pixel, or pixelate a photo', cat: 'transform'},
  {id: 'tabKidCard',      icon: '🧸', name: 'Kid mode',         desc: 'One giant button for little ones', cat: 'experience'},
  {id: 'tabBannerCard',   icon: '📜', name: 'Banner',           desc: 'A long sideways message with icons', cat: 'make'},
  {id: 'tabUsefulCard',   icon: '🗒', name: 'Useful',           desc: 'Quick notes, to-do, shopping, habits, week plan', cat: 'make'},
  {id: 'tabPaperCard',    icon: '📏', name: 'Paper & labels',   desc: 'What paper is in the printer: size, alignment, safe margin, darkness', cat: 'root'},
  {id: 'tabFontCard',     icon: '🔤', name: 'Fonts',            desc: 'One font for all mods, import your own', cat: 'root'},
  {id: 'tabPrinterWizCard', icon: '🔌', name: 'Connect your own printer', desc: 'Guided tests to make any printer work, shared with everyone', cat: 'root'},
  {id: 'tabStickerSheetCard', icon: '🔖', name: 'Sticker Sheet', desc: 'Grids of stickers or a collage, thermal or A4 PDF', cat: 'shape'},
  {id: 'tabReceiptCard',  icon: '🧾', name: 'Receipts',         desc: 'Your own shop receipts, with a till', cat: 'make'},
  {id: 'tabHaikuCard',    icon: '🌸', name: 'Haiku',            desc: 'Your haiku with a photo, 8 layouts', cat: 'shape'},
  {id: 'tabSmearCard',    icon: '🌊', name: 'Time Smear',       desc: 'Record once, smear time 9 ways', cat: 'make'},
  {id: 'tabMirrorCard',   icon: '🪞', name: 'Funny Mirror',     desc: 'Big head, tall, twins, kaleido', cat: 'transform'},
  {id: 'tabSketchCard',   icon: '✏️', name: 'Sketch',           desc: 'Pencil, ink, charcoal, hatching, live', cat: 'transform'},
  {id: 'tabSkinCard',     icon: '🎨', name: 'My skin',  desc: 'Your own look for the app: colours, background picture, texture, buttons, how the mods look', cat: 'root'},
  {id: 'tabStoryCard',    icon: '📚', name: 'Short story',  desc: 'Pictures with one or two lines of text each, printed as one long strip or one by one', cat: 'make'},
  {id: 'tabMaskCard',     icon: '🦌', name: 'Mask & Fawn', desc: 'Blur, dodge, burn and pixels with your finger; cut out the subject; put it on another picture', cat: 'transform'},
  {id: 'tabVideoCard',     icon: '🎬', name: 'Video', desc: '15-second videos of the live view with your mods, and the time-bending photobooth', cat: 'experience'},
  {id: 'tabUserModCard',  icon: '🧩', name: 'DIY mods',         desc: 'Make your own mod with an AI, or get one from the community (.fotitas files)', cat: 'diy'},
  {id: 'tabDoodleCard',   icon: '🖍', name: 'Doodle',           desc: 'Draw on the picture, rulers and symmetry', cat: 'transform', beta: true},
  {id: 'tabBlendCard',    icon: '🎭', name: 'Face Blend',       desc: 'Two faces become one (face model downloads when opened)', cat: 'make'}
];
const MOD_CATS = {all: 'All', make: '📷 MAKE', transform: '🔁 TRANSFORM', shape: '🖼 SHAPE', experience: '🎨 EXPERIENCES', root: '⚙️ ROOT', beta: '🧪 BETA LAB', diy: '🧩 DIY'};   /* V1.8.4: pipeline categories (docs/DECISIONS.md 2026-12-14) */
let modCat = 'all';
const MOD_MIN = ['tabZineCard', 'tabBoothCard'];
let modsOff = [];
try{ modsOff = JSON.parse(localStorage.getItem('fotitasModsOff') || '[]') || []; }catch(_){ modsOff = []; }
/* BETA mods start switched off: each one is added to the "off" list the first time this device sees it */
{ let seen = []; try{ seen = JSON.parse(localStorage.getItem('fotitasBetaSeen') || '[]') || []; }catch(_){}
  MODS.filter(m => m.beta && !seen.includes(m.id)).forEach(m => { if(!modsOff.includes(m.id)) modsOff.push(m.id); seen.push(m.id); });
  if(!seen.includes('dec9-fb')){ seen.push('dec9-fb'); modsOff = modsOff.filter(x => x !== 'tabBlendCard' && x !== 'tabAsciiCard' && x !== 'tabMorphCard'); try{ localStorage.setItem('fotitasModsOff', JSON.stringify(modsOff)); }catch(_){} }   /* Dec 9: Face Blend is a full mod now */
  try{ localStorage.setItem('fotitasBetaSeen', JSON.stringify(seen)); }catch(_){} }
function modsApply(){
  MODS.forEach(m => { const el = $(m.id); if(el){ el.hidden = modsOff.includes(m.id); el.dataset.cat = m.cat; } });
  const cats = $('modCats'); cats.innerHTML = '';
  Object.entries(MOD_CATS).forEach(([k, t]) => { const b = pillBtn(t); b.classList.toggle('active', modCat === k); b.addEventListener('click', () => { modCat = k; modsApply(); }); cats.appendChild(b); });
  if(modsOff.includes('tabPosterCard') && selectedStrips > 1){   /* a hidden poster must not keep splitting prints */
    const b = $('stripChoiceBar').querySelector('[data-strips="1"]'); if(b) b.click();
  }
  const g = $('modGrid'); g.innerHTML = '';
  let sep = false;
  { const diy = modCat === 'diy'; $('modGrid').hidden = diy; if($('msDiyBox')) $('msDiyBox').hidden = !(diy || modCat === 'all'); }
  MODS.filter(m => modCat === 'all' || (modCat === 'beta' ? m.beta : m.cat === modCat && !(m.beta && modCat !== 'beta'))).forEach(m => {
    if(m.beta && !sep && modCat === 'all'){ sep = true; const d = document.createElement('div'); d.className = 'mod-sep'; d.textContent = '🧪 BETA LAB: experiments, off until you add them. They may change or break.'; g.appendChild(d); }
    const on = KIT_EDIT ? KIT_EDIT.ids.includes(m.id) : !modsOff.includes(m.id), b = document.createElement('button');
    b.type = 'button'; b.className = 'mod-item' + (on ? '' : ' off'); b.dataset.mod = m.id; b.dataset.cat = m.cat;
    b.innerHTML = '<b>'+m.icon+' '+m.name+'<span class="mod-q" data-q="1" title="What is it?">?</span></b>'+(m.beta ? '<i class="beta-big">BETA</i>' : '')+'<span>'+m.desc+'</span><span class="mod-more" hidden></span><span class="mod-state">'+(on ? '✓ INSTALLED' : '+ ADD')+'</span>';
    g.appendChild(b);
  });
  $('modCount').textContent = (MODS.length - modsOff.length) + '/' + MODS.length;
  try{ localStorage.setItem('fotitasModsOff', JSON.stringify(modsOff)); }catch(_){}
}
$('modGrid').addEventListener('click', e => {
  const b = e.target.closest('[data-mod]'); if(!b) return;
  const id = b.dataset.mod, m = MODS.find(x => x.id === id);
  if(e.target.closest('[data-q]')){ const mo = b.querySelector('.mod-more'); mo.textContent = (HELP[id] && HELP[id].what) || m.desc; mo.hidden = !mo.hidden; return; }
  if(KIT_EDIT){ KIT_EDIT.ids = KIT_EDIT.ids.includes(id) ? KIT_EDIT.ids.filter(x => x !== id) : KIT_EDIT.ids.concat([id]); kitSaveNow(); modsApply(); return; }   /* Dec 9b: picking a custom kit; V1.8.4 saved at every tap */
  modsOff = modsOff.includes(id) ? modsOff.filter(x => x !== id) : modsOff.concat([id]);
  log('Mod Store: '+m.name+(modsOff.includes(id) ? ' removed (hidden)' : ' installed'), 'ok');
  modsApply();
});
$('btnModAll').addEventListener('click', () => { modsOff = []; modsApply(); log('Mod Store: all modules installed', 'ok'); });
$('btnModMin').addEventListener('click', () => { modsOff = MODS.map(m => m.id).filter(id => !MOD_MIN.includes(id)); modsApply(); log('Mod Store: minimal kit', 'ok'); });
/* Dec 9b: three custom kits you name and fill yourself */
let KIT_EDIT = null, MOD_KITS = [];
try{ MOD_KITS = JSON.parse(localStorage.getItem('fotitasModKits') || '[]') || []; }catch(_){}
while(MOD_KITS.length < 3) MOD_KITS.push({name: 'Custom ' + (MOD_KITS.length + 1), ids: []});
function kitsRender(){
  const h = $('modKits'); h.innerHTML = '';
  MOD_KITS.forEach((k, i) => { const w = document.createElement('span'); w.className = 'kit-pill';
    const a = document.createElement('button'); a.type = 'button'; a.className = 'pill'; a.textContent = k.name + (k.ids.length ? '' : ' (empty)'); a.addEventListener('click', () => { if(!k.ids.length){ kitEdit(i); return; } const T = t => (window.__i18n ? window.__i18n.tr(t) : t);
      fotiAsk('🧩 ' + k.name, T('Show only the mods of this kit? The others are hidden, not deleted.') + ' (' + k.ids.length + ')', [['✓ ' + T('Use this kit'), () => { const prev = modsOff.slice(); modsOff = MODS.map(m => m.id).filter(id => !k.ids.includes(id)); modsApply(); log('Mod Store: ' + k.name, 'ok'); void prev; }], ['✏ ' + T('Edit'), () => kitEdit(i)], [T('Cancel')]]); });
    const e = document.createElement('button'); e.type = 'button'; e.className = 'pill kit-edit'; e.textContent = '✏'; e.title = 'Edit this kit'; e.addEventListener('click', () => kitEdit(i));
    w.append(a, e); h.appendChild(w); });
}
function kitSaveNow(){ if(!KIT_EDIT) return; MOD_KITS[KIT_EDIT.i] = {name: ($('modKitName').value || '').trim() || 'Custom ' + (KIT_EDIT.i + 1), ids: KIT_EDIT.ids.slice()}; try{ localStorage.setItem('fotitasModKits', JSON.stringify(MOD_KITS)); }catch(_){} }
function kitEdit(i){ KIT_EDIT = {i, ids: MOD_KITS[i].ids.length ? MOD_KITS[i].ids.slice() : MODS.map(m => m.id).filter(id => !modsOff.includes(id)), before: MOD_KITS[i].ids.slice()};   /* V1.8.4: a new kit starts from what you have installed */ $('modKitName').value = MOD_KITS[i].name; $('modKitEdit').hidden = false; $('tabModBody').classList.add('kit-editing'); kitSaveNow(); modsApply(); try{ $('modKitEdit').scrollIntoView({block: 'center', behavior: 'smooth'}); }catch(_){} }
function kitDone(save){ if(save && KIT_EDIT) kitSaveNow(); else if(KIT_EDIT){ MOD_KITS[KIT_EDIT.i].ids = KIT_EDIT.before; try{ localStorage.setItem('fotitasModKits', JSON.stringify(MOD_KITS)); }catch(_){} }
  KIT_EDIT = null; $('modKitEdit').hidden = true; $('tabModBody').classList.remove('kit-editing'); kitsRender(); modsApply(); }
$('modKitName').addEventListener('input', kitSaveNow);
$('btnKitSave').addEventListener('click', () => kitDone(true)); $('btnKitCancel').addEventListener('click', () => kitDone(false));
kitsRender();
modsApply();

/* ====================== V1.7.3 (Dec 7): General ====================== */
/* flip camera: colourful, changes colour on every tap */
{ let fc = 0; $('btnFlipLive').addEventListener('click', () => { const b = $('btnFlipLive'); b.classList.remove('c1', 'c2', 'c3'); fc = (fc + 1) % 4; if(fc) b.classList.add('c' + fc); }); }

/* idle printer: auto-disconnect after N minutes without printing (Advanced & Debug) */
let btLastUse = Date.now();
function idleMin(){ try{ const v = localStorage.getItem('fotitasIdleMin'); return v === null ? 10 : +v; }catch(_){ return 10; } }
$('idleMin').value = String(idleMin());
$('idleMin').addEventListener('change', () => { try{ localStorage.setItem('fotitasIdleMin', $('idleMin').value); }catch(_){} btLastUse = Date.now(); log(+$('idleMin').value ? 'The printer disconnects after ' + $('idleMin').value + ' min without printing.' : 'Auto-disconnect off.', 'ok'); });
{ const _ss = setState; setState = function(c){ if(c) btLastUse = Date.now(); return _ss.apply(this, arguments); }; }
{ const _dp = doPrint; doPrint = async function(){ btLastUse = Date.now(); try{ return await _dp.apply(this, arguments); } finally { btLastUse = Date.now(); } }; }
{ const _so = sessionOpen; sessionOpen = function(){ btLastUse = Date.now(); return _so.apply(this, arguments); }; }
setInterval(() => { if(printing || (typeof slitActive !== 'undefined' && slitActive) || (typeof SO !== 'undefined' && SO.on)) btLastUse = Date.now(); }, 5000);   /* a running booth / scan / print is never idle */
setInterval(() => {
  const m = idleMin(); if(!m || printing || !(dev && dev.gatt && dev.gatt.connected)) return;
  if(Date.now() - btLastUse > m * 60000){ disconnect(); log('💤 Printer disconnected: nothing printed for ' + m + ' min (saves its battery). Tap Bluetooth to connect again. Change this in Advanced & Debug.', 'warn'); }
}, 20000);



/* ====================== Dec 9: mod ON switch ======================
   Closing a mod keeps its effect. While a closed mod is still active, its bubble shows a switch in place of its name
   (the icon stays): tap it to switch the mod off and get the photo from before the mod back. */
{ const ao = document.getElementById('acctOverlay'); if(ao){ const f = () => document.body.classList.toggle('acct-open', !ao.hidden); new MutationObserver(f).observe(ao, {attributes: true, attributeFilter: ['hidden']}); f(); } }   /* Dec 9: profile scrolls, page behind stays still */
{ const cb = document.getElementById('chalBox'), cp = document.getElementById('chalPanel'); if(cb && cp) cp.appendChild(cb); }
let lastPlainSrc = null, lastDrawnSrc = null; const modBase = new WeakMap();   /* V1.8.1: the picture shown before each mod, to go back to */
{ const _d2 = draw; draw = function(){
  if(src && !src.mod){ if(src !== lastPlainSrc) stkKeepBase = false; lastPlainSrc = src; }
  if(src && src.mod && src !== lastDrawnSrc && lastDrawnSrc && !modBase.has(src)) modBase.set(src, lastDrawnSrc.mod && modBase.get(lastDrawnSrc) && lastDrawnSrc.mod === src.mod ? modBase.get(lastDrawnSrc) : lastDrawnSrc);
  lastDrawnSrc = src;
  if(preFx && src && !src.mod && !src.pano){ try{ const el = src.el; const c0 = document.createElement('canvas'), [w0, h0] = dim(el); c0.width = w0; c0.height = h0; c0.getContext('2d').drawImage(el, 0, 0); const m = preFx(c0); src = {el: m, w: m.width, h: m.height, mod: 'mirror', base: src}; }catch(_){} }
  return _d2.apply(this, arguments); }; }
const bmOn = bm => !!(src && src.mod === 'beta' && src.bm === bm);
const fxOn = k => !!(typeof betaFx === 'function' && betaFx && betaFx.mod === k);
const MOD_ON = {
  tabPanoCard: () => !!(src && src.mod === 'fresco'), tabDexpCard: () => !!(src && src.mod === 'dexp'), tabZineCard: () => !!(src && src.mod === 'zine'),
  tabOpticCard: () => !!(src && src.mod === 'optic') || activeZineSubTab === 'p3Optic', tabCollageCard: () => !!(src && src.mod === 'collage'),
  tabPixelCard: () => !!(typeof PX !== 'undefined' && PX.on), tabWeirdCard: () => !!(src && src.mod === 'weird'), tabStereoCard: () => !!(src && src.mod === 'stereo'),
  tabStickerSheetCard: () => bmOn('sticker'), tabReceiptCard: () => bmOn('receipt'), tabSmearCard: () => bmOn('smear'), tabHaikuCard: () => bmOn('haiku'),
  tabSketchCard: () => fxOn('sketch'), tabMirrorCard: () => !!(preFx && preFx.mod === 'mirror'), tabDoodleCard: () => bmOn('doodle') || document.body.classList.contains('doodling') || !!(src && src.doodled),
  tabStripCard: () => !stripSaved && (selectedStrips > 1 || !!posterGap), tabFrameCard: () => $('frame').value !== 'none' || $('stampOpt').value !== 'none' || !!$('caption').value.trim(),
  tabBlendCard: () => !!(src && src.mod === 'blend'), tabBannerCard: () => !!(src && src.mod === 'banner'), tabUsefulCard: () => !!(src && src.mod === 'useful'), tabPaperCard: () => !!labelLock
};
function modOff(id){
  const c = $(id);
  if(id === 'tabMaskCard'){ try{ clearTimeout(MF.t); cancelAnimationFrame(MF.raf); }catch(_){} }
  if(id === 'tabPaperCard'){   /* V1.8.3: turning Paper & labels off = back to the roll, with its defaults (asks first) */
    if(labelLock && !confirm((window.__i18n ? window.__i18n.tr('Turn off labels and go back to the continuous roll with default settings?') : 'Turn off labels and go back to the continuous roll with default settings?'))) { modSwSync(); return; }
    $('labelSize').value = 'off'; $('labelMedia').value = 'continuous'; setLabelLock(null);
    ['labelNudgeX', 'labelNudgeY'].forEach(k => { $(k).value = 0; $(k).dispatchEvent(new Event('input')); });
    Object.assign(LBL, {orient: 'P', bleed: 1, panX: .5, panY: .5}); lblSave(); try{ saveLabelPrefs(); }catch(_){}
    try{ const v = JSON.parse(localStorage.getItem('fotitasLighter') || '{}'); delete v[$('printerModel').value]; localStorage.setItem('fotitasLighter', JSON.stringify(v)); }catch(_){}
    try{ lpLoad(); }catch(_){} if(src) draw();
    if(c && c.classList.contains('open')){ const t = c.querySelector(':scope > .tab-toggle'); if(t) t.click(); }
    modSwSync(); log('Paper & labels off: continuous roll, default settings.', 'ok'); return;
  }
  if(id === 'tabPixelCard'){ if(typeof pxLiveStop === 'function' && PX.live){ pxLiveStop(); if(stream) stopCam(); } pxPower(false); }
  else if(id === 'tabMirrorCard'){ preFx = null; if(src && src.mod === 'mirror' && src.base) src = src.base; if(stream) liveFxStart(); }
  else if(id === 'tabSketchCard'){ betaFx = null; }
  else if(id === 'tabStripCard') stripSuspend();
  else if(id === 'tabFrameCard'){ $('frame').value = 'none'; $('stampOpt').value = 'none'; $('caption').value = ''; ['frame', 'stampOpt', 'caption'].forEach(k => { $(k).dispatchEvent(new Event('input', {bubbles: true})); $(k).dispatchEvent(new Event('change', {bubbles: true})); }); }
  else if(id === 'tabOpticCard'){ if(activeZineSubTab === 'p3Optic') activeZineSubTab = stickerTab(); }
  else if(id === 'tabDoodleCard'){ try{ DP2_noKeep(); dpShow(false); dpZoom(1); }catch(_){} if(src && src.doodled && src.base){ src = src.base; src.keepView = true; } }
  if(src && src.mod && id !== 'tabPixelCard' && id !== 'tabMirrorCard' && id !== 'tabSketchCard' && id !== 'tabFrameCard' && id !== 'tabStripCard'){
    const back = (lastPlainSrc && !lastPlainSrc.mod) ? lastPlainSrc : (modBase.get(src) || null);
    const made = /^(banner|useful|label|fonts|optic|receipt|haiku|story)$|^gen:|^umod:/.test(String(src.mod)); if(src.mod === 'banner') sidewaysBanner = false;   /* V1.8.2: generated pictures never stay behind */
    if(back) src = back; else if(made) src = null; else { const keep = last && last.canvas ? last.canvas : (src.el || null); src = keep ? {el: keep, w: keep.width, h: keep.height} : null; if(src) log('Kept the picture as it was (no earlier photo to go back to).', 'ok'); }   /* V1.8.1: Sticker sheet off left an empty stage */
    if(src) src.keepView = true; }
  if(src) draw(); else { last = null; try{ schedule(); }catch(_){} }
  if(c && c.classList.contains('open')){ const t = c.querySelector(':scope > .tab-toggle'); if(t) t.click(); }
  modSwSync(); log((c ? c.querySelector('.chev .tn').textContent.trim() : 'Mod') + ' off', 'ok');
}
function modSwSync(){
  Object.keys(MOD_ON).forEach(id => { const c = $(id); if(!c) return; let on = false; try{ on = MOD_ON[id](); }catch(_){} c.classList.toggle('mod-on', on); });
}
function decorateTabToggle(t){
  const c = t.closest('.tab-card'), ch = t.querySelector('.chev');
  if(ch && !ch.querySelector('.tn')){   /* icon and name in two boxes: a second line starts under the name, not under the icon */
    const first = ch.firstChild; let icon = '';
    if(first && first.nodeType === 1 && first.tagName.toLowerCase() === 'svg'){ icon = first.outerHTML; first.remove(); }
    else { const m = ch.textContent.match(/^\s*(\S+)\s+/); if(m && !/^[A-Za-z]/.test(m[1])){ icon = m[1]; ch.firstChild.textContent = ch.firstChild.textContent.replace(/^\s*\S+\s+/, ''); } }
    const rest = ch.innerHTML; ch.innerHTML = '<i class="ti">' + icon + '</i><span class="tn">' + rest + '</span>';
  }
  if(!MOD_ON[c.id]) return;
  const sw = document.createElement('span'); sw.className = 'mod-sw'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', 'true'); sw.title = 'ON: tap to switch it off'; sw.innerHTML = '<i></i><b>ON</b>';
  sw.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); modOff(c.id); });
  ch.after(sw);
}
document.querySelectorAll('#tabGrid > .tab-card > .tab-toggle, #lfGrid > .tab-card > .tab-toggle').forEach(decorateTabToggle);
document.querySelectorAll('#lfGrid > .tab-card > .tab-toggle .chev').forEach(ch => { if(ch.querySelector('.tn')) return; const first = ch.firstChild; let icon = '';
  if(first && first.nodeType === 1 && first.tagName.toLowerCase() === 'svg'){ icon = first.outerHTML; first.remove(); } else { const m = ch.textContent.match(/^\s*(\S+)\s+/); if(m){ icon = m[1]; ch.firstChild.textContent = ch.firstChild.textContent.replace(/^\s*\S+\s+/, ''); } }
  ch.innerHTML = '<i class="ti">' + icon + '</i><span class="tn">' + ch.innerHTML + '</span>'; });
setInterval(modSwSync, 600);

