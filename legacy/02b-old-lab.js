'use strict';
/* ---------- 6. Collage grid ---------- */
const LAYOUTS = {
  v2: [[0, 0, 1, .5], [0, .5, 1, .5]], v3: [[0, 0, 1, 1 / 3], [0, 1 / 3, 1, 1 / 3], [0, 2 / 3, 1, 1 / 3]],
  h2: [[0, 0, .5, 1], [.5, 0, .5, 1]], g22: [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]],
  l12: [[0, 0, 1, .55], [0, .55, .5, .45], [.5, .55, .5, .45]], l21: [[0, 0, .5, .45], [.5, 0, .5, .45], [0, .45, 1, .55]],
  big: [[0, 0, 1, .62], [0, .62, 1 / 3, .38], [1 / 3, .62, 1 / 3, .38], [2 / 3, .62, 1 / 3, .38]]
};
function collage(list, layout, gap, bg, tall){
  const Wd = 384, Ht = Math.round(Wd * (tall === 'tall' ? 1.5 : tall === 'sq' ? 1 : 1.25)), c = mk(Wd, Ht), x = c.getContext('2d');
  x.fillStyle = bg === 'black' ? '#000' : '#fff'; x.fillRect(0, 0, Wd, Ht);
  if(layout === 'pile'){
    const r = rnd(7), n = Math.min(5, list.length), cw = 200, ch = 236, spread = 30 + gap * 2.5;   /* V1.8.1: spacing spreads the pile */
    for(let i = 0; i < n; i++){
      const cx = 192 + (i - (n - 1) / 2) * (n > 1 ? Math.min(spread, 160 / Math.max(1, (n - 1) / 2)) : 0), cy = Ht / 2 + (r() - .5) * 80, a = (r() - .5) * .5;
      x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = '#fff'; x.fillRect(-cw / 2, -ch / 2, cw, ch);
      cover(x, list[i], -cw / 2 + 10, -ch / 2 + 10, cw - 20, cw - 20); x.lineWidth = 4; x.strokeStyle = '#000'; x.strokeRect(-cw / 2, -ch / 2, cw, ch); x.lineWidth = 2; x.strokeRect(-cw / 2 + 10, -ch / 2 + 10, cw - 20, cw - 20); x.restore();
    }
    return c;
  }
  const cells = LAYOUTS[layout] || LAYOUTS.g22;
  cells.forEach((q, i) => {
    const iw = Wd - gap, ih = Ht - gap, px = Math.round(gap + q[0] * iw), py = Math.round(gap + q[1] * ih), pw = Math.round(q[2] * iw - gap), ph = Math.round(q[3] * ih - gap);   /* V1.8.1: same gap between photos and at the edges */
    cover(x, list[i % list.length], px, py, pw, ph); if(gap >= 6){ x.lineWidth = 2; x.strokeStyle = bg === 'black' ? '#fff' : '#000'; x.strokeRect(px, py, pw, ph); }
  });
  return c;
}

/* ---------- 8. ASCII 2.0 ---------- */
const RAMPS = {classic: '@%#*+=-:. ', blocks: '█▓▒░ ', binary: '01 ', dots: '●◉○·  '};
function asciiArt(photo, set, cell, custom, invert){
  const Wd = 384, cw = cell * .6, cols = Math.floor(Wd / cw), rows = Math.max(2, Math.round(cols * (photo.height / photo.width) * (cw / cell)));
  const sm = mk(cols, rows), sx = sm.getContext('2d', {willReadFrequently: true}); sx.fillStyle = '#fff'; sx.fillRect(0, 0, cols, rows); sx.imageSmoothingQuality = 'high'; sx.drawImage(photo, 0, 0, cols, rows);
  const d = sx.getImageData(0, 0, cols, rows).data;
  const c = mk(Wd, rows * cell), x = c.getContext('2d');
  x.fillStyle = invert ? '#000' : '#fff'; x.fillRect(0, 0, Wd, c.height); x.fillStyle = invert ? '#fff' : '#000'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const ramp = RAMPS[set] || RAMPS.classic, text = (custom || 'FOTITAS ').replace(/\s+/g, ' ');
  let k = 0;
  for(let j = 0; j < rows; j++) for(let i = 0; i < cols; i++){
    let lum = (0.299 * d[(j * cols + i) * 4] + 0.587 * d[(j * cols + i) * 4 + 1] + 0.114 * d[(j * cols + i) * 4 + 2]) / 255;
    if(invert) lum = 1 - lum;
    const px = (i + .5) * cw, py = (j + .5) * cell;
    if(set === 'words'){
      const ch = text[k++ % text.length]; if(ch === ' ' || lum > .94) continue;
      const s = .4 + (1 - lum) * .9; x.font = '900 ' + Math.round(cell * s) + 'px ' + FM; x.fillText(ch, px, py);
    } else {
      const ch = ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))]; if(ch === ' ') continue;
      x.font = 'bold ' + cell + 'px ' + FM; x.fillText(ch, px, py);
    }
  }
  return c;
}

