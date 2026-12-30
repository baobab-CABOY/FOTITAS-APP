'use strict';
/* WIDE LABELS (owner, 2026-12-30): labels wider than 48 mm on printers with a wide head (md.wideLabels, src/printers/tspl.js), for example 100 × 150 on a Beeprt BY-480BT.
   The app works on a 384-dot picture. So on screen such a label is a small copy with the same shape (100 × 150 → 48 × 72); for the printer the same layout is made again at the real size,
   from the photo where that is possible. Every other printer and every label up to 48 mm: nothing changes. Plain script, loaded after src/app/tune.js. */
{
  const made = new WeakMap(), md = () => modelOf($('printerModel').value) || {}, head = () => Math.floor((md().w || 384) / 8) * 8;
  const wide = () => labelOn() && !!md().wideLabels && labelLock.wMm * 8 > 384;
  window.wideLabelHead = () => wide() ? head() : 384;
  const lf = labelFit;
  const atHead = fn => { const lock = labelLock; try{ window.__labelCap = head(); labelLock = {...lock, wMm: Math.min(lock.wMm, head() / 8)}; return fn(); } finally { window.__labelCap = 0; labelLock = lock; } };
  labelFit = function(o, nat){
    if(!wide() || !o || o.color || o.labelFit || window.__labelCap) return lf.apply(this, arguments);
    if(window.__lpTest){ const t = atHead(() => lf(o, false)), small = {mono: new Uint8Array(384 * 8), w: 384, h: 8, labelFit: true}; made.set(small.mono, {ready: {mono: t.mono, w: t.w, h: t.h}}); return small; }   /* the alignment test is drawn at the real size */
    const lock = labelLock, NX = $('labelNudgeX'), NY = $('labelNudgeY'), keep = [LBL.bleed, LBL.rad, LBL.spine, NX.value, NY.value], K = 48 / Math.min(lock.wMm, head() / 8); let r;
    try{ labelLock = {...lock, wMm: 48, hMm: lock.hMm * K}; window.__labelScale = K; LBL.bleed = (+LBL.bleed || 0) * K; LBL.rad = (+LBL.rad || 0) * K; LBL.spine = (+LBL.spine || 0) * K; NX.value = +NX.value * K; NY.value = +NY.value * K; r = lf.apply(this, arguments); }
    finally { labelLock = lock; window.__labelScale = 0; [LBL.bleed, LBL.rad, LBL.spine, NX.value, NY.value] = keep; }
    if(r && r.labelFit) made.set(r.mono, {o, nat}); return r;
  };
  /* the same label for the printer: {mono, w, h}, or null when this picture was not made here */
  window.wideLabel = mono => {
    const g = made.get(mono); if(!g || !wide()) return null;
    if(g.ready) return g.ready;
    const lock = labelLock, r = atHead(() => labelFit(g.o, g.nat && !!last && last.mono === mono));   /* from the photo only while this print is the one on screen: a Zine page or an older picture is made from its own dots */
    if(!r || !r.labelFit) return null;
    log('Label at full width: ' + Math.round(Math.min(lock.wMm * 8, head())) + ' dots' + (r.native ? ', drawn again from the photo' : ''), 'ok'); return {mono: r.mono, w: r.w, h: r.h};
  };
}
