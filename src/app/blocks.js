'use strict';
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
  const back = el('div', 'blkBack'), head = el('div', 'blkHead'), x = el('button', 'blkX', '', '✕'), name = el('b', 'blkName'), sw = el('button', 'blkSw', 'mod-sw'); sw.setAttribute('role', 'switch'); sw.append(el('i'), el('b'));
  head.append(x, name, sw); body.append(back, head);
  const toggle = c => c.querySelector(':scope > .tab-toggle');
  x.addEventListener('click', () => { if(cur) toggle(cur).click(); });
  sw.addEventListener('click', () => { if(cur && MOD_ON[cur.id]) modSet(cur.id, !MOD_ON[cur.id]()); state(); });   /* on / off without closing: before and after */


  /* ---- 3. the Roll bar ---- */
  const roll = $('histList').closest('.card'), bar = el('button', 'blkRoll'), lbl = el('b'), num = el('span', 'blkRollN'), chev = el('i');
  const isFull = () => roll.classList.contains('roll-full');
  roll.id = 'rollCard'; bar.append(lbl, num, chev); roll.prepend(bar); body.append(roll);
  bar.addEventListener('click', () => rollShow(!rollOpen));
  function rollShow(v = true){ if(v && isFull()) return; rollOpen = v; layout(); }
  window.rollShow = rollShow;

  /* ---- sizes ---- */
  /* The picture block takes 2/3 of what is left between the top and the Roll, the open mod 1/3 (owner, 2026-12-24). The Size slider changes that share, for every mod, and is remembered. */
  const SKEY = 'fotitasStageSize'; let size = 1, picH = 0, overWas = -1; try{ size = Math.min(1.4, Math.max(.5, +localStorage.getItem(SKEY) || 1)); }catch(_){}
  let unit = 300;   /* how many pixels one whole "size" is: the grip under the picture uses it */
  window.stageSize = {get: () => size, unit: () => unit, side: () => body.classList.contains('blk-side'), set(v){ size = Math.min(1.4, Math.max(.5, v || 1)); try{ if(size === 1) localStorage.removeItem(SKEY); else localStorage.setItem(SKEY, String(+size.toFixed(3))); }catch(_){} layout(); }};
  const row = document.querySelector('.stage-row'), over = () => Math.max(0, $('mainStageCard').offsetHeight - row.offsetHeight);
  const _max = stageMaxH; stageMaxH = function(){ return picH ? picH - 6 : _max.apply(this, arguments); };
  function layout(){
    const flat = body.classList.contains('tour-lock'), c = flat ? null : openCard(), was = cur, sd = !flat && side();
    if(c && !was) backY = scrollY;
    cur = c;
    body.classList.toggle('blk', !flat); body.classList.toggle('blk-mod', !!c); body.classList.toggle('blk-rolled', !flat && rollOpen); body.classList.toggle('blk-side', sd);
    const safe = parseFloat(getComputedStyle(roll).getPropertyValue('padding-bottom')) || 0, H = innerHeight, rh = rollOpen ? Math.max(sd ? 150 : 185, H * .30) : BAR + safe;
    root.style.setProperty('--blkRollH', px(flat ? 0 : rh));
    root.style.setProperty('--blkSide', Math.min(76, Math.max(36, 60 * size)) + 'vw');
    const o = overWas = over(), free = H - rh - HEAD - 12;
    picH = Math.round(sd ? Math.max(90, H - 8 - o) : c ? Math.max(90, Math.min(free - 110, Math.max(150, free * 2 / 3 * size)) - o) : Math.max(110, H * .42 * size));
    unit = sd ? innerWidth * .6 : c ? free * 2 / 3 : H * .42;
    root.style.setProperty('--blkPic', px(picH));
    try{ if(PX.on) pxView(); fitView(); redraw(); }catch(_){}
    if(c){ name.replaceChildren(iconOf(c), document.createTextNode(' ' + nameOf(c))); place(); }
    if(was && !c) window.scrollTo({top: backY, behavior: 'instant'});
    head.hidden = back.hidden = !c; state();
  }
  function place(){ root.style.setProperty('--blkTop', px(body.classList.contains('blk-side') ? 4 : $('mainStageCard').getBoundingClientRect().bottom + 4)); }
  function state(){
    { const id = cur && cur.id, on = !!(id && MOD_ON[id] && MOD_ON[id]()), show = on || !!(id && modLoaded(id)); sw.hidden = !show; if(show){ sw.classList.toggle('off', !on); sw.setAttribute('aria-checked', String(on)); sw.lastChild.textContent = on ? 'ON' : 'OFF'; } }
    x.title = T('Close (the mod stays on)'); x.setAttribute('aria-label', x.title);
    lbl.textContent = '🎞 ' + T('Roll'); num.textContent = historyQueue.length || ''; chev.textContent = rollOpen ? '▾' : '▴';
    if(window.stageSync) window.stageSync();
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
  /* V1.9.7: Frame and Strip became mods. Kits saved before did not know them: add them once, so nobody loses them. */
  try{ if(!localStorage.getItem('fotitasKitsFS')){ MOD_KITS.forEach(k => { if(k.ids.length) ['tabFrameCard', 'tabStripCard'].forEach(i => { if(!k.ids.includes(i)) k.ids.push(i); }); }); localStorage.setItem('fotitasModKits', JSON.stringify(MOD_KITS)); localStorage.setItem('fotitasKitsFS', '1'); } }catch(_){}
  renderHistory(); layout(); setInterval(state, 1000);
}
