function boothCompose(){
  const f = BOOTH9.frames; if(!f || !f.length) return;
  const grid = BOOTH9.mode === '4' || BOOTH9.mode === 'crazy';
  const c = photoStrip9(f, $('stTheme').value, $('stRatio').value, grid);
  sidewaysBanner = false; rot = 0; src = {el: c, w: c.width, h: c.height, mod: 'booth'}; draw();
}
/* live colour filter (Funny Mirror…) goes into the shot */
function grabFx(){ const c = grabFrameCanvas(false); if(!c) return c; try{ if(preFx){ const m = preFx(c); if(m) return m; } }catch(_){} return c; }
['stTheme', 'stRatio'].forEach(id => $(id).addEventListener('change', () => { if(BOOTH9.frames && src && src.mod === 'booth') boothCompose(); }));

/* Live = Start while the Photobooth or Scanline options are open (no separate Start button) */
function capOpen(){ return !$('boothPanel').hidden ? 'booth' : !$('scanPanel').hidden ? 'scan' : ''; }
function capLiveLabel(){ const k = capOpen(), b = $('btnLive'); b.classList.toggle('as-start', !!k); b.dataset.start = k === 'booth' ? '▶ START' : k === 'scan' ? (slitActive ? '■ STOP' : '▶ SCAN') : ''; }
$('btnLive').addEventListener('click', e => {
  const k = capOpen(); if(!k) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if(k === 'booth') runPhotoBooth(); else startScanOnce();
  setTimeout(capLiveLabel, 50);
}, true);
['btnBoothMenu', 'btnScanMenu'].forEach(id => $(id).addEventListener('click', () => setTimeout(capLiveLabel, 0)));
setInterval(capLiveLabel, 700);
/* opening a mod closes the Photobooth / Scanline options */
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('#tabGrid .tab-toggle, #lfGrid .tab-toggle'); if(!t) return; if(capOpen() && !slitActive){ ['scan', 'booth'].forEach(k => { $(k + 'Panel').hidden = true; }); $('btnBoothMenu').classList.remove('active'); $('btnScanMenu').classList.remove('active'); capLiveLabel(); } }, true);

/* Decoupage: opening it cuts the photo out (so it is ON, with its switch, like the other mods) */
document.querySelector('#tabCollageCard > .tab-toggle').addEventListener('click', () => setTimeout(() => { if($('tabCollageCard').classList.contains('open') && src && !src.mod && !src.pano){ try{ cutOriginal = null; cutEdits = null; cutRun(); }catch(_){} } }, 60));
/* General: live view size, filter + crop button colours */
setInterval(() => {
  $('btnLiveFx').classList.toggle('fx-on', !!liveFx && !viewRaw); $('btnLiveFx').classList.toggle('fx-off', !liveFx || !!viewRaw);
  $('btnCanvas').classList.toggle('crop-on', !!canvasMode);
}, 400);

