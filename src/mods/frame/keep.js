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

