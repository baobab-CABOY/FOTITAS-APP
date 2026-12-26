/* V1.8.2 3D: fine-tune sliders; "View for glasses" shows the card horizontal (the print stays as it is); full screen */
['stAdjY', 'stAdjR', 'stAdjX'].forEach(id => $(id).addEventListener('input', () => { if(stereoL && stereoR) autoAlignAndComposeStereo(false); }));
$('btnStAdj0').addEventListener('click', () => { ['stAdjY', 'stAdjR', 'stAdjX'].forEach(id => $(id).value = 0); if(stereoL && stereoR) autoAlignAndComposeStereo(false); });
function stCardCanvas(){
  /* the card as you look at it: the printed (sideways) card turned back to horizontal, dithered like the print */
  if(!(src && src.stereoCard)) return null;
  const b = (typeof lastArgs !== 'undefined' && lastArgs && lastArgs[0]) ? lastArgs[0] : null, c = document.createElement('canvas');
  if(b && b.mono && b.w && b.h){ const t = document.createElement('canvas'); t.width = b.w; t.height = b.h; const id = t.getContext('2d').createImageData(b.w, b.h);
    for(let i = 0; i < b.w * b.h; i++){ const v = b.mono[i] ? 0 : 255; id.data[i*4] = id.data[i*4+1] = id.data[i*4+2] = v; id.data[i*4+3] = 255; } t.getContext('2d').putImageData(id, 0, 0);
    c.width = b.h; c.height = b.w; const x = c.getContext('2d'); x.translate(0, c.height); x.rotate(-Math.PI / 2); x.drawImage(t, 0, 0); return c; }
  c.width = src.h; c.height = src.w; const x = c.getContext('2d'); x.translate(0, c.height); x.rotate(-Math.PI / 2); x.drawImage(src.el, 0, 0); return c;
}
function stShow(full){
  const c = stCardCanvas(); if(!c){ log('Build a 3D card first (🎯 Auto-Align & Build, Sideways card).', 'err'); return; }
  let ov = $('stViewOv'); if(!ov){ ov = document.createElement('div'); ov.id = 'stViewOv'; ov.className = 'st-view-ov';
    ov.innerHTML = '<button type="button" class="help-x" aria-label="Close">✕</button><div class="st-view-in"></div><p class="bhint st-view-tip"></p>';
    document.body.appendChild(ov); ov.addEventListener('click', e => { if(e.target === ov || e.target.closest('.help-x')){ ov.hidden = true; if(document.fullscreenElement) document.exitFullscreen().catch(() => {}); } }); }
  const box = ov.querySelector('.st-view-in'); box.innerHTML = ''; c.className = 'st-view-cv'; box.appendChild(c);
  ov.querySelector('.st-view-tip').textContent = (window.__i18n ? window.__i18n.tr('Left eye on the left. Hold the phone at arm’s length, or use a stereo viewer.') : 'Left eye on the left. Hold the phone at arm’s length, or use a stereo viewer.');
  ov.classList.toggle('full', !!full); ov.hidden = false;
  if(full && ov.requestFullscreen) ov.requestFullscreen().catch(() => {});
}
$('btnStView').addEventListener('click', () => stShow(false));
$('btnStFull').addEventListener('click', () => stShow(true));

