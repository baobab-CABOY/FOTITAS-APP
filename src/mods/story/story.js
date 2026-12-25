/* ===================== V1.8.4 📚 SHORT STORY: one picture + one or two lines, as many as you like =====================
   MAKE mod. Output: one vertical strip (src.mod = 'story'), or each picture printed on its own with a wait in between. */
const SS = {items: [], printing: false, stop: false, reset(){ this.items = []; this.stop = true; ssRender(); }};
function ssThumb(el){ const c = document.createElement('canvas'), k = 144 / Math.max(el.width || el.naturalWidth, 1); c.width = 144; c.height = Math.max(1, Math.round((el.height || el.naturalHeight) * k)); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height); return c; }
function ssAddEl(el){ const c = fitCanvas(el, 1400); SS.items.push({el: c, t1: '', t2: '', th: ssThumb(c)}); ssRender(); ssApply(); }
function ssRender(){
  const box = $('ssList'); if(!box) return; box.innerHTML = ''; $('ssEmpty').hidden = SS.items.length > 0;
  SS.items.forEach((it, i) => { const r = document.createElement('div'); r.className = 'ss-item';
    const tx = document.createElement('div'); tx.className = 'ss-txt';
    const a = document.createElement('input'); a.maxLength = 60; a.placeholder = (i + 1) + ' · ' + (window.__i18n ? window.__i18n.tr('Line 1') : 'Line 1'); a.value = it.t1;
    const b = document.createElement('input'); b.maxLength = 60; b.placeholder = window.__i18n ? window.__i18n.tr('Line 2 (optional)') : 'Line 2 (optional)'; b.value = it.t2;
    let tm = 0; const upd = () => { it.t1 = a.value; it.t2 = b.value; clearTimeout(tm); tm = setTimeout(() => ssApply(true), 250); }; a.addEventListener('input', upd); b.addEventListener('input', upd);
    tx.append(a, b);
    const bt = document.createElement('div'); bt.className = 'ss-btns';
    [['↑', () => { if(i){ [SS.items[i - 1], SS.items[i]] = [SS.items[i], SS.items[i - 1]]; ssRender(); ssApply(true); } }], ['↓', () => { if(i < SS.items.length - 1){ [SS.items[i + 1], SS.items[i]] = [SS.items[i], SS.items[i + 1]]; ssRender(); ssApply(true); } }],
     ['✕', () => { SS.items.splice(i, 1); ssRender(); if(SS.items.length) ssApply(true); else modOff('tabStoryCard'); }]].forEach(([t, f]) => { const x = document.createElement('button'); x.type = 'button'; x.className = 'pill'; x.textContent = t; x.addEventListener('click', f); bt.appendChild(x); });
    r.append(it.th, tx, bt); box.appendChild(r); });
}
const ssFont = (px) => (LBL_FONTS[$('ssFont').value] || LBL_FONTS.typewriter || LBL_FONTS.mono).replace('{s}', Math.round(px));
function ssPanel(it, i){   /* one picture + its lines, W wide */
  const m = 10, iw = W - m * 2, shp = $('ssShape').value, src0 = it.el, sw = src0.width, sh = src0.height;
  const ar = shp === 'sq' ? 1 : shp === '43' ? 3 / 4 : shp === '34' ? 4 / 3 : sh / sw, ih = Math.round(iw * ar);
  const fs = +$('ssSize').value, meas = document.createElement('canvas').getContext('2d'); meas.font = ssFont(fs);
  const lines = []; [it.t1, it.t2].forEach(t => { t = (t || '').trim(); if(t) wrapCanvasText(meas, t, iw).forEach(l => lines.push(l)); });
  if($('ssNum').checked && !lines.length) lines.push('');
  const th = lines.length ? Math.round(lines.length * fs * 1.25 + 10) : 0, fr = $('ssFrame').value, film = fr === 'film' ? 16 : 0;
  const c = document.createElement('canvas'); c.width = W; c.height = ih + th + m * 2 + film * 2; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  const above = $('ssPos').value === 'above', iy = m + film + (above ? th : 0);
  const k = Math.max(iw / sw, ih / sh), cw = iw / k, ch = ih / k; x.drawImage(src0, (sw - cw) / 2, (sh - ch) / 2, cw, ch, m, iy, iw, ih);
  x.fillStyle = '#000'; x.strokeStyle = '#000';
  if(fr === 'thin' || fr === 'bold'){ x.lineWidth = fr === 'bold' ? 5 : 2; x.strokeRect(m + x.lineWidth / 2, iy + x.lineWidth / 2, iw - x.lineWidth, ih - x.lineWidth); }
  if(film){ x.fillRect(0, iy - film, W, film); x.fillRect(0, iy + ih, W, film); x.fillStyle = '#fff'; for(let px = 8; px < W; px += 22){ x.fillRect(px, iy - film + 4, 10, 8); x.fillRect(px, iy + ih + 4, 10, 8); } x.fillStyle = '#000'; }
  if($('ssNum').checked){ const ns = Math.max(14, Math.round(fs * .9)); x.font = 'bold ' + ns + 'px "Space Mono",monospace'; const t = String(i + 1), tw = x.measureText(t).width + 12; x.fillStyle = '#000'; x.fillRect(m, iy, tw, ns + 8); x.fillStyle = '#fff'; x.textBaseline = 'top'; x.fillText(t, m + 6, iy + 4); x.fillStyle = '#000'; }
  x.font = ssFont(fs); x.textBaseline = 'top'; x.textAlign = 'center';
  const ty = above ? m + film : iy + ih + film + 6; lines.forEach((l, j) => x.fillText(l, W / 2, ty + j * fs * 1.25, iw));
  return c;
}
function ssStrip(){
  const gap = Math.round(+$('ssGap').value * 8), ps = SS.items.map(ssPanel), h = ps.reduce((a, p) => a + p.height, 0) + gap * Math.max(0, ps.length - 1);
  const c = document.createElement('canvas'); c.width = W; c.height = Math.max(1, Math.min(h, (typeof PRINT_MAX_ROWS !== 'undefined' ? PRINT_MAX_ROWS : 24000))); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height);
  let y = 0; ps.forEach(p => { x.drawImage(p, 0, y); y += p.height + gap; if(gap){ x.setLineDash([4, 6]); x.strokeStyle = '#000'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, y - gap / 2); x.lineTo(W, y - gap / 2); x.stroke(); x.setLineDash([]); } });
  return c;
}
function ssApply(quiet){
  if(window.fotQuiet && Date.now() < window.fotQuiet) return;
  if(!SS.items.length){ $('ssMsg').textContent = window.__i18n ? window.__i18n.tr('Add a picture first.') : 'Add a picture first.'; return; }
  try{ if(stream) stopCam(); }catch(_){}
  const c = ssStrip(); sidewaysBanner = false; rot = 0; mirror = false; src = {el: c, w: c.width, h: c.height, mod: 'story', keepView: !!quiet}; draw(); try{ modSwSync(); }catch(_){}
  $('ssMsg').textContent = SS.items.length + ' × · ' + Math.round(c.height / 8 / 10) + ' cm';
  if(!quiet) scrollToStage();
}
$('ssAdd').addEventListener('click', async () => {
  if(stream && vid && vid.videoWidth){ const c = document.createElement('canvas'); c.width = vid.videoWidth; c.height = vid.videoHeight; c.getContext('2d').drawImage(vid, 0, 0); ssAddEl(c); log('Short story: picture ' + SS.items.length + ' taken from the camera', 'ok'); return; }
  $('ssFile').click(); });
$('ssFile').addEventListener('change', async e => { for(const f of [...e.target.files]){ try{ const u = URL.createObjectURL(f), im = new Image(); im.src = u; await im.decode(); ssAddEl(im); URL.revokeObjectURL(u); }catch(err){ log('Short story: could not read ' + f.name, 'err'); } } e.target.value = ''; });
$('ssAddCur').addEventListener('click', () => { const b = (src && src.mod === 'story') ? null : (src && src.el ? src.el : (lastPlainSrc && lastPlainSrc.el)); if(!b){ $('ssMsg').textContent = window.__i18n ? window.__i18n.tr('Open a photo first (Library or LIVE), then come back here.') : 'Open a photo first (Library or LIVE), then come back here.'; return; } ssAddEl(b); });
['ssShape', 'ssPos', 'ssFont', 'ssFrame', 'ssNum'].forEach(id => $(id).addEventListener('change', () => { if(SS.items.length) ssApply(true); }));
[['ssSize', 'ssSizeV', ''], ['ssGap', 'ssGapV', ' mm'], ['ssDelay', 'ssDelayV', ' s']].forEach(([a, b, u]) => $(a).addEventListener('input', () => { $(b).textContent = $(a).value + u; if(a !== 'ssDelay' && SS.items.length){ clearTimeout(SS.t); SS.t = setTimeout(() => ssApply(true), 150); } }));
$('ssStrip').addEventListener('click', () => { ssApply(); if(SS.items.length) $('btnPrint').click(); });
$('ssEach').addEventListener('click', async () => {
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t);
  if(SS.printing){ SS.stop = true; return; }
  if(!SS.items.length){ $('ssMsg').textContent = T('Add a picture first.'); return; }
  if(!printerReady()){ $('ssMsg').textContent = T('Connect the printer first (Bluetooth button).'); return; }
  SS.printing = true; SS.stop = false; $('ssEach').textContent = '■ ' + T('Stop');
  try{
    for(let i = 0; i < SS.items.length && !SS.stop; i++){
      const p = ssPanel(SS.items[i], i); sidewaysBanner = false; rot = 0; src = {el: p, w: p.width, h: p.height, mod: 'story'}; draw();
      while((isPrintingSessionActive || overheated) && !SS.stop) await new Promise(r => setTimeout(r, 500));   /* review: wait for the head, never skip a picture silently */
      if(SS.stop) break;
      $('ssMsg').textContent = T('Printing picture') + ' ' + (i + 1) + ' / ' + SS.items.length; await doPrint(last);
      while(isPrintingSessionActive && !SS.stop) await new Promise(r => setTimeout(r, 300));
      for(let w = +$('ssDelay').value; w > 0 && i < SS.items.length - 1 && !SS.stop; w--){ $('ssMsg').textContent = T('Next picture in') + ' ' + w + ' s'; await new Promise(r => setTimeout(r, 1000)); }
    }
    $('ssMsg').textContent = SS.stop ? T('Stopped.') : '✓ ' + T('All pictures printed.');
  } finally { SS.printing = false; $('ssEach').textContent = '🎞 ' + T('One picture at a time'); }
});
$('btnMasterStop').addEventListener('click', () => { SS.stop = true; });
document.querySelector('#tabStoryCard > .tab-toggle').addEventListener('click', () => setTimeout(() => { if(!$('tabStoryCard').classList.contains('open')) return;
  const fs = $('ssFont'), ref = $('lblFont'); if(ref && fs.options.length < 3){ const cur = fs.value; fs.innerHTML = ref.innerHTML; fs.value = [...fs.options].some(o => o.value === 'typewriter') ? 'typewriter' : (cur || fs.options[0].value); }
  if(SS.items.length && !(src && src.mod === 'story')) ssApply(true); }, 40));
try{ addModSwitch('tabStoryCard'); }catch(_){}
/* HD: drawn again, bigger (src/core/hd-canvas.js) */
ssPanel = hdFn(ssPanel); ssStrip = hdFn(ssStrip);
