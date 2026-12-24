'use strict';
/* ---------- Sketch 2: thickness for every style, more styles ---------- */
function minF(v, W, H, n){ let a = v; for(let t = 0; t < n; t++){ const o = new Float32Array(a.length); for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){ let m = 255; for(let dy = -1; dy <= 1; dy++){ const yy = Math.min(H - 1, Math.max(0, y + dy)); for(let dx = -1; dx <= 1; dx++){ const vv = a[yy * W + Math.min(W - 1, Math.max(0, x + dx))]; if(vv < m) m = vv; } } o[y * W + x] = m; } a = o; } return a; }
function despeck(v, W, H, n){ if(!n) return v; const o = new Float32Array(v); for(let y = 1; y < H - 1; y++) for(let x = 1; x < W - 1; x++){ const i = y * W + x; if(v[i] > 127) continue; let c = 0; for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++) if(v[i + dy * W + dx] <= 127) c++; if(c - 1 < n) o[i] = 255; } return o; }
function sketch2(photo, o){
  const Wd = 384, Ht = Math.max(2, Math.round(Wd * photo.height / photo.width)), sm = mk(Wd, Ht), sx = sm.getContext('2d', {willReadFrequently: true});
  sx.fillStyle = '#fff'; sx.fillRect(0, 0, Wd, Ht); sx.imageSmoothingQuality = 'high'; sx.drawImage(photo, 0, 0, Wd, Ht);
  const d = sx.getImageData(0, 0, Wd, Ht).data, g = new Float32Array(Wd * Ht);
  for(let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = .299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2];
  const r = o.r, b1 = boxBlur(g, Wd, Ht, r), b2 = boxBlur(boxBlur(g, Wd, Ht, r * 2 + 1), Wd, Ht, r * 2 + 1), sh = o.shade, v = new Float32Array(g.length);
  for(let i = 0; i < v.length; i++){
    const e = (b2[i] - b1[i]) * o.gain, y = Math.floor(i / Wd), x = i % Wd, gi = b1[i];
    if(o.mode === 'line' || o.mode === 'contour') v[i] = e > (o.mode === 'contour' ? 3 : 6) ? 0 : 255;
    else if(o.mode === 'comic') v[i] = e > 6 || gi < 60 + sh ? 0 : 255;
    else if(o.mode === 'hatch'){ const t = gi / 255; let ink = e > 6; if(t < .75 && (x + y) % 7 === 0) ink = true; if(t < .5 && (x - y + 700) % 7 === 0) ink = true; if(t < .28 && x % 4 === 0) ink = true; v[i] = ink ? 0 : 255; }
    else if(o.mode === 'charcoal') v[i] = Math.max(0, Math.min(255, 255 - e * 7)) * (1 - sh) + Math.min(255, gi * 1.1) * sh;
    else v[i] = Math.max(0, Math.min(255, 255 - e * 4)) * (1 - sh) + g[i] * sh;
  }
  let out = (o.mode === 'line' || o.mode === 'comic' || o.mode === 'hatch' || o.mode === 'contour') ? despeck(v, Wd, Ht, o.clean) : v;
  if(o.thick > 0) out = minF(out, Wd, Ht, o.thick);
  const c = mk(Wd, Ht), cx = c.getContext('2d'), id = cx.createImageData(Wd, Ht);
  for(let i = 0, j = 0; i < out.length; i++, j += 4){ const q = Math.round(out[i]); id.data[j] = id.data[j + 1] = id.data[j + 2] = q; id.data[j + 3] = 255; }
  cx.putImageData(id, 0, 0); return c;
}

