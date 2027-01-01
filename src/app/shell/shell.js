'use strict';
/* V2.0 THE NEW SCREENS (owner, 2026-12-31). Three steps, always in sight at the bottom:
     MAKE       a new picture: live, gallery, Roll, or a MAKE mod
     TRANSFORM  one place that opens with every mod, shown on your picture → under the picture, the mods you chose: drag to change the order, on / off, take away
     PRINT      your paper and your printer, then the moment it comes out
   This file only arranges. The picture, the mods (src/mods), their order (src/core/mods/stack.js), undo, the Roll and the printers are the ones of always; their buttons are still in the page and are pressed from here.
   An open mod keeps the layout of blocks.js: picture on top, its settings under it. Loaded last. Words are plain English here: legacy/09-i18n.js translates what is on the page. */
if(window.RV && RV.on){
  const {T, el, ico, I, btn, sheet, shut, calm, card, lazy, small, sheetOpen} = RV.kit, body = document.body, root = document.documentElement;
  const installed = id => !modsOff.includes(id), mod = id => MODS.find(m => m.id === id), isOpen = () => document.querySelector('#tabGrid > .tab-card.open, #lfGrid > .tab-card.open');
  let screen = 'make', seenSrc = null, fromMake = false, fromSrc = null;

  /* ---------- what every screen shares ---------- */
  const top = el('header', '', ''), flow = el('nav', '', ''), make = RV.wheel.el, print = el('section', 'rv-screen', ''), arr = el('div', '', ''), cam = el('div', '', '');
  top.id = 'rvTop'; flow.id = 'rvFlow'; print.id = 'rvPrint'; arr.id = 'rvArr'; cam.id = 'rvCam'; flow.setAttribute('aria-label', 'Make, transform, print');
  const home = btn('rv-round rv-home', 'home', 'Home', () => go('make')), undoB = btn('rv-round rv-u', 'undo', 'Undo', () => $('btnUndo').click()), redoB = btn('rv-round rv-u', 'redo', 'Redo', () => $('btnRedo').click());
  const pill = el('button', 'rv-pill', '', () => go('print', true)); pill.append(el('i'), el('span', '', 'No printer')); const menuB = btn('rv-round', 'menu', 'Menu', () => RV.menu()); top.append(home, undoB, redoB, pill, menuB);
  const STEPS = [['make', 'Make'], ['transform', 'Transform'], ['print', 'Print']]; STEPS.forEach(([k, n]) => { const b = el('button', '', n, () => go(k)); b.dataset.k = k; flow.append(b); });

  const at = k => { screen = k; body.dataset.rv = k; flow.querySelectorAll('button').forEach(b => { if(b.dataset.k === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); };
  /* a new picture goes into TRANSFORM: the word crosses the screen once, so you see where you are */
  const sign = () => { if(calm()) return; document.querySelectorAll('.rv-now').forEach(e => e.remove()); const w = el('div', 'rv-now'); w.setAttribute('aria-hidden', 'true'); w.append(el('b', '', 'Transform')); body.append(w); setTimeout(() => w.remove(), 1150); };
  function go(k, force){ RV.tipHide(); shut(); RV.cropClose(); if(k !== 'make' && !force && !src){ toast(T('First a picture: live, gallery or Roll.')); if(screen !== 'make') go('make'); RV.wheel.at('transform'); return; }
    const c = isOpen(); if(c) c.querySelector(':scope > .tab-toggle').click(); if(stream && !camOpen) stopCam(); if(document.body.classList.contains('roll-open')) rollFull(false); $('stageAdj').hidden || $('btnAdj').click();
    const from = screen; if(k === 'make'){ seenSrc = src; fromMake = false; } at(k);
    if(k === 'make') paintMake(); if(k === 'transform' && from === 'make' && src) sign(); if(k === 'print') paintPrint(); sig = ''; stageSize.set(stageSize.get()); tick(); setTimeout(tips, k === 'transform' && from === 'make' ? 1100 : 420); }
  RV.go = go; RV.screen = () => screen;
  function open(id){ if(!installed(id)){ modsOff = modsOff.filter(x => x !== id); modsApply(); } const c = $(id); if(!c) return; if(!c.classList.contains('open')) c.querySelector(':scope > .tab-toggle').click(); }
  RV.open = open; RV.linked = () => linked();
  /* a mod chosen in the list is always a new link of the chain, with its settings as they come; a mod touched in the chain opens that link */
  function addMod(id){ const m = MODHOST.card[id]; if(m && m.steps) STK.again(m.id); mixFor(null); open(id); setTimeout(() => mixFor(m), 60); }
  RV.add = addMod; function openLink(s){ if(s.id === 'crop'){ RV.cropOpen(!!s.first, s); return; } const m = MODHOST.all.find(z => z.id === s.id); if(s.id === 'doodle' && s !== STK.list[STK.list.length - 1]){ toast(T('This drawing is under other mods. Slide it to the end to change it.')); return; } STK.use(s.uid); open(m.card); setTimeout(() => mixFor(m), 60); }
  /* "how much": every link lets the picture under it shine through */
  const mix = el('label', 'rv-mix'), mixR = el('input'), mixV = el('b'); mixR.type = 'range'; mixR.min = 10; mixR.max = 100; mixR.step = 5; mix.append(el('span', '', 'How much'), mixR, mixV); let mixT = 0; mixR.addEventListener('input', () => { mixV.textContent = mixR.value + '%'; clearTimeout(mixT); mixT = setTimeout(() => { const m = isOpen() && MODHOST.card[isOpen().id], s = m && STK.at(m.id); if(s) STK.mix(s.uid, +mixR.value); }, 60); });
  function mixFor(m){ if(!m || !['mirror', 'sketch', 'pixel', 'decoupage', 'mask', 'diy', 'thermocolor'].includes(m.id)){ mix.remove(); return; } const c = $(m.card), b = c && c.querySelector(':scope > .tab-body'), s = STK.at(m.id); if(!b) return; mixR.value = s && s.mix !== undefined ? s.mix : 100; mixV.textContent = mixR.value + '%'; if(mix.parentNode !== b) b.append(mix); }

  addEventListener('keydown', e => { if(e.key !== 'Escape') return; if(sheetOpen()) shut(); else if(RV.moment() && RV.moment().preview) RV.momentClose(); });

  /* ---------- 1. the first screen: src/app/shell/wheel.js ---------- */
  const paintMake = () => RV.wheel.paint();
  RV.pickMake = id => { fromMake = true; at('transform'); RV.tipHide(); seenSrc = fromSrc = src; open(id); };
  RV.repaint = () => { if(screen === 'make') paintMake(); };

  /* ---------- 2. TRANSFORM: pick ---------- */
  function picker(){ if(!src){ go('make'); return; } RV.tipDone('pick'); RV.tipDone('more'); let pic = null; try{ pic = STK.result(360); }catch(_){} const f = id => { shut(); addMod(id); }, used = id => { const m = MODHOST.card[id]; return m ? STK.list.filter(s => s.id === m.id).length : 0; };
    sheet('rvPick', 'Pick a mod', b => { const all = MODS.filter(m => m.cat === 'transform'), have = all.filter(m => installed(m.id)).sort((p, q) => STARTER.mods.indexOf(p.id) - STARTER.mods.indexOf(q.id)), rest = all.filter(m => !installed(m.id)).concat(MODS.filter(m => m.cat === 'diy')); const g = el('div', 'rv-grid'), cards = have.concat(rest).map((m, i) => { const c = card(m, pic, f, i); const n = used(m.id); if(n){ c.classList.add('used'); c.append(el('em', '', '×' + n)); } return c; }); g.append(...cards); b.append(el('p', 'rv-sub', 'This is your picture with each one. Use the same one as often as you like.'), g); lazy(cards); }); }
  RV.picker = picker;

  /* ---------- 2. TRANSFORM: arrange ---------- */
  const row = el('div', 'rv-row'), line = el('div', 'rv-line'), add = el('button', 'rv-add', '', picker); add.id = 'rvAdd'; add.append(ico(I.plus, 28), el('span', '', 'Add a mod'));
  const from = el('button', 'rv-end rv-photo', '', () => swap()), look = el('button', 'rv-end rv-look', '', () => open('tabLookCard')); from.append(el('canvas'), el('span', '', 'Photo')); look.append(el('canvas'), el('span', '', 'Look')); look.title = 'How the dots are made. Always the last one.';
  const tools = el('div', 'rv-tools'), tool = (icon, name, f) => { const b = el('button', '', '', f); b.append(ico(I[icon], 21), el('span', '', name)); tools.append(b); return b; }; const cropB = tool('crop', 'Crop', () => RV.cropOpen()); tool('turn', 'Turn', () => $('btnRot').click()); tool('mirror', 'Mirror', () => $('btnFlip').click()); const orient = tool('paper', 'Label', () => $('btnOrient').click()), eyeB = tool('eye', 'Without dots', () => { $('btnLiveFx').click(); });
  line.append(row, add); arr.append(tools, from, line, look);
  /* another picture, with or without the mods */
  function swap(){ RV.kit.sheet('rvSwap', 'Another picture', b => { let keep = STK.list.length > 0; if(keep){ const k = el('button', 'rv-switch', '', () => { keep = !keep; k.setAttribute('aria-checked', String(keep)); }), d = el('span'); k.setAttribute('role', 'switch'); k.setAttribute('aria-checked', 'true'); d.append(el('b', '', 'Keep my mods'), el('small', '', 'The new picture goes through the same chain')); k.append(d, el('i')); b.append(k); }
      const go1 = f => () => { shut(); STK.keep = keep; f(); setTimeout(() => { if(!stream && !asking && screen === 'transform') STK.keep = STK.keep && document.hidden === true; }, 120000); }, it = (i, n, f) => { const x = el('button', 'rv-item', '', f); x.append(ico(I[i]), el('b', '', n)); return x; };
      b.append(it('photo', 'Gallery', go1(() => $('fLib').click())), it('camera', 'Camera', go1(() => RV.live(null))), it('paper', 'Roll', go1(() => { STK.keep = false; rollFull(true); }))); }); }
  let sig = '', drag = null; const idOf = new WeakMap(); let idn = 0; const oid = o => { if(!o) return 0; if(!idOf.has(o)) idOf.set(o, ++idn); return idOf.get(o); };
  const into = (b, c, w) => { const o = b.querySelector('canvas'), k = small(c, w, w); o.replaceWith(k); };
  function arrange(){ if(drag) return; const L = STK.list, v = $('view'), s = L.map(q => q.uid + (q.off ? '-' : '') + oid(q.out)).join() + '|' + oid(src && src.el) + '|' + oid(last); if(s === sig) return; const grew = row.children.length < L.length; sig = s;
    row.replaceChildren(...L.map((q, i) => { const m = q.id === 'crop' ? {name: 'Crop'} : MODHOST.all.find(z => z.id === q.id), name = m.name.replace(/^\W+/u, ''), t = el('div', 'rv-step' + (q.off ? ' off' : '')), p = el('button', 'rv-step-p', '', () => { if(!p._moved) openLink(q); }); t.dataset.i = i; t.setAttribute('role', 'group'); t.setAttribute('aria-label', (i + 1) + ' ' + T(name));
        let pic = null; try{ pic = STK.pic(i); }catch(_){} p.append(small(pic, 116, 116), el('i', '', String(i + 1)), el('span', '', name)); p.setAttribute('aria-label', T(name) + ': ' + T('change it. Arrow keys move it.')); grabbing(t, p, i);
        p.addEventListener('keydown', e => { const d = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if(d && STK.move(i, i + d)){ e.preventDefault(); sig = ''; arrange(); const n = row.children[i + d]; if(n) n.firstChild.focus(); } });
        const on = btn('rv-eye', q.off ? 'off' : 'eye', q.off ? 'Switch on' : 'Switch off', () => { STK.turnAt(i, q.off); sig = ''; arrange(); }); on.setAttribute('aria-pressed', String(!q.off)); const no = btn('rv-no', 'x', 'Take it away', () => { STK.removeAt(i); sig = ''; arrange(); toast(T(name) + ' · ↶ ' + T('brings it back')); }); const f = el('div', 'rv-step-f'); f.append(on, no); t.append(p, f); return t; }));
    arr.classList.toggle('has', L.length > 0); arr.classList.toggle('hascrop', L.some(q => q.id === 'crop')); cropB.setAttribute('aria-pressed', String(L.some(q => q.id === 'crop'))); { const b = STK.list.length && STK.base ? STK.first || STK.base.el : src && src.el; if(b) into(from, b, 116); const z = Math.min(v.width, v.height, 76), k = RV.cv(z, z); k.getContext('2d').drawImage(v, Math.max(0, (v.width - z) / 2), Math.max(0, (v.height - z) * .4), z, z, 0, 0, z, z); look.querySelector('canvas').replaceWith(k); }
    row.classList.toggle('fits', line.scrollWidth <= line.clientWidth + 2); if(grew) line.scrollLeft = 9999; }
  /* hold a mod and slide it: the others make room, the picture is made again in the new order as soon as you cross one */
  function grabbing(t, p, i0){ let sx = 0, id = null, hold = 0, can = false; const begin = () => { drag = {i: i0, w: t.offsetWidth + 8}; p._moved = true; try{ p.setPointerCapture(id); }catch(_){} t.classList.add('drag'); RV.tipDone('order'); };
    p.addEventListener('pointerdown', e => { if(e.button) return; sx = e.clientX; id = e.pointerId; p._moved = false; can = e.pointerType !== 'touch' || row.classList.contains('fits'); clearTimeout(hold); if(!can && STK.list.length > 1) hold = setTimeout(() => { if(id === null) return; can = true; begin(); try{ navigator.vibrate && navigator.vibrate(12); }catch(_){} }, 260); });
    p.addEventListener('touchmove', e => { if(drag && e.cancelable) e.preventDefault(); }, {passive: false});
    p.addEventListener('pointermove', e => { if(id !== e.pointerId) return; const d = e.clientX - sx; if(!drag){ if(Math.abs(d) < 7) return; if(!can){ clearTimeout(hold); return; } if(STK.list.length < 2) return; begin(); }
      const all = [...row.children], to = Math.max(0, Math.min(all.length - 1, i0 + Math.round(d / drag.w))); t.style.transform = 'translateX(' + d + 'px) rotate(-3deg) scale(1.06)'; all.forEach((q, k) => { if(q !== t) q.style.transform = k > i0 && k <= to ? 'translateX(-' + drag.w + 'px)' : k < i0 && k >= to ? 'translateX(' + drag.w + 'px)' : ''; });
      if(to !== drag.i){ const a = drag.i; drag.i = to; cancelAnimationFrame(drag.raf); drag.raf = requestAnimationFrame(() => STK.move(a, to)); } });
    const end = e => { if(id !== e.pointerId) return; id = null; clearTimeout(hold); if(!drag) return; drag = null; sig = ''; setTimeout(() => { arrange(); setTimeout(() => { p._moved = false; }, 50); }, 0); }; p.addEventListener('pointerup', end); p.addEventListener('pointercancel', end); }
  RV.changed = () => { sig = ''; tick(); setTimeout(tips, 300); };

  /* ---------- the camera: its own screen, only for taking the picture ---------- */
  let camOpen = false, camSrc = null, mode = null; const MODE = [[null, 'Photo'], ['booth', 'Photobooth'], ['scan', 'Scanline']], modes = el('div', 'rv-modes'); modes.setAttribute('role', 'tablist');
  const setMode = k => { mode = k; capPanel(null); if(k) capPanel(k); body.dataset.cam = k || 'photo'; modes.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b._k === k))); stageSize.set(stageSize.get()); };
  MODE.forEach(([k, n]) => { const b = el('button', '', n, () => { if(!body.classList.contains('rv-run')) setMode(k); }); b.setAttribute('role', 'tab'); b._k = k; modes.append(b); });
  RV.live = k => { shut(); preFx = betaFx = null; body.classList.remove('rv-run'); camOpen = true; camSrc = src; gone = Date.now() + 400; RV.tipHide(); body.classList.add('rv-cam'); setMode(k || null); if(!stream) startCam(false, false); tick(); };
  const leave = () => { camOpen = false; STK.keep = false; body.classList.remove('rv-cam', 'rv-run'); stopCam(); capPanel(null); go(screen, true); };
  /* the shutter does what is chosen: one photo, the photobooth or the scanline (a second touch ends the scan) */
  const shot = el('button', 'rv-shot', '', () => { const run = body.classList.contains('rv-run'); if(mode === 'booth'){ if(!run){ body.classList.add('rv-run'); $('btnBooth').click(); } } else if(mode === 'scan'){ body.classList.add('rv-run'); $('btnScan').click(); } else $('btnShot').click(); }); shot.setAttribute('aria-label', 'Take the photo'); shot.append(el('i'));
  const closeB = btn('rv-round rv-cam-x', 'x', 'Close the camera', leave), flipB = btn('rv-round rv-cam-flip', 'flip', 'Flip the camera', () => $('btnFlipLive').click()); const dotsB = el('button', 'rv-cam-fx', '', () => { $('btnLiveFx').click(); dots1(); }), dots1 = () => { dotsB.textContent = liveFx ? 'Dots on' : 'Dots off'; dotsB.setAttribute('aria-pressed', String(liveFx)); }; dots1(); cam.append(closeB, dotsB, modes, shot, flipB);

  /* ---------- 3. PRINT ---------- */
  const noteBox = el('div', 'rv-note'), findB = el('button', 'rv-big pink', '', () => press()), pv = el('div', 'rv-pv'), who = el('div', 'rv-who'), papers = el('div', 'rv-papers'), less = el('div', 'rv-less'); findB.id = 'rvGo'; pv.id = 'rvPv'; noteBox.append($('printerNote'), $('heatNote'));
  const watch = el('button', 'rv-mid', 'No printer? Watch it come out', () => { if(last) RV.momentOpen(last.view || last, true); }), keep = btn('rv-round', 'save', 'Keep it in my Roll', () => { $('btnSaveRoll').click(); toast('🎞 ' + T('In your Roll')); }), share = btn('rv-round', 'share', 'Share the picture', () => $('btnSave').click()); less.append(watch, keep, share); $('exportMenu') && print.append($('exportMenu'));
  const noteTc = el('p', '', 'Thermocolor: one black print for each ink.'); noteTc.hidden = true; noteBox.append(noteTc);
  const linked = () => !!(dev && dev.gatt && dev.gatt.connected), ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); let looking = false, psig = '';
  { const c0 = connect; connect = async function(){ looking = true; tick(); try{ return await c0.apply(this, arguments); } finally { looking = false; tick(); } }; }
  const canBT = () => !!navigator.bluetooth || !!navigator.serial;
  function paintPrint(){ const v = $('view'), c = RV.cv(v.width, v.height); c.getContext('2d').drawImage(v, 0, 0); pv.replaceChildren(); if(src && last){ pv.append(c); c.setAttribute('role', 'img'); c.setAttribute('aria-label', T('Your print')); } else pv.append(el('p', '', 'Nothing to print yet')); psig = ''; paintWho(); }
  const paperOf = () => labelLock ? ((paperCurrent() || {}).id || 'custom') : 'roll';
  function paintWho(){ const on = linked(), ready = printerReady(), s = [on, ready, looking, dev && dev.name, paperOf(), $('batTxt').textContent, overheated, !!last, $('printerModel').value, labelLock && labelLock.src].join('|'); if(s === psig) return; psig = s;
    who.replaceChildren(); const txt = el('div'); who.className = 'rv-who' + (ready ? ' on' : ''); who.append(RV.pal(overheated ? 'hot' : ready ? 'proud' : looking ? 'wow' : canBT() ? 'sleepy' : 'sad'), txt);
    if(overheated) txt.append(el('b', '', 'Too hot'), el('span', '', 'The printer needs a rest. A minute or two.')); else if(ready){ const b = $('batTxt').textContent; txt.append(el('b', '', dev.name || 'Your printer'), el('span', '', 'Ready')); if(/\d/.test(b)) txt.lastChild.append(document.createTextNode(' · 🔋 ' + b)); const off = el('button', 'rv-link', 'Disconnect', () => $('btnConnect').click()); who.append(off); }
    else if(on) txt.append(el('b', '', dev.name || 'A printer'), el('span', '', 'FOTITAS does not know this one yet. Look below.')); else if(looking) txt.append(el('b', '', 'Looking for it…'), el('span', '', 'Choose your printer in the list.'));
    else if(!canBT()) txt.append(el('b', '', 'This browser cannot talk to printers'), el('span', '', ios ? 'On iPhone, open this page in the app Bluefy.' : 'Open this page in Chrome.')); else txt.append(el('b', '', 'No printer yet'), el('span', '', 'Turn it on and keep it close.'));
    papers.replaceChildren(el('b', '', 'Paper inside')); const drv = $('printerModel').value, md = typeof modelOf === 'function' ? modelOf(drv) : null, kind = !ready ? 'def' : drv === 'dq' ? 'dq' : md && md.w && md.w <= 128 ? 'niimbotD' : drv === 'niimbot' ? 'niimbotB' : drv === 'm110' ? 'm110' : 'def', cur = paperOf(), fixed = labelLock && labelLock.src === 'printer', box = el('div', 'rv-chips'), chip = (n, v, f) => { const b = el('button', '', n, f); b.setAttribute('aria-pressed', String(cur === v)); b.disabled = fixed && cur !== v; box.append(b); return b; }, use = p => () => { paperApply(p); setTimeout(() => { psig = ''; paintPrint(); }, 60); };
    chip('Roll', 'roll', use(null)); const L = PAPER_CLASSIC[kind].map(paperById).filter(Boolean); if(labelLock && !L.some(p => p.id === cur)) chip(labelLock.wMm + ' × ' + labelLock.hMm, cur, () => {}); L.forEach(p => chip((p.s === 'round' ? '⌀ ' + p.w : p.w + ' × ' + p.h), p.id, use(p))); chip('Other', 'x', () => open('tabPaperCard')); papers.append(box);
    noteTc.hidden = !STK.any('thermocolor'); findB.textContent = overheated ? 'Let it cool down' : ready ? 'Print' : on ? 'Try another printer' : looking ? 'Looking…' : canBT() ? 'Find my printer' : 'Copy the link'; findB.disabled = overheated || looking || (ready && !last); watch.hidden = ready || !last; keep.disabled = share.disabled = !last; }
  function press(){ if(printerReady()){ RV.print(); return; } if(!canBT()){ const u = location.href.split('#')[0]; navigator.clipboard ? navigator.clipboard.writeText(u).then(() => toast(T('Link copied. Open it in Bluefy or Chrome.')), () => prompt(T('The link'), u)) : prompt(T('The link'), u); return; } if(linked()){ $('btnConnect').click(); return; } window.__btIntent = 'connect'; connect(); }
  RV.print = () => { if(!printerReady()){ go('print', true); return; } $('btnPrint').click(); };
  /* the choices of the old top bar: the kind of printer by hand, every Bluetooth device in the list, and help */
  const more = el('details', 'rv-pmore'); { const m = $('printerModel'), all = $('bleAll'), lab = el('label'), sw = el('button', 'rv-switch', '', () => { all.click(); sync(); }), d = el('span'), sync = () => sw.setAttribute('aria-checked', String(all.checked)); lab.append(el('span', '', 'Kind of printer'), m); m.addEventListener('change', () => { psig = ''; }); sw.setAttribute('role', 'switch'); d.append(el('b', '', 'Show every Bluetooth device'), el('small', '', 'If yours is not in the list')); sw.append(d, el('i')); all.hidden = true; more.append(el('summary', '', 'My printer does not show up'), lab, sw, all, el('button', 'rv-mid', 'Connect it step by step', () => open('tabPrinterWizCard'))); more.addEventListener('toggle', sync); sync(); }
  print.prepend(pv, noteBox, who, papers, findB, less, more);
  /* the moment: opened by the real print job, closed by it */
  { const p0 = doPrint; doPrint = async function(m){ const show = screen === 'print' && m && m.mono && !isOpen() && !isPrintingSessionActive && !overheated; if(show) RV.momentOpen(m.view || m, false); let ok = false; try{ ok = await p0.apply(this, arguments); }finally{ if(show) RV.momentEnd(ok !== false && !streamAbort && linked()); } return ok; }; }
  const mini = el('div', ''); mini.id = 'rvMini'; { const t = el('span'), s = el('button', '', 'Stop', () => { $('btnMasterStop').click(); toast('⏹ ' + T('Stopped')); }); mini.append(t, s); mini.hidden = true; }
  function follow(){ const busy = isPrintingSessionActive || printing, t = $('info').textContent, m = RV.moment(), p = /^Printing\D*(\d+)%/.exec(t), c = /(?:cooling ~|Resting )(\d+)/.exec(t);
    if(m && !m.preview && busy){ if(c) RV.momentSet({rest: true, note: T('Cooling down') + ' · ' + c[1] + ' s'}); else if(p) RV.momentSet({rest: false, p: +p[1] / 100, note: T('Printing')}); else RV.momentSet({p: Math.min(.12, (performance.now() - m.t0) / 40000)}); }
    mini.hidden = !busy || !!m; if(!mini.hidden) mini.firstChild.textContent = c ? T('Cooling down') + ' · ' + c[1] + ' s' : T('Printing') + (p ? ' ' + p[1] + '%' : ''); }

  /* ---------- an open mod: one big Done ---------- */
  const done = el('button', 'rv-big pink', 'Done', () => { const c = isOpen(); if(c) c.querySelector(':scope > .tab-toggle').click(); }); done.id = 'rvDone';
  { const h = $('blkHead'), u = btn('blk-u', 'undo', 'Undo', () => $('btnUndo').click()), r = btn('blk-u', 'redo', 'Redo', () => $('btnRedo').click()), q = btn('blk-u', 'help', 'What does it do?', () => { const c = isOpen(); if(c) helpOpen(c.id); }), z = btn('blk-u blk-z', 'search', 'Zoom', () => $('btnAdj').click()); const ck = btn('blk-u blk-cook', 'plus', 'Cook: put this picture on the page', () => $('btnCook').click()); h.append(ck, z, u, r, q); RV.headSync = () => { u.disabled = $('btnUndo').disabled; r.disabled = $('btnRedo').disabled; const c = isOpen(); q.hidden = !(c && HELP[c.id]); }; }

  /* ---------- who is where ---------- */
  RV.stageH = (c, over, under) => { if(innerWidth > innerHeight && innerHeight <= 520) return 0; const T0 = 58, F = 70; if(c){ const wide = /^tab(Doodle|Pixel|Mask|Booklet)Card$/.test(c.id); return Math.max(120, (innerHeight - under - 12) * (wide ? .6 : .5) - over - 24); } if(camOpen) return Math.max(140, innerHeight - 64 - 190 - over); return Math.max(120, innerHeight - T0 - F - 204 - over - 22); };
  /* the white paper around the picture (shell.css #paperSheet) needs its room too */
  { const w0 = stageW, h0 = stageMaxH; stageW = () => w0() - 12; stageMaxH = () => Math.max(60, h0() - 20); }
  /* the phone may ask "may I use the camera?" first, and the booth restarts the camera: that is not "no camera" */
  let asking = 0, gone = 0; { const s0 = startCam; startCam = async function(){ asking++; try{ const r = await s0.apply(this, arguments); if(r === false && !stream) toast(T('The camera did not open. Allow it in your browser, or use Gallery.')); return r; } finally { asking--; gone = Date.now(); tick(); } }; }
  function tick(){ const m = isOpen(), live = !!stream || asking > 0; if(live) gone = Date.now(); if(stream && !m && !camOpen){ camOpen = true; camSrc = src; setMode(null); }
    if(camOpen && !live && Date.now() - gone > (body.classList.contains('rv-run') ? 2500 : 200)){ const got = src && src !== camSrc; camOpen = false; body.classList.remove('rv-cam', 'rv-run'); capPanel(null); if(got) seenSrc = src; go(got || screen !== 'make' ? 'transform' : 'make', true); return; }
    const s = camOpen && !m; flow.classList.toggle('long', LANG !== 'en'); if(body.classList.contains('rv-cam') !== s){ body.classList.toggle('rv-cam', s); stageSize.set(stageSize.get()); } if(!m && screen === 'transform' && !s && !src){ go('make'); return; } $('mainStageCard').classList.toggle('has', !!src || s);
    if(screen === 'transform' && !m && !s) arrange(); if(screen === 'print') paintWho(); flow.querySelector('[data-k=print]').classList.toggle('ready', !!src); flow.querySelector('[data-k=transform]').classList.toggle('ready', !!src); pill.classList.toggle('on', linked()); { const t = linked() ? (dev.name || 'Printer') : 'No printer', n = pill.lastChild; if(n._t !== t){ n._t = t; n.textContent = t; pill.setAttribute('aria-label', T(t)); } } undoB.disabled = $('btnUndo').disabled; redoB.disabled = $('btnRedo').disabled; orient.hidden = $('btnOrient').hidden; eyeB.setAttribute('aria-pressed', String(viewRaw)); if(m) RV.headSync(); RV.tipPlace(); }
  let camWas = false;
  function tips(){ if(sheetOpen() || RV.moment() || document.querySelector('.rv-intro') || isOpen() || body.classList.contains('roll-open') || stream) return; if(screen === 'make') RV.tip('wheel', RV.wheel.box, 'Turn me!', 'happy');
    else if(screen === 'transform' && src){ const n = STK.list.length; if(!n) RV.tip('pick', add, 'Here is your picture. Now pick a mod!', 'wow'); else if(n > 1) RV.tip('order', row, 'Hold one and slide it. The picture follows.', 'wink') || RV.tip('toprint', flow.querySelector('[data-k=print]'), 'Happy? Print it!', 'proud'); else RV.tip('more', add, 'Put another one on top!', 'happy') || RV.tip('toprint', flow.querySelector('[data-k=print]'), 'Happy? Print it!', 'proud'); } }
  /* a new picture, from wherever it comes (gallery, camera, Roll, community): on to TRANSFORM */
  { const d0 = draw; draw = function(){ const r = d0.apply(this, arguments); if(src && src !== seenSrc && !STK.mute){ const first = screen === 'make'; seenSrc = src; if(camOpen){ if(!stream) tick(); } else if(first && !isOpen()) go('transform'); } return r; }; }
  { const l0 = loadRollItem; loadRollItem = async function(){ const r = await l0.apply(this, arguments); if(screen !== 'transform' && !isOpen() && src) go('transform'); return r; }; }
  $('fLib').addEventListener('change', () => { preFx = betaFx = null; }, true);   /* a new picture starts without the mods of the one before */
  let openWas = null; const seeMods = new MutationObserver(() => { const m = isOpen(); if(m === openWas) return; const was = openWas; openWas = m; if(m){ RV.tipHide(); shut(); if(screen !== 'transform' && m.id !== 'tabModCard' && m.id !== 'tabPaperCard' && m.id !== 'tabPrinterWizCard')at('transform'); } else if(was){ sig = ''; if(screen === 'print') paintPrint(); else if(screen === 'make') paintMake(); else if((!src && !stream && !asking) || (fromMake && src === fromSrc && !stream)) go('make'); fromMake = false; setTimeout(() => { tick(); tips(); }, 380); } }); ['tabGrid', 'lfGrid'].forEach(i => seeMods.observe($(i), {subtree: true, attributes: true, attributeFilter: ['class']}));
  setInterval(() => { if(document.hidden) return; follow(); tick(); if(camWas !== !!stream){ camWas = !!stream; stageSize.set(stageSize.get()); if(!stream) setTimeout(tips, 500); } }, 200);

  const turn = el('div', 'rv-turn'); turn.append(RV.pal('wow'), el('p', '', 'Hold me upright, please.')); body.append(turn);
  body.append(top, make, print, arr, cam, flow, done, mini); body.classList.add('rv'); { const o = $('obOv'); if(o) o.remove(); } $('acctOverlay').hidden = true;
  try{ if(!localStorage.getItem('fotitaUser')) localStorage.setItem('fotitaGuest', '1'); }catch(_){}
  obShow = function(){}; go(src ? 'transform' : 'make'); root.classList.remove('rv-wait');
  let first = false; try{ first = !localStorage.getItem('fotitasIntro2'); }catch(_){} if(first) RV.intro(); else setTimeout(tips, 700);
}
