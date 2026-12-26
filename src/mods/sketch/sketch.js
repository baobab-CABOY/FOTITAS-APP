'use strict';
/* ---------- 10. Sketch / edge mode ---------- */
function boxBlur(g, w, h, r){
  const tmp = new Float32Array(g.length), out = new Float32Array(g.length), k = 2 * r + 1;
  for(let y = 0; y < h; y++){ let s = 0; for(let i = -r; i <= r; i++) s += g[y * w + Math.min(w - 1, Math.max(0, i))]; for(let x = 0; x < w; x++){ tmp[y * w + x] = s / k; s += g[y * w + Math.min(w - 1, x + r + 1)] - g[y * w + Math.max(0, x - r)]; } }
  for(let x = 0; x < w; x++){ let s = 0; for(let i = -r; i <= r; i++) s += tmp[Math.min(h - 1, Math.max(0, i)) * w + x]; for(let y = 0; y < h; y++){ out[y * w + x] = s / k; s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
  return out;
}
function sketch(photo, mode, r, gain, thick, shade){
  const Wd = 384, Ht = Math.round(Wd * photo.height / photo.width), sm = mk(Wd, Ht), sx = sm.getContext('2d', {willReadFrequently: true});
  sx.fillStyle = '#fff'; sx.fillRect(0, 0, Wd, Ht); sx.imageSmoothingQuality = 'high'; sx.drawImage(photo, 0, 0, Wd, Ht);
  const d = sx.getImageData(0, 0, Wd, Ht).data, g = new Float32Array(Wd * Ht);
  for(let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = .299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2];
  const b1 = boxBlur(g, Wd, Ht, r), b2 = boxBlur(boxBlur(g, Wd, Ht, r * 2 + 1), Wd, Ht, r * 2 + 1);
  const v = new Float32Array(g.length);
  for(let i = 0; i < v.length; i++){
    const e = (b2[i] - b1[i]) * gain;
    v[i] = mode === 'line' ? (e > 6 ? 0 : 255) : Math.max(0, Math.min(255, 255 - e * 4)) * (1 - shade) + g[i] * shade;
  }
  let out = v;
  if(thick > 0 && mode === 'line'){ out = new Float32Array(v.length).fill(255); for(let y = 1; y < Ht - 1; y++) for(let x = 1; x < Wd - 1; x++) if(v[y * Wd + x] === 0 || v[y * Wd + x - 1] === 0 || v[y * Wd + x + 1] === 0 || (thick > 1 && (v[(y - 1) * Wd + x] === 0 || v[(y + 1) * Wd + x] === 0))) out[y * Wd + x] = 0; }
  const c = mk(Wd, Ht), cx = c.getContext('2d'), id = cx.createImageData(Wd, Ht);
  for(let i = 0, j = 0; i < out.length; i++, j += 4){ const q = Math.round(out[i]); id.data[j] = id.data[j + 1] = id.data[j + 2] = q; id.data[j + 3] = 255; }
  cx.putImageData(id, 0, 0); return c;
}
