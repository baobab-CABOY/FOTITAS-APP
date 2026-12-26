'use strict';
/* HD (docs/ROADMAP.md §4): the same mod, the same settings, made again from the whole photo. SD stays exactly today's picture. Three ways for a mod:
     hdDraw(() => …) around its drawing   for a mod that draws (src/core/hd-canvas.js): nothing else to do
     hdRecipe(canvas, side => canvas)   for a mod that makes its picture in its own way (src/core/shared.js): the recipe belongs to THAT picture, never to "the mod that is on"
     hdLive(photo, side) in mod.js      for an effect that redraws all the time (Sketch: betaFx)
   Crop, turn, look, frame and paper are added after, by the picture engine, as for SD. A picture without a recipe is exported as it is, and the app says so. */
const HD_SIDE = 3200;
/* a photo as a canvas, at most `side` long. Never made bigger than it is. */
const modPicture = (el, side) => { const r = hdOf(el), b = r && r.make(side); return b ? fitCanvas(b, Math.min(side, 4096)) : fitCanvas(el, Math.min(side, 4096)); };
const hdLiveMod = () => betaFx ? MODHOST.all.find(m => m.hdLive && m.id === betaFx.mod) : null;
/* mods whose picture is already the full photo or the camera's full size: nothing to make bigger */
const HD_NATIVE = ['fresco', 'selfomaton', 'booth', 'cloud', 'community', 'demo'];
const modHasHD = () => betaFx ? !!hdLiveMod() : !(src && src.mod) || HD_NATIVE.includes(src.mod) || !!hdOf(src.el);
{ const d0 = draw; draw = function(){ hdKeep(src && src.el); return d0.apply(this, arguments); }; }
/* run fn while the stage holds the HD version of its picture (same crop, turn, look) */
function hdWith(side, fn){ const r = src && src.el && hdOf(src.el), keep = src, ref = lastSrcRef;
  try{ if(r){ const el = r.make(side); if(el && hdSize(el)[0] > keep.w){ const [w, h] = hdSize(el); src = {...keep, el, w, h, mips: null, keepView: true}; lastSrcRef = src; } } return fn(); } finally { src = keep; lastSrcRef = ref; } }
{ const plain = renderHD; renderHD = function(maxW){ const side = Math.min(HD_SIDE, maxW || HD_SIDE), live = hdLiveMod(), args = arguments;
    return hdWith(side, () => { if(!live) return plain.apply(this, args);
      const R = cropRect(), w = Math.max(W, Math.min(side, Math.round(R.w))), h = Math.max(8, Math.round(w * R.h / R.w)), c = live.hdLive(drawRegionColor(w, h, R), w), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, mono = new Uint8Array(c.width * c.height);
      for(let i = 0; i < mono.length; i++) mono[i] = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114 < 128 ? 1 : 0; return {mono, w: c.width, h: c.height}; }); }; }
