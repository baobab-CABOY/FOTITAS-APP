'use strict';
/* ---------- Funny Mirror ---------- */
const FM_MODES = [['bulge', '🎈 Big head'], ['pinch', '🤏 Tiny head'], ['tall', '🦒 Tall'], ['wide', '🐸 Wide'], ['wave', '〰 Wobbly'], ['splitL', '◧ Left twin'], ['splitR', '◨ Right twin'], ['splitT', '⬒ Top twin'], ['quad', '❖ Kaleido 4'],
  ['k3', '△ Kaleido 3'], ['k5', '⬠ Kaleido 5'], ['k6', '✳ Kaleido 6'], ['k8', '❋ Kaleido 8'], ['k12', '✺ Kaleido 12'], ['k16', '✹ Kaleido 16'], ['k24', '❂ Kaleido 24'], ['tunnel', '▣ Tunnel'], ['tunnelO', '◎ Round tunnel'], ['diag', '⟍ Diagonal twin'],
  ['swirl', '🌀 Swirl'], ['fisheye', '🐟 Fisheye'], ['ripple', '💧 Ripple'], ['slices', '▥ Slices'], ['melt', '🫠 Melt']];
const FM_USES = {bulge: 'ap', pinch: 'ap', tall: 'ap', wide: 'ap', wave: 'a', tunnel: 'aflr', tunnelO: 'aflr', k3: 'pxs', k5: 'pxs', k6: 'pxs', k8: 'pxs', k12: 'pxs', k16: 'pxs', k24: 'pxs', swirl: 'aps', fisheye: 'ap', ripple: 'ap', slices: 'afl', melt: 'ap'};   /* a strength, p position, x centre, f fade, l white line, r layers, s spin; zoom for all */   /* a = strength slider, p = position slider */
let FM_X = 50;
/* its settings: the ones on the screen, or the ones kept with a picture (FM_KEPT) while that picture is made again in HD */
let FM_KEPT = null;
const fmEl = id => FM_KEPT ? FM_KEPT[id] : $(id);
const fmKeep = () => { const o = {x: FM_X}; ['fmZoom', 'fmSpin', 'fmFade', 'fmLayers', 'fmLine'].forEach(id => { const e = $(id); if(e) o[id] = {value: e.value, checked: e.checked}; }); return o; };
/* the mirrored picture, with its HD recipe */
function fmPicture(photo, mode, amt, pos){ const kept = fmKeep();
  return hdRecipe(funnyMirror(photo, mode, amt, pos), side => { const x = FM_X; try{ FM_KEPT = kept; FM_X = kept.x; return funnyMirror(modPicture(photo, side), mode, amt, pos, side); } finally { FM_KEPT = null; FM_X = x; } }, photo); }
function fmKaleido(a, W, H, n, cyf, cxf){
  const ad = a.getContext('2d').getImageData(0, 0, W, H).data, c = mk(W, H), x = c.getContext('2d'), od = x.createImageData(W, H), cx = W * (cxf || .5), cy = H * cyf, seg = Math.PI * 2 / n, spin = +((fmEl('fmSpin') || {}).value || 0) * Math.PI / 180;
  for(let y = 0; y < H; y++) for(let xx = 0; xx < W; xx++){
    const dx = xx - cx, dy = y - cy, r = Math.hypot(dx, dy); let t = Math.atan2(dy, dx) - Math.PI / 2 + spin; t = ((t % seg) + seg) % seg; if(t > seg / 2) t = seg - t;
    const sx = Math.min(W - 1, Math.max(0, Math.round(cx + Math.sin(t) * r))), sy = Math.min(H - 1, Math.max(0, Math.round(cy - Math.cos(t) * r))), q = (sy * W + sx) * 4, p = (y * W + xx) * 4;
    od.data[p] = ad[q]; od.data[p + 1] = ad[q + 1]; od.data[p + 2] = ad[q + 2]; od.data[p + 3] = 255; }
  x.putImageData(od, 0, 0); return c;
}
/* V1.8.1 tunnels, pixel by pixel: optional white line, fade between layers, layer count */
function fmTunnel(a, W, H, round, k){
  const ad = a.getContext('2d').getImageData(0, 0, W, H).data, c = mk(W, H), x = c.getContext('2d'), od = x.createImageData(W, H), cx = W / 2, cy = H / 2;
  const lay = +((fmEl('fmLayers') || {}).value || 0), n = lay || 3 + Math.round(k * 6), f = round ? .74 : .72, lf = Math.log(f), fade = +((fmEl('fmFade') || {}).value || 0) / 100, line = !!(fmEl('fmLine') || {}).checked;
  const smp = (xx, y, sc) => { const sx = Math.min(W - 1, Math.max(0, Math.round(cx + (xx - cx) / sc))), sy = Math.min(H - 1, Math.max(0, Math.round(cy + (y - cy) / sc))); return (sy * W + sx) * 4; };
  for(let y = 0; y < H; y++) for(let xx = 0; xx < W; xx++){
    const nx = (xx - cx) / (W / 2), ny = (y - cy) / (H / 2), d = round ? Math.hypot(nx, ny) : Math.max(Math.abs(nx), Math.abs(ny)), p = (y * W + xx) * 4;
    let i = 0, u = 1; if(d < 1 && d > 0){ const L = Math.log(d) / lf; i = Math.min(n - 1, Math.floor(L)); u = L - i; if(i >= n - 1) u = 1; }
    const q = smp(xx, y, Math.pow(f, i)); let r = ad[q], g = ad[q + 1], b = ad[q + 2];
    if(i > 0 && fade > 0 && u < fade){ const w = 1 - u / fade, ws = w * w * (3 - 2 * w), q2 = smp(xx, y, Math.pow(f, i - 1)); r += (ad[q2] - r) * ws; g += (ad[q2 + 1] - g) * ws; b += (ad[q2 + 2] - b) * ws; }
    if(line && i > 0 && u * -lf * d * Math.min(W, H) / 2 < 2.2){ r = g = b = 255; }
    od.data[p] = r; od.data[p + 1] = g; od.data[p + 2] = b; od.data[p + 3] = 255; }
  x.putImageData(od, 0, 0); return c;
}
/* slices: vertical stripes, every other one mirrored; fade softens the seams, the line marks them */
function fmSlices(a, W, H, k){
  const ad = a.getContext('2d').getImageData(0, 0, W, H).data, c = mk(W, H), x = c.getContext('2d'), od = x.createImageData(W, H), sw = Math.max(6, Math.round(W / (3 + k * 14))), fade = +((fmEl('fmFade') || {}).value || 0) / 100, line = !!(fmEl('fmLine') || {}).checked;
  for(let y = 0; y < H; y++) for(let xx = 0; xx < W; xx++){ const s0 = Math.floor(xx / sw), lx = xx - s0 * sw, sx = s0 % 2 ? s0 * sw + (sw - 1 - lx) : xx, p = (y * W + xx) * 4, q = (y * W + Math.min(W - 1, sx)) * 4;
    let r = ad[q], g = ad[q + 1], b = ad[q + 2]; const e = Math.min(lx, sw - 1 - lx) / (sw / 2);
    if(fade > 0 && e < fade){ const w = (1 - e / fade) * .5, q2 = p; r += (ad[q2] - r) * w; g += (ad[q2 + 1] - g) * w; b += (ad[q2 + 2] - b) * w; }
    if(line && (lx === 0) && xx) r = g = b = 255; od.data[p] = r; od.data[p + 1] = g; od.data[p + 2] = b; od.data[p + 3] = 255; }
  x.putImageData(od, 0, 0); return c;
}
/* the picture of this mod. big = HD: that width instead of 640; q keeps the size of waves and ripples the same part of the picture */
function funnyMirror(src0, mode, amt, pos, big){
  const W = Math.min(big || 640, src0.width), q0 = big ? W / Math.min(640, src0.width) : 1, H = Math.max(2, Math.round(W * src0.height / src0.width)), a = mk(W, H); a.getContext('2d').drawImage(src0, 0, 0, W, H);
  { const z = +((fmEl('fmZoom') || {}).value || 100) / 100; if(z > 1.001){ const t = mk(W, H); t.getContext('2d').drawImage(a, W * (1 - 1 / z) / 2, H * (1 - 1 / z) / 2, W / z, H / z, 0, 0, W, H); a.getContext('2d').drawImage(t, 0, 0); } }   /* V1.8.1 zoom in */
  const c = mk(W, H), x = c.getContext('2d'), k = amt / 100;
  if(mode === 'tunnel' || mode === 'tunnelO') return fmTunnel(a, W, H, mode === 'tunnelO', k);
  if(mode === 'slices') return fmSlices(a, W, H, k);
  if(/^k\d+$/.test(mode)) return fmKaleido(a, W, H, +mode.slice(1), Math.max(.05, Math.min(.95, pos / 100)), Math.max(.05, Math.min(.95, (typeof FM_X === 'number' ? FM_X : 50) / 100)));
  if(mode === 'diag'){   /* Dec 9b: a true mirror along the diagonal (top-left → bottom-right) */
    const ad = a.getContext('2d').getImageData(0, 0, W, H).data, od = x.createImageData(W, H);
    for(let y = 0; y < H; y++) for(let xx = 0; xx < W; xx++){ let sx = xx, sy = y; if(y / H > xx / W){ sx = Math.min(W - 1, Math.round(y / H * W)); sy = Math.min(H - 1, Math.round(xx / W * H)); } const p = (y * W + xx) * 4, q = (sy * W + sx) * 4; od.data[p] = ad[q]; od.data[p + 1] = ad[q + 1]; od.data[p + 2] = ad[q + 2]; od.data[p + 3] = 255; }
    x.putImageData(od, 0, 0); return c; }
  if(mode === 'tunnelO'){ const n = 3 + Math.round(k * 6); x.drawImage(a, 0, 0); for(let i = 1; i < n; i++){ const f = Math.pow(.74, i); x.save(); x.beginPath(); x.ellipse(W / 2, H / 2, W * f / 2, H * f / 2, 0, 0, Math.PI * 2); x.clip(); x.drawImage(a, W * (1 - f) / 2, H * (1 - f) / 2, W * f, H * f); x.restore(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.ellipse(W / 2, H / 2, W * f / 2, H * f / 2, 0, 0, Math.PI * 2); x.stroke(); } return c; }
  if(mode === 'tunnel'){ const n = 3 + Math.round(k * 6); for(let i = 0; i < n; i++){ const f = Math.pow(.72, i); x.drawImage(a, W * (1 - f) / 2, H * (1 - f) / 2, W * f, H * f); if(i){ x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(W * (1 - f) / 2, H * (1 - f) / 2, W * f, H * f); } } return c; }
  if(mode.startsWith('split') || mode === 'quad'){
    x.drawImage(a, 0, 0);
    if(mode === 'splitL' || mode === 'quad'){ x.save(); x.translate(W, 0); x.scale(-1, 1); x.drawImage(a, 0, 0, W / 2, H, 0, 0, W / 2, H); x.restore(); }
    if(mode === 'splitR'){ x.save(); x.translate(W, 0); x.scale(-1, 1); x.drawImage(a, W / 2, 0, W / 2, H, W / 2, 0, W / 2, H); x.restore(); }
    if(mode === 'splitT' || mode === 'quad'){ const t = mk(W, H); t.getContext('2d').drawImage(c, 0, 0); x.save(); x.translate(0, H); x.scale(1, -1); x.drawImage(t, 0, 0, W, H / 2, 0, 0, W, H / 2); x.restore(); }
    return c;
  }
  const ad = a.getContext('2d').getImageData(0, 0, W, H), od = x.createImageData(W, H), cy = H * pos / 100, cx = W / 2, R = Math.min(W, H) * .55;
  for(let y = 0; y < H; y++) for(let xx = 0; xx < W; xx++){
    let sx = xx, sy = y;
    if(mode === 'bulge' || mode === 'pinch'){ const dx = xx - cx, dy = y - cy, r = Math.hypot(dx, dy) / R; if(r < 1){ const f = mode === 'bulge' ? Math.pow(r, 1 + k * 1.2) / Math.max(r, 1e-6) : Math.pow(r, 1 / (1 + k * .55)) / Math.max(r, 1e-6); sx = cx + dx * f; sy = cy + dy * f; } }
    else if(mode === 'tall'){ const f = 1 - k * .5; sx = cx + (xx - cx) / f * 1; sx = cx + (xx - cx) * (1 + k * .35); sy = cy + (y - cy) * (1 - k * .15); }   /* Dec 9b: softer */
    else if(mode === 'wide'){ sx = cx + (xx - cx) * (1 - k * .2); sy = cy + (y - cy) * (1 + k * .25); }
    else if(mode === 'wave'){ sx = xx + Math.sin(y / q0 / 18) * 14 * q0 * k; sy = y + Math.sin(xx / q0 / 22) * 10 * q0 * k; }
    else if(mode === 'swirl'){ const dx = xx - cx, dy = y - cy, r = Math.hypot(dx, dy) / R; if(r < 1){ const an = (k * 5 + (+((fmEl('fmSpin') || {}).value || 0)) / 45) * (1 - r) * (1 - r), cs = Math.cos(an), sn = Math.sin(an); sx = cx + dx * cs - dy * sn; sy = cy + dx * sn + dy * cs; } }
    else if(mode === 'fisheye'){ const R2 = Math.hypot(W, H) / 2, dx = xx - cx, dy = y - cy, r = Math.hypot(dx, dy) / R2; if(r > 0 && r < 1){ const f = Math.pow(r, 1 + k * 1.5) / r; sx = cx + dx * f; sy = cy + dy * f; } }
    else if(mode === 'ripple'){ const dx = xx - cx, dy = y - cy, r = Math.hypot(dx, dy); if(r > 0){ const o = Math.sin(r / q0 / 7) * 9 * q0 * k; sx = xx + dx / r * o; sy = y + dy / r * o; } }
    else if(mode === 'melt'){ const t = Math.max(0, (y - cy) / Math.max(1, H - cy)); sy = y - t * t * H * 0.35 * k * (0.6 + 0.4 * Math.sin(xx / q0 / 13) * Math.sin(xx / q0 / 31)); }
    sx = Math.min(W - 1, Math.max(0, Math.round(sx))); sy = Math.min(H - 1, Math.max(0, Math.round(sy)));
    const p = (y * W + xx) * 4, q = (sy * W + sx) * 4; od.data[p] = ad.data[q]; od.data[p + 1] = ad.data[q + 1]; od.data[p + 2] = ad.data[q + 2]; od.data[p + 3] = 255;
  }
  x.putImageData(od, 0, 0); return c;
}

