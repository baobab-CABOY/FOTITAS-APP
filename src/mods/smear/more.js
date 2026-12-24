'use strict';
/* ---------- Time smear: 3 more effects ---------- */
function smLong(frames){ const Wd = frames[0].width, Ht = frames[0].height, acc = new Float32Array(Wd * Ht * 4); frames.forEach(f => { const d = smPix(f); for(let p = 0; p < d.length; p++) acc[p] += d[p]; });
  const c = mk(Wd, Ht), x = c.getContext('2d'), id = x.createImageData(Wd, Ht); for(let p = 0; p < acc.length; p++) id.data[p] = (p & 3) === 3 ? 255 : acc[p] / frames.length; x.putImageData(id, 0, 0); return c; }
function smSlices(frames){ const Wd = frames[0].width, Ht = frames[0].height, n = 16, c = mk(Wd, Ht), x = c.getContext('2d'), sw = Wd / n;
  for(let k = 0; k < n; k++) x.drawImage(frames[Math.round(k * (frames.length - 1) / (n - 1))], Math.floor(k * sw), 0, Math.ceil(sw), Ht, Math.floor(k * sw), 0, Math.ceil(sw), Ht); return c; }
function smRadial(frames){ const Wd = frames[0].width, Ht = frames[0].height, F = frames.length, ds = frames.map(smPix), c = mk(Wd, Ht), x = c.getContext('2d'), id = x.createImageData(Wd, Ht), R = Math.hypot(Wd / 2, Ht / 2);
  for(let y = 0; y < Ht; y++) for(let xx = 0; xx < Wd; xx++){ const f = Math.min(F - 1, Math.floor(Math.hypot(xx - Wd / 2, y - Ht / 2) / R * F)), p = (y * Wd + xx) * 4, d = ds[f]; id.data[p] = d[p]; id.data[p + 1] = d[p + 1]; id.data[p + 2] = d[p + 2]; id.data[p + 3] = 255; }
  x.putImageData(id, 0, 0); return c; }

