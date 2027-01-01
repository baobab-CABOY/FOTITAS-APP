'use strict';
/* THE STACK: TRANSFORM mods on top of each other, in the order they were switched on (owner, 2026-12-25). The first works on the photo, the second on the result of the first, and so on. Frame and Strip (SHAPE) come after everything.
     photo (or the picture of a MAKE mod) → 1 → 2 → 3 → crop, turn → look → shape
   Each mod keeps its own code, settings and paint. A mod asks STK.input('id') for the picture to work on (null = nothing before it: take the photo as always).
   When a mod in the middle changes, the ones after it are made again. OFF pauses one: it keeps its place, settings and paint, and ON brings it back (owner, 2026-12-25). The number is on the ON button of the tile.
   THE CHAIN (V2.0 screens, owner 2027-01-01: "think of them as chains"): STK.free = true. Every time you add a mod it is its own link, also the same mod twice, with its own settings (s.set: what its panel said).
   The panel on the page can only show one link of a mod: STK.cur[id] says which. Another link is made with its own settings put on the page for a moment (asIf). Nothing takes the stage over, and the Look always comes last.
   run(el) below = "make this mod's picture from el, with its settings now". A new transform mod needs one line in RUN and one in KEY. */
const STK = {list: [], base: null, first: null, own: new WeakSet(), mute: false, frame: null, onFrame: null, cur: {}, free: !!(window.RV && RV.on)};
{ const KEY = s => !s || !s.mod ? null : /^umod:/.test(s.mod) ? 'diy' : s.mod === 'beta' ? (s.bm === 'doodle' ? 'doodle' : null) : {collage: 'decoupage', pixel: 'pixel', maskfawn: 'mask', mirror: 'mirror', thermocolor: STK.free ? 'thermocolor' : null}[s.mod] || null;
  const MODKEY = {decoupage: 'collage', pixel: 'pixel', mask: 'maskfawn', mirror: 'mirror', doodle: 'beta', sketch: 'sketched', frame: 'framed', haiku: 'haikued', 'sticker-sheet': 'sheeted', thermocolor: 'inked', crop: 'cropped'};
  const at = id => STK.free ? STK.list.findIndex(s => s.uid && s.uid === STK.cur[id]) : STK.list.map(s => s.id).lastIndexOf(id);
  let uidN = 0; const link = o => { o.uid = ++uidN; if(o.mix === undefined) o.mix = 100; STK.cur[o.id] = o.uid; return o; };
  /* what the panel of a mod says now: its settings, its words, its chosen buttons, and what the mod keeps outside the page (UNDO.made, OWN) */
  const cardOf = id => { const m = MODHOST.all.find(q => q.id === id); return m && $(m.card); }, MADE = {mask: 'mask', pixel: 'px', decoupage: 'cut'}, box = e => e.type === 'checkbox' || e.type === 'radio';
  const OWN = {mirror: {get: () => window.FMODE.get(), set: v => { if(v) window.FMODE.set(v); FM_X = +$('fmX').value; }}, pixel: {get: () => ({painted: PX.painted, base: PX.base}), set: v => { PX.painted = !!(v && v.painted); PX.base = v ? v.base : null; }},
    decoupage: {get: () => ({ai: cutAI, last: cutLast}), set: v => { cutAI = v ? v.ai : null; cutLast = v ? v.last : null; }}, diy: {get: () => ({cur: UM.cur, vals: {...UM.vals}}), set: v => { if(v){ UM.cur = v.cur; UM.vals = {...v.vals}; umRender(); } }},
    'sticker-sheet': {get: () => window.__beta.B.stk.slice(), set: v => { const b = window.__beta.B.stk; b.length = 0; if(v) b.push(...v); if(window.stkThumbs2) window.stkThumbs2(); }}};
  const read = id => { const c = cardOf(id); if(!c) return null; return {v: [...c.querySelectorAll('input[id], select[id], textarea[id]')].filter(e => e.type !== 'file').map(e => [e, box(e) ? e.checked : e.value]),
      x: [...c.querySelectorAll('.tab-body [id]')].filter(e => !/^(INPUT|SELECT|TEXTAREA|OPTION|CANVAS)$/.test(e.tagName)).map(e => [e, e.hidden, e.children.length ? null : e.textContent]), b: [...c.querySelectorAll('.tab-body button')].map(e => [e, e.classList.contains('active')]),
      made: MADE[id] ? UNDO.made[MADE[id]].get(null) : null, own: OWN[id] ? OWN[id].get() : null}; };
  const write = (id, q) => { if(!q) return; q.v.forEach(([e, v]) => { if(box(e)) e.checked = v; else if(e.value !== v) e.value = v; }); if(OWN[id] && id === 'diy') OWN[id].set(q.own); if(MADE[id]) UNDO.made[MADE[id]].set(q.made); if(OWN[id] && id !== 'diy') OWN[id].set(q.own);
    q.x.forEach(([e, h, t]) => { if(e.hidden !== h) e.hidden = h; if(t !== null && !e.children.length && e.textContent !== t) e.textContent = t; }); q.b.forEach(([e, on]) => e.classList.toggle('active', on)); };
  const FRESH = {}; if(STK.free) addEventListener('DOMContentLoaded', () => { Object.keys(RUN).forEach(id => { try{ FRESH[id] = read(id); if(FRESH[id]){ FRESH[id].made = null; if(id !== 'mirror' && id !== 'diy') FRESH[id].own = null; } }catch(e){ log('Chain ' + id + ': ' + errStr(e), 'warn'); } }); });
  const park = id => { const s = STK.list[at(id)]; if(s) s.set = read(id); };
  const asIf = (s, fn) => { if(!STK.free || !s.set || STK.cur[s.id] === s.uid) return fn(); const id = s.id, now = read(id), c = STK.cur[id]; write(id, s.set); STK.cur[id] = s.uid; try{ return fn(); } finally { s.set = read(id); STK.cur[id] = c; write(id, now); } };
  /* "how much": the picture under it shines through */
  const blend = (top, under, k) => { const w = top.naturalWidth || top.width, h = top.naturalHeight || top.height, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(under, 0, 0, w, h); x.globalAlpha = k; x.drawImage(top, 0, 0, w, h); return c; };
  const mixed = (out, el, s) => { const k = s.mix / 100; return !STK.free || s.mix === undefined || k >= 1 ? out : hdRecipe(blend(out, el, k), side => blend(modPicture(out, side), modPicture(el, side), k), el); };
  /* the crop of a link: turned and flipped first, then the box (0–1 of what you see) */
  const boxed = (el, b) => { const w = el.naturalWidth || el.width, h = el.naturalHeight || el.height, t = (b.turn || 0) % 4, tw = t & 1 ? h : w, th = t & 1 ? w : h, c = document.createElement('canvas'); c.width = Math.max(8, Math.round(tw * b.w)); c.height = Math.max(8, Math.round(th * b.h)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.translate(tw / 2 - tw * b.x, th / 2 - th * b.y); if(b.flip) x.scale(-1, 1); x.rotate(t * Math.PI / 2); x.drawImage(el, -w / 2, -h / 2); return c; };
  const grab = () => ({currentZoom, cropCx, cropCy, canvasW, canvasH, rot, mirror, sidewaysBanner}), give = f => { if(f) ({currentZoom, cropCx, cropCy, canvasW, canvasH, rot, mirror, sidewaysBanner} = f); };
  /* let a mod run its own code without touching the stage; what it would have shown comes back */
  const quietly = fn => { const s = src, l = lastSrcRef, f = grab(), g = stream; STK.mute = true; try{ fn(); return src && src !== s ? src.el : null; } finally { STK.mute = false; src = s; lastSrcRef = l; give(f); void g; } };
  const bake = (el, o) => hdRecipe(sketch2(fitCanvas(el, 1600), o), side => sketch2(modPicture(el, side), {...o, big: Math.min(side, 1600)}), el);
  /* a drawing made on the picture as it was cropped: the crop belongs to that step, with or without the ink */
  const cut = (el, s) => { if(!s.f) return el; if(s.cutOf === el) return s.cut; const s0 = src, f = grab(); try{ src = {el, w: el.naturalWidth || el.width, h: el.naturalHeight || el.height}; give(s.f); const R = cropRect(), k = Math.min(1, 1600 / Math.max(R.w, R.h)); s.cut = drawRegionColor(Math.max(1, Math.round(R.w * k)), Math.max(1, Math.round(R.h * k)), R); s.cutOf = el; } finally { src = s0; give(f); } return s.cut; };
  const RUN = {
    mirror: (el, s) => s.fx ? s.fx(fitCanvas(el, 4096)) : el,
    sketch: el => bake(el, skOptions()),
    decoupage: el => quietly(() => { const ai = cutAI && cutOriginal && cutAI.el === cutOriginal.el && cutAI.mask; cutOriginal = {el: fitCanvas(el, 1600)}; if(ai) cutAI = {el: cutOriginal.el, mask: ai}; cutRun(); }),
    diy: el => quietly(() => umRun(true, el)),
    mask: el => { mfRebase(el); return MF.lastOut = hdDraw(() => mfCompose(true)); },
    crop: (el, s) => hdRecipe(boxed(el, s.box), side => boxed(modPicture(el, Math.round(side / Math.max(s.box.w, s.box.h))), s.box), el),
    thermocolor: el => tcStep(el),
    pixel: el => { if(!PX.painted) quietly(() => { PX.base = fitCanvas(el, 900); const u = [PX.undo, PX.redo]; pxFromPhoto(true); [PX.undo, PX.redo] = u; }); return pxCanvasOut(); },   /* what you painted by hand stays; without paint it follows the picture under it */
    /* V2.0: Frame, Haiku and Sticker Sheet are steps too. The crop you had goes inside (cut), so it never cuts the frame. Frame keeps its drawing with the step (s.cfg). */
    frame: (el0, s, el = cut(el0, s)) => s.cfg && window.frameDraw ? hdRecipe(frameDraw(s.cfg, el, 1152), side => frameDraw(s.cfg, modPicture(el, side), side, true), el) : el,
    haiku: (el0, s, el = cut(el0, s)) => haikuStep(el),
    'sticker-sheet': (el0, s, el = cut(el0, s)) => stkStep(el),
    doodle: (el0, s, el = cut(el0, s)) => s.layer ? hdDraw(() => { const c = document.createElement('canvas'), k = fitCanvas(el, 1600); c.width = k.width; c.height = k.height; const x = c.getContext('2d'); x.drawImage(k, 0, 0); x.drawImage(s.layer, 0, 0, c.width, c.height); return c; }) : el
  };
  /* the picture after step i. A paused step (off) lets the picture through. A step is made again only when its picture before it, or its own settings, changed. */
  const outOf = i => { const s = STK.list[i], el = inOf(i); if(s.off) return cut(el, s); if(s.out && s.inp === el) return s.out; s.inp = el; return s.out = mixed(asIf(s, () => RUN[s.id](el, s)) || el, el, s); };
  const inOf = i => i > 0 ? outOf(i - 1) : STK.first || STK.base.el;
  const lastOn = () => { for(let i = STK.list.length - 1; i >= 0; i--) if(!STK.list[i].off) return i; return -1; };
  const asSrc = (el, id) => { const s = {el, w: el.naturalWidth || el.width, h: el.naturalHeight || el.height, mod: id === 'diy' ? 'umod:' + (UM.cur ? UM.cur.id : 'x') : MODKEY[id], keepView: true, stacked: true}; if(id === 'doodle') s.bm = 'doodle'; if(id === 'thermocolor' && $('tabThermocolorCard').classList.contains('open')) s.inColor = true;   /* colours while you set the inks; outside, the dots that print */
    STK.own.add(s); return s; };
  /* an open drawing can go on: the last step gives its ink back */
  const inked = (s, n) => { const e = STK.list[n]; if(e.id !== 'doodle' || !e.layer || n !== STK.list.length - 1) return s; let k = n - 1; while(k >= 0 && STK.list[k].off) k--; const el = cut(inOf(n), e); s.doodled = true; s.dpLayer = e.layer; s.base = k >= 0 || el !== STK.base.el ? asSrc(el, k >= 0 ? STK.list[k].id : 'mask') : STK.base; return s; };
  /* the crop: a mod that took the photo as you saw it has the crop inside; the photo itself keeps its own */
  const cropInside = () => !!(STK.first && STK.base && STK.first !== STK.base.el);
  /* put the end of the stack on the stage */
  function show(){ const n = lastOn(), wasBase = src === STK.base; if(!STK.base) return;
    if(n < 0){ if(betaFx && betaFx.mod === 'sketch') betaFx = null; if(!wasBase){ if(cropInside()){ STK.onFrame = grab(); if(STK.base.frame) give(STK.base.frame); else frameReset(); } src = STK.base; src.keepView = true; STK.own.add(src); } }
    else { const e = STK.list[n]; let el, id; if(e.id === 'sketch' && !STK.free){ betaFx = e.fx; let k = n - 1; while(k >= 0 && STK.list[k].off) k--; id = k >= 0 ? STK.list[k].id : null; el = n > 0 ? outOf(n - 1) : inOf(0); }
      else { if(betaFx && betaFx.mod === 'sketch') betaFx = null; el = outOf(n); id = e.id; }
      if(wasBase && STK.onFrame && cropInside()) give(STK.onFrame); STK.onFrame = null;
      if(id) src = id === e.id ? inked(asSrc(el, id), n) : asSrc(el, id); else if(cropInside()) src = asSrc(el, 'mask'); else { src = STK.base; src.keepView = true; } }
    lastSrcRef = src; }
  /* Pixel Art shows its own drawing board on the stage. When another mod goes on top, the board closes and the drawing stays as a step. */
  function boardAway(){ if(STK.free && !PX.on) return; if(!PX.on){ if(STK.pxLook){ applyLook(STK.pxLook); STK.pxLook = null; } return; } PX.on = false; $('pxOn').checked = false; document.body.classList.remove('px-on'); pxHome.parentNode.insertBefore($('pxWrap'), pxHome); if(PX.prevLook && !STK.free) applyLook(PX.prevLook); PX.prevSrc = null; try{ pxView(); }catch(_){} }
  /* Pixel Art on top shows its own dots (Look off); under another mod the Look comes back */
  const pxTop = () => { if(STK.free) return; const i = at('pixel'); if(i >= 0 && i === lastOn()){ if(currentLookKey !== 'off'){ STK.pxLook = currentLookKey; applyLook('off'); } } else if(STK.pxLook){ applyLook(STK.pxLook); STK.pxLook = null; } };
  const penDown = () => { if(document.body.classList.contains('doodling')) dpShow(false); };   /* what is being drawn becomes a step first */
  /* TESTS AND THERMOCOLOR take the whole stage: what was on (photo, stack, mirror, sketch, zoom) waits, and comes back exactly on OFF */
  let waiting = null; const OWNERS = new Set();
  Object.assign(STK, {
    owner: id => OWNERS.add(id),
    /* the picture with everything that is on, not cropped */
    full(){ return STK.list.length && lastOn() >= 0 ? outOf(lastOn()) : src && src.el; },
    /* … cropped and turned, max w wide; null = none */
    result(w){ if(stream || !src || src.bypass || (src.mod && OWNERS.has(src.mod))) return null; const s = src; try{ const el = STK.full(); if(el !== s.el) src = {el, w: el.naturalWidth || el.width, h: el.naturalHeight || el.height}; const R = cropRect(), W = Math.max(8, Math.min(w, Math.round(R.w))); return drawRegionColor(W, Math.max(8, Math.round(W * R.h / R.w)), R); } finally { src = s; } },
    takeStage(id){ if(STK.free && id === 'thermocolor') return; if(src && OWNERS.has(src.mod)) return; penDown(); if(PX.on) boardAway(); waiting = {src, stk: STK.snap(() => 0), preFx, betaFx, f: grab()}; preFx = betaFx = null; STK.clear(); },
    giveStage(card){ const q = waiting; waiting = null; if(!q) return undefined; preFx = q.preFx; betaFx = q.betaFx; src = q.src; STK.put(q.stk); if(src){ src.keepView = true; STK.own.add(src); lastSrcRef = src; } give(q.f); if(src) draw(); else { last = null; schedule(); } modSwSync(); return 'done'; },
    boardAway: () => boardAway(),
    pop(id){ const t = STK.list[STK.list.length - 1]; if(t && t.id === id) STK.list.pop(); },
    drop(id){ STK.list = STK.list.filter(s => s.id !== id); if(!STK.list.length) STK.clear(); },
    has: id => at(id) >= 0,
    /* the chain: the panel now belongs to this link · the next time this mod is opened it is a new link, with its settings as they come · is this mod somewhere in the chain? */
    use(uid){ const s = STK.list.find(q => q.uid === uid); if(!s || STK.cur[s.id] === uid) return; penDown(); boardAway(); park(s.id); STK.cur[s.id] = uid; write(s.id, s.set); },
    again(id){ if(!(id in RUN)) return; penDown(); boardAway(); park(id); delete STK.cur[id]; write(id, FRESH[id]); if(id === 'mirror') preFx = null; if(id === 'sketch') betaFx = null; },
    any: id => STK.list.some(s => s.id === id && !s.off),
    /* another photo under the same chain (the switch "Keep my mods") */
    swap(){ STK.keep = true; },
    redo(){ STK.list.forEach(s => { if(s.uid === undefined) link(s); }); if(src && STK.list.length){ show(); draw(); } },
    mix(uid, v){ const s = STK.list.find(q => q.uid === uid); if(!s) return; s.mix = v; s.out = null; show(); draw(); },
    turnAt(i, v){ const s = STK.list[i]; if(!s || stream) return; penDown(); if(s.id === 'pixel') boardAway(); s.off = !v; show(); draw(); modSwSync(); },
    removeAt(i){ const s = STK.list[i]; if(!s || stream) return; penDown(); if(s.id === 'pixel') boardAway(); const top = i === STK.list.length - 1; STK.list.splice(i, 1); if(STK.cur[s.id] === s.uid){ delete STK.cur[s.id]; write(s.id, FRESH[s.id]); } show(); if(!STK.list.length){ STK.clear(); } if(top && s.f && s.id !== 'doodle') give(s.f); draw(); modSwSync(); },
    /* a crop is a link too: first = before every mod, otherwise after them. box: {x, y, w, h} 0–1, turn 0–3, flip; null = take it away */
    cropAt: first => { const s = STK.list[first ? 0 : STK.list.length - 1]; return s && s.id === 'crop' && (!first || s.first) && (first || !s.first) ? s : null; },
    cropPic(first){ const s = STK.cropAt(first); if(first) return inOf(0); const i = STK.list.length; return s ? inOf(i - 1) : i ? outOf(i - 1) : STK.first || (STK.base ? STK.base.el : src && src.el); },
    before: uid => inOf(STK.list.findIndex(q => q.uid === uid)),
    crop(b, first, one){ if(stream || !src || src.pano || sidewaysBanner) return false; penDown(); boardAway(); const s = one ? STK.list.find(q => q.uid === one.uid) : STK.cropAt(first); if(!STK.list.length && !STK.own.has(src)){ STK.base = src; STK.first = null; }
      if(!b){ if(s) STK.removeAt(STK.list.indexOf(s)); return true; } if(s) Object.assign(s, {box: b, out: null, off: false}); else { const o = link({id: 'crop', box: b, first: !!first, out: null, inp: null, f: null}); if(first) STK.list.unshift(o); else { if(frameChanged() || rot || mirror){ o.f = grab(); } STK.list.push(o); } show(); if(o.f){ frameReset(); rot = 0; mirror = false; } }
      STK.own.add(src); show(); draw(); modSwSync(); return true; },
    /* THERMOCOLOR: one black picture per ink, with everything that comes after it in the chain on top */
    plates(n){ const i = STK.list.findIndex(s => s.id === 'thermocolor' && !s.off); if(i < 0) return null; const s = STK.list[i], keep = STK.list.map(q => [q.out, q.inp]), el = inOf(i), out = []; const s0 = src; try{ for(let k = 0; k < n; k++){ s.inp = el; s.out = asIf(s, () => tcInk(el, k)); STK.list.slice(i + 1).forEach(q => { q.out = null; q.inp = null; }); out.push(STK.result(384)); } } finally { STK.list.forEach((q, k) => { [q.out, q.inp] = keep[k]; }); src = s0; } return out; },
    asIf: (id, fn) => { const s = STK.list.find(q => q.id === id && !q.off); return s ? asIf(s, fn) : fn(); },
    isOn: id => STK.list.some(s => s.id === id && !s.off),
    /* the picture mod `id` must work on; null = start from the photo, as always */
    input(id){ const i = at(id); if(id !== 'doodle' && i > 0) return inOf(i); if(id !== 'doodle' && i === 0) return STK.list.length > 1 ? inOf(0) : null; if(STK.list.length) return outOf(STK.list.length - 1); return src && src.mod && src === STK.base && src.el && !STK.own.has(src) ? src.el : null; },
    clear(){ STK.cur = {}; STK.list = []; STK.first = null; STK.onFrame = null; },
    /* V2.0: put a step on, or draw it again with its settings of now. false = not possible here (live camera, no picture, a print made the long way) */
    step(id, cfg){ if(stream || !src || src.pano || sidewaysBanner || (src.mod && OWNERS.has(src.mod))) return false; penDown(); const i = at(id);
      if(i >= 0){ const s = STK.list[i]; if(cfg) s.cfg = cfg; Object.assign(s, {out: null, off: false}); show(); draw(); modSwSync(); return true; }
      boardAway(); if(!STK.list.length && !STK.own.has(src)){ STK.base = src; STK.first = null; }
      const f = frameChanged() || rot || mirror ? grab() : null; STK.list.push(link({id, out: null, inp: null, fx: null, layer: null, f, cfg})); STK.own.add(src); show(); if(f){ frameReset(); rot = 0; mirror = false; } draw(); modSwSync(); return true; },
    at: id => STK.list[at(id)] || null,
    /* another order: everything from the first one that moved is made again */
    move(a, b){ const n = STK.list.length; if(a === b || a < 0 || b < 0 || a >= n || b >= n || stream) return false; penDown(); boardAway();
      const [s] = STK.list.splice(a, 1); STK.list.splice(b, 0, s); STK.list.slice(Math.min(a, b)).forEach(q => { if(q.id !== 'mirror' || q.fx) q.out = null; q.inp = null; }); pxTop(); show(); draw(); modSwSync(); return true; },
    /* take a step away for good (↶ brings it back) */
    remove(id){ if(STK.free){ STK.removeAt(STK.list.map(q => q.id).lastIndexOf(id)); return true; } const i = at(id), s = STK.list[i]; if(!s || stream) return false; penDown(); if(id === 'pixel') boardAway(); if(id === 'mirror') preFx = null; if(id === 'sketch') betaFx = null;
      const top = i === STK.list.length - 1; STK.list.splice(i, 1); pxTop(); show(); if(!STK.list.length) STK.clear(); if(top && s.f && s.id !== 'doodle') give(s.f); draw(); modSwSync(); return true; },
    /* the picture after step i, for the small pictures */
    pic: i => { try{ return outOf(i); }catch(e){ return null; } },
    order: () => STK.list.filter(s => !s.off).map(s => s.id),
    snap: id => ({k: STK.list.map(s => s.id + (s.mix === undefined || s.mix === 100 ? '' : s.mix) + (s.off ? '-' : '') + id(s.out)).join() + '|' + id(STK.base) + id(STK.first), l: STK.list.map(s => ({...s})), b: STK.base, f: STK.first, o: STK.onFrame, c: {...STK.cur}}),
    put(m){ STK.list = m ? m.l.map(s => ({...s})) : []; STK.base = m ? m.b : null; STK.first = m ? m.f : null; STK.onFrame = m ? m.o : null; STK.cur = m && m.c ? {...m.c} : {}; },
    /* pause a step, or bring it back, in its own place with its settings and paint. false = it is not a step */
    turn(id, v){ if(stream) return false; if(id === 'doodle') penDown(); if(at(id) < 0) return false; if(id === 'pixel' && !v) boardAway();
      STK.list.forEach((s, i) => { if(s.id !== id || (STK.free && i !== at(id))) return; s.off = !v; if(id === 'mirror') preFx = v ? s.fx : null; }); if(STK.free) preFx = null; else if(id === 'pixel' && v && at('pixel') === lastOn() && currentLookKey !== 'off'){ STK.pxLook = currentLookKey; applyLook('off'); } else if(STK.pxLook && at('pixel') !== lastOn()){ applyLook(STK.pxLook); STK.pxLook = null; }   /* the drawing on top shows its own dots, like the first time */
      show(); if(id === 'mirror' && src === STK.base && preFx) preFx = null; draw(); return true; }
  });
  { const d0 = draw; draw = function(){
      if(STK.mute) return; if(!src || stream || UNDO.busy){ if(src) STK.own.add(src); return d0.apply(this, arguments); }
      let k = STK.own.has(src) ? null : KEY(src), n = STK.list.length; const f = STK.frame;
      if(!STK.own.has(src) && !k && src !== STK.base){   /* another photo, or a MAKE mod drew its picture (again) */
        const same = n && STK.base && src.mod && src.mod === STK.base.mod; STK.base = src; if(STK.keep && n){ STK.keep = false; STK.first = null; STK.list.forEach(s => { s.out = s.inp = null; }); show(); } else if(same){ STK.first = null; show(); } else STK.clear(); }
      else if(k){ const i = at(k), el = src.el;
        if(!n) STK.first = k === 'mirror' && src.base ? src.base.el : STK.took && STK.took.id === k && STK.took.el ? STK.took.el : STK.base ? STK.base.el : null;
        if(i < 0 || k === 'doodle'){ if(n){ if(PX.on && k !== 'pixel') boardAway(); if(f && k !== 'doodle') give(f); src.keepView = true; if(betaFx && betaFx.mod === 'sketch') betaFx = null; } STK.list.push(link({id: k, out: el, inp: STK.base || STK.first ? inOf(n) : null, fx: k === 'mirror' ? preFx : null, layer: null, f: k === 'doodle' && n && STK.took ? STK.took.f : null})); }
        else { const s = STK.list[i]; s.off = false; s.out = el; s.inp = inOf(i); if(k === 'mirror') s.fx = preFx; if(i < lastOn()){ show(); if(f) give(f); } }
        STK.own.add(src); STK.took = null; }
      /* the chain: Mirror and Sketch are links like the others, from the first touch */
      if(STK.free){ const ask = (id, fx) => { const i = at(id); if(i < 0){ if(!STK.list.length){ if(!STK.own.has(src)){ STK.base = src; STK.first = null; } } const g = frameChanged() || rot || mirror ? grab() : null; STK.list.push(link({id, out: null, inp: null, fx, layer: null, f: null})); void g; STK.own.add(src); } else Object.assign(STK.list[i], {fx, out: null, off: false}); show(); };
        if(PX.on && ((preFx && preFx.mod === 'mirror') || (betaFx && betaFx.mod === 'sketch'))) boardAway(); if(preFx && preFx.mod === 'mirror'){ const x = preFx; preFx = null; ask('mirror', x); } if(betaFx && betaFx.mod === 'sketch'){ betaFx = null; ask('sketch', null); } const r = d0.apply(this, arguments); { const top = STK.list[STK.list.length - 1]; if(src && src.doodled && top && top.id === 'doodle' && !top.layer) top.layer = src.dpLayer; } STK.frame = grab(); return r; }
      /* the two mods that change the picture while it is drawn: they join when there is already something under them */
      if(preFx && preFx.mod === 'mirror' && (src.mod || STK.list.length)){ const i = at('mirror'); if(i < 0){ boardAway(); STK.list.push({id: 'mirror', out: null, fx: preFx}); show(); } else if(STK.list[i].fx !== preFx || STK.list[i].off){ Object.assign(STK.list[i], {fx: preFx, out: null, off: false}); show(); } }
      if(betaFx && betaFx.mod === 'sketch'){ const i = at('sketch'); if(i < 0){ boardAway(); STK.list.push({id: 'sketch', out: null, fx: betaFx}); } else { const s = STK.list[i]; if(s.fx !== betaFx || s.off) Object.assign(s, {fx: betaFx, out: null, off: false}); if(i < lastOn()) show(); } }
      const r = d0.apply(this, arguments);
      if(src && src.mod === 'mirror' && !STK.own.has(src)){ const i = at('mirror'), inp = src.base ? src.base.el : null; if(i < 0){ if(!STK.list.length) STK.first = inp; STK.list.unshift({id: 'mirror', out: src.el, inp, fx: preFx}); } else Object.assign(STK.list[i], {out: src.el, inp, fx: preFx, off: false}); STK.own.add(src); }   /* alone on a photo: made inside draw */
      const top = STK.list[STK.list.length - 1]; if(src && src.doodled && top && top.id === 'doodle' && !top.layer) top.layer = src.dpLayer;
      STK.frame = grab(); return r; }; }
  /* OFF, ON and the number */
  MODHOST.all.forEach(m => { if(!(m.id in RUN)) return; const on = m.on; m.on = () => STK.free && !stream ? STK.has(m.id) && !STK.list[at(m.id)].off : stream || !STK.has(m.id) ? on() : STK.isOn(m.id); m.steps = true; MOD_ON[m.card] = m.on; });
  { const o0 = modOff; modOff = function(card){ const m = MODHOST.card[card]; if(!m || !(m.id in RUN) || !STK.turn(m.id, false)) return o0.apply(this, arguments); modSwSync(); log(m.name + ' off', 'ok'); }; }
  { const l0 = loadRollItem; loadRollItem = async function(){ STK.clear(); STK.base = null; preFx = betaFx = null; boardAway(); const r = await l0.apply(this, arguments); shapeSaved = MODHOST.all.filter(m => m.family === 'shape' && m.on && m.on()).map(m => m.id); STK.clear(); STK.base = src; if(src) STK.own.delete(src); return r; }; }
  { const r0 = modResetAll; modResetAll = function(){ STK.clear(); STK.base = null; return r0.apply(this, arguments); }; }
  { const s0 = modSwSync; modSwSync = function(){ const r = s0.apply(this, arguments), ids = STK.order();
      MODHOST.all.forEach(m => { if(!(m.id in RUN)) return; const c = $(m.card), b = c && c.querySelector('.mod-sw b'); if(!b) return; const i = ids.lastIndexOf(m.id), t = i < 0 ? '' : String(i + 1); if((b.dataset.n || '') !== t){ if(t) b.dataset.n = t; else delete b.dataset.n; } }); return r; }; }
  $('tabPixelCard').querySelector(':scope > .tab-toggle').addEventListener('click', () => setTimeout(() => { if(!$('tabPixelCard').classList.contains('open') && at('pixel') >= 0 && (STK.free || at('pixel') < lastOn())){ boardAway(); if(STK.free) STK.redo(); } }, 60));
  if(STK.free) $('tabThermocolorCard').querySelector(':scope > .tab-toggle').addEventListener('click', () => setTimeout(() => { if(!$('tabThermocolorCard').classList.contains('open') && STK.any('thermocolor')) STK.redo(); }, 60));
}
