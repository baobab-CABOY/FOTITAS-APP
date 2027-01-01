'use strict';
/* ---------- Haiku 2: your own words, 8 layouts ---------- */
function haikuCard2(photo, h, shape){
  const Wd = 384, lines = h.l.filter(t => t && t.trim()), by = (h.by || '').trim(), where = (h.where || '').trim();
  if(shape === 'circle' || shape === 'rect' || shape === 'none'){ const c = haikuCard(shape === 'none' ? null : photo, {l: lines.length ? lines : [' '], by: by}, photo ? shape : 'none'); if(where){ const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, c.height - 26, Wd, 26); x.fillStyle = '#000'; x.font = '11px ' + FM; x.textAlign = 'center'; x.textBaseline = 'top'; x.fillText(where, Wd / 2, c.height - 22); } return c; }
  const c = mk(Wd, 900), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, Wd, 900); x.fillStyle = '#000'; x.strokeStyle = '#000'; x.textBaseline = 'top';
  let y = 24;
  const pic = (pw, ph) => { if(!photo) return; cover(x, photo, (Wd - pw) / 2, y, pw, ph); x.lineWidth = 3; x.strokeRect((Wd - pw) / 2, y, pw, ph); y += ph + 22; };
  const fit = (t, f, max, minS) => { let s = max; while(s > minS){ x.font = f.replace('#', s); if(x.measureText(t).width <= Wd - 40) break; s--; } return s; };
  if(shape === 'vertical'){
    const H0 = photo ? 470 : 380; if(photo){ cover(x, photo, 20, y, 200, H0 - 40); x.lineWidth = 3; x.strokeRect(20, y, 200, H0 - 40); }
    const fs = 22; x.font = fs + 'px ' + hkFS(); x.textAlign = 'center';
    lines.forEach((t, i) => { const cx0 = Wd - 40 - i * 40, ch = Array.from(t.replace(/\s+/g, ' ')); const step = Math.min(fs + 4, (H0 - 40) / Math.max(1, ch.length)); ch.forEach((k, j) => x.fillText(k, cx0, y + j * step)); });
    y += H0; x.fillStyle = '#c00'; x.fillStyle = '#000';
  } else if(shape === 'big'){
    pic(330, 220); const s1 = fit(lines[0] || '', '900 #px ' + hkFS(), 46, 18); x.font = '900 ' + s1 + 'px ' + hkFS(); x.textAlign = 'center'; x.fillText(lines[0] || '', Wd / 2, y); y += s1 + 14;
    x.font = 'italic 20px ' + hkFS(); lines.slice(1).forEach(t => { fit(t, 'italic #px ' + hkFS(), 20, 12); x.fillText(t, Wd / 2, y); y += 28; });
  } else if(shape === 'scroll'){
    x.fillRect(30, y, Wd - 60, 12); y += 26; pic(260, 300); x.textAlign = 'center';
    lines.forEach(t => { const s = fit(t, '#px ' + hkFS(), 22, 12); x.font = s + 'px ' + hkFS(); x.fillText(t, Wd / 2, y); y += s + 12; }); y += 10; x.fillRect(30, y, Wd - 60, 12); y += 24;
  } else if(shape === 'stamp'){
    pic(330, 250); x.textAlign = 'left'; lines.forEach(t => { const s = fit(t, 'italic #px ' + hkFS(), 22, 12); x.font = 'italic ' + s + 'px ' + hkFS(); x.fillText(t, 24, y); y += s + 12; });
    const S = 74, sx0 = Wd - S - 22, sy0 = y - 10; x.lineWidth = 5; x.strokeRect(sx0, sy0, S, S); x.lineWidth = 2; x.strokeRect(sx0 + 6, sy0 + 6, S - 12, S - 12);
    x.font = '900 20px ' + hkFS(); x.textAlign = 'center'; const nm = (by || 'HAIKU').toUpperCase().slice(0, 8); x.fillText(nm.slice(0, 4), sx0 + S / 2, sy0 + 14); x.fillText(nm.slice(4, 8), sx0 + S / 2, sy0 + 38); y = sy0 + S + 14;
  } else { /* typewriter */
    pic(330, 230); x.textAlign = 'left'; x.font = '16px ' + FM; lines.forEach((t, i) => { x.fillText((i + 1) + '  ' + t, 22, y); y += 28; }); y += 6; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(22, y); x.lineTo(Wd - 22, y); x.stroke(); x.setLineDash([]); y += 12;
  }
  x.textAlign = 'center'; x.fillStyle = '#000';
  if(by && shape !== 'stamp'){ x.font = '15px ' + hkFS(); x.fillText('— ' + by, Wd / 2, y); y += 24; }
  if(where){ x.font = '11px ' + FM; x.fillText(where, Wd / 2, y); y += 20; }
  const out = mk(Wd, y + 18), ox = out.getContext('2d'); ox.drawImage(c, 0, 0, Wd, y + 18, 0, 0, Wd, y + 18); return out;
}
/* HD: drawn again, bigger (src/core/hd-canvas.js) */
haikuCard2 = hdFn(haikuCard2);

/* V2.0: TRANSFORM: the card is made from the picture on the stage, as a step of the stack. Without a picture, or with words only, it is a picture of its own, as before. */
const haikuWords = () => ({l: [$('hkL1').value, $('hkL2').value, $('hkL3').value], by: $('hkName').value, where: $('hkWhere').value});
const haikuStep = el => haikuCard2($('hkPic').checked ? scaleTo(el, 800) : null, haikuWords(), $('hkShape').value);
function haikuShow(){ if(window.fotQuiet && Date.now() < window.fotQuiet) return; if(!(src && src.mod === 'beta' && src.bm === 'haiku') && STK.step('haiku')) return; send(haikuCard2(null, haikuWords(), $('hkShape').value), 'Haiku', true); }
