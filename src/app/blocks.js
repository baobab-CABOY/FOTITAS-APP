/* THREE BLOCKS (owner, 2026-12-23; docs/LIBRARY-REBUILD.md §7): 1 the picture, on top · 2 the middle: the list of mods, or ONE open mod · 3 the Roll, a thin bar at the bottom.
   An open mod fills the middle with its own scroll until ✕ (top left, always visible). ✕ closes, it does not switch the mod off. Then the list comes back where it was.
   Nothing in the mods changes: this file reads which .tab-card has the class "open" and places it. The look is in css/app.css ("THREE BLOCKS").
   Phone on its side: picture left, the rest right. During the tour the page is laid out the old way (the tour scrolls to things in the page). Plain script, needs legacy/. */
{ const T = t => (window.__i18n ? window.__i18n.tr(t) : t), body = document.body, root = document.documentElement;
  const el = (tag, id, cls, txt) => { const e = document.createElement(tag); if(id) e.id = id; if(cls) e.className = cls; if(txt) e.textContent = txt; if(tag === 'button') e.type = 'button'; return e; };
  const BAR = 44, HEAD = 42, px = n => Math.round(n) + 'px';
  let cur = null, rollOpen = false, backY = 0;
  const side = () => innerWidth > innerHeight && innerHeight <= 520;
  const openCard = () => document.querySelector('#tabGrid > .tab-card.open, #lfGrid > .tab-card.open');
  const nameOf = c => { const n = c.querySelector(':scope > .tab-toggle .tn') || c.querySelector(':scope > .tab-toggle .chev'), k = n.cloneNode(true); k.querySelectorAll('.poster-badge,.mod-sw,.tab-help,.help-q').forEach(x => x.remove()); return k.textContent.trim(); };
  const iconOf = c => { const i = c.querySelector(':scope > .tab-toggle .ti'); return i ? i.cloneNode(true) : el('i'); };

  /* ---- 2. the head of the open mod ---- */
  const back = el('div', 'blkBack'), head = el('div', 'blkHead'), x = el('button', 'blkX', '', '✕'), name = el('b', 'blkName');
  head.append(x, name); body.append(back, head);
  const toggle = c => c.querySelector(':scope > .tab-toggle');
  x.addEventListener('click', () => { if(cur) toggle(cur).click(); });


  /* ---- 3. the Roll bar ---- */
  const roll = $('histList').closest('.card'), bar = el('button', 'blkRoll'), lbl = el('b'), num = el('span', 'blkRollN'), chev = el('i');
  const isFull = () => roll.classList.contains('roll-full');
  roll.id = 'rollCard'; bar.append(lbl, num, chev); roll.prepend(bar); body.append(roll);
  bar.addEventListener('click', () => rollShow(!rollOpen));
  function rollShow(v = true){ if(v && isFull()) return; rollOpen = v; layout(); }
  window.rollShow = rollShow;

  /* ---- sizes ---- */
  /* The picture block takes 2/3 of what is left between the top and the Roll, the open mod 1/3 (owner, 2026-12-24). The Size slider changes that share, for every mod, and is remembered. */
  const SKEY = 'fotitasStageSize'; let size = 1, picH = 0, overWas = -1; try{ size = Math.min(1.3, Math.max(.5, +localStorage.getItem(SKEY) || 1)); }catch(_){}
  const row = document.querySelector('.stage-row'), over = () => Math.max(0, $('mainStageCard').offsetHeight - row.offsetHeight);
  const _max = stageMaxH; stageMaxH = function(){ return picH ? picH - 6 : _max.apply(this, arguments); };
  function layout(){
    const flat = body.classList.contains('tour-lock'), c = flat ? null : openCard(), was = cur, sd = !flat && side();
    if(c && !was) backY = scrollY;
    cur = c;
    body.classList.toggle('blk', !flat); body.classList.toggle('blk-mod', !!c); body.classList.toggle('blk-rolled', !flat && rollOpen); body.classList.toggle('blk-side', sd);
    const safe = parseFloat(getComputedStyle(roll).getPropertyValue('padding-bottom')) || 0, H = innerHeight, rh = rollOpen ? Math.max(sd ? 150 : 185, H * .30) : BAR + safe;
    root.style.setProperty('--blkRollH', px(flat ? 0 : rh));
    root.style.setProperty('--blkSide', Math.min(72, Math.max(40, 60 * size)) + 'vw');
    const o = overWas = over(), free = H - rh - HEAD - 12;
    picH = Math.round(sd ? Math.max(90, H - 8 - o) : c ? Math.max(90, Math.min(free - 110, Math.max(150, free * 2 / 3 * size)) - o) : Math.max(110, H * .42 * size));
    root.style.setProperty('--blkPic', px(picH));
    try{ if(PX.on) pxView(); fitView(); redraw(); }catch(_){}
    if(c){ name.replaceChildren(iconOf(c), document.createTextNode(' ' + nameOf(c))); place(); }
    if(was && !c) window.scrollTo({top: backY, behavior: 'instant'});
    head.hidden = back.hidden = !c; state();
  }
  function place(){ root.style.setProperty('--blkTop', px(body.classList.contains('blk-side') ? 4 : $('mainStageCard').getBoundingClientRect().bottom + 4)); }
  function state(){
    x.title = T('Close (the mod stays on)'); x.setAttribute('aria-label', x.title);
    lbl.textContent = '🎞 ' + T('Roll'); num.textContent = historyQueue.length || ''; chev.textContent = rollOpen ? '▾' : '▴';
    $('stageSize').value = Math.round(size * 100); $('stageSizeV').textContent = Math.round(size * 100) + '%'; sliders();
    bar.setAttribute('aria-expanded', String(rollOpen)); bar.title = rollOpen ? T('Close the Roll') : T('Open the Roll');
  }
  let raf = 0; function redraw(){ if(!lastArgs || !src || stream) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if(lastArgs) renderBitmapToView(...lastArgs); }); }   /* sharp at the new size */
  /* one open mod at a time, over both groups (Look · Frame · Strip and the mods) */
  { const _t = tabToggleClick; tabToggleClick = function(btn){ const c = btn.closest('.tab-card');
      if(c && $(btn.dataset.target).hidden && c.parentElement && /^(tabGrid|lfGrid)$/.test(c.parentElement.id)) document.querySelectorAll('#tabGrid > .tab-card.open, #lfGrid > .tab-card.open').forEach(o => { if(o !== c) toggle(o).click(); });
      return _t.apply(this, arguments); }; }
  const seen = new MutationObserver(() => { if(openCard() !== cur || body.classList.contains('tour-lock') === body.classList.contains('blk')) layout(); else state(); });
  ['tabGrid', 'lfGrid'].forEach(id => seen.observe($(id), {subtree: true, attributes: true, attributeFilter: ['class']}));
  seen.observe(body, {attributes: true, attributeFilter: ['class']});
  if(window.ResizeObserver) new ResizeObserver(() => { if(Math.abs(over() - overWas) > 1) layout(); else if(cur) place(); }).observe($('mainStageCard'));
  addEventListener('resize', layout);

  /* ---- the sliders over the picture: the same four for every mod. Most mods use the app's own zoom and move. These have their own meaning of them: ---- */
  const zs = $('zoomSlider'), pX = $('panX'), pY = $('panY'), adj = $('stageAdj'), send = (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); };
  const scroller = w => ({can: [w.scrollWidth > w.clientWidth + 2, w.scrollHeight > w.clientHeight + 2], pan: [w.scrollLeft / Math.max(1, w.scrollWidth - w.clientWidth), w.scrollTop / Math.max(1, w.scrollHeight - w.clientHeight)],
    move: (a, v) => { if(a) w.scrollTop = v * (w.scrollHeight - w.clientHeight); else w.scrollLeft = v * (w.scrollWidth - w.clientWidth); }});
  let z8mag = 1, own = false;
  const inZine = () => body.classList.contains('z8-on') && !body.classList.contains('z8-photo');
  function view2(){
    if(inZine()) return {max: 400, zoom: z8mag * 100, set: v => { z8mag = v / 100; root.style.setProperty('--z8mag', z8mag); }, ...scroller($('z8PageWrap'))};
    if(PX.on) return {max: 800, zoom: +$('pxMag').value * 100, set: v => send('pxMag', v / 100), ...scroller($('pxWrap'))};   /* looks closer, to paint */
    if(stream) return MOD_ON.tabMirrorCard() ? {max: 300, zoom: +$('fmZoom').value, set: v => send('fmZoom', v), can: [false, false], pan: [.5, .5]} : {max: 400, zoom: 100, off: true, can: [false, false], pan: [.5, .5]};
    if(src && src.stereoCard && stereoL && stereoR) return {max: 300, zoom: +$('stZoom').value, set: v => send('stZoom', v), can: [true, true], pan: [(+$('stPanX').value + 100) / 200, (+$('stPanY').value + 100) / 200], move: (a, v) => send(a ? 'stPanY' : 'stPanX', Math.round(v * 200 - 100))};
    return null; }
  const fmExtra = () => MOD_ON.tabMirrorCard() ? Math.max(1, +$('fmZoom').value / 100) : 1;   /* a live mirror photo keeps the zoom it was taken with */
  function sliders(){
    const m = view2(), doodle = body.classList.contains('doodling');
    if(m){ own = true; zs.min = 100; zs.max = m.max; zs.value = m.zoom; zs.disabled = !!m.off; $('zoomVal').textContent = Math.round(m.zoom) + '%'; [pX, pY].forEach((p, i) => { p.disabled = !m.can[i]; p.value = m.can[i] ? Math.round(m.pan[i] * 1000) : 500; }); }
    else { zs.disabled = false; if(own){ own = false; zs.min = 100; zs.max = 400; zs.value = currentZoom; applyZoom(); return; }
      if(!doodle && !labelPan()){ zs.value = currentZoom * fmExtra(); $('zoomVal').textContent = Math.round(currentZoom * fmExtra()) + '%'; } }
    const crop = canvasAllowed() && (canvasW < .999 || canvasH < .999);
    const ch = m ? m.zoom > 100.5 || (!!m.move && src && src.stereoCard && !PX.on && !inZine() && (m.pan[0] !== .5 || m.pan[1] !== .5)) : labelPan() ? Math.abs((+LBL.zoom || 1) - 1) > .005 || LBL.panX !== .5 || LBL.panY !== .5 : currentZoom * fmExtra() > 100.5 || crop;
    $('btnAdj').classList.toggle('changed', !!ch);
    const page = PX.on || inZine();
    $('btnCanvas').classList.toggle('changed', !page && crop); $('btnRot').classList.toggle('changed', !page && !!src && rot !== 0); $('btnFlip').classList.toggle('changed', !page && !!src && !!mirror);
    ['btnCanvas', 'btnLiveFx', 'btnRot', 'btnFlip', 'btnOrient'].forEach(id => { $(id).disabled = page; });   /* these act on the photo: grey on a pixel drawing or a zine page, so the row never changes */
  }
  { const az = applyZoom; applyZoom = function(){ const r = az.apply(this, arguments); sliders(); return r; }; }
  adj.addEventListener('input', e => {   /* before the app's own listeners */
    const t = e.target;
    if(t === $('stageSize')){ size = +t.value / 100; try{ localStorage.setItem(SKEY, String(size)); }catch(_){} layout(); return; }
    const m = view2();
    if(!m){ if(t === zs && fmExtra() > 1) send('fmZoom', 100); return; }
    e.stopPropagation(); if(t === zs) m.set(+zs.value); else m.move(t === pY ? 1 : 0, +t.value / 1000);
    sliders(); }, true);
  adj.addEventListener('input', () => sliders());
  function adjShow(v){ adj.hidden = !v; body.classList.toggle('adj-open', v); $('btnAdj').setAttribute('aria-expanded', String(v)); sliders(); }
  $('btnAdj').addEventListener('click', () => adjShow(adj.hidden));
  $('btnCanvas').addEventListener('click', () => { if(canvasMode && !PX.on) adjShow(true); });   /* cropping needs the sliders */
  $('btnAdjReset').addEventListener('click', () => { const m = view2(); size = 1; try{ localStorage.removeItem(SKEY); }catch(_){}
    if(m){ if(m.set) m.set(100); if(src && src.stereoCard && m.move && !PX.on && !inZine()){ m.move(0, .5); m.move(1, .5); } }
    else { if(fmExtra() > 1) send('fmZoom', 100); if(labelPan()){ LBL.zoom = 1; LBL.panX = LBL.panY = .5; lblSave(); if(lastArgs) renderBitmapToView(...lastArgs); } else { currentZoom = 100; cropCx = cropCy = .5; canvasW = canvasH = 1; if(src) draw(); } applyZoom(); }
    layout(); sliders(); });
  pxView = function(){ const mag = +$('pxMag').value || 1, w = $('pxStageHost').clientWidth - 8, h = Math.max(60, Math.min((picH || 300) - 8, w > 40 ? w * PX.rows / PX.cols : 1e4)); body.style.setProperty('--pxh', px(h)); $('pxCv').style.height = px(h * mag); };

  /* ---- tap a picture of the Roll: to the main picture, or into the open mod ---- */
  const INTO = {   /* mods with their own places for pictures. Every other mod works on the main picture. */
    tabPanoCard: [['', c => addPanoCanvas(c)]],
    tabDexpCard: [['A', c => setDexpSide('A', c, c.width, c.height)], ['B', c => setDexpSide('B', c, c.width, c.height)]],
    tabStereoCard: [['L', c => setStereoSide('L', c, c.width, c.height, {keepAspect: true})], ['R', c => setStereoSide('R', c, c.width, c.height, {keepAspect: true})]],
    tabBookletCard: [['', c => window.z8Cook(c)]],
    tabStoryCard: [['', c => ssAddEl(c)]],
    tabMaskCard: [['', c => { MF.other = c; mfApply(true); }]]
  };
  function use(it, load){
    const c = cur, list = c ? INTO[c.id] || [] : [], acts = [['🖼 ' + T('To main picture'), load]];
    list.forEach(([slot, fn]) => acts.push(['→ ' + nameOf(c) + (slot ? ' ' + slot : ''), () => { const cv = rollItemCanvas(it); if(cv) fn(cv); }]));
    if(acts.length === 1){ load(); return; }
    fotiAsk('🎞 ' + T('Use this picture'), '', [...acts, [T('Cancel'), null]]);
  }
  { const _r = renderHistory; renderHistory = function(){ const r = _r.apply(this, arguments);
      const items = historyQueue.filter(it => rollFilter === 'all' || rollTags(it).includes(rollFilter));
      [...$('histList').querySelectorAll('.hitem')].slice(0, items.length).forEach((w, i) => { const cv = w.querySelector('canvas'); if(!cv) return; cv.style.cursor = 'pointer'; cv.title = T('Use this picture');
        cv.addEventListener('click', () => { if(isFull()) window.rollFull(false); use(items[i], () => rollLoadAsked(items[i], w)); }); });
      state(); return r; }; }
  $('btnCook').textContent = '🍳';
  renderHistory(); layout(); setInterval(state, 1000);
}
