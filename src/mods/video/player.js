/* ---- video: smaller player, Share + Camera roll buttons, fresh start closes it, videos have their own Roll tag ---- */
{ const _pe = vidPlayerEl; vidPlayerEl = function(){ const fresh = !$('vidPlayer'); const p = _pe.apply(this, arguments);
    if(fresh){ const sh = p.querySelector('[data-v="share"]'); if(sh){ sh.textContent = '↗ ' + T('Share'); const cr = document.createElement('button'); cr.type = 'button'; cr.className = 'pill'; cr.dataset.v = 'roll'; cr.textContent = '📷 ' + T('Camera roll'); sh.after(cr);
        cr.addEventListener('click', async () => { const o = VID.cur; if(!o) return; const f = new File([o.blob], o.file, {type: o.type || o.blob.type});
          try{ if(navigator.canShare && navigator.canShare({files: [f]})){ toast('Choose “Save Video” to put it in your camera roll.'); await navigator.share({files: [f]}); return; } }catch(err){ if(err && err.name === 'AbortError') return; }
          const l = document.createElement('a'); l.href = URL.createObjectURL(o.blob); l.download = o.file; document.body.appendChild(l); l.click(); l.remove(); toast('Saved to your downloads.'); }); } }
    return p; };
  const _ar = appReset; appReset = function(){ try{ vidClose(); if(VID.on) vidMode(false); }catch(_){} return _ar.apply(this, arguments); };
  const _rt = rollAutoTags; rollAutoTags = function(it){ if(it && it.video) return ['videos']; return _rt.apply(this, arguments); }; }

