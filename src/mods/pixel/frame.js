/* PIXEL ART: the photo's crop is kept (colour / B&W no longer re-crop it), reopening uses your new crop, Undo / Redo / Crop stay on the stage */
{ const snap = () => ({z: currentZoom, x: cropCx, y: cropCy, w: canvasW, h: canvasH, r: rot, m: mirror});
  const put = c => { currentZoom = c.z; cropCx = c.x; cropCy = c.y; canvasW = c.w; canvasH = c.h; rot = c.r; mirror = c.m; };
  const same = (a, b) => a && b && ['z', 'x', 'y', 'w', 'h', 'r', 'm'].every(k => Math.abs((+a[k] || 0) - (+b[k] || 0)) < 1e-6);
  const _gp = pxGrabPhoto; pxGrabPhoto = function(){ if(PX.live || !PX.crop || STK.mute) return _gp.apply(this, arguments); const now = snap(); put(PX.crop); PX.base = null; try{ return _gp.apply(this, arguments); } finally { put(now); } };
  const _pp = pxPower; pxPower = function(on){ if(on === PX.on) return _pp.apply(this, arguments);
    if(on){ const c = snap(); if(!same(c, PX.crop) || (PX.prevSrcRef && PX.prevSrcRef !== src)){ PX.crop = c; PX.base = null; if(PX.d) PX.d.fill(0); } PX.prevSrcRef = src; put({z: 100, x: .5, y: .5, w: 1, h: 1, r: 0, m: false}); return _pp.apply(this, arguments); }
    const r = _pp.apply(this, arguments); if(PX.crop){ put(PX.crop); try{ applyZoom(); if(src) draw(); }catch(_){} } return r; };
 }

