'use strict';
/* HD (docs/ROADMAP.md §4): the same mod, the same settings, made again from the whole photo. SD stays exactly today's picture. Two ways for a mod:
     hdRecipe(canvas, side => canvas)   for a mod that makes a picture (src/core/shared.js): the recipe belongs to THAT picture, never to "the mod that is on"
     hdLive(photo, side) in mod.js      for an effect that redraws all the time (Sketch: betaFx)
   Crop, turn, look, frame and paper are added after, by the picture engine, as for SD. A picture without a recipe is exported as it is, and the app says so. */
const HD_SIDE = 3200;
/* a photo as a canvas, at most `side` long. Never made bigger than it is. */
const modPicture = (el, side) => fitCanvas(el, Math.min(side, 4096));
const hdLiveMod = () => betaFx ? MODHOST.all.find(m => m.hdLive && m.id === betaFx.mod) : null;
const modHasHD = () => betaFx ? !!hdLiveMod() : !(src && src.mod) || HD_RECIPES.has(src.el);
{ const plain = renderHD; renderHD = function(maxW){ const side = Math.min(HD_SIDE, maxW || HD_SIDE), live = hdLiveMod(), r = src && src.mod && HD_RECIPES.get(src.el), keep = src, ref = lastSrcRef;
    try{
      if(r){ const el = r.make(side); if(el && el.width > keep.w){ src = {...keep, el, w: el.width, h: el.height, mips: null, keepView: true}; lastSrcRef = src; } }
      if(!live) return plain.apply(this, arguments);
      const R = cropRect(), w = Math.max(W, Math.min(side, Math.round(R.w))), h = Math.max(8, Math.round(w * R.h / R.w)), c = live.hdLive(drawRegionColor(w, h, R), w), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, mono = new Uint8Array(c.width * c.height);
      for(let i = 0; i < mono.length; i++) mono[i] = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114 < 128 ? 1 : 0; return {mono, w: c.width, h: c.height};
    } finally { src = keep; lastSrcRef = ref; } }; }
$('btnExportHD').addEventListener('click', () => { if(!modHasHD()) toast(T_('This mod has no HD version yet: saved at the size it makes.')); }, true);
