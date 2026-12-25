'use strict';
/* THE STACK: TRANSFORM mods on top of each other, in the order they were switched on (owner, 2026-12-25). The first works on the photo, the second on the result of the first, and so on. Frame is always last: it goes around everything.
     photo (or the picture of a MAKE mod) → 1 → 2 → 3 → crop, turn → look → frame
   Each mod keeps its own code, settings and paint. A mod asks STK.input('id') for the picture to work on (null = nothing before it: take the photo as always).
   When a mod in the middle changes, the ones after it are made again. OFF takes one out; the others stay. The number is on the ON button of the tile.
   run(el) below = "make this mod's picture from el, with its settings now". A new transform mod needs one line in RUN and one in KEY. */
const STK = {list: [], base: null, first: null, own: new WeakSet(), mute: false, frame: null};
{ const KEY = s => !s || !s.mod ? null : /^umod:/.test(s.mod) ? 'diy' : s.mod === 'beta' ? (s.bm === 'doodle' ? 'doodle' : null) : {collage: 'decoupage', pixel: 'pixel', maskfawn: 'mask', mirror: 'mirror'}[s.mod] || null;
  const MODKEY = {decoupage: 'collage', pixel: 'pixel', mask: 'maskfawn', mirror: 'mirror', doodle: 'beta', sketch: 'sketched'}, at = id => STK.list.map(s => s.id).lastIndexOf(id), L = () => STK.list[STK.list.length - 1];
  const grab = () => ({currentZoom, cropCx, cropCy, canvasW, canvasH, rot, mirror, sidewaysBanner}), give = f => { if(f) ({currentZoom, cropCx, cropCy, canvasW, canvasH, rot, mirror, sidewaysBanner} = f); };
  /* let a mod run its own code without touching the stage; what it would have shown comes back */
  const quietly = fn => { const s = src, l = lastSrcRef, f = grab(), g = stream; STK.mute = true; try{ fn(); return src && src !== s ? src.el : null; } finally { STK.mute = false; src = s; lastSrcRef = l; give(f); void g; } };
  const bake = (el, o) => hdRecipe(sketch2(modPicture(el, 1600), o), side => sketch2(modPicture(el, side), {...o, big: Math.min(side, 1600)}), el);
  const RUN = {
    mirror: (el, s) => s.fx(fitCanvas(el, 4096)),
    sketch: el => bake(el, skOptions()),
    decoupage: el => quietly(() => { const ai = cutAI && cutOriginal && cutAI.el === cutOriginal.el && cutAI.mask; cutOriginal = {el: fitCanvas(el, 1600)}; if(ai) cutAI = {el: cutOriginal.el, mask: ai}; cutRun(); }),
    diy: el => quietly(() => umRun(true, el)),
    mask: el => { mfRebase(el); return MF.lastOut = hdDraw(() => mfCompose(true)); },
    pixel: el => PX.undo.length > 1 ? pxCanvasOut() : quietly(() => { PX.base = fitCanvas(el, 900); const on = PX.on; PX.on = true; try{ pxFromPhoto(true); } finally { PX.on = on; } }),
    doodle: (el, s) => s.layer ? hdDraw(() => { const c = document.createElement('canvas'), k = fitCanvas(el, 1600); c.width = k.width; c.height = k.height; const x = c.getContext('2d'); x.drawImage(k, 0, 0); x.drawImage(s.layer, 0, 0, c.width, c.height); return c; }) : el
  };
  const outOf = i => { const s = STK.list[i]; return s.out || (s.out = RUN[s.id](inOf(i), s) || inOf(i)); };
  const inOf = i => i > 0 ? outOf(i - 1) : STK.first || STK.base.el;
  const asSrc = (el, id) => { const s = {el, w: el.naturalWidth || el.width, h: el.naturalHeight || el.height, mod: id === 'diy' ? 'umod:' + (UM.cur ? UM.cur.id : 'x') : MODKEY[id], keepView: true, stacked: true}; if(id === 'doodle') s.bm = 'doodle'; STK.own.add(s); return s; };
  /* make everything from step i on again and show the end */
  function again(i){ for(let k = i; k < STK.list.length; k++) if(!(k === i && STK.list[k].ready)) STK.list[k].out = null; else delete STK.list[k].ready;
    const n = STK.list.length, e = L(); if(!n) return;
    if(e.id === 'sketch'){ betaFx = e.fx; src = n > 1 ? asSrc(outOf(n - 2), STK.list[n - 2].id) : STK.base; }
    else { if(betaFx && betaFx.mod === 'sketch') betaFx = null; src = asSrc(outOf(n - 1), e.id); }
    lastSrcRef = src; }
  /* Pixel Art shows its own drawing board on the stage. When another mod goes on top, the board closes and the drawing stays as a step. */
  function boardAway(){ if(!PX.on) return; PX.on = false; $('pxOn').checked = false; document.body.classList.remove('px-on'); pxHome.parentNode.insertBefore($('pxWrap'), pxHome); if(PX.prevLook) applyLook(PX.prevLook); PX.prevSrc = null; try{ pxView(); }catch(_){} }
  /* TESTS AND THERMOCOLOR take the whole stage: what was on (photo, stack, mirror, sketch, zoom) waits, and comes back exactly on OFF */
  let waiting = null; const OWNERS = new Set();
  Object.assign(STK, {
    owner: id => OWNERS.add(id),
    /* the picture with everything that is on, cropped and turned, max w wide; null = none */
    result(w){ if(stream || !src || src.bypass || (src.mod && OWNERS.has(src.mod))) return null; const s = src; try{ const n = STK.list.length, el = n ? outOf(n - 1) : s.el; if(n) src = {el, w: el.naturalWidth || el.width, h: el.naturalHeight || el.height}; const R = cropRect(), W = Math.max(8, Math.min(w, Math.round(R.w))); return drawRegionColor(W, Math.max(8, Math.round(W * R.h / R.w)), R); } finally { src = s; } },
    takeStage(id){ if(src && OWNERS.has(src.mod)){ return; } if(PX.on) boardAway(); waiting = {src, stk: STK.snap(() => 0), preFx, betaFx, f: grab()}; preFx = betaFx = null; STK.clear(); void id; },
    giveStage(card){ const q = waiting; waiting = null; if(!q) return undefined; preFx = q.preFx; betaFx = q.betaFx; src = q.src; STK.put(q.stk); if(src){ src.keepView = true; STK.own.add(src); lastSrcRef = src; } give(q.f); if(src) draw(); else { last = null; schedule(); }
      const c = $(card); if(c.classList.contains('open')) c.querySelector(':scope > .tab-toggle').click(); modSwSync(); return 'done'; },
    has: id => at(id) >= 0,
    /* the picture mod `id` must work on; null = start from the photo, as always */
    input(id){ const i = at(id); if(id !== 'doodle' && i > 0) return outOf(i - 1); if(id !== 'doodle' && i === 0) return STK.list.length > 1 ? inOf(0) : null; if(STK.list.length) return outOf(STK.list.length - 1); return src && src.mod && src === STK.base && src.el && !STK.own.has(src) && !src.pano ? src.el : null; },
    clear(){ STK.list = []; STK.first = null; STK.mixed = false; },   /* mixed: there has been more than one, so OFF goes back to the photo itself */
    order: () => STK.list.map(s => s.id),
    snap: id => ({k: STK.list.map(s => s.id + id(s.out)).join() + '|' + id(STK.base) + id(STK.first), x: STK.mixed, l: STK.list.map(s => ({...s})), b: STK.base, f: STK.first}),
    put(m){ STK.list = m ? m.l.map(s => ({...s})) : []; STK.base = m ? m.b : null; STK.first = m ? m.f : null; STK.mixed = !!(m && m.x); },
    /* take one out. false = the normal OFF does it (it is alone on a photo) */
    off(id){ const i = at(id), n = STK.list.length; if(i < 0 || (n === 1 && !STK.mixed && !(STK.base && STK.base.mod))) { if(n === 1) STK.clear(); return false; }
      const m = MODHOST.all.find(q => q.id === id), s = src, f = grab(), l = lastSrcRef; if(id === 'pixel') boardAway(); else if(m.off){ STK.mute = true; try{ m.off(); } finally { STK.mute = false; src = s; lastSrcRef = l; give(f); } }
      STK.list = STK.list.filter((q, k) => q.id !== id || (id !== 'doodle' && k !== i)); if(STK.list.length) again(Math.min(i, STK.list.length - 1)); else { lastSrcRef = src; src = STK.base; STK.clear(); if(src.mod){ src.keepView = true; lastSrcRef = src; } }
      draw(); return true; }
  });
  { const d0 = draw; draw = function(){
      if(STK.mute) return; if(!src || stream || UNDO.busy){ if(src) STK.own.add(src); return d0.apply(this, arguments); }
      let k = STK.own.has(src) ? null : KEY(src), n = STK.list.length; const f = STK.frame;
      if(!STK.own.has(src) && !k && src !== STK.base){   /* another photo, or a MAKE mod drew its picture (again) */
        const same = n && STK.base && src.mod && src.mod === STK.base.mod; STK.base = src; if(same){ STK.first = null; again(0); } else STK.clear(); }
      else if(k){ const i = at(k), el = src.el;
        if(!n){ STK.first = k === 'mirror' && src.base ? src.base.el : STK.took && STK.took.id === k ? STK.took.el : null; if(!STK.first && STK.base) STK.first = STK.base.el; }
        if(i < 0 || k === 'doodle'){ if(n){ if(PX.on && k !== 'pixel') boardAway(); if(f && k !== 'doodle') give(f); src.keepView = true; if(betaFx && betaFx.mod === 'sketch') betaFx = null; } STK.list.push({id: k, out: el, fx: k === 'mirror' ? preFx : null, layer: null}); if(n) STK.mixed = true; }
        else { STK.list[i].out = el; if(k === 'mirror') STK.list[i].fx = preFx; if(i < n - 1){ STK.list[i].ready = true; again(i); if(f) give(f); } }
        STK.own.add(src); STK.took = null; }
      /* the two mods that change the picture while it is drawn: they join when there is already something under them */
      if(preFx && preFx.mod === 'mirror' && (src.mod ? STK.list.length || src === STK.base : STK.mixed || STK.has('sketch'))){ const i = at('mirror'); if(i < 0){ boardAway(); STK.mixed = STK.list.length > 0; STK.list.push({id: 'mirror', out: null, fx: preFx}); again(STK.list.length - 1); } else if(STK.list[i].fx !== preFx){ STK.list[i].fx = preFx; again(i); } }
      if(betaFx && betaFx.mod === 'sketch'){ const i = at('sketch'); if(i < 0){ boardAway(); if(STK.list.length) STK.mixed = true; STK.list.push({id: 'sketch', out: null, fx: betaFx}); } else if(i < STK.list.length - 1) again(i); else { STK.list[i].fx = betaFx; STK.list[i].out = null; } }
      const r = d0.apply(this, arguments);
      if(src && src.mod === 'mirror' && !STK.own.has(src)){ const i = at('mirror'); if(i < 0){ if(!STK.list.length) STK.first = src.base ? src.base.el : null; STK.list.unshift({id: 'mirror', out: src.el, fx: preFx}); } else Object.assign(STK.list[i], {out: src.el, fx: preFx}); STK.own.add(src); }   /* alone on a photo: made inside draw */
      if(src && src.doodled && L() && L().id === 'doodle' && !L().layer) L().layer = src.dpLayer;
      STK.frame = grab(); return r; }; }
  /* OFF, ON and the number */
  MODHOST.all.forEach(m => { if(!(m.id in RUN)) return; const on = m.on; m.on = () => STK.has(m.id) || on(); MOD_ON[m.card] = m.on; });
  { const o0 = modOff; modOff = function(card){ const m = MODHOST.card[card]; if(!m || !(m.id in RUN) || !STK.off(m.id)) return o0.apply(this, arguments); const c = $(card); if(c.classList.contains('open')) c.querySelector(':scope > .tab-toggle').click(); modSwSync(); log(m.name + ' off', 'ok'); }; }
  { const l0 = loadRollItem; loadRollItem = async function(){ STK.clear(); STK.base = null; const r = await l0.apply(this, arguments); STK.clear(); STK.base = src; if(src) STK.own.delete(src); return r; }; }
  { const r0 = modResetAll; modResetAll = function(){ STK.clear(); STK.base = null; return r0.apply(this, arguments); }; }
  { const s0 = modSwSync; modSwSync = function(){ const r = s0.apply(this, arguments), ids = STK.order(); if(MODHOST.card.tabFrameCard.on()) ids.push('frame');
      MODHOST.all.forEach(m => { if(!(m.id in RUN) && m.id !== 'frame') return; const c = $(m.card), b = c && c.querySelector('.mod-sw b'); if(!b) return; const i = ids.lastIndexOf(m.id), t = i < 0 ? '' : String(i + 1); if((b.dataset.n || '') !== t){ if(t) b.dataset.n = t; else delete b.dataset.n; } }); return r; }; }
  $('tabPixelCard').querySelector(':scope > .tab-toggle').addEventListener('click', () => setTimeout(() => { if(!$('tabPixelCard').classList.contains('open') && at('pixel') >= 0 && at('pixel') < STK.list.length - 1) boardAway(); }, 60));
}
