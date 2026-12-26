/* ===================== V1.9.0 E · LIVE, STICKER, PIXEL ART, SHORT STORY, FRAME ===================== */
/* LIVE: while the camera is on, LIVE is also the shutter (📸); a small ■ stops the camera. What you see is what you get:
   the photo is the whole camera picture, and the live filter uses the same look extras as the photo. */
{ const live = $('btnLive'); const stopB = document.createElement('button'); stopB.type = 'button'; stopB.id = 'btnLiveStop'; stopB.className = 'pill live-stop'; stopB.textContent = '■'; stopB.title = T('Stop the camera'); stopB.hidden = true; live.after(stopB);
  stopB.addEventListener('click', () => { try{ stopCam(); }catch(_){} });
  live.addEventListener('click', e => { if(!(stream && !slitActive) || capOpenSafe() || (window.VID && VID.on) || (typeof PX !== 'undefined' && PX.live)) return; e.preventDefault(); e.stopImmediatePropagation(); shot(); }, true);
  function capOpenSafe(){ try{ return !$('boothPanel').hidden || !$('scanPanel').hidden; }catch(_){ return false; } }
  setInterval(() => { const on = !!stream && !slitActive && !$('btnShot').hidden && !capOpenSafe(); live.classList.toggle('as-shot', on); stopB.hidden = !on; }, 300); }
/* photo = the whole camera picture; the live view shows all of it too (#vid: contain) */
{ const _l = lumToMono; lumToMono = function(lum, w, h, yOff){ if(!(stream && !vidWrap.hidden)) return _l.apply(this, arguments);
    const br = +$('br').value * 2.55, ct = +$('ct').value * 2.55, gm = +$('gm').value, cf = (259 * (ct + 255)) / (255 * (259 - ct)), g = new Float32Array(w * h);
    for(let i = 0; i < g.length; i++){ let v = cf * (lum[i] + br - 128) + 128; v = v < 0 ? 0 : v > 255 ? 255 : v; g[i] = 255 * Math.pow(v / 255, 1 / gm); }
    try{ lookExtras(g, w, h); }catch(_){} { const lk = lighterNow(); if(lk > 0){ const e = 1 / (1 + 1.6 * lk); for(let i = 0; i < g.length; i++) g[i] = 255 * Math.pow(Math.max(0, Math.min(255, g[i])) / 255, e); } }
    const m = ditherGrayToMono(g, w, h, $('mode').value, +$('th').value, +$('sf').value, yOff || 0, 1); if($('invert').checked) for(let i = 0; i < m.length; i++) m[i] ^= 1; return m; }; }

