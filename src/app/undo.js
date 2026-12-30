'use strict';
/* ONE UNDO (owner, 2026-12-24): ↶ ↷ and ⌘Z always act on the very last action, also inside a mod.
   A step = the picture on the stage + how it is placed (turn, mirror, zoom, crop) + every Look / Frame / Strip / mod setting + what was made inside a mod
   (Mask & Fawn paint, pixels, mural frames, double exposure and 3D photos, decoupage fixes, story pictures, zine pages). Two rules:
   1. Undo first records what is still waiting, so a quick tap never jumps over the last action.
   2. Going back never lets a mod run again: values are put back quietly, and the picture is the one that was there, not a new calculation. For half a second it is
      checked again, because some mods answer late. A touch by the person ends that at once.
   Steps share what did not change. The oldest go first: 40 steps, or 30 million pixels of pictures (iPhone memory). Plain script, needs legacy/. */
{ const UNDO = window.UNDO = {stack: [], i: -1, busy: false, t: 0, max: 40, maxPx: 30e6}, body = document.body;
  const ids = new WeakMap(); let idN = 0; const id = o => { if(!o || typeof o !== 'object') return 0; if(!ids.has(o)) ids.set(o, ++idN); return ids.get(o); };
  const SKIP = '#tabSelfoCard, #tabKidCard, #tabModCard, #tabBlendCard, #tabBookletCard, .own-zoom';
  const grid = q => ['#lfGrid ', '#tabGrid '].map(g => q.split(',').map(s => g + s.trim()).join()).join();
  const fields = () => [...document.querySelectorAll(grid('input[id], select[id], textarea[id]'))].filter(e => e.type !== 'file' && !e.closest('#tabSelfoCard, #tabKidCard, #tabModCard, #tabBlendCard, #tabBookletCard'));
  const extra = () => [...document.querySelectorAll(grid('.tab-body [id]'))].filter(e => !e.closest(SKIP) && !/^(INPUT|SELECT|TEXTAREA|OPTION|CANVAS)$/.test(e.tagName));
  const chosen = () => [...document.querySelectorAll(grid('.tab-body button'))].filter(b => !b.closest(SKIP));
  const isBox = e => e.type === 'checkbox' || e.type === 'radio', val = e => isBox(e) ? e.checked : e.value, setVal = (e, v) => { if(isBox(e)) e.checked = v; else e.value = v; };
  const same = (a, b) => { if(a === b) return true; if(!a || !b || a.length !== b.length) return false; for(let i = 0; i < a.length; i++) if(a[i] !== b[i]) return false; return true; };

  /* ---- what each mod keeps outside its settings: get(previous) → {k: text to compare, …}, set(kept) ---- */
  const alpha = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, a = new Uint8Array(d.length >> 2); for(let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; return a; };
  const paint = (a, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if(a){ const im = x.createImageData(w, h); for(let i = 0; i < a.length; i++) im.data[i * 4 + 3] = a[i]; x.putImageData(im, 0, 0); } return c; };
  const slot = (cv, box, el, draw1) => { $(box).classList.toggle('loaded', !!el); const c = $(cv); if(el) draw1(cv, el); else c.getContext('2d').clearRect(0, 0, c.width, c.height); };
  let maskNew = true; { const f = mfApply; mfApply = function(){ maskNew = true; return f.apply(this, arguments); }; }
  const MADE = {
    stack: {get: p => { const m = STK.snap(id); return p && p.k === m.k ? p : m; }, set: m => STK.put(m)},
    mask: {get(p){ if(!MF.base) return null; if(p && p.base === MF.base && !maskNew) return p; maskNew = false;
        const m = {base: MF.base, src: MF.src, srcKey: MF.srcKey, w: MF.w, h: MF.h, has: MF.hasMask, seg: MF.segRaw || null, other: MF.other, a: {}};
        const keep = (n, c) => { const a = alpha(c); m.a[n] = p && p.base === m.base && same(p.a[n], a) ? p.a[n] : a; };
        Object.keys(MF.maps).forEach(n => { if(MF.maps[n].used) keep(n, MF.maps[n]); }); if(m.has) keep('mask', MF.mask);
        m.k = [id(m.base), id(m.other), m.has, ...Object.keys(m.a).map(n => n + id(m.a[n]))].join(); return m; },
      set(m){ clearTimeout(MF.t); cancelAnimationFrame(MF.raf); MF.drawing = false; if(!m){ Object.assign(MF, {base: null, maps: {}, mask: null, hasMask: false, segRaw: null, lastOut: null, fx: {}}); return; }
        if(MF.base !== m.base) MF.fx = {}; Object.assign(MF, {base: m.base, src: m.src, srcKey: m.srcKey, w: m.w, h: m.h, hasMask: m.has, segRaw: m.seg, other: m.other, lastOut: null, maps: {}});
        ['blur', 'dodge', 'burn', 'pix'].forEach(n => { MF.maps[n] = paint(m.a[n], m.w, m.h); MF.maps[n].used = !!m.a[n]; }); MF.mask = paint(m.a.mask, m.w, m.h);
        const cv = $('mfCv'); cv.width = Math.min(m.w, 768); cv.height = Math.round(m.h * cv.width / m.w); MF.lastOut = mfCompose(true); mfShow(); maskNew = false; }},
    px: {get(p){ if(!PX.on && !PX.d.some(v => v)) return null; if(p && p.on === PX.on && p.cols === PX.cols && same(p.d, PX.d)) return p; const d = p && same(p.d, PX.d) ? p.d : PX.d.slice(); return {k: [id(d), PX.on, PX.cols].join(), d, on: PX.on, cols: PX.cols, rows: PX.rows}; },
      first(m){ const on = !!(m && m.on); if(PX.live) pxLiveStop(); if(PX.on !== on) pxPower(on); },
      set(m){ PX.drawing = false; PX.undo = []; PX.redo = []; if(m){ PX.cols = m.cols; PX.rows = m.rows; PX.d = m.d.slice(); } else PX.d.fill(0); pxRender(); pxSwatches(); }},
    pano: {get(p){ const k = panoFrames.map(id).join(); return k ? (p && p.k === k ? p : {k, f: panoFrames.slice()}) : null; }, set(m){ panoFrames = m ? m.f.slice() : []; renderPanoFrames(); }},
    dexp: {get(){ return dexpA || dexpB ? {k: id(dexpA) + ',' + id(dexpB), a: dexpA, b: dexpB} : null; }, set(m){ dexpA = m ? m.a : null; dexpB = m ? m.b : null; slot('cvDexpA', 'slotDexpA', dexpA, drawThumbContain); slot('cvDexpB', 'slotDexpB', dexpB, drawThumbContain); }},
    stereo: {get(){ return stereoL || stereoR ? {k: id(stereoL) + ',' + id(stereoR), a: stereoL, b: stereoR} : null; }, set(m){ stereoL = m ? m.a : null; stereoR = m ? m.b : null; slot('cvStereoL', 'slotL', stereoL, drawThumb); slot('cvStereoR', 'slotR', stereoR, drawThumb); }},
    cut: {get(p){ if(!cutOriginal) return null; const e = cutEdits, q = p && p.e, paint2 = e && (q && same(q.paint, e.paint) ? q.paint : e.paint.slice()); return {k: [id(cutOriginal.el), id(paint2), cutExprSel.join('+')].join(), o: cutOriginal, x: cutExprSel.slice(), e: e && {...e, paint: paint2}}; },
      set(m){ cutUndo = []; cutOriginal = m ? m.o : null; if(m) cutExprSel = m.x.slice(); cutEdits = m && m.e ? {...m.e, paint: m.e.paint.slice()} : null; }},
    story: {get(){ return SS.items.length ? {k: SS.items.map(t => [id(t.el), t.t1, t.t2].join('|')).join('¶'), l: SS.items.map(t => ({...t}))} : null; }, set(m){ SS.items = m ? m.l.map(t => ({...t})) : []; ssRender(); }},
    zine: {get(){ return window.z8State ? window.z8State.get(id) : null; }, set(m){ if(m && window.z8State) window.z8State.set(m); }}
  };

  /* ---- one step ---- */
  const strip = () => stripSaved ? [stripSaved.n, stripSaved.gap] : [selectedStrips, posterGap];
  const place = () => ({rot, mirror, sidewaysBanner, currentZoom, cropCx, cropCy, lookX, lookY, canvasW, canvasH, viewRaw});
  function snap(p){ const v = {}, made = {}; fields().forEach(e => { v[e.id] = val(e); }); for(const n in MADE) try{ made[n] = MADE[n].get(p && p.made[n]); }catch(e){ made[n] = p ? p.made[n] : null; }
    return {live: !!stream, src: stream ? null : src, plain: lastPlainSrc, look: currentLookKey, v, made, place: place(), strip: strip(), pre: preFx, fx: betaFx,
      lab: labelPan() ? {zoom: LBL.zoom, panX: LBL.panX, panY: LBL.panY} : null, x: extra().map(e => [e, e.hidden, e.children.length ? null : e.textContent]), on: chosen().filter(b => b.classList.contains('active'))}; }
  const flat = o => o ? Object.values(o).join() : '';
  function equal(a, b){ if(!a || !b || a.live !== b.live || a.src !== b.src || a.look !== b.look || a.pre !== b.pre || a.fx !== b.fx || flat(a.place) !== flat(b.place) || flat(a.strip) !== flat(b.strip) || (a.lab && b.lab && flat(a.lab) !== flat(b.lab))) return false;
    for(const n in MADE) if((a.made[n] ? a.made[n].k : '') !== (b.made[n] ? b.made[n].k : '')) return false;
    for(const k in a.v) if(k in b.v && a.v[k] !== b.v[k]) return false; return true; }
  function trim(){ const seen = new Set(); let px = 0, n = 0; for(let i = UNDO.stack.length - 1; i >= 0; i--){ const s = UNDO.stack[i], e = s.src && s.src.el; if(e && !seen.has(e)){ seen.add(e); px += (e.naturalWidth || e.width || 0) * (e.naturalHeight || e.height || 0); } if(n >= UNDO.max || (n > 5 && px > UNDO.maxPx)) break; n++; }
    const cut = UNDO.stack.length - n; if(cut > 0){ UNDO.stack.splice(0, cut); UNDO.i -= cut; } }
  function undoPush(){ clearTimeout(UNDO.t); UNDO.t = 0; if(UNDO.busy) return; const top = UNDO.stack[UNDO.i], s = snap(top); s.pr = prNow(); if(equal(top, s)){ UNDO.stack[UNDO.i] = s; return; }
    UNDO.stack.length = UNDO.i + 1; UNDO.stack.push(s); UNDO.i++; trim(); undoSync(); }
  function undoLater(){ if(UNDO.busy) return; clearTimeout(UNDO.t); UNDO.t = setTimeout(undoPush, 300); }
  const doodle = () => body.classList.contains('doodling');
  function undoSync(){ const d = doodle(); $('btnUndo').disabled = !(d && DP2.undo.length) && UNDO.i <= 0; $('btnRedo').disabled = !(d && DP2.redo.length) && UNDO.i >= UNDO.stack.length - 1; }

  /* ---- go to a step ---- */
  let hold = null;
  const prNow = () => window.tuneStore ? tuneStore.name() : '';
  /* paper settings belong to one printer: a step made with another one leaves them alone */
  const foreign = (s, e) => s.pr !== prNow() && !!e.closest('#tabPaperCard');
  function quiet(s){   /* everything that runs no mod */
    for(const n in MADE){ maskNew = true; const b = s.made[n], now = MADE[n].get(b); if((now ? now.k : '') !== (b ? b.k : '')) MADE[n].set(b); } maskNew = false;
    fields().forEach(e => { if(e.id in s.v && val(e) !== s.v[e.id] && !foreign(s, e)) setVal(e, s.v[e.id]); }); s.x.forEach(([e, h, t]) => { if(e.hidden !== h) e.hidden = h; if(t !== null && !e.children.length && e.textContent !== t) e.textContent = t; });
    const on = new Set(s.on); chosen().forEach(b => b.classList.toggle('active', on.has(b)));
    if(stripSaved){ stripSaved.n = s.strip[0]; stripSaved.gap = s.strip[1]; } else { selectedStrips = s.strip[0]; posterGap = s.strip[1]; }
    preFx = s.pre; betaFx = s.fx; if(s.live) return;
    ({rot, mirror, sidewaysBanner, currentZoom, cropCx, cropCy, lookX, lookY, canvasW, canvasH, viewRaw} = s.place); if(s.lab && labelPan()){ Object.assign(LBL, s.lab); lblSave(); }
    src = s.src; lastPlainSrc = s.plain; if(src){ src.keepView = true; draw(); } else { last = null; lastArgs = null; schedule(); }
    if(doodle()) DP2.base = src; applyZoom(); try{ liveFxSync(); updTabDots(); modSwSync(); }catch(_){} }
  function release(){ if(!hold) return; hold.forEach(clearTimeout); hold = null; UNDO.busy = false; window.fotQuiet = 0; undoSync(); }
  function undoGo(d){
    if(UNDO.t || !hold) undoPush(); release();
    let n = UNDO.i + d; while(UNDO.stack[n] && UNDO.stack[n].live && !stream) n += d; const s = UNDO.stack[n]; if(!s) return; UNDO.i = n; UNDO.busy = true; window.fotQuiet = Date.now() + 600;
    try{
      if(stream && !s.live) stopCam();
      MADE.px.first(s.made.px); if(s.look && s.look !== currentLookKey) try{ applyLook(s.look); }catch(_){}
      fields().forEach(e => { if(!(e.id in s.v) || val(e) === s.v[e.id] || foreign(s, e)) return; setVal(e, s.v[e.id]); if(e.closest('#lfGrid, #tabFrameCard, #tabStripCard, #tabPaperCard')) ['input', 'change'].forEach(t => { try{ e.dispatchEvent(new Event(t, {bubbles: true})); }catch(_){} }); });   /* Look, Frame, Paper listen to their own fields; the other mods read them when they run */
      quiet(s);
    } finally { const again = () => { if(!equal(snap(s), s)) quiet(s); }; hold = [setTimeout(again, 130), setTimeout(() => { again(); release(); }, 480)]; undoSync(); } }

  const inText = e => { const t = e.target || {}; return t.tagName === 'TEXTAREA' || t.isContentEditable || (t.tagName === 'INPUT' && !/^(range|checkbox|radio|button|color|file)$/.test(t.type)); };
  $('btnUndo').addEventListener('click', () => { if(doodle() && DP2.undo.length) $('dpUndo').click(); else undoGo(-1); undoSync(); });
  $('btnRedo').addEventListener('click', () => { if(doodle() && DP2.redo.length) $('dpRedo').click(); else undoGo(1); undoSync(); });
  document.addEventListener('keydown', e => { if(!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || inText(e)) return; e.preventDefault(); $(e.shiftKey ? 'btnRedo' : 'btnUndo').click(); });
  /* the state before the very first action, and a touch by the person ends the waiting after an undo */
  document.addEventListener('pointerdown', e => { if(e.target.closest && e.target.closest('#btnUndo, #btnRedo')) return; if(hold && e.isTrusted) release(); if(!UNDO.stack.length) undoPush(); }, true);
  ['input', 'change', 'click', 'pointerup'].forEach(ev => document.addEventListener(ev, e => { const t = e.target; if(!t.closest || t.closest('#btnUndo, #btnRedo, #stageGrip') || !t.closest('#lfGrid, #tabGrid, #mainStageCard, #rollCard')) return; undoLater(); if(doodle()) setTimeout(undoSync, 0); }, true));
  { const _d = draw; let lastS = null; draw = function(){ const r = _d.apply(this, arguments); if(src && src !== lastS && !stream){ lastS = src; undoLater(); } return r; }; }
  window.undoGo = undoGo; window.undoPush = undoPush; window.undoSync = undoSync; undoSync(); setTimeout(() => { if(!UNDO.stack.length) undoPush(); }, 1500);
}
