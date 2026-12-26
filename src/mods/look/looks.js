/* ===================== V1.9.0 C · LOOK: 34 new shaders + your own saved looks =====================
   Every shader is a function (g = grey 0..255, 255 white, may be changed; w, h; t = Threshold slider; yOff = row offset so long
   prints made in blocks join up) → 1-bit Uint8Array (1 = black dot). Unknown names fall back to the original dither. */
Object.assign(KERNELS, {
  jarvis: [[1,0,7/48],[2,0,5/48],[-2,1,3/48],[-1,1,5/48],[0,1,7/48],[1,1,5/48],[2,1,3/48],[-2,2,1/48],[-1,2,3/48],[0,2,5/48],[1,2,3/48],[2,2,1/48]],
  burkes: [[1,0,8/32],[2,0,4/32],[-2,1,2/32],[-1,1,4/32],[0,1,8/32],[1,1,4/32],[2,1,2/32]],
  sierra: [[1,0,5/32],[2,0,3/32],[-2,1,2/32],[-1,1,4/32],[0,1,5/32],[1,1,4/32],[2,1,2/32],[-1,2,2/32],[0,2,3/32],[1,2,2/32]],
  sierra2: [[1,0,4/16],[2,0,3/16],[-2,1,1/16],[-1,1,2/16],[0,1,3/16],[1,1,2/16],[2,1,1/16]],
  sierralite: [[1,0,2/4],[-1,1,1/4],[0,1,1/4]],
  shiaufan: [[1,0,4/8],[-2,1,1/8],[-1,1,1/8],[0,1,2/8]]
});
const v9_SHADERS = (() => {
  const S = {}, cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const V = (g, i, t) => cl((g[i] - (t - 128)) / 255);              /* 1 = white */
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const blur = (g, w, h, r) => { const o = new Float32Array(g.length), tmp = new Float32Array(g.length);
    for(let y = 0; y < h; y++){ let s = 0, n = 0; for(let x = -r; x < w + r; x++){ if(x + r < w){ s += g[y * w + x + r]; n++; } if(x - r - 1 >= 0){ s -= g[y * w + x - r - 1]; n--; } if(x >= 0 && x < w) tmp[y * w + x] = s / n; } }
    for(let x = 0; x < w; x++){ let s = 0, n = 0; for(let y = -r; y < h + r; y++){ if(y + r < h){ s += tmp[(y + r) * w + x]; n++; } if(y - r - 1 >= 0){ s -= tmp[(y - r - 1) * w + x]; n--; } if(y >= 0 && y < h) o[y * w + x] = s / n; } }
    return o; };
  const each = (w, h, f) => { const m = new Uint8Array(w * h); for(let y = 0; y < h; y++) for(let x = 0; x < w; x++) m[y * w + x] = f(x, y, y * w + x) ? 1 : 0; return m; };
  const ordered = (M, n) => (g, w, h, t, sf, yo) => each(w, h, (x, y, i) => V(g, i, t) < (M[((y + yo) % n) * n + (x % n)] + .5) / (n * n));
  const B2 = [0, 2, 3, 1], B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const CL = (() => { const n = 6, a = []; for(let y = 0; y < n; y++) for(let x = 0; x < n; x++) a.push([Math.hypot(x - 2.5, y - 2.5) + (x + y) * 1e-3, y * n + x]); a.sort((p, q) => p[0] - q[0]); const M = new Array(n * n); a.forEach(([, k], r) => M[k] = r); return M; })();
  /* --- classic --- */
  S.bayer2 = ordered(B2, 2); S.bayer4 = ordered(B4, 4); S.cluster = ordered(CL, 6);
  S.bluenoise = (g, w, h, t, sf, yo) => each(w, h, (x, y, i) => V(g, i, t) < (52.9829189 * ((0.06711056 * x + 0.00583715 * (y + yo)) % 1)) % 1);
  S.random = (g, w, h, t, sf, yo) => each(w, h, (x, y, i) => V(g, i, t) < hash(x, y + yo));
  S.serp = (g, w, h, t) => { const m = new Uint8Array(w * h); for(let y = 0; y < h; y++){ const r = y & 1, d = r ? -1 : 1; for(let k = 0; k < w; k++){ const x = r ? w - 1 - k : k, i = y * w + x, o = g[i], n = o < t ? 0 : 255, e = o - n; m[i] = n ? 0 : 1;
      if(x + d >= 0 && x + d < w) g[i + d] += e * 7 / 16; if(y + 1 < h){ if(x - d >= 0 && x - d < w) g[i + w - d] += e * 3 / 16; g[i + w] += e * 5 / 16; if(x + d >= 0 && x + d < w) g[i + w + d] += e / 16; } } } return m; };
  S.riemersma = (g, w, h, t) => { const m = new Uint8Array(w * h), Q = 16, W8 = []; for(let k = 0; k < Q; k++) W8.push(Math.pow(1 / 16, k / (Q - 1))); { const sm = W8.reduce((a, b) => a + b, 0); for(let k = 0; k < Q; k++) W8[k] /= sm; } const q = new Float32Array(Q); let qi = 0, N = 1; while(N < Math.max(w, h)) N <<= 1;
    const d2xy = d => { let x = 0, y = 0; for(let s = 1, tt = d; s < N; s <<= 1){ const rx = 1 & (tt >> 1), ry = 1 & (tt ^ rx); if(!ry){ if(rx){ x = s - 1 - x; y = s - 1 - y; } const tmp = x; x = y; y = tmp; } x += s * rx; y += s * ry; tt >>= 2; } return [x, y]; };
    for(let d = 0; d < N * N; d++){ const [x, y] = d2xy(d); if(x >= w || y >= h) continue; const i = y * w + x; let err = 0; for(let k = 0; k < Q; k++) err += q[(qi + k) % Q] * W8[Q - 1 - k];
      const v = g[i] + err, n = v < t ? 0 : 255; m[i] = n ? 0 : 1; q[qi] = v - n; qi = (qi + 1) % Q; } return m; };
  /* --- screens & patterns --- */
  const screen = (cell, f) => (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 1); return each(w, h, (x, y, i) => { const Y = y + yo, cx = ((x % cell) + cell) % cell - cell / 2 + .5, cy = ((Y % cell) + cell) % cell - cell / 2 + .5; return f(1 - V(b, i, t), cx / cell, cy / cell, x, Y); }); };
  S.dotmatrix = screen(6, (d, u, v) => Math.hypot(u, v) < Math.sqrt(d) * .58);
  S.diamonds = screen(8, (d, u, v) => Math.abs(u) + Math.abs(v) < Math.sqrt(d) * .72);
  S.squares = screen(6, (d, u, v) => Math.max(Math.abs(u), Math.abs(v)) < Math.sqrt(d) * .5);
  S.crossdots = screen(8, (d, u, v) => (Math.abs(u) < d * .3 || Math.abs(v) < d * .3) && Math.max(Math.abs(u), Math.abs(v)) < .15 + d * .4);
  S.triangles = screen(8, (d, u, v) => { const k = Math.sqrt(d) * .9; return v > -k / 2 && v < k / 2 && Math.abs(u) < (v + k / 2) / 2 * 1.15; });
  S.lineshalf = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 1); return each(w, h, (x, y, i) => { const p = (((x + y + yo) % 7) + 7) % 7 / 7; return Math.abs(p - .5) * 2 < 1 - V(b, i, t); }); };
  S.crosshatch = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 1); return each(w, h, (x, y, i) => { const d = 1 - V(b, i, t), Y = y + yo, j = hash(x >> 3, Y >> 3) < .5 ? 0 : 1;
    return (d > .15 && (x + Y + j) % 7 === 0) || (d > .38 && (((x - Y) % 7) + 7) % 7 === 0) || (d > .6 && Y % 4 === 0) || (d > .8 && x % 3 === 0) || d > .94; }); };
  S.stipple = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 1), m = new Uint8Array(w * h), c = 2;
    for(let gy = 0; gy < h + c; gy += c) for(let gx = 0; gx < w; gx += c){ const Y = gy + yo, px = gx + Math.floor(hash(gx, Y) * c), py = gy + Math.floor(hash(Y, gx + 7) * c); if(px >= w || py >= h) continue;
      const d = 1 - V(b, py * w + px, t); if(hash(px * 3 + 1, Y * 5 + 2) < Math.pow(d, 1.1) * 1.35){ m[py * w + px] = 1; if(d > .72){ if(px + 1 < w) m[py * w + px + 1] = 1; if(py + 1 < h) m[(py + 1) * w + px] = 1; } } } return m; };
  S.woodcut = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 2); return each(w, h, (x, y, i) => { const Y = y + yo, p = (((Y + 3.2 * Math.sin(x / 26 + Y / 90) + 2 * Math.sin(x / 9)) % 6) + 6) % 6 / 6; return Math.abs(p - .5) * 2 < 1.08 * (1 - V(b, i, t)); }); };
  S.waves = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 2); return each(w, h, (x, y, i) => { const v = V(b, i, t), Y = y + yo, p = (((Y + 9 * (1 - v) * Math.sin(x / 11)) % 7) + 7) % 7 / 7; return Math.abs(p - .5) * 2 < .18 + .6 * (1 - v); }); };
  S.circles = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 1); return each(w, h, (x, y, i) => { const r = Math.hypot(x - w / 2, y + yo - h / 2), p = (r % 6) / 6; return Math.abs(p - .5) * 2 < 1 - V(b, i, t); }); };
  S.spiral = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 1); return each(w, h, (x, y, i) => { const dx = x - w / 2, dy = y + yo - h / 2, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), p = ((((r - 6 * a / (2 * Math.PI)) % 6) + 6) % 6) / 6; return Math.abs(p - .5) * 2 < 1 - V(b, i, t); }); };
  S.thumb = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 3); return each(w, h, (x, y, i) => { const r = Math.hypot(x - w / 2, (y + yo - h / 2) * 1.2), p = (((r + 14 * V(b, i, t)) % 6) + 6) % 6 / 6; return Math.abs(p - .5) * 2 < .42; }); };
  S.truchet = (g, w, h, t, sf, yo) => { const b = blur(g, w, h, 2), c = 10; return each(w, h, (x, y, i) => { const Y = y + yo, tx = Math.floor(x / c), ty = Math.floor(Y / c), lx = x - tx * c, ly = Y - ty * c, f = hash(tx, ty) < .5;
    const ax = f ? 0 : c, d1 = Math.abs(Math.hypot(lx - ax, ly) - c / 2), d2 = Math.abs(Math.hypot(lx - (c - ax), ly - c) - c / 2), d = 1 - V(b, i, t); return Math.min(d1, d2) < .4 + d * 2.6; }); };
  S.contour = (g, w, h, t) => { const b = blur(g, w, h, 2), L = 9, q = i => Math.floor(V(b, i, t) * L); return each(w, h, (x, y, i) => x + 1 < w && y + 1 < h && (q(i) !== q(i + 1) || q(i) !== q(i + w))); };
  /* --- weird & creative --- */
  S.edges = (g, w, h, t) => { const b = blur(g, w, h, 1), k = 40 + (t - 128) * .5; return each(w, h, (x, y, i) => { if(!x || !y || x >= w - 1 || y >= h - 1) return false;
    const gx = b[i - w + 1] + 2 * b[i + 1] + b[i + w + 1] - b[i - w - 1] - 2 * b[i - 1] - b[i + w - 1], gy = b[i + w - 1] + 2 * b[i + w] + b[i + w + 1] - b[i - w - 1] - 2 * b[i - w] - b[i - w + 1]; return Math.hypot(gx, gy) > Math.max(12, k * 2); }); };
  S.relief = (g, w, h, t, sf, yo) => { const e = new Float32Array(g.length); for(let i = 0; i < g.length; i++){ const x = i % w, y = (i / w) | 0; e[i] = x > 1 && y > 1 ? 205 + (g[i] - g[i - 2 * w - 2]) * 2.4 : 255; }
    return ordered(B4, 4)(e, w, h, t, sf, yo); };
  S.noisegrain = (g, w, h, t, sf, yo) => each(w, h, (x, y, i) => { const n = (hash(x, y + yo) + hash(x + 99, y + yo + 7) + hash(x + 5, y + yo + 31) - 1.5) * .55; return V(g, i, t) + n < .5; });
  S.mezzotint = (g, w, h, t, sf, yo) => each(w, h, (x, y, i) => { const Y = y + yo, n = .55 * hash(x >> 1, Y >> 1) + .3 * hash(x, Y) + .15 * hash(x >> 2, Y >> 2); return V(g, i, t) < n; });
  S.vhs = (g, w, h, t, sf, yo) => { const o = new Float32Array(g.length); for(let y = 0; y < h; y++){ const Y = y + yo, sh = Math.round((hash(0, Y >> 2) - .5) * (hash(9, Y >> 5) < .2 ? 24 : 4)); for(let x = 0; x < w; x++){ const sx = Math.min(w - 1, Math.max(0, x - sh)); o[y * w + x] = g[y * w + sx] - (Y % 3 === 0 ? 40 : 0); } }
    return S.atkLike(o, w, h, t); };
  S.atkLike = (g, w, h, t) => { const m = new Uint8Array(w * h), K = KERNELS.atk; for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const i = y * w + x, o = g[i], n = o < t ? 0 : 255, e = o - n; m[i] = n ? 0 : 1; for(const k of K){ const X = x + k[0], Y = y + k[1]; if(X >= 0 && X < w && Y < h) g[Y * w + X] += e * k[2]; } } return m; };
  S.pixelsort = (g, w, h, t) => { const o = new Float32Array(g); for(let y = 0; y < h; y++){ let x = 0; while(x < w){ const v = o[y * w + x]; if(v > 60 && v < 215){ let e = x; while(e < w && o[y * w + e] > 60 && o[y * w + e] < 215) e++; const seg = Array.from(o.subarray(y * w + x, y * w + e)).sort((a, b) => a - b); o.set(seg, y * w + x); x = e; } else x++; } }
    return S.atkLike(o, w, h, t); };
  delete S.atkLikeName; return S; })();
window.FOTI_SHADERS = v9_SHADERS;
{ const _d = ditherGrayToMono; ditherGrayToMono = function(g, w, h, mode, t, sf, yOff, dotScale){
    const f = v9_SHADERS[mode]; if(!f || mode === 'atkLike') return _d.apply(this, arguments);
    if(Math.max(1, Math.round(dotScale || 1)) > 1) return _d.apply(this, arguments);   /* dotScale: the original averages, then calls back here at 1 */
    try{ return f(g, w, h, t == null ? 128 : t, sf || 0, yOff || 0); }catch(e){ return _d.call(this, g, w, h, 'fs', t, sf, yOff, 1); } }; }
/* the Shader list, in three families */
{ const sel = $('mode'), keep = sel.value; const og = (label, items) => { const g = document.createElement('optgroup'); g.label = label; items.forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; g.appendChild(o); }); return g; };
  const base = [...sel.options].map(o => [o.value, o.textContent]); sel.innerHTML = '';
  sel.appendChild(og('★ FOTITAS classics', base.filter(([v]) => v !== 'off')));
  sel.appendChild(og('Classic dithers', [['jarvis', 'Jarvis-Judice-Ninke (soft, wide)'], ['burkes', 'Burkes (clean)'], ['sierra', 'Sierra (smooth)'], ['sierra2', 'Sierra two-row'], ['sierralite', 'Sierra Lite (fast, gritty)'], ['shiaufan', 'Shiau-Fan'], ['serp', 'Serpentine Floyd-Steinberg'], ['riemersma', 'Riemersma (Hilbert curve)'], ['bayer4', 'Bayer 4×4 (chunky)'], ['bayer2', 'Bayer 2×2 (8-bit)'], ['bluenoise', 'Blue noise (film-like)'], ['random', 'Random noise'], ['cluster', 'Newsprint (clustered dots)']]));
  sel.appendChild(og('Screens & engraving', [['dotmatrix', 'Dot matrix'], ['diamonds', 'Diamond screen'], ['squares', 'Square mosaic'], ['crossdots', 'Plus signs'], ['triangles', 'Triangles'], ['lineshalf', 'Diagonal line screen'], ['crosshatch', 'Cross-hatching'], ['stipple', 'Stipple (pen dots)'], ['woodcut', 'Woodcut'], ['waves', 'Op-art waves'], ['circles', 'Concentric circles'], ['spiral', 'Spiral line'], ['contour', 'Topographic contours']]));
  sel.appendChild(og('Weird & creative', [['edges', 'Ink outline (edges)'], ['relief', 'Relief / emboss'], ['noisegrain', 'Film grain'], ['mezzotint', 'Mezzotint'], ['vhs', 'VHS glitch'], ['pixelsort', 'Pixel sort'], ['truchet', 'Truchet maze'], ['thumb', 'Fingerprint rings']]));
  sel.appendChild(og('—', base.filter(([v]) => v === 'off')));
  sel.value = keep || 'fs'; }
Object.assign(LOOKS, {
  newsprint: {mode: 'cluster', br: 6, ct: 12, gm: 1.05, th: 128, inv: false, inten: 84, coolPause: 0},
  woodcut: {mode: 'woodcut', br: 4, ct: 25, gm: 1.0, th: 128, inv: false, inten: 86, coolPause: 0},
  engraving: {mode: 'crosshatch', br: 8, ct: 18, gm: 1.0, th: 128, inv: false, inten: 84, coolPause: 0},
  stipple: {mode: 'stipple', br: 10, ct: 15, gm: 1.1, th: 128, inv: false, inten: 82, coolPause: 0},
  vortex: {mode: 'spiral', br: 0, ct: 20, gm: 1.0, th: 128, inv: false, inten: 86, coolPause: 0},
  glitch: {mode: 'vhs', br: 0, ct: 10, gm: 1.0, th: 128, inv: false, inten: 86, coolPause: 0},
  topo: {mode: 'contour', br: 0, ct: 10, gm: 1.0, th: 128, inv: false, inten: 80, coolPause: 0},
  ink: {mode: 'edges', br: 0, ct: 0, gm: 1.0, th: 128, inv: false, inten: 80, coolPause: 0}});
Object.assign(LOOK_NAMES, {newsprint: '📰 Newsprint', woodcut: '🪵 Woodcut', engraving: '✒️ Engraving', stipple: '🖊 Stipple', vortex: '🌀 Vortex', glitch: '📼 Glitch', topo: '🗺 Topo', ink: '🖋 Ink'});
{ const bar = $('presetBar'), off = bar.querySelector('[data-look="off"]');
  ['newsprint', 'woodcut', 'engraving', 'stipple', 'vortex', 'glitch', 'topo', 'ink'].forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.dataset.look = k; b.textContent = LOOK_NAMES[k]; bar.insertBefore(b, off); }); }

/* ---- my looks: save the current look (shader, sliders, invert, extras) with a name; synced with the account ---- */
const MYLOOK_KEYS = ['mode', 'br', 'ct', 'gm', 'th', 'sf', 'invert', 'lkSharp', 'lkShadow', 'lkHigh', 'lkVig', 'asciiSet', 'asciiSize', 'asciiGap', 'asciiText'];
function myLooks(){ try{ return JSON.parse(localStorage.getItem('fotitasMyLooks') || '[]') || []; }catch(_){ return []; } }
function myLooksSave(a){ try{ localStorage.setItem('fotitasMyLooks', JSON.stringify(a.slice(0, 30))); }catch(_){} try{ acctSettingsSoon(); }catch(_){} myLooksRender(); }
function myLookNow(){ const o = {}; MYLOOK_KEYS.forEach(k => { const e = $(k); if(!e) return; o[k] = e.type === 'checkbox' ? e.checked : e.value; }); return o; }
function myLookApply(L){ MYLOOK_KEYS.forEach(k => { const e = $(k); if(!e || L.v[k] == null) return; if(e.type === 'checkbox') e.checked = !!L.v[k]; else e.value = L.v[k]; });
  try{ setLookUI(); syncSoftSliderVisibility(); }catch(_){} ['br', 'ct', 'gm', 'th', 'sf', 'lkSharp', 'lkShadow', 'lkHigh', 'lkVig', 'asciiSize', 'asciiGap'].forEach(k => { const e = $(k); if(e) e.dispatchEvent(new Event('input', {bubbles: true})); });
  $('mode').dispatchEvent(new Event('change', {bubbles: true})); lookCustom = true; myLooks.cur = L.id; setLookUI(); myLooksRender(); schedule(); toast('🔖 ' + L.n); }
function myLooksRender(){ let row = $('myLooksRow'); if(!row){ row = document.createElement('div'); row.id = 'myLooksRow'; row.className = 'my-looks'; $('presetBar').after(row); }
  row.innerHTML = ''; const all = myLooks();
  const add = document.createElement('button'); add.type = 'button'; add.className = 'pill my-look-add'; add.textContent = '＋ ' + T('Save this look'); add.addEventListener('click', () => {
    const n = prompt(T('Name of your look'), T('My look') + ' ' + (all.length + 1)); if(n === null) return; const a = myLooks(); const L = {id: 'l' + Date.now().toString(36), n: String(n).trim().slice(0, 24) || T('My look'), v: myLookNow(), t: Date.now()}; a.unshift(L); myLooksSave(a); myLooks.cur = L.id; myLooksRender(); toast('🔖 ' + T('Saved:') + ' ' + L.n); });
  row.appendChild(add);
  all.forEach(L => { const w = document.createElement('span'); w.className = 'my-look' + (myLooks.cur === L.id ? ' on' : '');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = '🔖 ' + L.n; b.title = (L.v.mode || '') + ' · ' + T('tap to use'); b.addEventListener('click', () => myLookApply(L));
    const x = document.createElement('button'); x.type = 'button'; x.className = 'pill my-look-x'; x.textContent = '✕'; x.title = T('Delete this look'); x.addEventListener('click', () => fotiAsk('🗑 ' + L.n, T('Delete this saved look?'), [['🗑 ' + T('Delete'), () => myLooksSave(myLooks().filter(z => z.id !== L.id)), 'danger'], [T('Cancel')]]));
    w.append(b, x); row.appendChild(w); }); }
myLooksRender();
document.querySelectorAll('#presetBar').forEach(b => b.addEventListener('click', () => { myLooks.cur = null; setTimeout(myLooksRender, 0); }));
{ const _s = acctSettings; acctSettings = function(){ const o = _s.apply(this, arguments); o.myLooks = myLooks(); return o; };
  const use = st => { if(st && Array.isArray(st.myLooks)){ const mine = myLooks(), ids = new Set(mine.map(l => l.id)); const merged = mine.concat(st.myLooks.filter(l => l && l.id && !ids.has(l.id))); try{ localStorage.setItem('fotitasMyLooks', JSON.stringify(merged.slice(0, 30))); }catch(_){} myLooksRender(); } };
  const _l = acctLoad; acctLoad = async function(rec){ const r = await _l.apply(this, arguments); use(rec && rec.settings); return r; };
  const _c = cloudApply; cloudApply = function(st){ const r = _c.apply(this, arguments); use(st); return r; }; }

