/* ===================== V1.8.2 📏 PAPER & LABELS: one place for the paper in the printer =====================
   Drives the same settings the print job uses (labelSize → labelLock, labelMedia, nudges) plus orientation, safe margin and
   darkness compensation. ON = a label size is active; the switch turns it off (roll). */
function lpSetSize(w, h){ const sel = $('labelSize'), v = w + 'x' + h; if(![...sel.options].some(o => o.value === v)){ const o = document.createElement('option'); o.value = v; o.textContent = w + ' × ' + h + ' mm'; sel.appendChild(o); }
  sel.value = v; sel.dispatchEvent(new Event('change')); }
function lpSync(){
  const drv = $('printerModel').value, lab = LABEL_DRIVERS.includes(drv);
  $('lpBleedV').textContent = $('lpBleed').value + ' mm'; $('lpLightV').textContent = $('lpLight').value + ' %'; $('lpNxV').textContent = $('lpNx').value + ' mm'; $('lpNyV').textContent = $('lpNy').value + ' mm';
  document.querySelectorAll('.lp-orient .pill').forEach(b => b.classList.toggle('active', b.dataset.o === LBL.orient));
  $('btnOrient').hidden = !labelOn(); $('btnOrient').textContent = LBL.orient === 'L' ? '▭' : '▯';
  { const on = !!labelLock; $('lpLabelOnly').hidden = !on; document.querySelectorAll('#tabPaperBody .lp-lab').forEach(e => e.hidden = !on); }   /* V1.8.3: only the settings that do something right now */
  $('lpInfo').textContent = labelLock ? (lab ? 'Every print: one ' + labelLock.wMm + ' × ' + labelLock.hMm + ' mm label, ' + (LBL.orient === 'L' ? 'landscape' : 'portrait') + ', +' + LBL.bleed + ' mm safe margin. Labels wider than 48 mm keep a thin white edge (the head prints 48 mm).' : 'Every print: one ' + labelLock.wMm + ' × ' + labelLock.hMm + ' mm label. This printer may not stop at the gap: line up each label by hand.') : 'Roll: prints as long as the picture.';
}
function lpLoad(){ const ls = labelLock; $('lpPaper').value = !ls ? 'roll' : ([...$('lpPaper').options].some(o => o.value === ls.wMm + 'x' + ls.hMm) ? ls.wMm + 'x' + ls.hMm : 'custom'); $('lpCustom').hidden = $('lpPaper').value !== 'custom';
  if(ls){ $('lpW').value = ls.wMm; $('lpH').value = ls.hMm; } $('lpMedia').value = $('labelMedia').value === 'mark' ? 'mark' : 'gap'; $('lpNx').value = $('labelNudgeX').value; $('lpNy').value = $('labelNudgeY').value;
  $('lpBleed').value = LBL.bleed; $('lpLight').value = lighterFor($('printerModel').value); lpSync(); }
$('lpPaper').addEventListener('change', () => { const v = $('lpPaper').value; $('lpCustom').hidden = v !== 'custom';
  if(v === 'roll'){ $('labelSize').value = 'off'; $('labelSize').dispatchEvent(new Event('change')); $('labelMedia').value = 'continuous'; }
  else { if($('labelMedia').value !== 'mark') $('labelMedia').value = 'gap'; const [w, h] = v === 'custom' ? [+$('lpW').value || 40, +$('lpH').value || 30] : v.split('x').map(Number); lpSetSize(w, h); }
  $('labelMedia').dispatchEvent(new Event('change')); try{ saveLabelPrefs(); }catch(_){} lpLoad(); });
['lpW', 'lpH'].forEach(id => $(id).addEventListener('change', () => { if($('lpPaper').value === 'custom') lpSetSize(Math.max(10, Math.min(80, +$('lpW').value || 40)), Math.max(10, Math.min(200, +$('lpH').value || 30))); lpSync(); }));
$('lpMedia').addEventListener('change', () => { $('labelMedia').value = $('lpMedia').value; $('labelMedia').dispatchEvent(new Event('change')); try{ saveLabelPrefs(); }catch(_){} });
[['lpNx', 'labelNudgeX'], ['lpNy', 'labelNudgeY']].forEach(([a, b]) => $(a).addEventListener('input', () => { $(b).value = $(a).value; $(b).dispatchEvent(new Event('input')); lpSync(); if(lastArgs) renderBitmapToView(...lastArgs); }));
$('lpBleed').addEventListener('input', () => { LBL.bleed = +$('lpBleed').value; lblSave(); lpSync(); if(lastArgs) renderBitmapToView(...lastArgs); });
$('lpLight').addEventListener('input', () => { let v = {}; try{ v = JSON.parse(localStorage.getItem('fotitasLighter') || '{}'); }catch(_){} v[$('printerModel').value] = +$('lpLight').value; try{ localStorage.setItem('fotitasLighter', JSON.stringify(v)); }catch(_){} lpSync(); clearTimeout(lpLoad.t); lpLoad.t = setTimeout(() => { if(src) draw(); }, 120); });
const lpOrient = o => { LBL.orient = o; lblSave(); lpSync(); try{ applyZoom(); }catch(_){} if(lastArgs) renderBitmapToView(...lastArgs); };
document.querySelectorAll('.lp-orient .pill').forEach(b => b.addEventListener('click', () => lpOrient(b.dataset.o)));
$('btnOrient').addEventListener('click', () => lpOrient(LBL.orient === 'L' ? 'P' : 'L'));
/* alignment test: the label outline, a centre cross and ticks every 5 mm, through the normal label path (bleed hidden) */
$('lpTest').addEventListener('click', async () => {
  if(!labelLock){ log('Choose a label size first.', 'warn'); return; } if(!printerReady()){ log('Connect the printer first.', 'warn'); return; }
  const L = LBL.orient === 'L', W = Math.min(window.wideLabelHead ? wideLabelHead() : 384, labelLock.wMm * 8), H = labelLock.hMm * 8, vw = L ? H : W, vh = L ? W : H, c = document.createElement('canvas'); c.width = vw; c.height = vh; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, vw, vh); x.strokeStyle = '#000';
  for(let k = 0; k <= 4; k++){ x.lineWidth = k ? 1 : 2; x.strokeRect(k * 8 + (k ? 0.5 : 1), k * 8 + (k ? 0.5 : 1), vw - k * 16 - (k ? 1 : 2), vh - k * 16 - (k ? 1 : 2)); }   /* V1.8.3: frames at 0, 1, 2, 3, 4 mm: count the missing lines on each side */
  x.lineWidth = 2; x.beginPath(); x.moveTo(vw / 2, vh / 2 - 20); x.lineTo(vw / 2, vh / 2 + 20); x.moveTo(vw / 2 - 20, vh / 2); x.lineTo(vw / 2 + 20, vh / 2); x.stroke();
  x.font = 'bold 14px monospace'; x.textAlign = 'center'; x.fillStyle = '#000'; x.fillText(labelLock.wMm + '×' + labelLock.hMm, vw / 2, vh / 2 + 40);
  const d = x.getImageData(0, 0, vw, vh).data, mono = new Uint8Array(vw * vh); for(let i = 0; i < mono.length; i++) mono[i] = d[i * 4] < 128 ? 1 : 0;
  const save = LBL.bleed; LBL.bleed = 0; const pr = labelFit({mono, w: vw, h: vh}); LBL.bleed = save;
  log('Alignment test: 5 frames, 1 mm apart. On each side, count the frames you cannot see: that is how many mm are cut there. Move the picture that many mm the other way, then raise the safe margin to hide the rest.', 'ok'); await doPrint(pr, true);
});
$('printerModel').addEventListener('change', () => setTimeout(lpLoad, 30));
{ const t = document.querySelector('#tabPaperCard > .tab-toggle'); if(t) t.addEventListener('click', () => setTimeout(lpLoad, 30)); }
{ const _sl = setLabelLock; setLabelLock = function(l){ const r = _sl.apply(this, arguments); try{ lpSync(); applyZoom(); }catch(_){} return r; }; }
setTimeout(() => { try{ lpLoad(); }catch(_){} }, 300);


