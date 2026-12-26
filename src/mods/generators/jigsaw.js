/* 9. 🧩 Jigsaw: a photo with puzzle cut lines (glue on card, cut, play) */
defineGen({id: 'jigsaw', icon: '🧩', name: 'Jigsaw puzzle', desc: 'Your photo with puzzle cut lines', photo: true,
  controls: [{k: 'cols', t: 'range', l: 'Columns', min: 2, max: 6, v: 3}, {k: 'rows', t: 'range', l: 'Rows', min: 2, max: 8, v: 4}, {k: 'line', t: 'range', l: 'Line', min: 1, max: 4, v: 2}],
  render(o, ph){ if(!ph){ log('Jigsaw: take or open a photo first.', 'warn'); return null; } const W = 384, H = Math.round(W * Math.min(1.6, ph.height / ph.width)), c = genCv(W, H), x = c.getContext('2d'); genCover(x, ph, 0, 0, W, H);
    const cw = W / o.cols, rh = H / o.rows, r = genRnd(o.cols * 97 + o.rows * 13 + 5), edge = (x0, y0, x1, y1, s) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, t = L * .22 * s;
      x.lineTo(x0 + dx * .38, y0 + dy * .38); x.bezierCurveTo(x0 + dx * .3 + nx * t, y0 + dy * .3 + ny * t, x0 + dx * .7 + nx * t, y0 + dy * .7 + ny * t, x0 + dx * .62, y0 + dy * .62); x.lineTo(x1, y1); };
    x.lineJoin = 'round'; const stroke = () => { x.strokeStyle = '#fff'; x.lineWidth = o.line + 3; x.stroke(); x.strokeStyle = '#000'; x.lineWidth = o.line; x.stroke(); };
    for(let i = 1; i < o.cols; i++){ x.beginPath(); x.moveTo(i * cw, 0); for(let j = 0; j < o.rows; j++) edge(i * cw, j * rh, i * cw, (j + 1) * rh, r() < .5 ? 1 : -1); stroke(); }
    for(let j = 1; j < o.rows; j++){ x.beginPath(); x.moveTo(0, j * rh); for(let i = 0; i < o.cols; i++) edge(i * cw, j * rh, (i + 1) * cw, j * rh, r() < .5 ? 1 : -1); stroke(); }
    x.lineWidth = 3; x.strokeRect(1.5, 1.5, W - 3, H - 3); return c; }});

