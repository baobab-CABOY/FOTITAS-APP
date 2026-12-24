'use strict';
/* ---------- wiring ---------- */
function showMod(){
  const m = $('betaMod').value;
  if(m !== 'ascii' && m !== 'none' && betaFx){ betaFx = null; if(src) draw(); }
  if(m !== 'ascii'){ const px = $('panX'); if(px && currentZoom <= 1.001) px.disabled = true; }
  document.querySelectorAll('.bpanel').forEach(p => { p.hidden = p.dataset.bm !== m; });
  msg('');
  try{ dpShow(m === 'doodle'); }catch(_){}
  if(m === 'sketch' && skApplyRef) skApplyRef();
  if(m === 'haiku' && hkAuto) hkAuto();
  if(m === 'receipt') rcLive();
  if(m === 'sticker') stkRebuild();
}
const on = (id, ev, fn) => $(id).addEventListener(ev, fn);
let hkAuto = null, skApplyRef = null;
function init(){
  on('betaMod', 'change', showMod);
  on('btnBetaStop', 'click', () => { B.abort = true; if(betaFx){ betaFx = null; if(src) draw(); } if(stream || slitActive) stopCam(); try{ setLiveCountdown(null); }catch(_){} B.busy = false; msg('Stopped.'); });
  /* 1 Sticker Sheet (collage grid fused in): always live */
  on('btnStkLib', 'click', () => pick(true, l => { B.stk.push(...l); stkRebuild(); }));
  on('btnStkCur', 'click', guard('Sticker', async () => { const c = current(900); if(c){ B.stk.push(c); stkRebuild(); } }));
  on('btnStkSnap', 'click', guard('Sticker', async () => { const c = await snap(); if(c){ B.stk.push(c); stkRebuild(); stopCam(); } }));
  on('btnStkClear', 'click', () => { B.stk = []; stkRebuild(); });
  ['stkLayout', 'stkShape', 'stkCols', 'stkRows', 'stkCut', 'stkFill', 'stkOut'].forEach(i => on(i, 'change', stkRebuild)); on('stkGap', 'input', stkRebuild);
  on('stkFilter', 'change', () => { viewRaw = !$('stkFilter').checked; try{ liveFxSync(); }catch(_){} draw(); });
  on('btnStkPdf', 'click', stkPdf);
  thumbs(B.stk, 'stkThumbs', () => {});
  /* 2 Receipts: always live */
  rcLoad();
  RC_PRESETS.forEach(([ic, t, p]) => { const b = pillBtn(ic + ' ' + t.toLowerCase()); b.title = p.toFixed(2); b.addEventListener('click', () => rcAddLine(1, t, p)); $('rcPresets').appendChild(b); });
  const rcAdd = () => { const p = parseFloat(String($('rcPrice').value).replace(',', '.')) || 0, q = Math.max(1, Math.min(99, +$('rcQty').value || 1)); rcAddLine(q, $('rcText').value, Math.round(p * 100) / 100); $('rcText').value = ''; $('rcPrice').value = ''; $('rcQty').value = 1; $('rcText').focus(); };
  on('btnRcAdd', 'click', rcAdd); ['rcText', 'rcPrice', 'rcQty'].forEach(i => on(i, 'keydown', e => { if(e.key === 'Enter') rcAdd(); }));
  ['rcTitle', 'rcFooter'].forEach(i => on(i, 'input', rcLive)); ['rcPhoto', 'rcBarcode', 'rcDate'].forEach(i => on(i, 'change', rcLive));
  on('btnRcKeep', 'click', () => { if(!B.rc.length){ msg('Add something first.'); return; } const t = rcTill(); t.push({title: $('rcTitle').value, total: Math.round(rcTotal() * 100) / 100, n: B.rc.reduce((a, l) => a + l.q, 0), at: new Date().toISOString()}); try{ localStorage.setItem('fotitasTill', JSON.stringify(t)); }catch(_){} B.rc = []; rcSave(); rcUi(); msg('Kept in the till. New receipt ready.'); });
  on('btnRcTotal', 'click', () => { const t = rcTill(); if(!t.length){ msg('The till is empty.'); return; } const tot = t.reduce((a, r) => a + r.total, 0);
    send(receipt({title: 'TILL TOTAL', lines: t.map((r, i) => '#' + (i + 1) + ' ' + r.at.slice(5, 16).replace('T', ' ') + ' | ' + r.total.toFixed(2)).join('\n'), footer: t.length + ' RECEIPTS', barcode: false, date: true}), 'Till total ' + tot.toFixed(2)); });
  armed($('btnRcEmpty'), 'Empty?', () => { try{ localStorage.removeItem('fotitasTill'); }catch(_){} rcUi(); msg('Till emptied.'); });
  rcUi();
  /* 4 Time smear */
  on('btnSsGo', 'click', slitRun); on('ssMode', 'change', () => { if(SM.frames) smRender(); }); let smT = 0; on('ssSens', 'input', () => { if(SM.frames && $('ssMode').value === 'strobe'){ clearTimeout(smT); smT = setTimeout(smRender, 250); } });
  /* 7 Doodle on the stage */
  DP_TOOLS.forEach(([k, t]) => { const b = pillBtn(t); b.dataset.tool = k; b.classList.toggle('active', k === DP2.tool); b.addEventListener('click', () => { DP2.tool = k; document.querySelectorAll('#dpTools [data-tool]').forEach(x => x.classList.toggle('active', x.dataset.tool === k)); }); $('dpTools').appendChild(b); });
  on('dpSize', 'input', () => { $('dpSizeV').textContent = $('dpSize').value; }); on('dpSmooth', 'input', () => { $('dpSmoothV').textContent = $('dpSmooth').value; });
  on('dpGuide', 'change', () => { const ov = $('dpStage'), gr = $('dpGuide').value === 'grid'; if(ov) ov.classList.toggle('dp-grid', gr); $('dpGridRow').hidden = !gr; try{ dpSync(); }catch(_){} });
  on('dpUndo', 'click', () => { const ov = $('dpStage'); if(!ov || !DP2.undo.length) return; const x = ov.getContext('2d'); DP2.redo.push(x.getImageData(0, 0, ov.width, ov.height)); x.putImageData(DP2.undo.pop(), 0, 0); });
  on('dpRedo', 'click', () => { const ov = $('dpStage'); if(!ov || !DP2.redo.length) return; const x = ov.getContext('2d'); DP2.undo.push(x.getImageData(0, 0, ov.width, ov.height)); x.putImageData(DP2.redo.pop(), 0, 0); });
  on('dpClear', 'click', () => { const ov = $('dpStage'); if(!ov) return; const x = ov.getContext('2d'); DP2.undo.push(x.getImageData(0, 0, ov.width, ov.height)); x.clearRect(0, 0, ov.width, ov.height); });
  on('dpBlank', 'click', () => { const c = mk(384, +$('dpH').value), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); src = {el: c, w: c.width, h: c.height}; rot = 0; mirror = false; draw(); dpShow(true); });
  on('dpH', 'change', () => { const ov = $('dpStage'), H = +$('dpH').value, old = src && src.el; if(!old){ $('dpBlank').click(); return; }   /* V1.8.2: changing the page keeps the picture and the drawing */
    const layer = ov && !ov.hidden ? (() => { const l = mk(ov.width, ov.height); l.getContext('2d').drawImage(ov, 0, 0); return l; })() : null;
    const c = mk(384, H), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 384, H); const s0 = 384 / old.width, h0 = old.height * s0; x.drawImage(old, 0, 0, 384, h0);
    if(layer) x.drawImage(layer, 0, 0, 384, h0); src = {el: c, w: 384, h: H}; DP2.base = src; rot = 0; mirror = false; draw(); if(ov) ov.getContext('2d').clearRect(0, 0, ov.width, ov.height); setTimeout(() => { try{ dpSync(); }catch(_){} }, 60); });
  on('dpStab', 'input', () => { $('dpStabV').textContent = $('dpStab').value; });
  ['dpGs', 'dpGx', 'dpGy'].forEach(i => on(i, 'input', () => { $(i + 'V').textContent = $(i).value; try{ dpSync(); }catch(_){} }));
  on('dpSend', 'click', guard('Doodle', async () => { dpBake(); dpShow(true); }));
  /* 10 Sketch: live */
  const skApply = () => {
    if($('betaMod').value !== 'sketch') return;
    $('skThickV').textContent = $('skThick').value; $('skRV').textContent = ['', 'fine', 'medium', 'soft', 'coarse', 'very coarse'][+$('skR').value];
    if(!src){ msg('Load or take a photo first: the sketch then updates live.'); return; }
    betaFx = cv => sketch2(cv, {mode: $('skMode').value, r: +$('skR').value, gain: +$('skGain').value, thick: +$('skThick').value, shade: +$('skShade').value / 100, clean: +$('skClean').value}); betaFx.mod = 'sketch'; draw();
  };
  on('skMode', 'change', skApply); ['skThick', 'skR', 'skGain', 'skShade', 'skClean'].forEach(i => on(i, 'input', skApply)); skApplyRef = skApply;
  /* 11 Haiku: your own words, live */
  const hkRender = () => { if($('betaMod').value !== 'haiku') return; const h = {l: [$('hkL1').value, $('hkL2').value, $('hkL3').value], by: $('hkName').value, where: $('hkWhere').value};
    const p = $('hkPic').checked && src ? current(800) : null; send(haikuCard2(p, h, $('hkShape').value), 'Haiku', true); };
  const hkNew = () => { B.hk = haikuPick('any', B.hk); $('hkL1').value = B.hk.l[0] || ''; $('hkL2').value = B.hk.l[1] || ''; $('hkL3').value = B.hk.l[2] || ''; $('hkName').value = B.hk.by; hkRender(); };
  hkAuto = () => { if(!$('hkL1').value && !$('hkL2').value && !$('hkL3').value) hkNew(); else hkRender(); };
  on('btnHkNew', 'click', hkNew); on('hkShape', 'change', hkRender); on('hkFont', 'change', hkRender); on('hkPic', 'change', hkRender); let hkT = 0; ['hkL1', 'hkL2', 'hkL3', 'hkName', 'hkWhere'].forEach(i => on(i, 'input', () => { clearTimeout(hkT); hkT = setTimeout(hkRender, 200); }));
  /* Funny Mirror: live on the photo */
  /* Dec 9: the mirror is a colour pre-filter: the look (dithering) comes after it, live on the camera and on photos */
  let fmMode = 'bulge';
  const fmMake = () => { const f = cv => funnyMirror(cv, fmMode, +$('fmAmt').value, +$('fmPos').value); f.mod = 'mirror'; return f; };
  const fmApply = () => { if(window.fotQuiet && Date.now() < window.fotQuiet) return;   /* V1.8.4: Reset / start-up re-fire sliders: they must not switch the mirror on */
    const u = FM_USES[fmMode] || ''; $('fmSpinRow').hidden = !u.includes('s'); $('fmFadeRow').hidden = !u.includes('f'); $('fmLayersRow').hidden = !u.includes('r'); $('fmLineRow').hidden = !u.includes('l'); $('fmAmtRow').hidden = !u.includes('a'); $('fmPosRow').hidden = !u.includes('p'); $('fmXRow').hidden = !u.includes('x'); $('fmPosL').textContent = u.includes('x') ? 'Centre ↑ ↓' : 'Where (up ↔ down)'; FM_X = +$('fmX').value; $('fmXV').textContent = $('fmX').value; $('fmAmtV').textContent = $('fmAmt').value; $('fmPosV').textContent = $('fmPos').value;
    preFx = fmMake(); if(betaFx && betaFx.mod === 'sketch'){} 
    if(src && src.mod === 'mirror' && src.base) src = src.base;
    if(src) draw(); if(stream){ liveFxStart(); }
  };
  FM_MODES.forEach(([k, t]) => { const b = pillBtn(t); b.dataset.fm = k; b.classList.toggle('active', k === fmMode); b.addEventListener('click', () => { if(/^k\d/.test(k) && !/^k\d/.test(fmMode)){ $('fmPos').value = 50; $('fmX').value = 50; } fmMode = k; document.querySelectorAll('#fmModes [data-fm]').forEach(x => x.classList.toggle('active', x.dataset.fm === k)); fmApply(); }); $('fmModes').appendChild(b); });
  let fmT = 0; ['fmAmt', 'fmPos', 'fmX', 'fmZoom', 'fmSpin', 'fmFade', 'fmLayers', 'fmLine'].forEach(i => on(i, i === 'fmLine' ? 'change' : 'input', () => { $('fmZoomV').textContent = $('fmZoom').value + '%'; $('fmSpinV').textContent = $('fmSpin').value + '°'; $('fmFadeV').textContent = $('fmFade').value; $('fmLayersV').textContent = +$('fmLayers').value ? $('fmLayers').value : 'auto'; FM_X = +$('fmX').value; $('fmXV').textContent = $('fmX').value; $('fmAmtV').textContent = $('fmAmt').value; $('fmPosV').textContent = $('fmPos').value; clearTimeout(fmT); fmT = setTimeout(fmApply, 120); }));
  on('btnFmLive', 'click', () => { if(!preFx) fmApply(); if(!stream) $('btnLive').click(); else liveFxStart(); });
  document.querySelector('#tabMirrorCard > .tab-toggle').addEventListener('click', () => { if($('tabMirrorCard').classList.contains('open') && !preFx){ backToPhoto(); fmApply(); } });
  /* a new mod starts from the photo, not from the previous mod's result (receipt, sheet…) */
  const backToPhoto = () => { if(src && src.mod === 'beta' && B.photo){ src = {el: B.photo, w: B.photo.width, h: B.photo.height}; rot = 0; mirror = false; } };
  /* each former Beta Lab module is its own card: opening it selects it, closing it switches it off */
  document.querySelectorAll('.tab-card[data-bm]').forEach(card => {
    card.querySelector(':scope > .tab-toggle').addEventListener('click', () => {
      if(card.classList.contains('open')){ if(card.dataset.bm !== 'doodle') backToPhoto(); card.querySelector('.tab-body').prepend($('betaStrip')); $('betaMod').value = card.dataset.bm; showMod(); }
      /* Dec 9: closing keeps the mod ON (switch in its bubble) */
    });
  });
  $('betaMod').value = 'none';
  showMod();
}
try{ init(); log('Mods ready: Sticker Sheet, Receipts, Time Smear, Sketch, Haiku, Funny Mirror · beta: Doodle', 'ok'); }catch(e){ log('BETA lab failed to start: ' + (e && e.message || e), 'err'); }
window.__beta = {B, SM, smRender, stickerSheet, stickerSheet2, receipt, photoStrip, smear, smStrobe, smTrails, smFinish, smLong, smSlices, smRadial, collage, asciiArt, sketch, sketch2, haikuPick, haikuCard, haikuCard2, HK50, funnyMirror, gridSheet, current, send, rcAddLine, rcTotal, dpShow, dpBake};


