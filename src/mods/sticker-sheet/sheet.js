'use strict';
/* ---------- 1. Sticker sheet ---------- */
function stickerSheet(list, cell, shape, cut){
  const gap = 16, cols = Math.max(1, Math.floor((384 - gap) / (cell + gap))), rows = Math.ceil(list.length / cols);
  const used = cols * cell + (cols - 1) * gap, mx = Math.floor((384 - used) / 2);
  const H = rows * (cell + gap) + gap, c = mk(384, H), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 384, H);
  list.forEach((im, i) => {
    const col = i % cols, row = Math.floor(i / cols), px = mx + col * (cell + gap), py = gap + row * (cell + gap);
    x.save(); be_shapePath(x, shape, px, py, cell); x.clip(); cover(x, im, px, py, cell, cell); x.restore();
    be_shapePath(x, shape, px, py, cell); x.lineWidth = 3; x.strokeStyle = '#000'; x.stroke();
    if(cut){ x.save(); x.setLineDash([5, 4]); x.lineWidth = 1.5; be_shapePath(x, shape, px - 7, py - 7, cell + 14); x.stroke(); x.restore(); }
  });
  return c;
}
