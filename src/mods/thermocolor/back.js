'use strict';
/* THERMOCOLOR, second half: photos of the prints → one colour picture (the "Photoshop" part of the technique, owner's link of 2026-12-25).
   Every print has four black squares in its corners. They are found in the photo, the print is made flat and upright, light is evened, the prints are laid on each other and each one takes its colour. All on the phone. */
/* solid, squarish black spots: [{x, y, s}] in photo dots */
function tcSpots(g, w, h){ const I = new Float64Array((w + 1) * (h + 1)); for(let y = 0; y < h; y++){ let r = 0; for(let x = 0; x < w; x++){ r += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + r; } }
  const R = Math.round(Math.max(w, h) / 11), dark = new Uint8Array(w * h); for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const a = Math.max(0, x - R), b = Math.min(w, x + R), c = Math.max(0, y - R), d = Math.min(h, y + R), m = (I[d * (w + 1) + b] - I[c * (w + 1) + b] - I[d * (w + 1) + a] + I[c * (w + 1) + a]) / ((b - a) * (d - c)); dark[y * w + x] = g[y * w + x] < m * .68 ? 1 : 0; }
  const out = [], st = []; for(let i = 0; i < dark.length; i++){ if(dark[i] !== 1) continue; let n = 0, sx = 0, sy = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; dark[i] = 2; st.push(i);
    while(st.length){ const p = st.pop(), x = p % w, y = p / w | 0; n++; sx += x; sy += y; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; if(x > 0 && dark[p - 1] === 1){ dark[p - 1] = 2; st.push(p - 1); } if(x < w - 1 && dark[p + 1] === 1){ dark[p + 1] = 2; st.push(p + 1); } if(y > 0 && dark[p - w] === 1){ dark[p - w] = 2; st.push(p - w); } if(y < h - 1 && dark[p + w] === 1){ dark[p + w] = 2; st.push(p + w); } }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if(n > 60 && bw < w / 5 && bh < h / 5 && bw / bh > .55 && bw / bh < 1.8 && n / (bw * bh) > .55 && x0 > 0 && y0 > 0 && x1 < w - 1 && y1 < h - 1) out.push({x: sx / n, y: sy / n, s: Math.sqrt(n)}); }
  return out.sort((a, b) => b.s - a.s).slice(0, 26); }
/* the four that are the corners of a print: right shape, all the same size, and that size right for the print. asp = height ÷ width between the squares, null = not known */
function tcCorners(P, asp){ let best = null, bs = .9; const n = P.length, L = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  for(let a = 0; a < n; a++) for(let b = a + 1; b < n; b++) for(let c = b + 1; c < n; c++) for(let d = c + 1; d < n; d++){ const q = [P[a], P[b], P[c], P[d]], s = q.map(p => p.s), S = (s[0] + s[1] + s[2] + s[3]) / 4; if(Math.max(...s) / Math.min(...s) > 1.6) continue;
    q.sort((i, j) => i.y - j.y); const [tl, tr] = q.slice(0, 2).sort((i, j) => i.x - j.x), [bl, br] = q.slice(2).sort((i, j) => i.x - j.x), W1 = L(tl, tr), W2 = L(bl, br), H1 = L(tl, bl), H2 = L(tr, br), W = (W1 + W2) / 2, H = (H1 + H2) / 2; if(W < S * 6 || H < S * 2) continue;
    if((tr.x - tl.x) < Math.abs(tr.y - tl.y) || (br.x - bl.x) < Math.abs(br.y - bl.y)) continue;
    const e = Math.abs(Math.log(W1 / W2)) + Math.abs(Math.log(H1 / H2)) + Math.abs(Math.log(S / W * 344 / 24)) * 1.2 + (asp ? Math.abs(Math.log(H / W / asp)) * 1.5 : 0) + (Math.max(...s) / Math.min(...s) - 1) * .4; if(e < bs){ bs = e; best = [tl, tr, br, bl]; } }
  return best; }
/* plate → photo: the eight numbers of a perspective, from four pairs */
function tcPersp(from, to){ const A = []; from.forEach(([x, y], i) => { const [u, v] = to[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  for(let i = 0; i < 8; i++){ let p = i; for(let r = i + 1; r < 8; r++) if(Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; for(let r = 0; r < 8; r++) if(r !== i){ const f = A[r][i] / A[i][i]; for(let k = i; k < 9; k++) A[r][k] -= f * A[i][k]; } } return A.map((r, i) => r[8] / r[i]); }
const tcGreyOf = c => { const d = c.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, c.width, c.height).data, g = new Float32Array(c.width * c.height); for(let i = 0; i < g.length; i++) g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; return g; };
/* a photo → the flat print, w dots wide: {g: grey 0..255, w, h}, or null when the squares are not all there */
function tcFlat(photo, w, h0){ const s = fitCanvas(photo, 900), P = tcSpots(tcGreyOf(s), s.width, s.height), gapY = h0 ? h0 + 40 : 0, q = tcCorners(P, h0 ? gapY / 344 : null); if(!q) return null;
  const big = fitCanvas(photo, 2000), f = big.width / s.width, G = tcGreyOf(big), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), hh = gapY || 344 * (D(q[0], q[3]) + D(q[1], q[2])) / (D(q[0], q[1]) + D(q[3], q[2])), H = hh - 40;   /* in print dots: squares are centred 20 above and below the picture */
  const M = tcPersp([[20, -20], [364, -20], [364, H + 20], [20, H + 20]], q.map(p => [(p.x + .5) * f, (p.y + .5) * f])), h = Math.round(w * H / 384), g = new Float32Array(w * h), k = 384 / w, bw = big.width, bh = big.height;
  const at = (X, Y) => { const z = M[6] * X + M[7] * Y + 1, u = Math.max(0, Math.min(bw - 1.01, (M[0] * X + M[1] * Y + M[2]) / z - .5)), v = Math.max(0, Math.min(bh - 1.01, (M[3] * X + M[4] * Y + M[5]) / z - .5)), a = u | 0, b = v | 0, fu = u - a, fv = v - b, p = b * bw + a; return (G[p] * (1 - fu) + G[p + 1] * fu) * (1 - fv) + (G[p + bw] * (1 - fu) + G[p + bw + 1] * fu) * fv; };
  /* the paper is white in the strip between the squares: measure the light there, above and below, left to right */
  const strip = (y, x) => { let m = 0; for(let a = -3; a <= 3; a++) for(let b = -2; b <= 2; b++) m += at(x + a * 3, y + b * 3); return m / 35; }, xs = [60, 140, 192, 244, 324], up = xs.map(x => strip(-20, x)), dn = xs.map(x => strip(H + 20, x)), li = (L, X) => { let i = 0; while(i < 3 && X > xs[i + 1]) i++; const t = Math.max(-.6, Math.min(1.6, (X - xs[i]) / (xs[i + 1] - xs[i]))); return L[i] + (L[i + 1] - L[i]) * t; };
  let black = 0; [[20, -20], [364, -20], [364, H + 20], [20, H + 20]].forEach(([x, y]) => { black += at(x, y) / 4; });
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const X = (x + .5) * k, Y = (y + .5) * k, t = Y / H, white = Math.max(black + 20, li(up, X) * (1 - t) + li(dn, X) * t); g[y * w + x] = Math.max(0, Math.min(255, 255 * (at(X, Y) - black) / (white - black))); }
  return {g, w, h}; }
/* how far print b must move to lie on print a: compares the edges, small and blurred */
function tcMeet(a, b){ const w = 192, h = Math.round(w * a.h / a.w), small = p => { const o = new Float32Array(w * h), k = p.w / w; for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ let s = 0, n = 0; for(let j = 0; j < k; j++) for(let i = 0; i < k; i++){ const Y = (y * k + j) | 0, X = (x * k + i) | 0; if(Y < p.h && X < p.w){ s += p.g[Y * p.w + X]; n++; } } o[y * w + x] = n ? s / n : 255; }
      const e = new Float32Array(w * h); for(let y = 2; y < h - 2; y++) for(let x = 2; x < w - 2; x++) e[y * w + x] = Math.hypot(o[y * w + x + 2] - o[y * w + x - 2], o[(y + 2) * w + x] - o[(y - 2) * w + x]); return e; }, A = small(a), B = small(b); let best = [0, 0], bs = -1;
  for(let dy = -5; dy <= 5; dy++) for(let dx = -5; dx <= 5; dx++){ let s = 0; for(let y = 8; y < h - 8; y += 1) for(let x = 8; x < w - 8; x += 1) s += A[y * w + x] * B[(y + dy) * w + x + dx]; s *= 1 - .004 * (dx * dx + dy * dy); if(s > bs){ bs = s; best = [dx, dy]; } } return best.map(v => v * a.w / w); }
/* the flat prints together in their colours */
function tcRebuild(F, inks, paper, sat, light){ const {w, h} = F.find(Boolean), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h), a = d.data, I = inks.map(tcRgb), pr = tcRgb(paper), ref = F[1] || F.find(Boolean), mv = F.map(f => f && f !== ref ? tcMeet(ref, f).map(Math.round) : [0, 0]);
  for(let y = 0; y < h; y++) for(let X = 0; X < w; X++){ const o = [pr[0], pr[1], pr[2]]; F.forEach((f, i) => { if(!f) return; const yy = Math.max(0, Math.min(f.h - 1, y + mv[i][1])), xx = Math.max(0, Math.min(f.w - 1, X + mv[i][0])), q = 1 - f.g[yy * f.w + xx] / 255; for(let k = 0; k < 3; k++) o[k] *= 1 - q * (1 - I[i][k]); });
    const m = .3 * o[0] + .59 * o[1] + .11 * o[2], p = (y * w + X) * 4; for(let k = 0; k < 3; k++) a[p + k] = Math.max(0, Math.min(255, 255 * (m + (o[k] - m) * sat) + light * 90)); a[p + 3] = 255; }
  x.putImageData(d, 0, 0); return c; }
/* the buttons: one photo for each print; several photos at once fill the next ones too */
async function tcTake(i, files){ const n = tcSet().inks.length; for(const f of [...files].slice(0, n - i)){ let el; try{ el = await fileToCanvas(f); }catch(_){ el = null; } if(!el){ toast(T_('This photo cannot be opened')); continue; }
    toast(T_('Looking for the four black squares…')); await sleep(30); const flat = tcFlat(el, 960, TC.photo ? tcHeight(TC.photo) : TC.h || 0);
    if(!flat){ toast(T_('I cannot see the four black squares. Lay the print flat, in even light, with all four corners in the photo.')); i++; continue; } if(!TC.photo && !TC.h) TC.h = Math.round(flat.h * 384 / 960); TC.back[i] = flat; i++; }
  if(TC.back.some(Boolean)){ $('tcShow').value = 'back'; tcRun(); } tcBackUI(); }
function tcBackUI(){ const o = tcSet(); [0, 1, 2, 3].forEach(i => { const b = $('tcB' + i); b.hidden = i >= o.inks.length; if(!b.hidden) b.textContent = (TC.back[i] ? '✓ ' : '📷 ') + tcName(i); }); $('tcSat').closest('label').hidden = !TC.back.some(Boolean); $('tcForget').hidden = !TC.back.some(Boolean); }
[0, 1, 2, 3].forEach(i => { $('tcB' + i).addEventListener('click', () => { $('tcFile').dataset.i = i; $('tcFile').value = ''; $('tcFile').click(); }); });
$('tcFile').addEventListener('change', () => tcTake(+$('tcFile').dataset.i, $('tcFile').files));
$('tcForget').addEventListener('click', () => { TC.back = []; TC.h = 0; $('tcShow').value = 'all'; tcRun(); });
