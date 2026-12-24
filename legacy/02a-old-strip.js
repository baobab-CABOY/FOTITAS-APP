'use strict';
/* ---------- 3. Photo strip booth 2.0 ---------- */
function photoStrip(frames, theme, caption, stamp, ratio){
  const Wd = 384, film = theme === 'film', m = film ? 38 : 22, pw = Wd - m * 2, ph = Math.round(pw * (ratio === 'sq' ? 1 : .75)), gap = 14, top = 22, bot = 84;
  const n = frames.length, H = top + n * ph + (n - 1) * gap + bot, c = mk(Wd, H), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, Wd, H); x.fillStyle = '#000'; x.strokeStyle = '#000';
  if(film){
    x.fillRect(0, 0, 32, H); x.fillRect(Wd - 32, 0, 32, H); x.fillStyle = '#fff';
    for(let yy = 10; yy < H - 14; yy += 24){ x.fillRect(9, yy, 14, 14); x.fillRect(Wd - 23, yy, 14, 14); }
    x.fillStyle = '#000';
  }
  frames.forEach((f, i) => {
    const py = top + i * (ph + gap);
    cover(x, f, m, py, pw, ph); x.lineWidth = 3; x.strokeRect(m, py, pw, ph);
    if(theme === 'hearts' || theme === 'stars'){
      for(let yy = py + 8; yy < py + ph; yy += 26){ (theme === 'hearts' ? heart : star)(x, m / 2, yy, 11); (theme === 'hearts' ? heart : star)(x, Wd - m / 2, yy, 11); }
    }
  });
  if(theme === 'classic'){ x.lineWidth = 8; x.strokeRect(4, 4, Wd - 8, H - 8); }
  const by = top + n * ph + (n - 1) * gap + 14;
  x.textAlign = 'center'; x.textBaseline = 'top';
  if(theme === 'hearts' || theme === 'stars') for(let i = 0; i < 7; i++) (theme === 'hearts' ? heart : star)(x, Wd / 2 - 90 + i * 30, by + 4, 14);
  else if(caption) { /* caption below */ }
  if(caption){ x.fillStyle = film ? '#000' : '#000'; x.font = 'italic bold 22px ' + FS; x.fillText(caption.slice(0, 26), Wd / 2, by + (theme === 'hearts' || theme === 'stars' ? 18 : 0)); }
  if(stamp){ x.font = '13px ' + FM; x.fillText(new Date().toISOString().slice(0, 10).replace(/-/g, '.'), Wd / 2, by + (caption ? 34 : 6) + (theme === 'hearts' || theme === 'stars' ? 22 : 0)); }
  return c;
}

