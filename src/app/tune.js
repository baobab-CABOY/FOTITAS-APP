'use strict';
/* PRINT ADJUSTMENTS (owner, 2026-12-23): the same settings for every printer, in Paper & labels, saved per printer (by Bluetooth name):
   side margins · move left / right · space before · extra space after (between prints) · cool-off between prints.
   Labels have the margins and the cool-off; moving a label and its overshoot are above.
   They only change the PICTURE handed to the driver (white columns / rows, a narrower drawing) and when a print starts. No command changes:
   at the defaults every printer gets exactly the bytes it got before (tests/transcripts).
   The picture is drawn again at the new width from the photo, so dots are never stretched. Safe by comparison: the same recipe is first run at 384 dots and must
   give exactly the picture on screen. If not (strips, live effects, Shader Lab, Roll reprints) it is only made smaller when it has to be, never bigger.
   WIDE HEADS: the Phomemo M221 (576 dots) gets a picture as wide as its roll. Its paper moved 1.3 mm sideways between two owner prints of the same roll,
   so there is no fixed correction: middle of the head, 1 mm margins, and the slider. */
/* ROLL = PAGE (md.page, src/printers/tspl.js): the printer is told how wide the roll is, so the page is the roll and not the head. md.back: mm of paper pulled back before a print on a roll. */
MODEL_BY_ID.ph_m221.wide = true;
const TUNE_SET = [['side', 0, 15, .5], ['dx', -10, 10, .5], ['top', 0, 40, 1], ['after', 0, 60, 1], ['pull', -10, 10, 1], ['lside', 0, 15, .5], ['ltop', 0, 40, 1], ['cool', 0, 60, 1]];   /* lside, ltop: labels only, 0 until the person moves them */
{
  const KEY = 'fotitasTune', all = () => { try{ return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; }catch(_){ return {}; } };
  let lastName = ''; const nameNow = () => { if(dev) lastName = dev.name || '?'; return lastName; };
  const mdl = () => modelOf($('printerModel').value) || {}, base = () => ({side: mdl().wide && !mdl().page ? 1 : 0, dx: 0, top: 0, after: 0, pull: 0, lside: 0, ltop: 0, cool: 0});
  const read = () => { const t = base(), s = all()[nameNow()] || {}; TUNE_SET.forEach(([k, lo, hi]) => { if(typeof s[k] === 'number' && isFinite(s[k])) t[k] = Math.min(hi, Math.max(lo, s[k])); });
    t.swap = s.swap === true; t.receipt = typeof s.receipt === 'boolean' ? s.receipt : !!mdl().receipt; return t; };   /* two switches, TSPL printers only */
  const write = t => { const a = all(); if(t) a[nameNow()] = t; else delete a[nameNow()]; try{ localStorage.setItem(KEY, JSON.stringify(a)); }catch(_){} };
  /* head in 203 dpi dots; narrow = under 48 mm: the driver shrinks the picture itself, so only spaces make sense there */
  const head = () => { const m = mdl(), w = (m.w || 384) * 203 / (m.dpi || 203); const page = m.wide && m.page ? Math.min(m.w, (LBL.rollW || 58) * 8) & ~7 : 0; return {W: page || (m.wide ? m.w : 384), narrow: w < 360, k: w < 360 ? 384 / w : 1, max: m.wide ? Math.max(64, Math.min(m.w, ((LBL.rollW || 58) - 4) * 8)) : 384}; };
  const width = (t, H) => H.narrow ? 384 : Math.max(64, Math.min(H.max - 16 * t.side - (mdl().wide ? 16 * Math.max(0, Math.abs(t.dx) - 1) : 0), H.W - 16 * Math.abs(t.dx)) & ~7);   /* wide head: past 1 mm the picture gets narrower, so no ink lands beside the paper */
  const onRoll = () => !labelOn();

  const drawAt = w => { const R = cropRect(), side = sidewaysBanner, across = side ? R.h : R.w, along = side ? R.w : R.h, h = Math.max(8, Math.round(along * w / across));
    if(h > PRINT_MAX_ROWS) return null;
    return composeWithFrame(ditherGrayToMono(computeGrayForSize(w, h, R), w, h, $('mode').value, +$('th').value, +$('sf').value, 0, 1), w, h, w); };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  function redraw(mono, w, to){   /* the print on screen at another width; null = cannot be drawn again exactly */
    if(!src || src.bypass || !last || last.mono !== mono || last.labelFit || betaFx || src.opticLong || selectedStrips > 1) return null;
    try{ const a = drawAt(w); if(!a || !a.mono || !same(a.mono, mono)) return null; const b = hdOn() && to > w ? hdWith(HD_SIDE, () => drawAt(to)) : drawAt(to); return b && b.mono && b.w === to ? b : null; }catch(_){ return null; }
  }
  /* the look is off: the print is made from the colour picture, at any width (owner, 2026-12-30: turning the dither off changed the size on paper) */
  function redrawColor(cv, to){
    const h = Math.min(PRINT_MAX_ROWS, Math.max(8, Math.round(cv.height * to / cv.width))), c = document.createElement('canvas'); c.width = to; c.height = h; const x = c.getContext('2d', {willReadFrequently: true});
    x.fillStyle = '#fff'; x.fillRect(0, 0, to, h); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, to, h);
    const d = x.getImageData(0, 0, to, h).data, g = new Float32Array(to * h); for(let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = .299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2];
    return {mono: ditherGrayToMono(g, to, h, 'fs', 128, +$('sf').value, 0, 1), w: to, h};
  }
  /* last way out on a page printer: the finished dots, enlarged. Every picture gets the same width on the same paper, whatever made it */
  function enlarge(mono, w, h, to){ const H = Math.min(PRINT_MAX_ROWS, Math.round(h * to / w)), o = new Uint8Array(to * H); for(let y = 0; y < H; y++){ const r = Math.min(h - 1, Math.floor(y * h / H)) * w; for(let x = 0; x < to; x++) o[y * to + x] = mono[r + Math.floor(x * w / to)]; } return {mono: o, w: to, h: H}; }
  window.tuneRedraw = redraw;
  function place(mono, w, h, t, color){
    const H = head(), to = width(t, H), dx = H.narrow ? 0 : Math.round(t.dx * 8);
    let p = {mono, w, h}; if(to !== w){ const q = color ? redrawColor(color, to) : redraw(mono, w, to); if(q) p = q; else if(to > w && mdl().page) p = enlarge(mono, w, h, to); else if(to < w){ const f = regFit(mono, w, h, to); p = {mono: f.m, w: f.w, h: f.h}; } }
    let top = Math.round(t.top * 8 * H.k), end = Math.round(t.after * 8 * H.k), x0 = ((H.W - p.w) >> 1) + dx;
    if($('rot180').checked){ [top, end] = [end, top]; x0 = H.W - p.w - x0; }   /* the driver turns the whole page: same place on the paper */
    const o = new Uint8Array(H.W * (top + p.h + end)); for(let y = 0; y < p.h; y++) o.set(p.mono.subarray(y * p.w, (y + 1) * p.w), (top + y) * H.W + x0);
    log('Paper settings: picture ' + p.w / 8 + ' mm wide, moved ' + t.dx + ' mm, space ' + t.top + ' mm before, +' + t.after + ' mm after', 'ok');
    return {mono: o, w: H.W, h: top + p.h + end};
  }

  /* cool-off: counted from the end of the last print; Stop ends the wait */
  let ended = 0;
  async function coolOff(t, jobId){
    const until = ended + t.cool * 1000, mine = dev; if(!t.cool || !ended || Date.now() >= until || regDry()) return;
    log('Cool-off: ' + Math.ceil((until - Date.now()) / 1000) + ' s before this print', 'ok');
    while(Date.now() < until && !regStop(jobId)){ $('info').textContent = 'Cooling off… ' + Math.ceil((until - Date.now()) / 1000) + ' s'; await sleep(200);
      if(dev !== mine || !(dev && dev.gatt && dev.gatt.connected)) throw new Error('The printer was disconnected during the cool-off: nothing was sent'); }
  }

  /* every whole print goes through here (doPrint → curDriver().printBitmap); pieces of an endless strip do not */
  let job = null, wide = null, back = 0;
  window.tunePage = mono => ({p: wide && wide.key === mono ? wide.p : null, back, set: read()});   /* src/printers/core.js */
  { const dp = doPrint; doPrint = async function(m){ if(isPrintingSessionActive) return dp.apply(this, arguments); job = m; try{ return await dp.apply(this, arguments); } finally { job = null; } }; }
  { const cd = curDriver; curDriver = function(){ const d = cd.apply(this, arguments), m = job; if(!d || !m) return d;
      return Object.assign(Object.create(d), {async printBitmap(mono, w, h, jobId){
        if(!onRoll() && m.color && !m.isTest){ const f = labelFit({mono, w, h}, false); mono = f.mono; w = f.w; h = f.h; }   /* the look is off: the label still gets a picture of its own size */
        const t = read(), lab = !onRoll() && !m.isTest && window.wideLabel ? wideLabel(mono) : null; await coolOff(t, jobId); if(regStop(jobId)) return;
        try{
          back = onRoll() && mdl().back !== undefined ? Math.max(0, mdl().back + t.pull) : 0;
          if(lab){ wide = {key: mono, p: lab}; return await d.printBitmap(mono, w, h, jobId); }
          const plain = m.isTest || (m.color && !mdl().page && !mdl().wide) || w !== 384 || !onRoll() || (!mdl().wide && !t.side && !t.dx && !t.top && !t.after);
          if(plain) return await d.printBitmap(mono, w, h, jobId);
          const p = place(mono, w, h, t, m.color); if(p.w === 384) return await d.printBitmap(p.mono, 384, p.h, jobId);
          wide = {key: mono, p}; return await d.printBitmap(mono, w, h, jobId);
        } finally { wide = null; back = 0; ended = Date.now(); }
      }}); }; }
  { const pr = REG.m110.print; REG.m110.print = function(mono, w, h, jobId){ const p = wide && wide.key === mono ? wide.p : null; return p ? pr.call(this, p.mono, p.w, p.h, jobId) : pr.call(this, mono, w, h, jobId); }; }

  /* ---- the panel ---- */
  const T = s => (window.__i18n ? window.__i18n.tr(s) : s), el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt) e.textContent = txt; return e; };
  const NAMES = {side: 'Side margins', dx: 'Move left / right', top: 'Space before the print', after: 'Extra space between prints', pull: 'Pull the paper back before printing', lside: 'Side margins', ltop: 'Top and bottom margins', cool: 'Cool-off between prints'};
  const box = el('div', 'sub-box'), topBox = el('div', 'sub-box'), who = el('p', 'bhint'), rows = {}; box.id = 'tuneBox'; topBox.id = 'tuneTop'; who.id = 'tuneWho'; topBox.append(who); box.append(el('p', 'label', 'Adjust the print'));
  TUNE_SET.forEach(([k, lo, hi, step]) => { const l = el('label', 'sl'), b = el('b'), i = el('input'); l.append(el('span', '', NAMES[k]), b, i); Object.assign(i, {type: 'range', min: lo, max: hi, step, id: 'tune_' + k}); box.append(l); rows[k] = {l, b, i};
    i.addEventListener('input', () => { const s = Object.assign({}, all()[nameNow()]); s[k] = +i.value; write(s); show(); if(!onRoll() && src) schedule(); }); });
  const SW = {receipt: 'The printer is in receipt mode', swap: 'Swap black and white'}, sw = {};
  Object.keys(SW).forEach(k => { const l = el('label', 'sl'), i = el('input'); Object.assign(i, {type: 'checkbox', id: 'tune_' + k}); i.style.width = 'auto'; l.append(i, ' ', el('span', '', SW[k])); box.append(l); sw[k] = {l, i};
    i.addEventListener('change', () => { const s = Object.assign({}, all()[nameNow()]); s[k] = i.checked; write(s); show(); }); });
  /* the buttons at the top (Back to normal, my setups) are in src/app/setups.js */
  window.tuneStore = {all, name: nameNow, model: mdl, write, get: () => all()[nameNow()] || null, put: a => { try{ localStorage.setItem(KEY, JSON.stringify(a)); }catch(_){} }};
  $('lpLabelOnly').before(topBox); $('lpLabelOnly').after(box);
  /* ---- labels: side and top margins too (owner, 2026-12-25): the picture is fitted into a smaller label in the middle of the real one ---- */
  { const lf = labelFit; labelFit = function(o){ const t = read(), K = window.__labelScale || 1, a = Math.min(t.lside * K, labelLock ? labelLock.wMm / 2 - 4 : 0), b = Math.min(t.ltop * K, labelLock ? labelLock.hMm / 2 - 4 : 0), z = LBL.shape === 'flag' || LBL.shape === 'barbell';
      if(!labelOn() || !o || o.color || o.labelFit || z || window.__lpTest || !(a > 0 || b > 0)) return lf.apply(this, arguments);
      const lock = labelLock, bleed = LBL.bleed, NX = $('labelNudgeX'), NY = $('labelNudgeY'), n = [NX.value, NY.value]; let r; try{ NX.value = NY.value = 0; labelLock = {...lock, wMm: lock.wMm - 2 * Math.max(0, a), hMm: lock.hMm - 2 * Math.max(0, b)}; LBL.bleed = 0; r = lf.apply(this, arguments); } finally { labelLock = lock; LBL.bleed = bleed; [NX.value, NY.value] = n; }
      if(!r || !r.labelFit || !r.view) return r;
      const H1 = Math.max(8, Math.round(lock.hMm * 8)), y0 = (H1 - r.h) >> 1, m = new Uint8Array(r.w * H1), dx = Math.round(n[0] * 8), dy = y0 + Math.round(n[1] * 8);   /* moved last, on the whole label: it goes into the margin, nothing is cut before the edge */
      for(let y = 0; y < r.h; y++){ const Y = y + dy; if(Y >= 0 && Y < H1) for(let x = 0; x < r.w; x++) if(r.mono[y * r.w + x] && x + dx >= 0 && x + dx < r.w) m[Y * r.w + x + dx] = 1; }
      const G = r.view.guide, w1 = Math.min(Math.round(lock.wMm) * 8, window.__labelCap || 384), L = G.L, vw = L ? H1 : w1, vh = L ? w1 : H1, v = new Uint8Array(vw * vh), vx = (vw - r.view.w) >> 1, vy = (vh - r.view.h) >> 1;
      for(let y = 0; y < r.view.h; y++) v.set(r.view.mono.subarray(y * r.view.w, (y + 1) * r.view.w), (y + vy) * vw + vx);
      return {...r, mono: m, h: H1, W: w1, view: {mono: v, w: vw, h: vh, guide: {...G, I: {x: 0, y: 0, w: vw, h: vh}, bp: 0}}}; }; }
  function show(){ const t = read(), H = head(), roll = onRoll();
    TUNE_SET.forEach(([k]) => { const r = rows[k]; r.i.value = t[k]; r.i.disabled = !nameNow(); r.l.hidden = k === 'pull' ? !roll || mdl().back === undefined || t.receipt : k !== 'cool' && (roll ? k[0] === 'l' || (H.narrow && (k === 'side' || k === 'dx')) : k[0] !== 'l');   /* a label: moving it is above, and the printer itself goes to the next one */
      r.b.textContent = k === 'cool' ? t.cool + ' s' : k === 'side' && roll ? t.side + ' mm · ' + T('picture') + ' ' + width(t, H) / 8 + ' mm' : (k === 'dx' && t.dx > 0) || k === 'after' || (k === 'pull' && t.pull > 0) ? '+' + t[k] + ' mm' : t[k] + ' mm'; });
    sw.receipt.l.hidden = !roll || !mdl().receipt; sw.swap.l.hidden = mdl().drv !== 'tspl2'; sw.receipt.i.checked = t.receipt; sw.swap.i.checked = t.swap; Object.values(sw).forEach(x => x.i.disabled = !nameNow());
    who.textContent = nameNow() ? T('Saved for this printer:') + ' ' + nameNow() : T('Connect a printer: each one keeps its own settings.'); }
  { const s = lpSync; lpSync = function(){ const r = s.apply(this, arguments); show(); return r; }; }
  window.tuneShow = show; show();

  /* ---- labels: with a frame, a caption or a crop, zoom and move act on the PHOTO (as on a roll), not on the finished picture ---- */
  { const lf = labelFit; labelFit = function(){ if(labelPan() || window.__lpTest) return lf.apply(this, arguments);
      const {zoom, panX, panY} = LBL; Object.assign(LBL, {zoom: 1, panX: .5, panY: .5}); try{ return lf.apply(this, arguments); } finally { Object.assign(LBL, {zoom, panX, panY}); } }; }
  { const az = applyZoom; applyZoom = function(){ const z = currentZoom, r = az.apply(this, arguments); if(currentZoom !== z && src) schedule(); return r; }; }   /* the zoom changed hands: draw it */
  $('ppZoom').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if(!b || !labelOn() || !src || labelPan()) return;
    const k = b.dataset.z;
    if(k === 'whole' || k === 'fill'){ canvasMode = false; canvasW = canvasH = 1; currentZoom = 100; cropCx = cropCy = .5; draw(); if(labelPan()) return; }
    else if(k === 'c') cropCx = cropCy = .5; else currentZoom = Math.min(400, Math.max(100, currentZoom * (k === 'in' ? 1.15 : 1 / 1.15)));
    e.stopImmediatePropagation(); applyZoom(); draw(); }, true);
}
