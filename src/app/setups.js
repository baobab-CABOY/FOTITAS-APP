'use strict';
/* PRINTER SETUPS (owner, 2026-12-30): "save the settings you made for a printer, use it for this printer but also others, saved into your fotitas account".
   1. Everything in Paper & labels > Adjust belongs to one printer (by Bluetooth name). The sliders of tune.js always did; the label ones (move, safe margin, turn) were shared by all printers and now belong to one too.
      A new printer starts at 0. A printer that already had a paper choice keeps the values it was used with.
   2. A setup = those settings + the paper, under a name. It can be used on any printer. Kept in the browser and in the account (settings.data: no database change).
   3. Back to normal, at the top: all settings of this printer to their start values; the same button undoes it.
   Plain script, after tune.js, paper.js and wide-label.js. */
{
  const S = window.tuneStore, POS = 'fotitasLabelPos', SET = 'fotitasSetups', T = s => (window.__i18n ? window.__i18n.tr(s) : s);
  const get = (k, d) => { try{ return JSON.parse(localStorage.getItem(k)) || d; }catch(_){ return d; } }, put = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch(_){ return false; } };
  const soon = () => { try{ acctSettingsSoon(); }catch(_){} }, num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
  const el = (t, c, x) => { const e = document.createElement(t); if(c) e.className = c; if(x) e.textContent = x; if(t === 'button') e.type = 'button'; return e; };

  let undo = null;
  /* ---- 1. label settings of one printer ---- */
  const start = () => ({nx: 0, ny: 0, bleed: S.model().page ? 0 : 1, orient: 'P'}), posNow = () => ({nx: +$('labelNudgeX').value || 0, ny: +$('labelNudgeY').value || 0, bleed: +LBL.bleed || 0, orient: LBL.orient === 'L' ? 'L' : 'P'});
  const clean = p => { const d = start(); p = p || {}; return {nx: num(p.nx, -10, 10, d.nx), ny: num(p.ny, -10, 10, d.ny), bleed: num(p.bleed, 0, 5, d.bleed), orient: p.orient === 'L' ? 'L' : 'P'}; };
  if(!localStorage.getItem('fotitasLabelPosOld')) put('fotitasLabelPosOld', posNow());   /* the one shared set of older versions */
  const keepPos = () => { const n = S.name(); if(!n || window.__lpTest) return; const a = get(POS, {}); a[n] = Object.assign(posNow(), {t: Date.now()}); put(POS, a); soon(); };
  function setPos(p){ p = clean(p); $('labelNudgeX').value = p.nx; $('labelNudgeY').value = p.ny; LBL.bleed = p.bleed; LBL.orient = p.orient; lblSave(); const a = $('lnxv'), b = $('lnyv'); if(a) a.textContent = p.nx; if(b) b.textContent = p.ny; }
  const redraw = () => { try{ lpLoad(); }catch(_){} tuneShow(); render(); if(src) schedule(); };
  /* on connecting, also a printer that reports its own label and is not asked about paper (Niimbot) */
  function restore(){ const n = dev && dev.name; if(!n) return; const a = get(POS, {}); let p = a[n];
    if(!p){ p = !!paperRead('fotitasPaperSet:' + n) && !S.model().page ? get('fotitasLabelPosOld', null) : null;   /* TSPL printers (V1.10.2) start fresh: their old values were made against the wrong position */
      p = Object.assign(clean(p), {t: 0}); a[n] = p; put(POS, a); }   /* t 0 = nobody chose it: the account wins */
    undo = null; if(JSON.stringify(posNow()) !== JSON.stringify(clean(p))){ setPos(p); redraw(); } else render(); }
  { const pick = autoPickModel; autoPickModel = function(){ const r = pick.apply(this, arguments); restore(); return r; }; }
  { const ask = askPaper; askPaper = function(){ const r = ask.apply(this, arguments); tuneShow(); render(); return r; }; }
  /* the two sliders are not part of a picture or of the account's old form any more: they would move the labels of whatever printer is connected */
  { const no = f => { f = Object.assign({}, f); delete f.labelNudgeX; delete f.labelNudgeY; return f; }, af = applyForm; applyForm = function(f, ...r){ return af.call(this, f ? no(f) : f, ...r); }; FORM_SKIP.add('labelNudgeX').add('labelNudgeY'); }
  ['labelNudgeX', 'labelNudgeY', 'lpBleed'].forEach(id => $(id).addEventListener('input', () => setTimeout(keepPos, 0)));
  document.querySelectorAll('.lp-orient .pill').forEach(b => b.addEventListener('click', () => setTimeout(keepPos, 0))); $('btnOrient').addEventListener('click', () => setTimeout(keepPos, 0));
  $('tuneBox').addEventListener('input', () => { undo = null; render(); soon(); }); ['input', 'click'].forEach(e => $('lpLabelOnly').addEventListener(e, () => { undo = null; render(); })); $('lpLight').addEventListener('input', () => { undo = null; render(); });

  /* ---- 2. setups ---- */
  const drv = () => $('printerModel').value, light = () => lighterFor(drv()), setLight = v => { const a = get('fotitasLighter', {}); if(v) a[drv()] = num(v, 0, 100, 0); else delete a[drv()]; put('fotitasLighter', a); };
  const paperNow = () => labelLock ? {w: labelLock.wMm, h: labelLock.hMm, s: LBL.shape || 'rect', r: LBL.rad || 0, spine: LBL.spine || 0, al: LBL.al || '', sen: $('labelMedia').value === 'mark' ? 'mark' : 'gap', rw: LBL.rollW || 58} : {roll: LBL.rollW || 58};
  const snap = () => ({tune: Object.assign({}, S.get()), pos: posNow(), light: light(), paper: paperNow()});
  const MACHINE = ['receipt', 'swap'];   /* what the printer is, not a taste: never travels with a setup */
  function use(v, back){
    const own = S.get() || {}, tune = {}; Object.entries(v.tune || {}).forEach(([k, x]) => { if(/^[a-z]{1,10}$/.test(k) && (typeof x === 'boolean' || (typeof x === 'number' && isFinite(x)))) tune[k] = x; });
    if(!back) MACHINE.forEach(k => { delete tune[k]; if(typeof own[k] === 'boolean') tune[k] = own[k]; });
    S.write(Object.keys(tune).length ? tune : null); setLight(+v.light || 0);
    const p = v.paper; if(p && p.roll){ LBL.rollW = num(p.roll, 10, 220, 58); lblSave(); paperApply(null); } else if(p && p.w >= 5 && p.w <= 120 && p.h >= 5 && p.h <= 400){ LBL.rollW = num(p.rw, 10, 220, 58); paperApply(p); }
    if(back && v.zoom){ [LBL.zoom, LBL.panX, LBL.panY] = v.zoom; lblSave(); }
    setPos(v.pos); keepPos(); redraw(); soon();
  }
  const list = () => { const a = get(SET, []); return Array.isArray(a) ? a.filter(x => x && typeof x.id === 'string') : []; }, live = () => list().filter(x => !x.gone && x.v);
  const store = a => { const ok = put(SET, a.sort((x, y) => (y.t || 0) - (x.t || 0)).slice(0, 60)); render(); return ok; };
  const need = () => { if(S.name()) return true; toast(T('Connect the printer first.')); return false; };

  /* ---- 3. the box at the top ---- */
  const box = $('tuneTop'), back = el('button', 'pill', 'Back to normal'), row = el('div', 'row'), title = el('p', 'label', 'My setups'); back.id = 'tuneReset'; row.id = 'setupRow';
  const first = el('div', 'row'); first.append(back); box.append(first, title, row);
  back.addEventListener('click', () => { if(!need()) return;
    if(undo && undo.n === S.name()){ const v = undo.v; undo = null; use(v, true); return; }
    const v = Object.assign(snap(), {paper: null, zoom: [LBL.zoom, LBL.panX, LBL.panY]}); S.write(null); setLight(0); setPos(null); keepPos(); Object.assign(LBL, {zoom: 1, panX: .5, panY: .5}); lblSave(); undo = {n: S.name(), v}; redraw(); });
  function render(){
    back.textContent = T(undo && undo.n === S.name() ? 'Undo Back to normal' : 'Back to normal'); row.replaceChildren();
    const add = el('button', 'pill', '＋ ' + T('Save this setup')); add.id = 'setupAdd'; add.addEventListener('click', () => { if(!need()) return;
      const n = prompt(T('Name of this setup'), S.name() + (labelLock ? ' ' + labelLock.wMm + '×' + labelLock.hMm : '')); if(n === null) return;
      const ok = store([{id: 's' + Date.now().toString(36), n: String(n).trim().slice(0, 32) || S.name(), t: Date.now(), v: snap()}, ...list()]); if(!ok){ toast(T('This browser has no room left: nothing was saved.')); return; } soon(); toast('💾 ' + T('Saved:') + ' ' + (live()[0] || {}).n); }); row.append(add);
    live().forEach(x => { const w = el('span', 'my-look'), b = el('button', 'pill', '🖨 ' + String(x.n).slice(0, 32)), d = el('button', 'pill my-look-x', '✕'); b.dataset.setup = x.id;
      b.addEventListener('click', () => { if(!need()) return; undo = null; use(x.v); toast('🖨 ' + x.n); }); d.setAttribute('aria-label', T('Delete') + ' ' + x.n);
      d.addEventListener('click', () => fotiAsk('🗑 ' + x.n, T('Delete this saved setup?'), [['🗑 ' + T('Delete'), () => { store(list().map(y => y.id === x.id ? {id: y.id, gone: true, t: Date.now()} : y)); soon(); }, 'danger'], [T('Cancel')]]));
      w.append(b, d); row.append(w); });
  }
  /* account: for each setup and each printer the newest wins; a deleted setup stays deleted.
     OWNER = whose settings lie in this browser. Another person who signs in never sees or uploads them: they are put aside and come back with their owner */
  { const OWNER = 'fotitasSetupsOf', ALL = [SET, POS, 'fotitasTune'], who = () => (ACCT.user && ACCT.user.key) || '', owner = () => paperRead(OWNER) || '';
    const _s = acctSettings; acctSettings = function(){ const o = _s.apply(this, arguments); if(owner() && owner() !== who()) return o; o.setups = list(); o.printerTune = S.all(); o.printerPos = get(POS, {}); return o; };
    const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, time = x => +(x && x.t) || 0;
    const mix = (mine, theirs) => { const o = Object.assign({}, mine); Object.entries(obj(theirs)).forEach(([k, v]) => { if(v && typeof v === 'object' && k !== '__proto__' && (!o[k] || time(v) > time(o[k]))) o[k] = v; }); return o; };
    const change = () => { const w = who(), o = owner(); if(!w || w === o) return;
      if(o){ put('fotitasSetupsAside:' + o, ALL.map(k => localStorage.getItem(k))); const mine = get('fotitasSetupsAside:' + w, []); ALL.forEach((k, i) => { if(mine[i]) localStorage.setItem(k, mine[i]); else localStorage.removeItem(k); }); }
      try{ localStorage.setItem(OWNER, w); localStorage.removeItem('fotitasSetupsAside:' + w); }catch(_){} };
    const take = st => { try{ change(); }catch(_){} if(st){ if(Array.isArray(st.setups)){ const m = new Map(list().map(x => [x.id, x])); st.setups.forEach(x => { if(x && typeof x.id === 'string' && (!m.has(x.id) || time(x) > time(m.get(x.id)))) m.set(x.id, x); }); store([...m.values()]); }
        S.put(mix(S.all(), st.printerTune)); put(POS, mix(get(POS, {}), st.printerPos)); }
      if(dev && dev.gatt && dev.gatt.connected) restore(); render(); tuneShow(); };
    const _l = acctLoad; acctLoad = async function(rec){ const r = await _l.apply(this, arguments); take(rec && rec.settings); return r; };
    const _c = cloudApply; cloudApply = function(st){ const r = _c.apply(this, arguments); take(st); return r; }; }

  /* ---- where does the label lie? (page = whole head) ---- a ruler over the 48 mm of the head; the two numbers at the edges of the label give its middle */
  const ruler = () => { const c = document.createElement('canvas'), h = Math.max(72, Math.round(labelLock.hMm * 8)); c.width = 384; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 384, h); x.fillStyle = '#000'; x.textAlign = 'center'; x.font = 'bold 13px monospace';
    for(let i = 0; i <= 48; i++) x.fillRect(Math.min(383, i * 8), 8, 1, i % 5 ? 10 : 18); for(let i = 0; i < 48; i++) x.fillText(String(i), i * 8 + 4, 39 + (i % 3) * 14);
    const d = x.getImageData(0, 0, 384, h).data, m = new Uint8Array(384 * h); for(let i = 0; i < m.length; i++) m[i] = d[i * 4] < 128 ? 1 : 0; return {mono: m, w: 384, h, isTest: true}; };
  window.labelFind = (lo, hi) => { const W = labelLock.wMm, mid = lo <= 0 && hi < 46 ? hi + 1 - W / 2 : hi >= 47 && lo > 1 ? lo + W / 2 : (lo + hi + 1) / 2; return Math.max(-10, Math.min(10, Math.round((mid - 24) * 2) / 2)); };
  $('lpFind').addEventListener('click', async () => { if(!labelLock || !need()) return; if(await doPrint(ruler(), true) === false || streamAbort) return;
    const a = prompt(T('Look at the label: what is the smallest number you can see?')), b = a === null ? null : prompt(T('And the biggest?')); if(a === null || b === null || !/^\s*\d+\s*$/.test(a) || !/^\s*\d+\s*$/.test(b) || +b <= +a || +b > 48) return;
    const nx = labelFind(+a, +b); setPos(Object.assign(posNow(), {nx})); keepPos(); redraw(); toast('🎯 ' + T('Label found: picture moved by') + ' ' + nx + ' mm'); });
  $('lpLearn').addEventListener('click', async () => { if(!labelLock || !need()) return; V2.tsplLearn = true; try{ await doPrint({mono: new Uint8Array(384 * 8), w: 384, h: 8, isTest: true}, true); } finally { V2.tsplLearn = false; } });
  { const s = tuneShow; window.tuneShow = function(){ const r = s.apply(this, arguments), m = S.model(); $('lpFind').hidden = !(labelLock && m.full); $('lpLearn').hidden = !(labelLock && m.drv === 'tspl2' && $('labelMedia').value !== 'mark'); return r; }; }
  { const s = lpSync; lpSync = function(){ const r = s.apply(this, arguments); tuneShow(); return r; }; }
  render(); tuneShow();
}
