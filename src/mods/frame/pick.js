'use strict';
/* FRAME, V2.0 (owner, 2026-12-31: "integrate the new frame builder, use it to replace the existing Frame mod").
   The frames and the maker live in maker/ (drawing: engine.js). This file is the door: it loads them when Frame is opened (nothing at start), shows every frame on your own picture, and puts the one you touch on the picture as a step of the stack (stack.js, s.cfg = the whole frame).
   Two loads: the small one (drawing + ready frames, 1.6 MB) with Frame, the old engravings (5 MB) only with "Make my own" or "Old engravings". art-studio-private.js (Krea, no commercial licence) is not in this repo and must never be.
   Old pictures with #frame = polaroid, torn… still open: src/core/frame.js draws those. */
{ const DIR = 'src/mods/frame/maker/', V = '?v=2', SMALL = ['engine', 'glyphs', 'patterns', 'rolls', 'art-studio', 'blocks', 'objects', 'living', 'frames', 'ideas'], ART = ['art-frames', 'art-strips', 'art-pieces', 'frames', 'ideas', 'maker'];
  const T = t => (window.__i18n ? window.__i18n.tr(t) : t), el = (t, c, x) => { const e = document.createElement(t); if(c) e.className = c; if(x) e.textContent = x; if(t === 'button') e.type = 'button'; return e; };
  const script = n => new Promise((ok, no) => { const s = document.createElement('script'); s.src = DIR + n + '.js' + V; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(n)); }; document.head.append(s); });
  const row = l => l.reduce((p, n) => p.then(() => script(n)), Promise.resolve()), once = f => { let p = null; return () => p || (p = f().catch(e => { p = null; throw e; })); };
  const small = once(() => row(SMALL).then(() => { try{ if(typeof STK_ICONS !== 'undefined') FotFrames.addApp(STK_ICONS, typeof BUB !== 'undefined' ? BUB : {}); }catch(_){} })), full = once(() => small().then(() => row(ART)));
  /* draw frame f around el; side = the longest side wanted (HD), else the width */
  window.frameDraw = function(f, e, side, hd){ const iw = e.naturalWidth || e.width, ih = e.naturalHeight || e.height, o = {width: side, aspect: ih / iw}; let c = FotFrames.compose(f, {...o, photo: e, print: false}); const long = Math.max(c.width, c.height), max = hd ? side : side * 8;
    if(long > max && long > 1.02 * max) c = FotFrames.compose(f, {...o, width: Math.max(160, Math.round(side * max / long)), photo: e, print: false}); return c; };
  let fam = '', shown = 12, mine = [], words = '';
  const box = $('frPick'), wbox = $('frWords'), now = () => { const s = STK.at('frame'); return s && s.cfg; };
  const withWords = f => { const q = JSON.parse(JSON.stringify(f)); if(words.trim()) q.text = {font: 'marker', pos: 'bottom', size: 9, ...(q.text || {}), t: words.trim()}; return FotFrames.clean(q); };
  /* the picture under the frame, small: the previews */
  const under = () => { const i = STK.list.findIndex(s => s.id === 'frame'); let e = null; try{ e = i > 0 ? STK.pic(i - 1) : i === 0 ? (STK.first || (STK.base && STK.base.el)) : STK.full(); }catch(_){} return e ? fitCanvas(e, 260) : null; };
  function put(f, quiet){ if(!src){ toast(T('Load or take a photo first')); return; } $('frame').value = 'none'; if(!STK.step('frame', withWords(f))){ toast(T('A frame does not fit on this kind of print.')); return; } if(!quiet) paint(); }
  const LIB = () => FotFrames.LIBRARY.filter(f => !f.extra);
  function thumb(f, pic, on){ const b = el('button', 'fr-one' + (on ? ' on' : '')), c = el('canvas'); c.width = 4; c.height = 5; b.append(c, el('span', '', f.name)); b.setAttribute('aria-pressed', String(on));
    b._go = () => { try{ const k = pic ? FotFrames.compose(f, {width: 168, aspect: Math.min(1.5, Math.max(.6, pic.height / pic.width)), photo: pic, print: false}) : FotFrames.compose(f, {width: 168, aspect: 1.2, print: false}); c.width = k.width; c.height = k.height; c.getContext('2d').drawImage(k, 0, 0); }catch(e){ b.remove(); } };
    b.addEventListener('click', () => put(f)); return b; }
  let run = 0;
  function paint(){ if(!window.FotFrames || !FotFrames.LIBRARY) return; const id = ++run, pic = under(), cur = now(), top = box.scrollLeft; void top; try{ mine = ((JSON.parse(localStorage.getItem('fotitasFrameMaker') || '{}') || {}).mine || []).map(m => m.f); }catch(_){ mine = []; }
    const chips = el('div', 'fr-chips'), chip = (t, v) => { const b = el('button', 'pill' + (fam === v ? ' active' : ''), t); b.addEventListener('click', () => { fam = v; shown = 12; paint(); }); chips.append(b); };
    chip(T('All'), ''); if(mine.length) chip(T('Mine'), '*'); [...new Set(LIB().map(f => f.family))].filter(f => !/^(Engravings|Vintage)/i.test(f)).forEach(f => chip(f, f));
    const L = fam === '*' ? mine : LIB().filter(f => !fam || f.family === fam), grid = el('div', 'fr-grid'), tiles = L.slice(0, shown).map(f => thumb(f, pic, !!cur && cur.name === f.name));
    const own = el('button', 'fr-own', '✎ ' + T('Make my own frame')); own.addEventListener('click', () => openMaker());
    grid.append(...tiles); box.replaceChildren(own, chips, grid); if(L.length > shown){ const m = el('button', 'pill fr-more', T('Show more') + ' (' + (L.length - shown) + ')'); m.addEventListener('click', () => { shown += 18; paint(); }); box.append(m); }
    let i = 0; const go = () => { if(run !== id) return; const t = performance.now(); while(i < tiles.length && performance.now() - t < 20) tiles[i++]._go(); if(i < tiles.length) requestAnimationFrame(go); }; go(); }
  { const l = el('label', 'sl', 'Words on the frame'), i = el('input'); i.id = 'frText'; i.maxLength = 60; i.placeholder = 'hello you'; l.append(i); wbox.append(l, el('p', 'bhint', 'More fonts and places are in "Make my own frame".')); let t = 0; i.addEventListener('input', () => { words = i.value; clearTimeout(t); t = setTimeout(() => { const c = now(); if(window.FotFrames && c){ const q = JSON.parse(JSON.stringify(c)); if(!words.trim()) delete q.text; put(q, true); } }, 260); }); }
  async function open(){ if(!$('tabFrameCard').classList.contains('open')) return; if(!window.FotFrames || !FotFrames.LIBRARY) box.replaceChildren(el('p', 'bhint fr-wait', 'Getting the frames…'));
    try{ await small(); }catch(e){ log('Frames: ' + errStr(e), 'err'); const b = el('button', 'pill', T('The frames did not load. Try again')); b.addEventListener('click', open); box.replaceChildren(b); return; }
    if(src && !STK.has('frame') && $('frame').value === 'none' && !stream) put(LIB().find(f => f.id === 'heart-lace') || LIB()[0], true);   /* opened = you see a frame at once, like every other mod */
    paint(); }
  $('tabFrameCard').querySelector(':scope > .tab-toggle').addEventListener('click', () => setTimeout(open, 40));
  /* THE MAKER, over the whole screen */
  async function openMaker(){ const ov = el('div', 'fr-maker'), x = el('button', 'fr-x', '✕'), host = el('div'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', T('Make my own frame')); x.setAttribute('aria-label', T('Close')); ov.append(x, host); host.append(el('p', 'fr-wait', 'Getting the frame maker… (5 MB, only the first time)')); document.body.append(ov); document.body.classList.add('fr-making'); const close = () => { ov.remove(); document.body.classList.remove('fr-making'); paint(); }; x.addEventListener('click', close);
    if(!document.querySelector('link[href*="maker.css"]')){ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = DIR + 'maker.css' + V; document.head.append(l); }
    try{ await full(); }catch(e){ host.replaceChildren(el('p', 'fr-wait', 'The frame maker did not load. Check your connection and try again.')); return; } if(!ov.isConnected) return;
    const KEY = 'fotitasFrameMaker', get = () => { try{ return JSON.parse(localStorage.getItem(KEY) || 'null'); }catch(_){ return null; } }, pic = under() || RV.samples.cat, k = RV.cv(pic.naturalWidth || pic.width, pic.naturalHeight || pic.height); k.getContext('2d').drawImage(pic, 0, 0); const url = k.toDataURL('image/jpeg', .9), old = get() || {}, cur = now();
    const state = {...old, cur: cur || old.cur, v: {...(old.v || {}), view: 'make', photo: 'cat', shape: Math.min(1.8, Math.max(.5, k.height / k.width)), dots: true, locks: (old.v && old.v.locks) || []}};
    FotFrames.mount(host, {state, photos: {cat: url, coffee: url}, icons: 'assets/tabler-thermal.json', storage: {get, set: v => { try{ localStorage.setItem(KEY, JSON.stringify({mine: v.mine, cur: v.cur, owns: v.owns, v: {...v.v, view: 'make'}})); }catch(_){} }}, onUse: r => { const f = r.frame || r; words = ''; $('frText').value = (f.text && f.text.t) || ''; if(src){ STK.step('frame', FotFrames.clean(f)); } close(); }}); }
  window.frameReady = small; window.frameOpenMaker = openMaker; }
