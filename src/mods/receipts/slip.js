'use strict';
/* ---------- 2. Receipt zine ---------- */
function receipt(o){
  const Wd = 384, pad = 16, c = mk(Wd, 3200), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, Wd, 3200); x.fillStyle = '#000'; x.strokeStyle = '#000'; x.textBaseline = 'top';
  let y = 14;
  const center = (t, font, lh) => { x.font = font; x.textAlign = 'center'; x.fillText(t, Wd / 2, y); y += lh; };
  const dash = () => { x.font = 'bold 15px ' + FM; x.textAlign = 'center'; x.fillText('- '.repeat(21).trim(), Wd / 2, y); y += 20; };
  center((o.title || 'FOTITAS').toUpperCase().slice(0, 18), 'bold 30px ' + FM, 38);
  if(o.date) center(new Date().toISOString().slice(0, 16).replace('T', '  '), '14px ' + FM, 20);
  y += 4; dash();
  let total = 0, hasPrice = false;
  for(const raw of (o.lines || '').split('\n')){
    const ln = raw.trim(); if(!ln){ y += 10; continue; }
    const bar = ln.indexOf('|'), n = bar < 0 ? ln : ln.slice(0, bar).trim(), p = bar < 0 ? undefined : ln.slice(bar + 1).trim();
    x.font = 'bold 16px ' + FM; x.textAlign = 'left'; x.fillText(n.toUpperCase().slice(0, 26), pad, y);
    if(p !== undefined){ x.textAlign = 'right'; x.fillText(p, Wd - pad, y); const v = parseFloat(p.replace(/[^0-9.\-]/g, '')); if(!isNaN(v)){ total += v; hasPrice = true; } }
    y += 24;
  }
  dash();
  if(hasPrice){ x.font = 'bold 22px ' + FM; x.textAlign = 'left'; x.fillText('TOTAL', pad, y); x.textAlign = 'right'; x.fillText(total.toFixed(2), Wd - pad, y); y += 34; }
  if(o.photo){
    const pw = Wd - pad * 2, ph = Math.min(320, Math.round(pw * o.photo.height / o.photo.width));
    cover(x, o.photo, pad, y, pw, ph); x.lineWidth = 3; x.strokeRect(pad, y, pw, ph); y += ph + 18;
  }
  if(o.barcode){
    const r = rnd(Array.from((o.title || '') + (o.lines || '')).reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7));
    let bx = pad + 20; const end = Wd - pad - 20; let black = true;
    while(bx < end){ const w = 1 + Math.floor(r() * 4); if(black) x.fillRect(bx, y, Math.min(w, end - bx), 54); bx += w; black = !black; }
    y += 58; x.font = '13px ' + FM; x.textAlign = 'center'; x.fillText(Array.from({length: 12}, () => Math.floor(r() * 10)).join(' '), Wd / 2, y); y += 24;
  }
  center((o.footer || 'THANK YOU').toUpperCase().slice(0, 22), 'bold 24px ' + FM, 34);
  y += 6;
  x.lineWidth = 2; x.beginPath(); for(let i = 0; i <= Wd; i += 12){ x.lineTo(i, y + (i / 12 % 2 ? 9 : 0)); } x.stroke(); y += 14;
  const out = mk(Wd, y), ox = out.getContext('2d'); ox.drawImage(c, 0, 0, Wd, y, 0, 0, Wd, y); return out;
}
/* HD: drawn again, bigger (src/core/hd-canvas.js) */
receipt = hdFn(receipt);
