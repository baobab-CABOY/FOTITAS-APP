'use strict';
/* TSPL V2: label printers that take the TSPL text language, on labels AND on rolls, as wide as their paper. Plain script, needs core.js; the page width and the settings come from src/app/tune.js.
   Made from the owner's logs and photos of 2026-12-30 (docs/PRINTER-PROTOCOLS.md §16 and §17): Clabel CT221D and Beeprt BY-480BT.
     ink1       1 = black: the opposite of the TSPL manual, seen on both (V1.10.1 printed negatives)
     full       the page is the whole 48 mm head, also for a narrower label: the Clabel does not put the page in the middle of the label
     receipt    on a roll the Clabel is switched to receipt mode, where it speaks ESC/POS
     BACKFEED   on a roll: pulled back before the print, against blank paper. NOT proven
     SET TEAR   only between the pieces of a very long picture (V1.10.1 sent it always; the labels drifted)
     Stop       the picture is thrown away (CLS) instead of printed half
   Sources: TSC's published TSPL manual · Jordan-Dev-Stuff/Label-Printer (MIT, tested on a Beeprt BY-482BT: head 108 mm, gap 3 mm, channels). Independent code. */
{
  const {txt, cat, PAIR} = V2, MM = 8, BAND = 512;
  const num = v => String(+v.toFixed(1));
  /* receipt mode (Clabel, continuous paper): the printer then speaks ESC/POS and prints TSPL as words. Same bytes as the older `escpos` driver that printed on it, in closed blocks, with a shorter feed */
  function receipt(c, s){
    const {B, le} = V2, rb = s.w >> 3, out = s.first ? [{d: B(0x1B, 0x40)}] : [];
    for(let y = 0; y < s.h; y += 48){ const n = Math.min(48, s.h - y); out.push({d: cat(B(0x1D, 0x76, 0x30, 0, le(rb), le(n)), regPack(s.m, s.w, y, n, false)), row: true, gap: 15}); }
    out.push({get d(){ return s.last || c.stopped() || c.k.failed ? B(0x1B, 0x4A, c.feed === null ? 64 : c.feed) : B(); }, end: true});   /* also after Stop: the paper comes out */
    c.say('receipt mode (ESC/POS), ' + rb * 8 + ' × ' + s.h + ' dots'); return out;
  }
  function tspl(c, s){
    const md = c.md, lab = c.media !== 'continuous', lock = lab ? labelLock : null, set = c.set || {};
    if(!lab && md.receipt && set.receipt) return receipt(c, s);
    if(V2.tsplLearn){ V2.tsplLearn = false; if(lock) return [{d: txt(['SIZE ' + num(md.full ? s.w / MM : lock.wMm) + ' mm,' + lock.hMm + ' mm', 'GAP ' + (md.gap || 2) + ' mm,0 mm', 'GAPDETECT'].join('\r\n') + '\r\n')}]; return []; }
    const W = lock && !md.full ? Math.max(8, Math.min(s.w, Math.round(lock.wMm) * MM)) : s.w, x0 = (s.w - W) >> 1;   /* full: the page is the whole head, so a label can be moved to where it really lies */
    let m = s.m; if(W !== s.w){ m = new Uint8Array(W * s.h); for(let y = 0; y < s.h; y++) m.set(s.m.subarray(y * s.w + x0, y * s.w + x0 + W), y * W); }   /* the label sits in the middle of the page: cut, never scaled */
    const black0 = (md.ink1 ? false : tsplInv()) !== !!set.swap, pics = [];   /* the TSPL manual says 0 = black; both owner printers do the opposite (photos 2026-12-30) */
    for(let y = 0; y < s.h; y += BAND){   /* one block for a normal picture, as printed; a long one in bands, so that Stop does not have to fill up a whole page */
      const n = Math.min(BAND, s.h - y), body = regPack(m, W, y, n, false); if(black0) for(let i = 0; i < body.length; i++) body[i] ^= 255;
      const H = txt((y ? '\r\n' : '') + 'BITMAP 0,' + y + ',' + (W >> 3) + ',' + n + ',0,'); pics.push({d: cat(H, body), img: H.length, fill: black0 ? 255 : 0});
    }
    const gap = md.gap || 2, back = !lab && s.first ? Math.round((c.back || 0) * MM) : 0, dens = Math.max(1, Math.min(15, Math.round(regInten() / 255 * 15))), many = s.total > 1;
    const head = ['SIZE ' + num(W / MM) + ' mm,' + (lock ? lock.hMm : num(s.h / MM)) + ' mm', c.media === 'mark' ? 'BLINE ' + gap + ' mm,0 mm' : 'GAP ' + (lab ? gap : 0) + ' mm,0 mm', 'DIRECTION 1,0', 'REFERENCE 0,0',
      ...(many ? ['SET TEAR ' + (s.last ? 'ON' : 'OFF')] : []), 'DENSITY ' + dens, 'SPEED 2', 'CLS'].join('\r\n') + '\r\n';
    c.say('TSPL ' + head.trim().replace(/\r\n/g, ' · ') + ' · ' + (black0 ? '0' : '1') + ' = black' + (back ? ' · pulled back ' + back / MM + ' mm' : ''));
    /* pulled back only together with the print that moves the paper forward again: a stopped or failed job never moves it (review of PR 66) */
    return [{d: txt(head)}, ...pics, {get d(){ return txt(c.stopped() || c.k.failed ? '\r\nCLS\r\n' + (many ? 'SET TEAR ON\r\n' : '') : (back ? '\r\nBACKFEED ' + back : '') + '\r\nPRINT 1,1\r\n'); }, end: true}];
  }
  /* page: rolls and labels wider than 48 mm use the whole head (tune.js) · back: mm pulled back before a print on a roll · proven channel first */
  const wide = {page: true, wide: true, wideLabels: true};
  V2.add({id: 'tspl2', label: 'Label printers TSPL (Clabel, Beeprt…)', short: 'TSPL labels + rolls', labels: true, keep: true, one: true, page: true, build: tspl,
    streams: c => !!c.set.receipt,   /* receipt mode prints while it receives: heat pauses between pieces, as for every other receipt printer */
    pairs: [PAIR.ff00, PAIR.issc, PAIR.f18, PAIR.fff0, PAIR.ffe0, PAIR.e781, PAIR.spp], send: {size: 180, gap: 25}, maxRows: 2400,
    models: [
      {label: 'Clabel CT221D / CT221B (2 inch)', w: 384, gap: 2, back: 10, page: true, ink1: true, full: true, receipt: true, v2: ['CT221', 'Clabel 221', 'CLABEL'], ev: 'reported', note: 'the owner printed on a CT221D with the first TSPL driver (V1.10.0)'},
      {label: 'Beeprt BY-480BT / BY-482BT / BY-426 (4 inch)', w: 864, gap: 3, back: 10, ink1: true, ...wide, v2: ['BY-480', 'BY-482', 'BY-426', 'Beeprt', 'PEDOOLO'], ev: 'reported', note: 'the owner printed 48 mm wide on a BY-480BT with the first TSPL driver (V1.10.0)'},
      {label: 'Clabel CT320B / CT320D (3 inch)', w: 576, gap: 2, back: 0, ink1: true, ...wide, v2: ['CT320'], ev: 'new', note: 'same maker as the CT221D, not tested'},
      {label: 'Other TSPL printer, 2 inch (48 mm)', w: 384, gap: 2, back: 0, page: true, v2: [], ev: 'new'},
      {label: 'Other TSPL printer, 3 inch (72 mm)', w: 576, gap: 2, back: 0, ...wide, v2: [], ev: 'new'},
      {label: 'Other TSPL printer, 4 inch (104 mm)', w: 832, gap: 3, back: 0, ...wide, v2: [], ev: 'new'}]});
}
