'use strict';
/* HD FOR EVERYTHING THAT IS DRAWN. A mod draws its picture once, at today's size (SD). While it draws, hdDraw() writes the drawing steps down.
   HD = the same steps again on a bigger canvas: same mod, same settings, same places, sharper. Nothing is read from the screen a second time, so an older picture stays right.
     const c = hdDraw(() => xyzPicture(photo, settings));      the mod's own code does not change
     hdPixels(canvas, [a, b], (out, [da, db], w, h, k) => …)   for work done pixel by pixel: runs now in SD and again on the big versions (k = how much bigger; 1 in SD)
     hdStill(canvas)                                           a copy, for a canvas that will be painted on later (a mask)
   Photos inside are taken again from the original (hdRecipe on every smaller copy: fitCanvas, scaleTo, current()…). A pixel step without hdPixels is simply enlarged: right place, SD detail.
   SD is never touched: every step also runs, unchanged, on the normal canvas. */
let HD_REC = 0;                                      /* > 0 while a mod draws inside hdDraw */
const HD_LOGS = new WeakMap(), HD_MAXOPS = 120000;   /* canvas → {w, h, ops}; too many steps = no HD for that canvas */
const HD_DRAW = ['fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'rect', 'roundRect', 'ellipse', 'bezierCurveTo', 'quadraticCurveTo', 'clip', 'save', 'restore', 'translate', 'rotate', 'scale', 'transform', 'setLineDash'];
const HD_PROPS = ['fillStyle', 'strokeStyle', 'lineWidth', 'font', 'textAlign', 'textBaseline', 'direction', 'letterSpacing', 'globalAlpha', 'globalCompositeOperation', 'lineCap', 'lineJoin', 'miterLimit', 'lineDashOffset', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY', 'shadowColor', 'filter', 'imageSmoothingEnabled', 'imageSmoothingQuality'];
const hdProto = (o, k) => { for(let p = Object.getPrototypeOf(o); p; p = Object.getPrototypeOf(p)){ const d = Object.getOwnPropertyDescriptor(p, k); if(d) return d; } return null; };
const hdSize = el => [el.naturalWidth || el.videoWidth || el.width, el.naturalHeight || el.videoHeight || el.height];
/* a source inside a drawing: a canvas that is itself being written down is remembered as it is NOW (its list and how long it is) */
function hdSource(el){ const log = HD_LOGS.get(el); return log && log.ops ? {log, ops: log.ops, n: log.ops.length, w: log.w, h: log.h} : {el, w: hdSize(el)[0], h: hdSize(el)[1]}; }
function hdWatch(c, undo){   /* undo: getImageData → putImageData of the whole canvas also takes the steps back (Doodle's ↶) */
  const log = {w: c.width, h: c.height, ops: []}, put = o => { if(!log.ops) return; if(log.ops.length >= HD_MAXOPS) log.ops = null; else log.ops.push(o); }; HD_LOGS.set(c, log);
  for(const k of ['width', 'height']){ const d = hdProto(c, k); if(!d || !d.set) return c; Object.defineProperty(c, k, {configurable: true, enumerable: true, get(){ return d.get.call(c); }, set(v){ d.set.call(c, v); log.w = c.width; log.h = c.height; log.ops = []; }}); }
  const get = c.getContext; let x = null;   /* a new size empties a canvas, so its list starts again */
  c.getContext = function(kind, ...a){
    const y = get.call(c, kind, ...a); if(kind !== '2d'){ log.ops = null; return y; } if(!y || x === y) return y; x = y;
    HD_DRAW.forEach(k => { const f = y[k]; if(typeof f === 'function') y[k] = function(...v){ put([k, v]); return f.apply(y, v); }; });
    HD_PROPS.forEach(k => { const d = hdProto(y, k); if(d && d.set) Object.defineProperty(y, k, {configurable: true, get(){ return d.get.call(y); }, set(v){ put(['=', k, v]); d.set.call(y, v); }}); });
    const st = y.setTransform, rt = y.resetTransform, di = y.drawImage, pi = y.putImageData;
    y.setTransform = function(...v){ const m = v[0] && typeof v[0] === 'object' ? [v[0].a, v[0].b, v[0].c, v[0].d, v[0].e, v[0].f] : v.length ? v : [1, 0, 0, 1, 0, 0]; put(['T', m]); return st.apply(y, v); };
    if(rt) y.resetTransform = function(){ put(['T', [1, 0, 0, 1, 0, 0]]); return rt.call(y); };
    y.drawImage = function(el, ...v){ const r = di.call(y, el, ...v); if(log.ops){ if(el && el.videoWidth) put(['I', {el: hdCopy(el), w: el.videoWidth, h: el.videoHeight}, v]); else put(['I', hdSource(el), v]); } return r; };
    y.putImageData = function(id, X, Y, ...v){ if(log.ops){ const t = hdRaw(id.width, id.height); pi.call(t.getContext('2d'), id, 0, 0); put(['P', t, X, Y, v]); } return pi.call(y, id, X, Y, ...v); };
    return y; };
  if(undo){ const snap = new WeakMap(), y = c.getContext('2d'), gi = y.getImageData, pi = y.putImageData; y.getImageData = function(...v){ const id = gi.apply(y, v); if(!v[0] && !v[1] && v[2] === c.width && v[3] === c.height && log.ops) snap.set(id, log.ops.slice()); return id; };
    y.putImageData = function(id, ...v){ const was = snap.get(id); if(!was || v.length > 2) return pi.call(y, id, ...v); const hold = log.ops; log.ops = null; pi.call(y, id, ...v); log.ops = hold ? was.slice() : null; }; }
  return c; }
const hdNew = document.createElement.bind(document);
const hdRaw = (w, h) => { const c = hdNew('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const hdCopy = el => { const [w, h] = hdSize(el), c = hdRaw(w, h); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height); return c; };
/* a small canvas made small ON PURPOSE (blur, big pixels): HD must not make it sharp again */
const hdFlat = c => { const log = HD_LOGS.get(c); if(log) log.ops = null; return c; };
const hdStill = el => { const r = hdOf(el), c = hdCopy(el); return r ? hdRecipe(c, r.make, r.input) : c; };
/* run a mod's drawing code and give its canvas the HD recipe */
function hdDraw(fn){
  const make = document.createElement; let c;
  document.createElement = function(t, ...a){ const e = make.call(document, t, ...a); return String(t).toLowerCase() === 'canvas' ? hdWatch(e) : e; }; HD_REC++;
  try{ c = fn(); } finally { HD_REC--; document.createElement = make; }
  return c; }
/* the HD recipe of any picture: the one a mod gave (hdRecipe), or its own drawing steps. null = none: the picture is used as it is */
function hdOf(el){ const r = el && HD_RECIPES.get(el), log = el && !r && HD_LOGS.get(el); if(r || !log || !log.ops || !log.ops.length) return r || null;
  const s = hdSource(el); return {make: side => { const k = hdScale(s.w, s.h, side); return k > 1.05 ? hdReplay(s, k, side, new Map()) : null; }}; }
/* The steps hold on to photos and masks. Only the last pictures on the stage keep them (at most 10, and 20 million dots together: phone memory). An older one is exported at the size it has. */
let HD_LAST = [];
function hdHeld(el, seen){ const add = e => { if(e && e.getContext && !seen.has(e)){ seen.add(e); const l = HD_LOGS.get(e), q = HD_RECIPES.get(e); if(l && l.ops) walk(l.ops); if(q && q.input) add(q.input); } }, been = new Set(), walk = ops => { if(been.has(ops)) return; been.add(ops); ops.forEach(o => { if(o[0] === 'I') (o[1].ops ? walk(o[1].ops) : add(o[1].el)); else if(o[0] === 'P') add(o[1]); else if(o[0] === 'F') o[1].forEach(q => q.ops ? walk(q.ops) : add(q.el)); }); }; add(el); seen.delete(el); return seen; }
function hdKeep(el){ if(!el || typeof WeakRef !== 'function' || !(HD_LOGS.has(el) || HD_RECIPES.has(el))) return; const i = HD_LAST.findIndex(w => w.deref() === el); if(i === HD_LAST.length - 1 && i >= 0) return;
  if(i >= 0) HD_LAST.push(HD_LAST.splice(i, 1)[0]); else HD_LAST.push(new WeakRef(el)); HD_LAST = HD_LAST.filter(w => w.deref());
  const seen = new Set(); let n = 0; for(let j = HD_LAST.length - 1; j >= 0; j--){ const e = HD_LAST[j].deref(); if(!e) continue; hdHeld(e, seen); n = 0; seen.forEach(c => { n += c.width * c.height; }); if(j < HD_LAST.length - 1 && (HD_LAST.length - j > 10 || n > 20e6)){ HD_LAST.splice(0, j + 1).forEach(w => { const o = w.deref(); if(o){ HD_LOGS.delete(o); HD_RECIPES.delete(o); } }); break; } } }
/* the same, for a whole function: receipt = hdFn(receipt). For functions that build a NEW canvas each time */
const hdFn = f => function(...a){ return hdDraw(() => f.apply(this, a)); };
/* how much bigger: as many dots as a square-ish picture of that side, so a long strip gets as sharp as a photo; never over the canvas limits of an iPhone */
function hdScale(w, h, side){ return Math.min(Math.sqrt(side * side * .8 / (w * h)), Math.sqrt(16e6 / (w * h)), 16000 / Math.max(w, h), 12); }
function hdPixels(c, inputs, fn){
  const x = c.getContext('2d'), log = HD_LOGS.get(c), run = (out, ins, k) => { const y = out.getContext('2d'), w = out.width, h = out.height, id = y.createImageData(w, h);
    const read = i => { if(i.width === w && i.height === h) return i.getContext('2d').getImageData(0, 0, w, h).data; const t = hdRaw(w, h); t.getContext('2d').drawImage(i, 0, 0, w, h); return t.getContext('2d').getImageData(0, 0, w, h).data; };
    fn(id.data, ins.map(read), w, h, k); return id; };
  const id = run(c, inputs, 1), put = hdProto(x, 'putImageData').value, ops = log && log.ops; put.call(x, id, 0, 0);
  if(ops){ const srcs = inputs.map(hdSource); ops.push(['F', srcs, run]); } return c; }
/* the big version of a source, asked for at `need` times its size */
function hdBig(s, need, side, cache){
  if(!(need > 1.02)) need = 1; const had = cache.get(s.ops || s.el); if(had && had.n === s.n && had.k >= need * .98) return had.c;
  let c = null, k = need;
  if(s.ops){ k = Math.min(need, hdScale(s.w, s.h, side)); c = hdReplay(s, Math.max(1, k), side, cache); }
  else { const r = need > 1 && hdOf(s.el); if(r){ try{ c = r.make(Math.min(side, Math.ceil(Math.max(s.w, s.h) * need))); }catch(_){} } if(!c || hdSize(c)[0] < s.w) c = s.el; }
  cache.set(s.ops || s.el, {c, k, n: s.n}); return c; }
function hdReplay(s, k, side, cache){
  const c = hdRaw(s.w * k, s.h * k), x = c.getContext('2d'), kx = c.width / s.w, ky = c.height / s.h, px = v => String(v).replace(/(-?[\d.]+)px/g, (_, n) => (+n * k) + 'px'); x.setTransform(kx, 0, 0, ky, 0, 0);
  for(let i = 0; i < s.n; i++){ const o = s.ops[i];
    switch(o[0]){
      case '=': x[o[1]] = o[1] === 'shadowBlur' || o[1] === 'shadowOffsetX' || o[1] === 'shadowOffsetY' ? o[2] * k : o[1] === 'filter' ? px(o[2]) : o[2]; break;
      case 'T': { const m = o[1]; x.setTransform(m[0] * kx, m[1] * ky, m[2] * kx, m[3] * ky, m[4] * kx, m[5] * ky); break; }
      case 'I': { const q = o[1], v = o[2], full = v.length === 8, sw = full ? v[2] : q.w, sh = full ? v[3] : q.h, dw = full ? v[6] : v.length === 4 ? v[2] : q.w, dh = full ? v[7] : v.length === 4 ? v[3] : q.h, m = x.getTransform();
        if(!sw || !sh || !dw || !dh) break;
        const need = Math.max(Math.abs(dw / sw) * Math.hypot(m.a, m.b), Math.abs(dh / sh) * Math.hypot(m.c, m.d)), big = hdBig(q, need, side, cache), [bw, bh] = hdSize(big), fx = bw / q.w, fy = bh / q.h;
        x.drawImage(big, (full ? v[0] : 0) * fx, (full ? v[1] : 0) * fy, sw * fx, sh * fy, full ? v[4] : v[0], full ? v[5] : v[1], dw, dh); break; }
      case 'P': { const t = o[1], d = o[4]; x.save(); x.setTransform(kx, 0, 0, ky, 0, 0); x.globalAlpha = 1; x.filter = 'none'; x.shadowColor = 'transparent'; x.globalCompositeOperation = 'source-over';
        if(d.length === 4){ x.clearRect(o[2] + d[0], o[3] + d[1], d[2], d[3]); x.drawImage(t, d[0], d[1], d[2], d[3], o[2] + d[0], o[3] + d[1], d[2], d[3]); } else { x.clearRect(o[2], o[3], t.width, t.height); x.drawImage(t, o[2], o[3]); } x.restore(); break; }
      case 'F': { const id = o[2](c, o[1].map(q => hdBig(q, k, side, cache)), k); x.putImageData(id, 0, 0); break; }
      default: x[o[0]](...o[1]); } }
  return c; }
/* a part of a photo, as it was cropped, turned and mirrored when a mod took it: again, from the whole photo */
function hdRegion(s0, r0, m0, R, side){
  const keep = [src, rot, mirror], q = hdOf(s0.el); let s = s0, f = 1;
  if(q){ const el = q.make(side); if(el && hdSize(el)[0] > s0.w){ const [w, h] = hdSize(el); f = w / s0.w; s = {...s0, el, w, h, mips: null}; } }
  const k = Math.min(1, side / (Math.max(R.w, R.h) * f)), B = {x: R.x * f, y: R.y * f, w: R.w * f, h: R.h * f};
  try{ src = s; rot = r0; mirror = m0; return drawRegionColor(Math.max(1, Math.round(B.w * k)), Math.max(1, Math.round(B.h * k)), B); } finally { [src, rot, mirror] = keep; } }
