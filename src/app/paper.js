/* PAPER QUESTION (owner, 2026-12-23): every printer asks what paper is in it when it connects, whatever its model. Was: M110, D30 and Niimbot only.
   Each printer remembers its own paper (by Bluetooth name), so a label size chosen for one printer never shapes the prints of the next.
   Printers without a known label sensor (LABEL_DRIVERS says which have one) get the picture cut to the label; the commands they receive do not change (labelMedia stays "continuous").
   labelLock.any = the size was chosen while a printer was in use (not just restored at start), so roll printers follow it too.
   Plain script, needs legacy/ and src/printers/core.js. */
const paperKey = () => 'fotitasPaperSet:' + ((dev && dev.name) || '?');
const paperRead = k => { try{ return localStorage.getItem(k); }catch(_){ return null; } };
const paperWrite = (k, v) => { try{ localStorage.setItem(k, v); }catch(_){} };

/* remember: any change of the paper while a printer is connected belongs to that printer */
{ const save = saveLabelPrefs; let quiet = false;
  saveLabelPrefs = function(){ save.apply(this, arguments); if(quiet || !(dev && dev.gatt && dev.gatt.connected) || (labelLock && labelLock.src === 'printer')) return;
    const k = paperKey(); setTimeout(() => { if(k !== paperKey() || (labelLock && labelLock.src === 'printer')) return;   /* after the click: size, shape and media are all set by then */
      paperWrite(k, JSON.stringify(labelLock ? {w: labelLock.wMm, h: labelLock.hMm, s: LBL.shape || 'rect', r: LBL.rad || 0, spine: LBL.spine || 0, al: LBL.al || '', sen: $('labelMedia').value === 'mark' ? 'mark' : 'gap'} : {roll: 1})); }, 0); };
  window.paperRestore = function(){
    if(labelLock && labelLock.src === 'printer') return; let p; try{ p = JSON.parse(paperRead(paperKey())); }catch(_){}
    const ok = p && (p.roll || (p.w >= 5 && p.w <= 120 && p.h >= 5 && p.h <= 400));
    if(!ok){ const old = paperRead('fotitasPaper:' + (dev.name || '?')); p = old === 'roll' ? {roll: 1} : old && paperById(old) || null; }   /* chosen before V1.9.3 */
    if(!p && !LABEL_DRIVERS.includes($('printerModel').value)) p = {roll: 1};   /* a new roll printer starts on the roll, not on the last printer's label */
    if(!p || (p.roll && !labelLock)) return;
    quiet = true; try{ paperApply(p.roll ? null : p); }finally{ quiet = false; }
  }; }

function askPaper(){
  const e = $('printerNote'), T = t => (window.__i18n ? window.__i18n.tr(t) : t); if(!e || !dev) return;
  paperRestore();
  const drv = $('printerModel').value, md = modelOf(drv), narrow = !!(md && md.w && md.w <= 128), sensor = LABEL_DRIVERS.includes(drv);
  const list = PAPER_CLASSIC[drv === 'dq' ? 'dq' : narrow ? 'niimbotD' : drv === 'niimbot' ? 'niimbotB' : 'm110'].map(paperById).filter(Boolean);
  const lk = 'fotitasPaper:' + (dev.name || '?'), cur = labelLock ? paperCurrent() : null, last = paperRead(lk), now = labelLock ? (cur && list.includes(cur) ? cur.id : 'custom') : paperRead(paperKey()) || last ? 'roll' : null;
  e.replaceChildren(); const t = document.createElement('b'); t.textContent = '🏷 ' + T('What is in the printer?') + ' '; e.appendChild(t);
  const chip = (txt, v, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.paper = v; b.textContent = txt; b.style.margin = '2px'; if(v === now) b.style.outline = '2px solid #ec4899'; b.addEventListener('click', () => { paperWrite(lk, v); fn(); log('Paper in the printer: ' + txt, 'ok'); }); e.appendChild(b); };
  const roll = () => chip('🧻 ' + T('Continuous roll'), 'roll', () => { paperApply(null); setPrinterNote('🧻 ' + T('Continuous roll: prints are not cut to a label.')); });
  if(!sensor) roll();
  list.forEach(p => chip(p.s === 'round' && p.w === p.h ? '⚪ ⌀' + p.w : p.s === 'flag' ? '🔌 ' + p.w + '×' + p.h : p.w + '×' + p.h, p.id, () => { paperApply(p); setPrinterNote('🏷 ' + p.n + ': ' + T('every print fits one label.') + (sensor ? '' : ' ' + T('This printer may not stop at the gap: line up each label by hand.'))); }));
  if(sensor) roll();
  chip('✏️ ' + T('Custom…'), 'custom', () => { setPrinterNote(''); chalOpenCard('tabPaperCard'); setTimeout(paperFields, 80); });   /* opening the card reloads its fields first */
  e.hidden = false;
}
/* another model picked by hand while the question is open: its sizes may differ */
$('printerModel').addEventListener('change', () => { const e = $('printerNote'); if(dev && dev.gatt && dev.gatt.connected && e && !e.hidden && e.querySelector('[data-paper]')) askPaper(); });
/* "Custom…" keeps its size fields open, also when they hold a size from the list (40 × 30 closed them again at once) */
const paperFields = () => { $('lpPaper').value = 'custom'; $('lpCustom').hidden = false; };
{ let picked = false; $('tabPaperBody').addEventListener('change', e => { picked = e.target.id === 'lpPaper' && e.target.value === 'custom'; }, true); $('lpPaper').addEventListener('change', () => { if(picked) paperFields(); }); }
