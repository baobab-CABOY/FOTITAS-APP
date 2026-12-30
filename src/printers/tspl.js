'use strict';
/* TSPL V2: label printers that take the TSPL text language, on labels AND on rolls, as wide as their paper. Plain script, needs core.js; the page width comes from src/app/tune.js.
   Made from the owner's logs of 2026-12-30 (docs/PRINTER-PROTOCOLS.md §16): Clabel CT221D and Beeprt BY-480BT both printed with the older `tspl` driver; it stays beside this one.
   The order, DENSITY, SPEED and the one-block BITMAP are the ones that printed. New, NOT printed yet:
     BACKFEED   on a roll the printer pushes each print out to the tear bar and starts the next one there: that is the blank paper. It is pulled back first (slider, per printer)
     SIZE       as wide as the roll or the label, up to the whole head (was: 48 mm)
     SET TEAR   off between the pieces of a very long picture, on at the end
     Stop       the picture is thrown away (CLS) instead of printed half
   Sources: TSC's published TSPL manual · Jordan-Dev-Stuff/Label-Printer (MIT, tested on a Beeprt BY-482BT: head 108 mm, gap 3 mm, channels). Independent code. */
{
  const {txt, cat, PAIR} = V2, MM = 8, BAND = 512;
  const num = v => String(+v.toFixed(1));
  function tspl(c, s){
    const md = c.md, lab = c.media !== 'continuous', lock = lab ? labelLock : null, W = lock ? Math.max(8, Math.min(s.w, Math.round(lock.wMm) * MM)) : s.w, x0 = (s.w - W) >> 1;
    let m = s.m; if(W !== s.w){ m = new Uint8Array(W * s.h); for(let y = 0; y < s.h; y++) m.set(s.m.subarray(y * s.w + x0, y * s.w + x0 + W), y * W); }   /* the label sits in the middle of the page: cut, never scaled */
    const black0 = tsplInv(), pics = [];
    for(let y = 0; y < s.h; y += BAND){   /* one block for a normal picture, as printed; a long one in bands, so that Stop does not have to fill up a whole page */
      const n = Math.min(BAND, s.h - y), body = regPack(m, W, y, n, false); if(black0) for(let i = 0; i < body.length; i++) body[i] ^= 255;
      const H = txt((y ? '\r\n' : '') + 'BITMAP 0,' + y + ',' + (W >> 3) + ',' + n + ',0,'); pics.push({d: cat(H, body), img: H.length, fill: black0 ? 255 : 0});
    }
    const gap = md.gap || 2, back = !lab && s.first ? Math.round((c.back || 0) * MM) : 0, dens = Math.max(1, Math.min(15, Math.round(regInten() / 255 * 15)));
    const head = ['SIZE ' + num(lock ? W / MM : s.w / MM) + ' mm,' + (lock ? lock.hMm : num(s.h / MM)) + ' mm', c.media === 'mark' ? 'BLINE ' + gap + ' mm,0 mm' : 'GAP ' + (lab ? gap : 0) + ' mm,0 mm', 'DIRECTION 1,0', 'REFERENCE 0,0',
      'SET TEAR ' + (s.last || lab ? 'ON' : 'OFF'), 'DENSITY ' + dens, 'SPEED 2', 'CLS'].join('\r\n') + '\r\n';
    c.say('TSPL ' + head.trim().replace(/\r\n/g, ' · '));
    /* pulled back only together with the print that moves the paper forward again: a stopped or failed job never moves it (review of PR 66) */
    return [{d: txt(head)}, ...pics, {get d(){ return txt(c.stopped() || c.k.failed ? '\r\nCLS\r\nSET TEAR ON\r\n' : (back ? '\r\nBACKFEED ' + back : '') + '\r\nPRINT 1,1\r\n'); }, end: true}];
  }
  /* page: rolls and labels wider than 48 mm use the whole head (tune.js) · back: mm pulled back before a print on a roll · proven channel first */
  const wide = {page: true, wide: true, wideLabels: true};
  V2.add({id: 'tspl2', label: 'Label printers TSPL (Clabel, Beeprt…)', short: 'TSPL labels + rolls', labels: true, keep: true, one: true, page: true, build: tspl,
    pairs: [PAIR.ff00, PAIR.issc, PAIR.f18, PAIR.fff0, PAIR.ffe0, PAIR.e781, PAIR.spp], send: {size: 180, gap: 25}, maxRows: 2400,
    models: [
      {label: 'Clabel CT221D / CT221B (2 inch)', w: 384, gap: 2, back: 10, page: true, v2: ['CT221', 'Clabel 221', 'CLABEL'], ev: 'reported', note: 'the owner printed on a CT221D with the first TSPL driver (V1.10.0)'},
      {label: 'Beeprt BY-480BT / BY-482BT / BY-426 (4 inch)', w: 864, gap: 3, back: 10, ...wide, v2: ['BY-480', 'BY-482', 'BY-426', 'Beeprt', 'PEDOOLO'], ev: 'reported', note: 'the owner printed 48 mm wide on a BY-480BT with the first TSPL driver (V1.10.0)'},
      {label: 'Clabel CT320B / CT320D (3 inch)', w: 576, gap: 2, back: 0, ...wide, v2: ['CT320'], ev: 'new', note: 'same maker as the CT221D, not tested'},
      {label: 'Other TSPL printer, 2 inch (48 mm)', w: 384, gap: 2, back: 0, page: true, v2: [], ev: 'new'},
      {label: 'Other TSPL printer, 3 inch (72 mm)', w: 576, gap: 2, back: 0, ...wide, v2: [], ev: 'new'},
      {label: 'Other TSPL printer, 4 inch (104 mm)', w: 832, gap: 3, back: 0, ...wide, v2: [], ev: 'new'}]});
}
