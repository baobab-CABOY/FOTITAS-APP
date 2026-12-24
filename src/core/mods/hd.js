'use strict';
/* HD (docs/ROADMAP.md §4): the same mod, the same settings, made again from the whole photo. SD stays exactly today's picture.
   A mod that can says sizes: ['sd','hd'] and gives one of these in mod.js:
     hd(side)            → its picture as a canvas, about `side` pixels on the long side (mods that make a picture: src.mod)
     hdLive(photo, side) → the same for an effect that redraws all the time (Sketch: betaFx)
   Crop, turn, look, frame and paper are added after, by the picture engine, as for SD. A mod without HD exports what it has, and the app says so. */
const HD_SIDE = 3200;
/* a photo as a canvas, at most `side` long. Never made bigger than it is. */
const modPicture = (el, side) => fitCanvas(el, Math.min(side, 4096));
const modNow = () => MODHOST.all.find(m => { try{ return m.on && m.on() && m.ownPicture !== undefined && (m.hd || m.hdLive); }catch(_){ return false; } });
const modHasHD = () => { const made = src && src.mod; if(!made && !betaFx) return true; const m = modNow(); return !!m && (betaFx ? !!m.hdLive : !!m.hd); };
{ const plain = renderHD; renderHD = function(maxW){ const m = modNow(), side = Math.min(HD_SIDE, maxW || HD_SIDE);
    if(betaFx && m && m.hdLive){ const R = cropRect(), w = Math.max(W, Math.min(side, Math.round(R.w))), h = Math.max(8, Math.round(w * R.h / R.w)), c = m.hdLive(drawRegionColor(w, h, R), w), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, mono = new Uint8Array(c.width * c.height);
      for(let i = 0; i < mono.length; i++) mono[i] = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114 < 128 ? 1 : 0; return {mono, w: c.width, h: c.height}; }
    if(!src || !src.mod || !m || !m.hd) return plain.apply(this, arguments);
    const el = m.hd(side), keep = src, ref = lastSrcRef; if(!el || el.width <= (keep.w || 0)) return plain.apply(this, arguments);
    try{ src = {...keep, el, w: el.width, h: el.height, mips: null, keepView: true}; lastSrcRef = src; return plain.apply(this, arguments); } finally { src = keep; lastSrcRef = ref; } }; }
$('btnExportHD').addEventListener('click', () => { if(!modHasHD()) toast((window.__i18n ? window.__i18n.tr('This mod has no HD version yet: saved at the size it makes.') : 'This mod has no HD version yet: saved at the size it makes.')); }, true);
