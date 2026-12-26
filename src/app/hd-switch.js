'use strict';
/* THE SD / HD SWITCH, one for the whole app (docs/ROADMAP.md §4). Button HD under the picture, and the same switch in the Export menu. Kept on this device.
   ON:  Export and share, poster strips, and prints on 300 dpi printers are made again from the whole photo.
   OFF: everything is exactly as before: no print, export or strip changes by one dot.
   The small picture on the screen always shows the printer's dots, so what you see still is what prints. */
{ const KEY = 'fotitasHD', T = t => T_(t), btn = $('btnHD'), row = $('btnExportHD'), go = $('btnExportSD');
  let on = false; try{ on = localStorage.getItem(KEY) === '1'; }catch(_){}
  window.hdOn = () => on && premium.can('hd');
  /* what HD can do for the picture on the stage now */
  const NO = {live: 'This is made while it prints or records, so there is no HD version.', old: 'This picture was reopened: it is exported at the size it was saved.', mod: 'This mod has no HD version yet: saved at the size it makes.'};
  window.hdWhy = () => { if(stream && !src) return ''; if(!src || modHasHD()) return ''; const m = MODHOST.all.find(q => { try{ return q.on && q.ownPicture !== false && q.on(); }catch(_){ return false; } }); return !m ? NO.old : m.sizes.includes('hd') ? NO.old : m.live ? NO.live : NO.mod; };
  function show(){ const h = hdOn(), why = h ? hdWhy() : '', small = (b, t) => { b.querySelector('small').textContent = t; };
    btn.classList.toggle('changed', h); btn.classList.toggle('hd-no', !!why); btn.setAttribute('aria-pressed', String(h)); btn.title = why ? T(why) : T('HD on / off: exports, posters and 300 dpi prints from the whole photo');
    row.classList.toggle('on', h); row.setAttribute('aria-pressed', String(h)); row.querySelector('b').textContent = h ? '● HD ON' : '○ HD OFF'; small(row, premium.note('hd'));
    small(go, h ? (why ? T(why) : T('HD: from the whole photo, for screens and big prints')) : T('Printer size: 384 px wide, exactly what prints')); }
  window.hdShow = show;
  function set(v){ if(v && !premium.can('hd')){ premium.ask('hd'); return; } on = !!v; try{ localStorage.setItem(KEY, on ? '1' : '0'); }catch(_){}
    if(selectedStrips > 1 && src) draw(); show(); const why = on ? hdWhy() : '';
    toast(!on ? T('HD off: everything at printer size.') : why ? T(why) : T('HD on: exports, posters and 300 dpi prints use the whole photo. The picture on screen still shows the printer\'s dots.')); }
  window.hdSet = set;
  btn.addEventListener('click', () => set(!on)); row.addEventListener('click', () => set(!on));
  go.addEventListener('click', () => { $('exportMenu').hidden = true; if(!hdOn()){ exportCurrentImage(false); return; } toast(T('Making the HD picture…')); setTimeout(() => exportCurrentImage(true), 40); });
  $('btnSave').addEventListener('click', show); { const d = draw; draw = function(){ const r = d.apply(this, arguments); if(on) show(); return r; }; }

  /* poster strips: N papers wide need N × 384 dots: taken from the HD picture */
  let big = null;
  { const bp = buildPosterStrips; buildPosterStrips = function(R, n){ if(!(n > 1) || !hdOn() || !src || !src.el || src.layers) return bp.apply(this, arguments);
      const r = hdOf(src.el); if(!r) return bp.apply(this, arguments);
      const keep = src, ref = lastSrcRef; if(!big || big.of.deref() !== src.el) big = {of: new WeakRef(src.el), el: null, mips: null};
      try{ if(!big.el) big.el = r.make(HD_SIDE) || src.el; const [w, h] = hdSize(big.el), f = w / keep.w; if(!(f > 1.02)) return bp.apply(this, arguments);
        src = {...keep, el: big.el, w, h, mips: big.mips, keepView: true}; lastSrcRef = src; const out = bp.call(this, {x: R.x * f, y: R.y * f, w: R.w * f, h: R.h * f}, n); big.mips = src.mips; return out; }
      catch(e){ log('HD strips: ' + errStr(e) + '. Normal strips instead.', 'warn'); src = keep; lastSrcRef = ref; return bp.apply(this, arguments); } finally { src = keep; lastSrcRef = ref; } }; }

  /* printers with finer dots (300 dpi): the look is made again at their own size, instead of enlarging the 203 dpi dots */
  { const rr = regResample; regResample = function(m, w, h, nw){ const nh = Math.max(1, Math.round(h * nw / w));
      if(hdOn() && w === W && nw > w * 1.05 && window.tuneRedraw) try{ const p = tuneRedraw(m, w, nw);
        if(p && p.w === nw && Math.abs(p.h - nh) <= 6){ const o = new Uint8Array(nw * nh); o.set(p.mono.subarray(0, Math.min(p.mono.length, o.length))); log('HD print: made at ' + nw + ' dots wide for this printer', 'ok'); return {m: o, w: nw, h: nh}; } }catch(e){ log('HD print: ' + errStr(e) + '. Normal print instead.', 'warn'); }
      return rr.apply(this, arguments); }; }

  /* a long Optical strip: also finer, as far as the phone's memory allows */
  { const ex = exportCanvas; exportCanvas = function(hd){ if(hd === true && src && src.opticLong && opticLenCm() > 0) try{ const c = hdDraw(() => opticFullCanvas()), r = hdOf(c), b = r && r.make(HD_SIDE); if(b && b.width > c.width * 1.15) return {sc: b, tag: '-optical-HD-' + Math.min(opticLenCm(), 300) + 'cm'}; }catch(e){ log('Optical HD: ' + errStr(e), 'warn'); } return ex.apply(this, arguments); }; }
  show(); }
