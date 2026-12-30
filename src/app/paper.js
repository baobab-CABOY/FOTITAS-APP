'use strict';
/* PAPER QUESTION (owner, 2026-12-23): every printer asks what paper is in it when it connects, whatever its model. Was: M110, D30 and Niimbot only.
   Each printer remembers its own paper (by Bluetooth name), so a label size chosen for one printer never shapes the prints of the next.
   Printers without a known label sensor (LABEL_DRIVERS says which have one) get the picture cut to the label; the commands they receive do not change (labelMedia stays "continuous").
   labelLock.any = the size was chosen while a printer was in use (not just restored at start), so roll printers follow it too.
   Plain script, needs legacy/ and src/printers/core.js. */
const paperKey = () => 'fotitasPaperSet:' + ((dev && dev.name) || '?');
const paperRead = k => { try{ return localStorage.getItem(k); }catch(_){ return null; } };
const paperWrite = (k, v) => { try{ localStorage.setItem(k, v); }catch(_){} };

/* remember: a change while a printer is connected belongs to that printer; a change without a printer goes to the next one that connects (the last choice wins) */
{ const save = saveLabelPrefs; let quiet = false;
  const locked = () => !!labelLock && labelLock.src === 'printer', linked = () => !!(dev && dev.gatt && dev.gatt.connected);
  const now = () => JSON.stringify(labelLock ? {w: labelLock.wMm, h: labelLock.hMm, s: LBL.shape || 'rect', r: LBL.rad || 0, spine: LBL.spine || 0, al: LBL.al || '', sen: $('labelMedia').value === 'mark' ? 'mark' : 'gap', rw: LBL.rollW || 58} : {roll: LBL.rollW || 58});   /* roll = its width in mm (1 = saved before widths were kept) */
  const read = k => { try{ const p = JSON.parse(paperRead(k)); return p && (p.roll || (p.w >= 5 && p.w <= 120 && p.h >= 5 && p.h <= 400)) ? p : null; }catch(_){ return null; } }, drop = k => { try{ localStorage.removeItem(k); }catch(_){} };
  /* first start of V1.9.3: the one size older versions kept goes to the first label printer that connects */
  if(!paperRead('fotitasPaperMoved')){ if(labelLock && !locked()) paperWrite('fotitasPaperBefore', now()); paperWrite('fotitasPaperMoved', '1'); }
  let seen = now();
  saveLabelPrefs = function(){ save.apply(this, arguments); if(quiet || locked()) return;
    const k = linked() ? paperKey() : 'fotitasPaperNext'; setTimeout(() => { if(locked() || k !== (linked() ? paperKey() : 'fotitasPaperNext')) return;   /* after the click: size, shape and media are all set by then */
      const n = now(); if(k === 'fotitasPaperNext' && n === seen) return; seen = n; paperWrite(k, n); }, 0); };
  $('labelMedia').addEventListener('change', () => saveLabelPrefs());   /* the older listener holds the unwrapped function */
  window.paperRestore = function(){
    if(locked()) return; const sensor = LABEL_DRIVERS.includes($('printerModel').value), next = read('fotitasPaperNext'); let p = next || read(paperKey()), keep = !!next; drop('fotitasPaperNext');
    if(!p && sensor){ const old = paperRead('fotitasPaper:' + (dev.name || '?')); p = read('fotitasPaperBefore') || (old && old !== 'roll' && paperById(old)) || null; keep = !!p; if(p) drop('fotitasPaperBefore'); }
    if(!p) p = {roll: 1};   /* a new printer starts on the roll, not on another printer's label */
    LBL.rollW = p.roll > 1 ? p.roll : p.rw || 58; lblSave();   /* also with a label: the next roll must not get another printer's width */
    if(!(p.roll && !labelLock)){ quiet = true; try{ paperApply(p.roll ? null : p); }finally{ quiet = false; } }
    seen = now(); if(keep) paperWrite(paperKey(), seen);
  }; }

function askPaper(){
  const e = $('printerNote'), T = t => (window.__i18n ? window.__i18n.tr(t) : t); if(!e || !dev) return;
  paperRestore();
  const drv = $('printerModel').value, md = modelOf(drv), narrow = !!(md && md.w && md.w <= 128), sensor = LABEL_DRIVERS.includes(drv);
  const list = (md && md.wideLabels ? ['100x150', '40x30', '50x30', '60x40', '70x50', '100x50', '100x100'] : PAPER_CLASSIC[drv === 'dq' ? 'dq' : narrow ? 'niimbotD' : drv === 'niimbot' ? 'niimbotB' : 'm110']).map(paperById).filter(Boolean);
  const lk = 'fotitasPaper:' + (dev.name || '?'), cur = labelLock ? paperCurrent() : null, last = paperRead(lk), now = labelLock ? (cur && list.includes(cur) ? cur.id : 'custom') : paperRead(paperKey()) || last ? 'roll' : null;
  const MODES = md && md.receipt ? T('This printer has two modes. Labels: label mode. Roll: receipt mode. To change: switch it off, hold the round button, switch it on. Words instead of a picture = the wrong mode.') : '';
  e.replaceChildren(); const t = document.createElement('b'); t.textContent = '🏷 ' + T('What is in the printer?') + ' '; e.appendChild(t);
  const chip = (txt, v, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.paper = v; b.textContent = txt; b.style.margin = '2px'; if(v === now) b.style.outline = '2px solid #ec4899'; b.addEventListener('click', () => { paperWrite(lk, v); fn(); if(MODES && v !== 'custom') setPrinterNote(e.textContent + ' ' + MODES); log('Paper in the printer: ' + txt, 'ok'); }); e.appendChild(b); };
  const roll = () => chip('🧻 ' + T('Continuous roll'), 'roll', () => { paperApply(null); setPrinterNote('🧻 ' + T('Continuous roll: prints are not cut to a label.')); });
  /* printers that take several roll widths ask for the width too (owner, 2026-12-30: a BY-480BT only printed 48 mm) */
  const rolls = () => [50, 58, 80, 107].forEach(mm => chip('🧻 ' + T('Roll') + ' ' + (mm === 107 ? '4"' : mm + ' mm'), now === 'roll' && LBL.rollW === mm ? 'roll' : 'roll' + mm, () => { LBL.rollW = mm; paperApply(null); tuneShow(); if(src) schedule(); setPrinterNote('🧻 ' + T('Continuous roll: prints are not cut to a label.')); }));
  if(!sensor) roll();
  list.forEach(p => chip(p.s === 'round' && p.w === p.h ? '⚪ ⌀' + p.w : p.s === 'flag' ? '🔌 ' + p.w + '×' + p.h : p.w + '×' + p.h, p.id, () => { paperApply(p); setPrinterNote('🏷 ' + p.n + ': ' + T('every print fits one label.') + (sensor ? '' : ' ' + T('This printer may not stop at the gap: line up each label by hand.'))); }));
  if(md && md.wideLabels) rolls(); else if(sensor) roll();
  chip('✏️ ' + T('Custom…'), 'custom', () => { setPrinterNote(''); chalOpenCard('tabPaperCard'); setTimeout(paperFields, 80); });   /* opening the card reloads its fields first */
  if(MODES){ const n = document.createElement('p'); n.className = 'bhint'; n.textContent = MODES; e.appendChild(n); }
  e.hidden = false; tuneShow();   /* src/app/tune.js: this printer's own settings */
}
/* another model picked by hand while the question is open: its sizes may differ */
$('printerModel').addEventListener('change', () => { const e = $('printerNote'); if(dev && dev.gatt && dev.gatt.connected && e && !e.hidden && e.querySelector('[data-paper]')) askPaper(); });
/* "Custom…" keeps its size fields open, also when they hold a size from the list (40 × 30 closed them again at once) */
const paperFields = () => { $('lpPaper').value = 'custom'; $('lpCustom').hidden = false; };
{ let picked = false; $('tabPaperBody').addEventListener('change', e => { picked = e.target.id === 'lpPaper' && e.target.value === 'custom'; }, true); $('lpPaper').addEventListener('change', () => { if(picked) paperFields(); }); }
