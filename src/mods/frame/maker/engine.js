// @ts-check
/**
 * FOTITAS frames: the drawing engine. No library, no network, no page needed except a canvas.
 *
 *   FotFrames.layout(frame, { width, aspect })            sizes: { W, H, box }. aspect = picture height / width
 *   FotFrames.compose(frame, { width, photo, print })     a canvas. photo = canvas or image, or (w, h) => canvas made at exactly that size
 *
 * A frame is plain data (see INTEGRATION.md). Every size in it is a percent of the paper width, so 384 dots and HD give the same picture.
 */
(function (root) {
  'use strict';
  /** @type {any} */
  const bag = () => Object.create(null), F = root.FotFrames = { ART: { frames: bag(), strips: bag(), pieces: bag() }, GLYPHS: bag(), PATTERNS: bag(), SHAPES: bag(), EDGES: bag(), LINES: bag(), BLENDS: bag(), CORNERS: bag(), OBJECTS: bag(), SMALL: bag(), LIVING: bag(), APP: bag(), TABLER: null };
  F.addArt = (kind, o) => Object.assign(F.ART[kind], o); F.addGlyphs = o => Object.assign(F.GLYPHS, o); F.addApp = (icons, bubbles) => { for (const k in icons) F.APP[k] = icons[k]; for (const k in bubbles || {}) F.APP[k] = bubbles[k]; }; F.addPatterns = o => Object.assign(F.PATTERNS, o);

  /* ---------- small tools ---------- */
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => Number.isFinite(+v) && v !== null && v !== '' ? +v : d;
  const mk = (w, h) => { const c = F.newCanvas ? F.newCanvas(w, h) : document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const rng = s => { let a = (s * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  const n1 = (x, s) => { const i = Math.floor(x), f = sm(x - i); return hash(i, 7, s) * (1 - f) + hash(i + 1, 7, s) * f; };
  const n2 = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = sm(x - i), g = sm(y - j); return (hash(i, j, s) * (1 - f) + hash(i + 1, j, s) * f) * (1 - g) + (hash(i, j + 1, s) * (1 - f) + hash(i + 1, j + 1, s) * f) * g; };
  const fbm = (x, y, s) => n2(x, y, s) * .55 + n2(x * 2.1, y * 2.1, s + 1) * .28 + n2(x * 4.3, y * 4.3, s + 2) * .17;
  Object.assign(F, { rng, hash, n1, n2, fbm, mk, clamp });

  /* ---------- words: the same families as the app, then what the phone has ---------- */
  F.FONTS = {
    sans: ['Clean', '700 {s}px Arial,Helvetica,sans-serif'], type: ['Typewriter', '{s}px "FT Special Elite","American Typewriter","Courier New",monospace'], mono: ['Receipt', '700 {s}px "FT Courier Prime","Courier New",monospace'],
    marker: ['Marker', '{s}px "FT Permanent Marker","Marker Felt",cursive'], hand: ['Handwritten', '{s}px "FT Reenie Beanie","Bradley Hand",cursive'], rock: ['Scrawl', '{s}px "FT Rock Salt","Bradley Hand",cursive'],
    comic: ['Comic', '{s}px "FT Bangers",Impact,sans-serif'], narrow: ['Poster', '700 {s}px "FT Saira XC",Impact,"Arial Narrow",sans-serif'], impact: ['Meme', '{s}px Impact,"Arial Black",sans-serif'], label: ['Label maker', '{s}px "FT Impact Label",Impact,sans-serif'],
    glitch: ['Glitch', '{s}px "FT Rubik Glitch",Impact,sans-serif'], serif: ['Book', '{s}px Georgia,"Times New Roman",serif'], italic: ['Elegant', 'italic 700 {s}px Georgia,serif']
  };
  const HANDY = { hand: 1.45, rock: .72, narrow: 1.12, label: 1 };
  /** one line of text, made smaller when it does not fit. Returns its width */
  const txt = (x, s, cx, cy, size, font, o) => {
    o = o || {}; const f = F.FONTS[font] || F.FONTS.sans; let px = size * (HANDY[font] || 1); x.textAlign = o.align || 'center'; x.textBaseline = 'middle'; x.font = f[1].replace('{s}', px.toFixed(2)); let w = x.measureText(s).width;
    if (o.max && w > o.max) { px *= o.max / w; w = o.max; x.font = f[1].replace('{s}', px.toFixed(2)); } if (o.line) { x.lineJoin = 'round'; x.lineWidth = o.line; x.strokeStyle = '#fff'; x.strokeText(s, cx, cy); } x.fillStyle = o.color || '#000'; x.fillText(s, cx, cy); x.fillStyle = x.strokeStyle = '#000'; return w;
  };
  const rr = (x, a, b, w, h, r) => { r = Math.min(r, w / 2, h / 2); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
  /** white box with a black line */
  const card = (x, a, b, w, h, r, lw, fill) => { x.beginPath(); rr(x, a, b, w, h, r); x.fillStyle = fill || '#fff'; x.fill(); if (lw) { x.lineWidth = lw; x.strokeStyle = '#000'; x.stroke(); } };
  Object.assign(F, { txt, rr, card });

  /* ---------- pictures inside frames: glyph g:, engraving p:, small drawing s: ---------- */
  const P2 = new Map(), path = (key, d) => { let p = P2.get(key); if (!p) { p = new Path2D(d()); P2.set(key, p); } return p; };
  const subs = d => { const out = []; let x = 0, y = 0, sx = 0, sy = 0; for (const m of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) { const c = m[1], v = (m[2].match(/-?\d*\.?\d+/g) || []).map(Number); if (c === 'M' || c === 'm') { x = c === 'm' && out.length ? x + v[0] : v[0]; y = c === 'm' && out.length ? y + v[1] : v[1]; sx = x; sy = y; out.push('M' + x + ' ' + y + (v.length > 2 ? 'l' + v.slice(2).join(' ') : '')); if (v.length > 2) for (let i = 2; i < v.length; i += 2) { x += v[i]; y += v[i + 1]; } continue; } out[out.length - 1] += m[0]; const n = { l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7 }[c]; if (c === 'z' || c === 'Z') { x = sx; y = sy; } else if (n) for (let i = 0; i < v.length; i += n) { if (c === 'h') x += v[i]; else if (c === 'v') y += v[i]; else { x += v[i + n - 2]; y += v[i + n - 1]; } } } return out; };
  /** draw a small picture: centre cx,cy, longest side s. solid = white inside, so the photo does not show through */
  F.pic = (x, id, cx, cy, s, r, flip, o) => {
    o = o || {}; const k = id[0], n = id.slice(2); x.save(); x.translate(cx, cy); if (r) x.rotate(r); if (flip) x.scale(-1, 1);
    if (k === 'g' && F.GLYPHS[n]) { const g = F.GLYPHS[n], z = s / 300; x.scale(z, z); x.translate(-160, -160); if (!o.bare) { x.fillStyle = '#fff'; let l = P2.get('gs' + n); if (!l) { l = subs(g[2]).map(d => new Path2D(d)); P2.set('gs' + n, l); } for (const p of l) x.fill(p); } x.fillStyle = o.color || '#000'; x.fill(path('g' + n, () => g[2]), g[1] ? 'evenodd' : 'nonzero'); }
    else if (k === 'p' && F.ART.pieces[n]) { const g = F.ART.pieces[n], z = s / Math.max(g.w, g.h); x.scale(z, z); x.translate(-g.w / 2, o.foot ? -g.h : -g.h / 2); if (!o.bare) { x.fillStyle = '#fff'; x.fill(path('ps' + n, () => g.sil)); } x.fillStyle = o.color || '#000'; x.fill(path('p' + n, () => g.d)); }
    else if (k === 'a' && F.APP[n]) { x.fillStyle = x.strokeStyle = '#000'; F.APP[n][1](x, s); }
    else if (k === 't' && F.iconPath(n)) { const z = s / 23; x.scale(z, z); x.translate(-12, -12); x.lineCap = x.lineJoin = 'round'; const p = path('t' + n, () => F.iconPath(n)); if (!o.bare) { x.lineWidth = 4.4; x.strokeStyle = '#fff'; x.stroke(p); } x.lineWidth = o.w || 2; x.strokeStyle = o.color || '#000'; x.stroke(p); }
    else if (k === 'o' && bring.own[n]) { const g = bring.own[n], z = s / Math.max(g.w, g.h); x.drawImage(F.bitmap(g), -g.w * z / 2, -g.h * z / 2, g.w * z, g.h * z); }
    else if (k === 's' && F.SMALL[n]) { x.fillStyle = x.strokeStyle = '#000'; x.lineJoin = x.lineCap = 'round'; F.SMALL[n].d(x, s); }
    x.restore();
  };
  /* what a frame brings along: drawings from the big icon library (paths) and a person's own pictures (1 bit) */
  let bring = { icons: {}, own: {} }; const bits = new Map();
  F.iconPath = n => (bring.icons[n] || (F.TABLER && F.TABLER[n] && F.TABLER[n][2]) || '');
  /** a person's picture as a canvas: black, the rest clear. { w, h, b } b = 1 bit per dot, base64 */
  F.bitmap = o => { let c = bits.get(o.b); if (c) return c; const s = atob(o.b), row = Math.ceil(o.w / 8); c = mk(o.w, o.h); const x = c.getContext('2d'), im = x.createImageData(o.w, o.h); for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) if (s.charCodeAt(j * row + (i >> 3)) & (128 >> (i & 7))) im.data[(j * o.w + i) * 4 + 3] = 255; x.putImageData(im, 0, 0); bits.set(o.b, c); if (bits.size > 24) bits.delete(bits.keys().next().value); return c; };
  F.pack = c => { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, row = Math.ceil(w / 8), a = new Uint8Array(row * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (j * w + i) * 4; if (d[p + 3] > 127 && d[p] < 128) a[j * row + (i >> 3)] |= 128 >> (i & 7); } let s = ''; for (let i = 0; i < a.length; i += 4096) s += String.fromCharCode(...a.subarray(i, i + 4096)); return { w, h, b: btoa(s) }; };
  /** the white hole in the middle of a drawing: that is where the photo goes. { c: canvas, bb } or null when there is none */
  const holes = new Map();
  F.hole = o => { if (holes.has(o.b)) return holes.get(o.b); const src = F.bitmap(o), w = o.w, h = o.h, d = src.getContext('2d').getImageData(0, 0, w, h).data, ink = new Uint8Array(w * h); for (let i = 0; i < ink.length; i++) if (d[i * 4 + 3] > 127) { const X = i % w, Y = (i / w) | 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (X + a >= 0 && X + a < w && Y + b >= 0 && Y + b < h) ink[(Y + b) * w + X + a] = 1; }
    let at0 = -1; for (let r = 0; r < Math.min(w, h) * .3 && at0 < 0; r += 2) for (let a = 0; a < 12; a++) { const p = Math.round(h / 2 + Math.sin(a) * r) * w + Math.round(w / 2 + Math.cos(a) * r); if (!ink[p]) { at0 = p; break; } } let out = null; if (at0 >= 0) { const st = [at0], m = new Uint8Array(w * h); m[at0] = 1; let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; while (st.length) { const p = st.pop(), X = p % w, Y = (p / w) | 0; n++; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; for (const q of [X ? p - 1 : -1, X < w - 1 ? p + 1 : -1, Y ? p - w : -1, Y < h - 1 ? p + w : -1]) if (q >= 0 && !m[q] && !ink[q]) { m[q] = 1; st.push(q); } } if (n > w * h * .04) { const c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(w, h); for (let i = 0; i < m.length; i++) if (m[i]) im.data[i * 4 + 3] = 255; x.putImageData(im, 0, 0); const c2 = mk(w, h), y = c2.getContext('2d'); for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) y.drawImage(c, a, b); out = { c: c2, bb: [Math.max(0, x0 - 2) / w, Math.max(0, y0 - 2) / h, Math.min(w, x1 + 3) / w, Math.min(h, y1 + 3) / h] }; } } holes.set(o.b, out); return out; };
  F.use = f => { bring = { icons: f.icons || {}, own: f.own || {} }; };
  F.picSize = (id, s) => { const g = id[0] === 'p' ? F.ART.pieces[id.slice(2)] : id[0] === 'o' ? bring.own[id.slice(2)] : null; if (g) { const z = s / Math.max(g.w, g.h); return [g.w * z, g.h * z]; } const q = id[0] === 's' && F.SMALL[id.slice(2)]; return q ? [s * (q.w || 1), s * (q.h || 1)] : [s, s]; };
  const known = id => typeof id === 'string' && ((id[0] === 'g' && !!F.GLYPHS[id.slice(2)]) || (id[0] === 'p' && !!F.ART.pieces[id.slice(2)]) || (id[0] === 's' && !!F.SMALL[id.slice(2)]) || (id[0] === 'a' && !!F.APP[id.slice(2)]) || (id[0] === 't' && !!F.iconPath(id.slice(2))) || (id[0] === 'o' && !!bring.own[id.slice(2)]));
  F.known = known;

  /* ---------- the outline of the picture ---------- */
  /** absolute M L H V C Q Z to loops of points */
  const flat = d => { const loops = []; let cur = null, x = 0, y = 0; for (const m of d.matchAll(/([MLHVCQZ])([^MLHVCQZ]*)/g)) { const c = m[1], v = (m[2].match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number); if (c === 'M') { cur = [[v[0], v[1]]]; loops.push(cur); x = v[0]; y = v[1]; for (let i = 2; i < v.length; i += 2) { cur.push([x = v[i], y = v[i + 1]]); } } else if (c === 'L') for (let i = 0; i < v.length; i += 2) cur.push([x = v[i], y = v[i + 1]]); else if (c === 'H') cur.push([x = v[0], y]); else if (c === 'V') cur.push([x, y = v[0]]);
    else if (c === 'C') for (let i = 0; i < v.length; i += 6) { const a = x, b = y; for (let t = 1; t <= 20; t++) { const u = t / 20, w = 1 - u; cur.push([w * w * w * a + 3 * w * w * u * v[i] + 3 * w * u * u * v[i + 2] + u * u * u * v[i + 4], w * w * w * b + 3 * w * w * u * v[i + 1] + 3 * w * u * u * v[i + 3] + u * u * u * v[i + 5]]); } x = v[i + 4]; y = v[i + 5]; }
    else if (c === 'Q') for (let i = 0; i < v.length; i += 4) { const a = x, b = y; for (let t = 1; t <= 14; t++) { const u = t / 14, w = 1 - u; cur.push([w * w * a + 2 * w * u * v[i] + u * u * v[i + 2], w * w * b + 2 * w * u * v[i + 1] + u * u * v[i + 3]]); } x = v[i + 2]; y = v[i + 3]; } } return loops; };
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  /** a loop with even steps, running clockwise, with its sharp corners known */
  function even(loop, step) {
    const p = []; for (const q of loop) if (!p.length || dist(p[p.length - 1], q) > .01) p.push(q); if (dist(p[0], p[p.length - 1]) < .01) p.pop(); let area = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; area += a[0] * b[1] - b[0] * a[1]; } if (area < 0) p.reverse();
    const n = p.length, turn = i => { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n]; let d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return Math.abs(d); };
    let cor = []; for (let i = 0; i < n; i++) if (turn(i) > .6) cor.push(i); if (!cor.length) cor = [0]; const segs = [];
    for (let c = 0; c < cor.length; c++) { const pts = [p[cor[c]]]; let i = cor[c]; do { i = (i + 1) % n; pts.push(p[i]); } while (i !== cor[(c + 1) % cor.length]); let len = 0; const L = [0]; for (let k = 1; k < pts.length; k++) L.push(len += dist(pts[k - 1], pts[k])); const m = Math.max(2, Math.round(len / step)), out = []; let k = 1; for (let j = 0; j <= m; j++) { const s = len * j / m; while (k < pts.length - 1 && L[k] < s) k++; const t = (s - L[k - 1]) / (L[k] - L[k - 1] || 1), a = pts[k - 1], b = pts[k]; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } segs.push({ pts: out, len }); }
    return segs;
  }
  /** outward normals of a list of points */
  const normals = (pts, closed) => pts.map((q, i) => { const n = pts.length, a = closed ? pts[(i + n - 1) % n] : pts[Math.max(0, i - 1)], b = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
  /** outward direction kept from the shape before it was cut rough: a line drawn further out stays a clean copy. Longer at sharp corners */
  const miter = (segs, gi, i, nn) => { if (i || segs.length === 1) return nn[i]; const o = segs[(gi + segs.length - 1) % segs.length].pts, a = o[o.length - 2], b = o[o.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, m = [dy / l + nn[0][0], -dx / l + nn[0][1]], q = Math.max(.7, (m[0] * m[0] + m[1] * m[1]) / 2); return [m[0] / q, m[1] / q]; };
  /** cut = { shape, edge, amt, size, seed } in a box, u = one percent of the paper. Returns loops of points */
  F.contour = (cut, box, u, W) => {
    const sh = F.SHAPES[cut.shape] || F.SHAPES.rect, ed = F.EDGES[cut.edge] || F.EDGES.clean, step = Math.max(.7, W / 384), inset = (cut.inset || 0) * u, b = { x: box.x + inset, y: box.y + inset, w: Math.max(4, box.w - inset * 2), h: Math.max(4, box.h - inset * 2) };
    const d = typeof sh.d === 'function' ? sh.d(b.w, b.h, u) : sh.d, kx = typeof sh.d === 'function' ? 1 : b.w / 100, ky = typeof sh.d === 'function' ? 1 : b.h / 100, A = num(cut.amt, 40) / 100 * 9 * u, P = (1.5 + num(cut.size, 40) / 100 * 14) * u, seed = num(cut.seed, 1);
    return flat(d).map((lp, li) => { const segs = even(lp.map(q => [b.x + q[0] * kx, b.y + q[1] * ky]), step), out = []; segs.forEach((g, gi) => { const nn = normals(g.pts, segs.length === 1); if (!ed.f || !A) { g.pts.slice(0, -1).forEach((q, i) => out.push([q[0], q[1], ...miter(segs, gi, i, nn)])); return; } const n = Math.max(1, Math.round(g.len / P)), per = g.len / n, S = seed * 101 + li * 17 + gi * 29; g.pts.slice(0, -1).forEach((q, i) => { const s = g.len * i / (g.pts.length - 1), q0 = { len: g.len, per, u, seed: S, n: nn[i], amp: A, tap: sm(clamp(Math.min(s, g.len - s) / Math.max(per * .6, 1), 0, 1)), loop: segs.length === 1 }, part = g.len * .1, last = segs.length === 1 && s > g.len - part ? (s - g.len + part) / part : 0, e = (last ? ed.f(s, q0) * (1 - last) + ed.f(s - g.len, q0) * last : ed.f(s, q0)) * A; out.push([q[0] - nn[i][0] * e, q[1] - nn[i][1] * e, ...miter(segs, gi, i, nn)]); }); }); return out; });
  };
  const draw = (x, loops) => { for (const l of loops) { l.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); } };
  /** walk along a loop: at(s) = [x, y, outX, outY] */
  F.walk = pts => {
    const n = pts.length, L = [0]; for (let i = 0; i < n; i++) L.push(L[i] + dist(pts[i], pts[(i + 1) % n])); const len = L[n]; let k = 0;
    const at = (s, off) => { s = ((s % len) + len) % len; if (L[k] > s) k = 0; while (k < n - 1 && L[k + 1] < s) k++; const t = (s - L[k]) / (L[k + 1] - L[k] || 1), a = pts[k], b = pts[(k + 1) % n], nx = a[2] + (b[2] - a[2]) * t, ny = a[3] + (b[3] - a[3]) * t; return [a[0] + (b[0] - a[0]) * t + nx * (off || 0), a[1] + (b[1] - a[1]) * t + ny * (off || 0), nx, ny]; };
    /** the same line, moved out by off (number or function of s) */
    const line = (x, off, step) => { if (typeof off === 'number') { pts.forEach((q, i) => i ? x.lineTo(q[0] + q[2] * off, q[1] + q[3] * off) : x.moveTo(q[0] + q[2] * off, q[1] + q[3] * off)); x.closePath(); return; } const g = step || 1, m = Math.max(8, Math.round(len / g)); for (let i = 0; i < m; i++) { const s = len * i / m, q = at(s, typeof off === 'function' ? off(s, i, m) : off); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); } x.closePath(); };
    /** n marks with even steps: f(x, angle along, i, s) */
    const each = (gap, off, f) => { const m = Math.max(3, Math.round(len / gap)); for (let i = 0; i < m; i++) { const s = len * (i + .5) / m, q = at(s, off); f(q[0], q[1], Math.atan2(q[2], -q[3]), i, len / m, s, m); } };
    return { len, at, line, each, pts };
  };

  /* ---------- papers ---------- */
  const tiles = new Map();
  F.PAPERS = bag();   // id: { name, d(x, w, h, u, scale) } filled in blocks.js; Hero Patterns come on top
  F.paperIds = () => Object.keys(F.PAPERS).concat(Object.keys(F.PATTERNS).map(k => 'h:' + k));
  function paper(x, p, W, H, u) {
    const id = p && p.id || 'white'; if (id === 'white') return; const z = num(p.scale, 100) / 100, box = [0, 0, W, H];
    x.save(); x.fillStyle = x.strokeStyle = '#000'; x.lineCap = 'butt';
    if (id.slice(0, 2) === 'h:' && F.PATTERNS[id.slice(2)]) { const g = F.PATTERNS[id.slice(2)], k = z * u * .22, pp = path('h' + id, () => g[3]), nx = Math.ceil(W / (g[0] * k)), ny = Math.ceil(H / (g[1] * k)); const tw = Math.max(1, Math.round(g[0] * k)), th = Math.max(1, Math.round(g[1] * k)), key = id + tw + 'x' + th; let t = tiles.get(key); if (!t) { t = mk(tw, th); const c = t.getContext('2d'); c.scale(tw / g[0], th / g[1]); c.fill(pp, g[2] ? 'evenodd' : 'nonzero'); tiles.set(key, t); if (tiles.size > 160) tiles.delete(tiles.keys().next().value); } for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) x.drawImage(t, i * tw, j * th); }
    else if (F.PAPERS[id]) F.PAPERS[id].d(x, box[2], box[3], u, z, num(p.seed, 1));
    if (p.flip) { x.globalCompositeOperation = 'source-out'; x.fillStyle = '#000'; const c = mk(W, H), y = c.getContext('2d'); y.fillRect(0, 0, W, H); y.globalCompositeOperation = 'destination-out'; y.drawImage(x.canvas, 0, 0); x.globalCompositeOperation = 'copy'; x.drawImage(c, 0, 0); }
    x.restore();
  }

  /* ---------- a clean frame file ---------- */
  const pick = (v, o, d) => typeof v === 'string' && Object.prototype.hasOwnProperty.call(o, v) ? v : d;
  F.SIDES = ['all', 'tb', 'lr', 't', 'b', 'l', 'r']; F.WHICH = ['all', 'top', 'bottom', 'diag', 'anti', 'tl', 'tr', 'bl', 'br']; F.RATIOS = { photo: 0, '1:1': 1, '4:5': 1.25, '3:4': 4 / 3, '2:3': 1.5, '9:16': 16 / 9, '4:3': .75, '3:2': 2 / 3, '16:9': 9 / 16 }; F.WHERES = ['edge', 'bottom', 'top', 'corners', 'all', 'rain']; F.POS = ['bottom', 'top', 'left', 'right', 'over-bottom', 'over-top', 'over-middle']; F.REPS = ['one', 'lr', 'tb', 'four', 'ring', 'row']; F.TEXTS = ['plain', 'bar', 'box', 'ribbon', 'strip', 'outline'];
  /** checks everything: unknown blocks fall back, a broken file still opens */
  F.clean = f => {
    f = f && typeof f === 'object' ? f : {}; const n = (v, d, a, b) => clamp(num(v, d), a, b), str = (v, m) => typeof v === 'string' ? v.slice(0, m) : '', arr = (v, m) => Array.isArray(v) ? v.slice(0, m).filter(q => q && typeof q === 'object') : [], c = f.cut || {}, bl = f.blend || {}, p = f.paper || {};
    const keep = bring; bring = { icons: {}, own: {} };
    for (const [k, v] of Object.entries(f.icons && typeof f.icons === 'object' ? f.icons : {}).slice(0, 40)) if (/^[\w-]{1,60}$/.test(k) && typeof v === 'string' && v.length < 4000 && /^[Mm][\d\s.,\-+eEa-zA-Z]*$/.test(v)) bring.icons[k] = v;
    for (const [k, v] of Object.entries(f.own && typeof f.own === 'object' ? f.own : {}).slice(0, 8)) if (/^\w{1,20}$/.test(k) && v && v.w > 0 && v.h > 0 && v.w <= 1200 && v.h <= 1600 && typeof v.b === 'string' && /^[A-Za-z0-9+/=]*$/.test(v.b) && Math.abs(v.b.length * .75 - Math.ceil(v.w / 8) * v.h) < 4) bring.own[k] = { w: v.w | 0, h: v.h | 0, b: v.b };
    const mine = bring, strip = id => typeof id === 'string' && id.slice(0, 6) === 'strip:' && F.ART.strips[id.slice(6)];
    /** @type {any} */ const o = {
      fotitas_frame: 1, name: str(f.name, 60), fit: ['around', 'above', 'blend'].includes(f.fit) ? f.fit : 'around', ratio: pick(f.ratio, F.RATIOS, 'photo'), pad: Array.isArray(f.pad) ? [0, 1, 2, 3].map(i => n(f.pad[i], 6, 0, 45)) : f.pad === undefined || f.pad === 'auto' ? 'auto' : n(f.pad, 6, 0, 40), room: n(f.room, 0, -10, 30),
      cut: { shape: pick(c.shape, F.SHAPES, 'auto'), edge: pick(c.edge, F.EDGES, 'clean'), amt: n(c.amt, 40, 0, 100), size: n(c.size, 40, 0, 100), seed: n(c.seed, 1, 0, 9999), inset: n(c.inset, 0, 0, 30) },
      blend: { style: pick(bl.style, F.BLENDS, 'dots'), depth: n(bl.depth, 16, 1, 50), size: n(bl.size, 40, 0, 100) }, paper: { id: F.PAPERS[p.id] || (typeof p.id === 'string' && p.id.slice(0, 2) === 'h:' && F.PATTERNS[p.id.slice(2)]) ? p.id : 'white', scale: n(p.scale, 100, 30, 300), flip: !!p.flip, seed: n(p.seed, 1, 0, 9999) },
      lines: arr(f.lines, 4).filter(l => F.LINES[l.id]).map(l => ({ id: l.id, w: n(l.w, 1.5, .2, 12), off: n(l.off, 0, -15, 20), on: l.on === 'paper' ? 'paper' : 'cut', times: Math.round(n(l.times, 1, 1, 6)) })),
      borders: arr(f.borders, 3).map(b => ({ ids: (Array.isArray(b.ids) ? b.ids : []).filter(i => known(i) || strip(i)).slice(0, 8), size: n(b.size, 9, 1.5, 40), gap: n(b.gap, 15, -60, 300), sides: F.SIDES.includes(b.sides) ? b.sides : 'all', on: b.on === 'cut' ? 'cut' : 'paper', in: n(b.in, 1, -20, 40), turn: ['up', 'follow', 'jolly'].includes(b.turn) ? b.turn : 'up', mix: !!b.mix })).filter(b => b.ids.length),
      corners: arr(f.corners, 3).filter(k => F.CORNERS[k.id] || known(k.id)).map(k => ({ id: k.id, size: n(k.size, 16, 3, 70), in: n(k.in, 1, -15, 30), which: F.WHICH.includes(k.which) ? k.which : 'all', on: k.on === 'cut' ? 'cut' : 'paper' })),
      stickers: arr(f.stickers, 40).filter(s => known(s.id)).map(s => ({ id: s.id, x: n(s.x, 50, -20, 120), y: n(s.y, 50, -30, 200), a: s.a === 't' || s.a === 'b' ? s.a : '', s: n(s.s, 16, 2, 140), r: n(s.r, 0, -180, 180), flip: !!s.flip, rep: F.REPS.includes(s.rep) ? s.rep : 'one', n: Math.round(n(s.n, 8, 2, 30)) })),
      living: arr(f.living, 2).filter(q => F.LIVING[q.id]).map(q => ({ id: q.id, size: n(q.size, 16, 4, 45), amt: n(q.amt, 50, 0, 100), seed: n(q.seed, 1, 0, 9999), sides: F.SIDES.includes(q.sides) ? q.sides : 'all', over: n(q.over, 25, 0, 100) })), tilt: n(f.tilt, 0, -20, 20), pen: arr(f.pen, 200).map(q => ({ w: n(q.w, 1.5, .3, 12), c: q.c ? 1 : 0, p: (Array.isArray(q.p) ? q.p : []).slice(0, 1200).map(v => Math.round(n(v, 0, -200, 1200) * 10) / 10) })).filter(q => q.p.length > 1),
      scatter: null, object: null, art: null, text: null, halo: n(f.halo, -1, -1, 6), night: !!f.night
    };
    const s = f.scatter; if (s && Array.isArray(s.ids)) { const ids = s.ids.filter(known).slice(0, 8); if (ids.length) o.scatter = { ids, n: Math.round(n(s.n, 18, 1, 120)), size: n(s.size, 8, 1.5, 40), where: F.WHERES.includes(s.where) ? s.where : 'edge', seed: n(s.seed, 1, 0, 9999) }; }
    if (f.object && F.OBJECTS[f.object.id]) { const ob = F.OBJECTS[f.object.id]; o.object = { id: f.object.id, words: (ob.words || []).map((w, i) => Array.isArray(f.object.words) && typeof f.object.words[i] === 'string' ? f.object.words[i].slice(0, 60) : w) }; }
    if (f.art && typeof f.art.id === 'string') { if (F.ART.frames[f.art.id]) o.art = { id: f.art.id }; else if (f.art.id.slice(0, 4) === 'own:' && mine.own[f.art.id.slice(4)] && F.hole(mine.own[f.art.id.slice(4)])) o.art = { id: f.art.id }; if (o.art) o.art.flip = !!f.art.flip; }
    if (f.text && str(f.text.t, 80)) o.text = { t: str(f.text.t, 80), font: pick(f.text.font, F.FONTS, 'type'), size: n(f.text.size, 7, 2, 30), pos: F.POS.includes(f.text.pos) ? f.text.pos : 'bottom', style: F.TEXTS.includes(f.text.style) ? f.text.style : 'plain' };
    if (o.art) o.object = null;
    const used = JSON.stringify([o.borders, o.corners, o.stickers, o.scatter, o.art]); for (const m of used.matchAll(/"t:([\w-]+)"/g)) { const d = F.iconPath(m[1]); if (d) (o.icons = o.icons || {})[m[1]] = d; } for (const k in mine.own) if (used.includes('"o:' + k + '"') || used.includes('"own:' + k + '"')) (o.own = o.own || {})[k] = mine.own[k];
    bring = keep; return o;
  };

  /* ---------- sizes ---------- */
  const artOf = f => { if (f.art.id.slice(0, 4) !== 'own:') return F.ART.frames[f.art.id]; const o = f.own[f.art.id.slice(4)], q = F.hole(o); return { w: o.w, h: o.h, cut: 0, bb: q.bb, bmp: F.bitmap(o), hole: q.c }; };
  const autoPad = f => {   // top, right, bottom, left: only as much as the decoration needs on that side
    const m = [0, 0, 0, 0], all = v => { for (let i = 0; i < 4; i++) m[i] = Math.max(m[i], v); };
    for (const b of f.borders) if (b.on === 'paper') { const v = b.in + b.size + 1.5; if (b.sides === 'all') all(v); else { if (b.sides.includes('t')) m[0] = Math.max(m[0], v); if (b.sides.includes('r')) m[1] = Math.max(m[1], v); if (b.sides.includes('b')) m[2] = Math.max(m[2], v); if (b.sides.includes('l')) m[3] = Math.max(m[3], v); all(4); } } else all(b.size * .55 + b.in + 1);
    for (const q of f.living) { const v = q.size * (1 - q.over / 100) + .5, s = q.sides; if (s === 'all') all(v); else { [['t', 0], ['r', 1], ['b', 2], ['l', 3]].forEach(([c, i]) => { if (s.includes(c)) m[i] = Math.max(m[i], v); }); all(4); } }
    for (const l of f.lines) all(l.on === 'paper' ? l.w * 1.6 + 1 : l.off + l.w * l.times * (l.times > 1 ? 1.8 : 1) + 1.2);
    if (f.scatter && f.scatter.where !== 'all') all(f.scatter.size * .9); if (f.paper.id !== 'white') all(9); if (f.corners.length) all(4); return m;
  };
  F.layout = (frame, o) => {
    const f = frame.fotitas_frame && frame._ok ? frame : ready(frame), W = Math.round(o.width || 384), u = W / 100, sh0 = f.cut.shape === 'auto' ? (f.object && F.OBJECTS[f.object.id].shape) || 'rect' : f.cut.shape, sh = F.SHAPES[sh0]; let asp = clamp(num(o.aspect, 1.25), .3, 4);
    const own = F.RATIOS[f.ratio]; if (own) asp = own; else if (sh.ratio) asp = sh.ratio;
    let H, box, art = null; const t = f.text, side = t && !t.pos.startsWith('over') ? t.size * 1.7 : 0;
    const T = { t: 0, r: 0, b: 0, l: 0 }; if (side) T[{ top: 't', bottom: 'b', left: 'l', right: 'r' }[t.pos]] = side * u;
    if (f.art) {
      const a0 = artOf(f), a = f.art.flip ? Object.assign({}, a0, { bb: [1 - a0.bb[2], a0.bb[1], 1 - a0.bb[0], a0.bb[3]] }) : a0, inW = W - T.l - T.r, turn = !!a.turn && asp > 1.1, aw = turn ? a.h : a.w, ah = turn ? a.w : a.h, bb = turn ? [1 - a.bb[3], a.bb[0], 1 - a.bb[1], a.bb[2]] : a.bb, k = inW / aw; let cut = a.cut && (turn ? [a.cut[3], a.cut[0], a.cut[1], a.cut[2]] : a.cut); const wantW = (bb[2] - bb[0]) * inW; let ih = ah * k;
      if (cut) ih = Math.max((cut[1] + cut[3]) * ah * k * 1.05, ih + wantW * asp - (bb[3] - bb[1]) * ah * k); else ih *= clamp(wantW * asp / ((bb[3] - bb[1]) * ah * k), .9, 1.12);
      if (f.fit === 'above') ih = clamp(inW * asp, ah * k * .8, ah * k * 1.25); ih = Math.round(ih); const ay = v => { const p = v * ah * k; if (!cut) return v * ih; const top = cut[1] * ah * k, bot = cut[3] * ah * k, mid = ah * k - top - bot; return p <= top ? p : p >= ah * k - bot ? ih - (ah * k - p) : top + (p - top) * (ih - top - bot) / mid; };
      H = Math.round(ih + T.t + T.b); box = { x: T.l + bb[0] * inW, y: T.t + ay(bb[1]), w: wantW, h: ay(bb[3]) - ay(bb[1]) }; if (f.fit === 'above') box = { x: T.l, y: T.t, w: inW, h: ih }; art = { a, flip: f.art.flip, turn, cut, k, x: T.l, y: T.t, w: inW, h: ih, aw, ah };
    } else if (f.object) {
      const ob = F.OBJECTS[f.object.id], r = ob.layout(100, asp); H = r.h * u; const inW = W - T.l - T.r, k = inW / W; box = { x: T.l + r.box[0] * u * k, y: T.t + r.box[1] * u * k, w: r.box[2] * u * k, h: r.box[3] * u * k }; H = Math.round(H * k + T.t + T.b); return { W, H, u, box, shape: sh0, obj: { x: T.l, y: T.t, k, h: r.h }, f, T };
    } else {
      const above = f.fit === 'above', p = Array.isArray(f.pad) ? f.pad : f.pad === 'auto' ? (f.fit === 'blend' ? [0, 0, 0, 0] : autoPad(f)).map(v => v + f.room) : [f.pad, f.pad, f.pad, f.pad], q = above ? [0, 0, 0, 0] : p.map(v => clamp(v, 0, 40)), w = W - (q[1] + q[3]) * u - T.l - T.r;
      box = { x: q[3] * u + T.l, y: q[0] * u + T.t, w, h: w * asp }; H = Math.round(box.y + box.h + q[2] * u + T.b);
    }
    return { W, H, u, box, shape: sh0, art, f, T };
  };
  const ready = f => { const c = F.clean(f); Object.defineProperty(c, '_ok', { value: true }); if (c.icons || c.own) bring = { icons: c.icons || {}, own: c.own || {} }; return c; };

  /* ---------- drawing ---------- */
  /** where the picture shows: 1 = picture. Fade styles turn it into dots, lines, scratches... */
  function blendMask(m, style, depth, size, u, seed, print) {
    const w = m.width, h = m.height, x = m.getContext('2d', { willReadFrequently: true }), im = x.getImageData(0, 0, w, h), a = im.data, D = new Float32Array(w * h), k = 384 / (u * 100), B = F.BLENDS[style] || F.BLENDS.dots, R = depth * u, z = .35 + size / 100 * 2.2;
    for (let i = 0; i < D.length; i++) D[i] = a[i * 4 + 3] > 127 ? 1e6 : 0;
    const e = 1.4142; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = j * w + i; if (!D[p]) continue; let v = D[p]; v = Math.min(v, (i ? D[p - 1] : 0) + 1, (j ? D[p - w] : 0) + 1, (i && j ? D[p - w - 1] : 0) + e, (i < w - 1 && j ? D[p - w + 1] : 0) + e); D[p] = v; }
    for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) { const p = j * w + i; if (!D[p]) continue; let v = D[p]; v = Math.min(v, (i < w - 1 ? D[p + 1] : 0) + 1, (j < h - 1 ? D[p + w] : 0) + 1, (i < w - 1 && j < h - 1 ? D[p + w + 1] : 0) + e, (i && j < h - 1 ? D[p + w - 1] : 0) + e); D[p] = v; }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = j * w + i, q = p * 4; let v = D[p] / R; const X = i * k, Y = j * k; if (B.v) v = B.v(v, X, Y, w * k, h * k, z, seed, depth); if (v <= 0) { a[q + 3] = 0; continue; } if (v >= 1) { a[q + 3] = 255; continue; } a[q + 3] = B.soft && !print ? v * 255 : v > B.t(X, Y, z, seed, v) ? 255 : 0; }
    x.putImageData(im, 0, 0);
  }
  function artDraw(x, A, d) {
    if (A.flip) { x.save(); x.translate(A.x * 2 + A.w, 0); x.scale(-1, 1); artDraw(x, Object.assign({}, A, { flip: false }), d); x.restore(); return; }
    if (d instanceof Path2D === false) { x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(d, A.x, A.y, A.w, A.h); x.restore(); return; }   // whole engraving, with its corners kept and its sides stretched
    const go = (sx, sy, sw, sh, dx, dy, dw, dh) => { if (dw <= 0 || dh <= 0) return; x.save(); x.beginPath(); x.rect(Math.floor(dx), Math.floor(dy), Math.ceil(dx + dw) - Math.floor(dx), Math.ceil(dy + dh) - Math.floor(dy)); x.clip(); x.translate(dx, dy); x.scale(dw / sw, dh / sh); x.translate(-sx, -sy); if (A.turn) { x.translate(A.aw, 0); x.rotate(Math.PI / 2); } x.fill(d); x.restore(); };
    x.save(); x.translate(A.x, A.y); if (!A.cut) go(0, 0, A.aw, A.ah, 0, 0, A.w, A.h); else { const t = A.cut[1] * A.ah, b = A.cut[3] * A.ah, k = A.k; go(0, 0, A.aw, t, 0, 0, A.w, t * k); go(0, t, A.aw, A.ah - t - b, 0, t * k, A.w, A.h - (t + b) * k); go(0, A.ah - b, A.aw, b, 0, A.h - b * k, A.w, b * k); } x.restore();
  }
  function border(x, b, L, loops) {
    const { W, H, u } = L, s = b.size * u, inn = b.in * u, st = b.ids.find(i => i.slice(0, 6) === 'strip:');
    if (st) { const g = F.ART.strips[st.slice(6)], p = path('st' + st, () => g.d), k = s / g.h, all = b.sides === 'all'; const bar = (len, mitre) => { const n = Math.max(1, Math.round(len / (g.w * k))), z = len / (n * g.w); x.save(); if (mitre) { x.beginPath(); x.moveTo(0, 0); x.lineTo(len, 0); x.lineTo(len - s, s); x.lineTo(s, s); x.closePath(); x.clip(); } x.fillStyle = '#fff'; x.fillRect(0, 0, len, s); x.fillStyle = '#000'; for (let i = 0; i < n; i++) { x.save(); x.translate(i * g.w * z, 0); x.scale(z, k); x.fill(p); x.restore(); } if (mitre) { x.lineWidth = Math.max(1, u * .4); x.beginPath(); x.moveTo(0, 0); x.lineTo(s, s); x.moveTo(len, 0); x.lineTo(len - s, s); x.stroke(); } x.restore(); };
      const has = c => all || b.sides.includes(c), w = W - inn * 2, h = H - inn * 2; x.strokeStyle = '#000'; if (has('t')) { x.save(); x.translate(inn, inn); bar(w, all); x.restore(); } if (has('b')) { x.save(); x.translate(W - inn, H - inn); x.rotate(Math.PI); if (!all) { x.rotate(Math.PI); x.translate(-w, -s); } bar(w, all); x.restore(); } if (has('l')) { x.save(); x.translate(inn, H - inn); x.rotate(-Math.PI / 2); bar(h, all); x.restore(); } if (has('r')) { x.save(); x.translate(W - inn, inn); x.rotate(Math.PI / 2); bar(h, all); x.restore(); } return; }
    const gap = s * (1 + b.gap / 100), R = rng(b.ids.length * 7 + 3), put = (px, py, ang, i) => { const j = b.turn === 'jolly'; F.pic(x, b.ids[b.mix ? Math.floor(R() * b.ids.length) : i % b.ids.length], px, py, s * (j ? .75 + R() * .5 : 1), b.turn === 'follow' ? ang : j ? (R() - .5) * .9 : 0, j && R() > .5); };
    if (b.on === 'cut') { for (const l of loops) F.walk(l).each(gap, inn, (px, py, a, i) => put(px, py, a, i)); return; }
    const o = inn + s / 2, w = W - o * 2, h = H - o * 2, nx = Math.max(1, Math.round(w / gap)), ny = Math.max(1, Math.round(h / gap)); let i = 0; const S = b.sides, all = S === 'all';
    if (all || S.includes('t')) for (let k = 0; k <= nx; k++) { if (all && k === nx) break; put(o + w * k / nx, o, 0, i++); } if (all || S.includes('r')) for (let k = 0; k <= ny; k++) { if (all && k === ny) break; put(W - o, o + h * k / ny, Math.PI / 2, i++); }
    if (all || S.includes('b')) for (let k = 0; k <= nx; k++) { if (all && k === nx) break; put(W - o - w * k / nx, H - o, Math.PI, i++); } if (all || S.includes('l')) for (let k = 0; k <= ny; k++) { if (all && k === ny) break; put(o, H - o - h * k / ny, -Math.PI / 2, i++); }
  }
  function corners(x, c, L) {
    const { W, H, u, box } = L, s = c.size * u, m = c.in * u, on = c.on === 'cut', a = on ? box.x : 0, b = on ? box.y : 0, w = on ? box.w : W, h = on ? box.h : H, use = { all: 'tl tr br bl', top: 'tl tr', bottom: 'bl br', diag: 'tl br', anti: 'tr bl' }[c.which] || c.which;
    for (const q of use.split(' ')) { const R = q[1] === 'r', B = q[0] === 'b'; x.save(); x.translate(a + (R ? w - m : m), b + (B ? h - m : m)); if (F.CORNERS[c.id]) { x.scale(R ? -1 : 1, B ? -1 : 1); x.fillStyle = x.strokeStyle = '#000'; x.lineCap = 'round'; x.lineJoin = 'round'; F.CORNERS[c.id].d(x, s, u); } else { x.translate(R ? -s / 2 : s / 2, B ? -s / 2 : s / 2); F.pic(x, c.id, 0, 0, s, 0, R); } x.restore(); }
  }
  function scatter(x, s, L) {
    const { W, H, u, box } = L, R = rng(s.seed * 77 + 5), z = s.size * u, put = []; let tries = 0; const band = Math.max(z * 1.1, box.x * .9);
    while (put.length < s.n && tries++ < s.n * 40) { let px = R() * W, py = R() * H; if (s.where === 'edge') { if (R() < W / (W + H)) py = R() < .5 ? R() * band : H - R() * band; else px = R() < .5 ? R() * band : W - R() * band; } else if (s.where === 'bottom') py = H - Math.pow(R(), 1.8) * H * .34; else if (s.where === 'top') py = Math.pow(R(), 1.8) * H * .34; else if (s.where === 'corners') { const d = Math.pow(R(), 1.3) * W * .36, a = R() * Math.PI / 2; px = Math.cos(a) * d; py = Math.sin(a) * d; if (R() < .5) px = W - px; if (R() < .5) py = H - py; } const r = z * (.55 + R() * .6); if (put.some(q => Math.hypot(q[0] - px, q[1] - py) < (q[2] + r) * .46)) continue; put.push([px, py, r]); F.pic(x, s.ids[Math.floor(R() * s.ids.length)], px, py, r, s.where === 'rain' ? 0 : (R() - .5) * 1.4, R() > .5); }
  }
  const wrap = (x, s, max) => { const out = []; let l = ''; for (const w of s.split(' ')) { const t = l ? l + ' ' + w : w; if (x.measureText(t).width > max && l) { out.push(l); l = w; } else l = t; } out.push(l); return out; };
  function words(x, t, L) {
    const { W, H, u, box, T } = L, s = t.size * u, over = t.pos.startsWith('over'); let cx = W / 2, cy, r = 0, max = W * .92; const vert = t.pos === 'left' || t.pos === 'right';
    if (vert) { max = H * .92; cy = H / 2; cx = t.pos === 'left' ? T.l / 2 + u * .5 : W - T.r / 2 - u * .5; r = t.pos === 'left' ? -Math.PI / 2 : Math.PI / 2; } else if (over) { const e = Math.max(s * 1.05, u * 3); cy = t.pos === 'over-top' ? box.y + e : t.pos === 'over-bottom' ? box.y + box.h - e : box.y + box.h / 2; max = box.w * .88; cx = box.x + box.w / 2; } else cy = t.pos === 'top' ? T.t / 2 + u * .6 : H - T.b / 2 - u * .6;
    x.save(); x.translate(cx, cy); x.rotate(r); x.font = F.FONTS[t.font][1].replace('{s}', s * (HANDY[t.font] || 1)); const w = Math.min(max, x.measureText(t.t).width), h = s * 1.35, p = s * .45;
    if (t.style === 'bar') { x.fillStyle = '#000'; x.fillRect(-(vert ? H : over ? box.w : W) / 2, -h / 2, vert ? H : over ? box.w : W, h); } else if (t.style === 'box') card(x, -w / 2 - p, -h / 2, w + p * 2, h, u * .6, u * .8); else if (t.style === 'strip') { x.fillStyle = '#000'; x.fillRect(-w / 2 - p, -h / 2, w + p * 2, h); } else if (t.style === 'ribbon') { const a = Math.min(max, w + p * 3) / 2, e = h * .55; x.lineWidth = u * .8; x.strokeStyle = '#000'; x.fillStyle = '#fff'; for (const g of [-1, 1]) { x.beginPath(); x.moveTo(g * (a - e), -h / 2 + e * .35); x.lineTo(g * (a + e * .9), -h / 2 + e * .35); x.lineTo(g * (a + e * .3), e * .35); x.lineTo(g * (a + e * .9), h / 2 + e * .35); x.lineTo(g * (a - e), h / 2 + e * .35); x.closePath(); x.fill(); x.stroke(); } x.beginPath(); x.rect(-a, -h / 2, a * 2, h); x.fill(); x.stroke(); }
    txt(x, t.t, 0, s * .06, s, t.font, { max, color: t.style === 'bar' || t.style === 'strip' ? '#fff' : '#000', line: t.style === 'outline' || (over && t.style === 'plain') ? s * .28 : 0 }); x.restore();
  }
  /** the black drawing gets a white rim, so it stays readable on any photo */
  function rim(c, r) { const o = mk(c.width, c.height), x = o.getContext('2d'); for (let i = 0; i < 16; i++) x.drawImage(c, Math.cos(i * TAU / 16) * r, Math.sin(i * TAU / 16) * r); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); x.globalCompositeOperation = 'source-over'; x.drawImage(c, 0, 0); return o; }
  const negative = c => { const k = mk(c.width, c.height); k.getContext('2d').drawImage(c, 0, 0); const x = c.getContext('2d'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'difference'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(k, 0, 0); x.restore(); };

  /** a = 't' or 'b': y counts from the top or the bottom in percent of the width, so stickers stay in place on a wide or a tall picture */
  F.stickerY = (s, H, u) => s.a === 't' ? s.y * u : s.a === 'b' ? H - s.y * u : s.y / 100 * H;
  /** where a sticker appears: once, mirrored, in the four corners, all around, or in a row. [x, y, turn, mirrored] */
  F.copies = (s, W, H, u) => { const x = s.x / 100 * W, y = F.stickerY(s, H, u), r = s.r * Math.PI / 180, f = s.flip, a = [[x, y, r, f]]; if (s.rep === 'lr') a.push([W - x, y, -r, !f]); else if (s.rep === 'tb') a.push([x, H - y, -r, f]); else if (s.rep === 'four') a.push([W - x, y, -r, !f], [x, H - y, -r, f], [W - x, H - y, r, !f]); else if (s.rep === 'row') { a.length = 0; for (let i = 0; i < s.n; i++) a.push([(i + .5) / s.n * W, y, r, f]); } else if (s.rep === 'ring') { const cx = W / 2, cy = H / 2, dx = Math.abs(x - cx), dy = Math.abs(y - cy), rx = Math.max(dx, dy * W / H, u * 5), ry = rx * H / W, t0 = Math.atan2((y - cy) / ry, (x - cx) / rx); a.length = 0; for (let i = 0; i < s.n; i++) { const t = t0 + i / s.n * TAU; a.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry, r, f]); } } return a; };
  function living(x, q, L) {
    const { W, H, u, box } = L, d = F.LIVING[q.id], k = q.amt / 100; x.save(); x.fillStyle = x.strokeStyle = '#000';
    if (d.all) { d.all(x, { W, H, u, box, size: q.size, seed: q.seed, k }); x.restore(); return; }
    const all = q.sides === 'all'; for (const [c, i] of [['l', 3], ['r', 1], ['t', 0], ['b', 2]]) { if (!all && !q.sides.includes(c)) continue; x.save(); if (c === 't') { x.translate(W, 0); x.rotate(Math.PI); } else if (c === 'b') x.translate(0, H); else if (c === 'l') { x.rotate(Math.PI / 2); } else { x.translate(W, H); x.rotate(-Math.PI / 2); } d.side(x, { len: i % 2 ? H : W, D: q.size * u, u, R: rng(q.seed * 13 + i * 7 + 1), k, side: c, seed: q.seed + i * 31 }); x.restore(); } x.restore();
  }
  /* freehand lines. Points count from the top left in percent of the width */
  function penDraw(x, pen, L) { x.save(); x.lineCap = x.lineJoin = 'round'; for (const s of pen) { x.strokeStyle = s.c ? '#fff' : '#000'; x.lineWidth = s.w * L.u; x.beginPath(); const p = s.p; x.moveTo(p[0] * L.u, p[1] * L.u); if (p.length < 4) x.lineTo(p[0] * L.u + .1, p[1] * L.u); for (let i = 2; i < p.length - 2; i += 2) x.quadraticCurveTo(p[i] * L.u, p[i + 1] * L.u, (p[i] + p[i + 2]) / 2 * L.u, (p[i + 1] + p[i + 3]) / 2 * L.u); if (p.length > 3) x.lineTo(p[p.length - 2] * L.u, p[p.length - 1] * L.u); x.stroke(); } x.restore(); }
  /** the parts of a finished frame: under (behind the picture), mask (where the picture shows), over (on top) */
  F.layers = (frame, o) => {
    const L = F.layout(frame, o), { W, H, u, box, f } = L, print = !!o.print, under = mk(W, H), mask = mk(W, H), over = mk(W, H), a = under.getContext('2d'), m = mask.getContext('2d'), v = over.getContext('2d');
    const loops = F.contour(Object.assign({}, f.cut, { shape: L.shape }), box, u, W), edge = F.contour({ shape: 'rect', edge: 'clean' }, { x: 0, y: 0, w: W, h: H }, u, W); L.loops = loops; if (f.tilt && !f.art && !f.object) { const a = f.tilt * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), cx = box.x + box.w / 2, cy = box.y + box.h / 2; for (const lp of loops) for (const q of lp) { const x = q[0] - cx, y = q[1] - cy, nx = q[2], ny = q[3]; q[0] = cx + x * c - y * s; q[1] = cy + x * s + y * c; q[2] = nx * c - ny * s; q[3] = nx * s + ny * c; } }
    paper(a, f.paper, W, H, u); m.fillStyle = '#000';
    bring = { icons: f.icons || {}, own: f.own || {} };
    if (L.art && f.fit === 'above') m.fillRect(box.x, box.y, box.w, box.h); else if (L.art) { m.save(); artDraw(m, L.art, L.art.a.hole || path('w' + f.art.id, () => L.art.a.win)); m.restore(); if (f.cut.edge !== 'clean' || f.cut.shape !== 'auto') { m.globalCompositeOperation = 'destination-in'; m.beginPath(); draw(m, loops); m.fill(); m.globalCompositeOperation = 'source-over'; } }
    else { m.beginPath(); draw(m, loops); m.fill(); }
    const obj = (x, k) => { const ob = F.OBJECTS[f.object.id]; if (!ob[k]) return; x.save(); x.translate(L.obj.x, L.obj.y); x.scale(L.obj.k, L.obj.k); x.fillStyle = x.strokeStyle = '#000'; x.lineJoin = 'round'; x.lineCap = 'round'; const q = L.obj.k; ob[k](x, { W, H: L.obj.h * u, u, words: f.object.words, x: (box.x - L.obj.x) / q, y: (box.y - L.obj.y) / q, w: box.w / q, h: box.h / q, rng: rng(5) }); x.restore(); };
    if (f.object) obj(a, 'under'); if (f.fit === 'blend') blendMask(mask, f.blend.style, f.blend.depth, f.blend.size, u, f.cut.seed, print); if (f.object) obj(v, 'over');
    if (L.art && L.art.a.grey) { const g = mk(W, H), y = g.getContext('2d'); artDraw(y, L.art, path('y' + f.art.id, () => L.art.a.grey)); const z = Math.max(1, Math.round(W / 384)), t = mk(3 * z, 3 * z), tx = t.getContext('2d'); tx.fillRect(0, 0, z, z); tx.fillRect(z, z, z, z); tx.fillRect(2 * z, 2 * z, z, z); y.globalCompositeOperation = 'source-in'; y.fillStyle = y.createPattern(t, 'repeat'); y.fillRect(0, 0, W, H); if (f.fit !== 'above') { v.drawImage(g, 0, 0); } else v.drawImage(g, 0, 0); }
    if (L.art) { v.fillStyle = '#000'; artDraw(v, L.art, L.art.a.bmp || path('a' + f.art.id, () => L.art.a.d)); }
    for (const q of f.living) living(F.LIVING[q.id].under ? a : v, q, L);
    for (const l of f.lines) for (const lp of l.on === 'paper' ? edge : loops) { const wk = F.walk(lp); for (let i = 0; i < l.times; i++) { v.save(); v.fillStyle = v.strokeStyle = '#000'; v.lineJoin = 'round'; v.lineCap = 'butt'; const w = l.w * u; F.LINES[l.id].d(v, wk, w, { u, off: (l.on === 'paper' ? -l.off * u - w / 2 : l.off * u) + (l.on === 'paper' ? -1 : 1) * i * w * 1.8, seed: f.cut.seed + i, i }); v.restore(); } }
    for (const b of f.borders) { v.save(); border(v, b, L, loops); v.restore(); } for (const c of f.corners) corners(v, c, L); if (f.scatter) scatter(v, f.scatter, L);
    for (const s of f.stickers) for (const [px, py, r, fl] of F.copies(s, W, H, u)) F.pic(v, s.id, px, py, s.s * u, r, fl); penDraw(v, f.pen, L); if (f.text) words(v, f.text, L);
    const h = f.halo < 0 ? (f.fit === 'around' || f.object || (f.art && f.fit !== 'above') ? 0 : .9) : f.halo; let top = over; if (h > 0) top = rim(over, h * u);
    if (f.night) { a.globalCompositeOperation = 'destination-over'; a.fillStyle = '#fff'; a.fillRect(0, 0, W, H); negative(under); negative(top); }
    return { L, under, mask, over: top };
  };
  const crisp = c => { const x = c.getContext('2d', { willReadFrequently: true }), im = x.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] > 127 ? 255 : 0; d[i] = d[i + 1] = d[i + 2] = d[i] > 127 ? 255 : 0; d[i + 3] = a; } x.putImageData(im, 0, 0); };
  /** cover: fill the box, cut what is too much. fx, fy = which part to keep, 0 to 1 */
  F.cover = (x, el, b, fx, fy) => { const w = el.naturalWidth || el.videoWidth || el.width, h = el.naturalHeight || el.videoHeight || el.height, k = Math.max(b.w / w, b.h / h), sw = b.w / k, sh = b.h / k; x.imageSmoothingQuality = 'high'; x.drawImage(el, (w - sw) * num(fx, .5), (h - sh) * num(fy, .5), sw, sh, b.x, b.y, b.w, b.h); };
  F.compose = (frame, o) => {
    const { L, under, mask, over } = F.layers(frame, o), { W, H, box } = L, out = mk(W, H), x = out.getContext('2d'); if (o.print) { crisp(under); crisp(mask); crisp(over); }
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(under, 0, 0); const b = { x: Math.floor(box.x), y: Math.floor(box.y), w: Math.ceil(box.w) + 1, h: Math.ceil(box.h) + 1 };
    if (o.photo) { const ph = mk(W, H), y = ph.getContext('2d'), el = typeof o.photo === 'function' ? o.photo(b.w, b.h) : o.photo; if (el) { if (el.width === b.w && el.height === b.h) y.drawImage(el, b.x, b.y); else F.cover(y, el, b, o.fx, o.fy); y.globalCompositeOperation = 'destination-in'; y.drawImage(mask, 0, 0); if (L.f.blend && L.f.fit === 'blend' || L.f.paper.id === 'white') x.globalCompositeOperation = 'source-over'; x.drawImage(ph, 0, 0); } }
    x.globalCompositeOperation = 'source-over'; x.drawImage(over, 0, 0); out.fotLayout = L; return out;
  };
  /** how much of the paper the frame itself burns black, 0 to 100. High = hot and slow on a small printer */
  F.ink = frame => { const c = F.compose(frame, { width: 160, aspect: 1.25, print: true }), d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 128) n++; return Math.round(n / (d.length / 4) * 100); };
})(typeof window === 'undefined' ? globalThis : window);
