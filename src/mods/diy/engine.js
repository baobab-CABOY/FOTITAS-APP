/* ===================== V1.8.2 BUILD YOUR OWN MOD (.fotitas) =====================
   A .fotitas file is plain JSON: a list of image steps from a fixed menu, plus up to 8 sliders/switches/choices.
   It is data, never code: no script, no web address, no picture from outside, no access to the app or the printer.
   The engine below is the only thing that runs, so a mod can only change the picture (format: docs/MOD-FORMAT.md). */
const UMOD = (() => {
  const LIM = {bytes: 65536, steps: 40, controls: 8, str: 200, side: 1000, heavy: 12};   /* review: 1000 px and 12 full-picture warps keep an iPhone responsive */
  const HEAVY = new Set(['sharpen', 'emboss', 'edges', 'kaleido', 'wave', 'swirl', 'halftone', 'blur']);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const COL = ['black', 'white'];
  const N = (min, max, def) => ({t: 'n', min, max, def}), E = (vals, def) => ({t: 'e', vals, def}), S = (max, def) => ({t: 's', max, def});
  const FONTS = ['mono', 'typewriter', 'courier', 'cutive', 'zmarker', 'scrawl', 'bangers', 'glitch', 'graffiti', 'scribble', 'dynamo', 'serif', 'sans'];
  /* settings that are a number of pixels: true for a picture of 1000 px on its long side; HD makes them bigger by the same share, so SD and HD look alike */
  const PIXELS = {blur: ['radius'], pixelate: ['size'], scanlines: ['gap', 'thickness'], halftone: ['size'], wave: ['amp']};
  /* the whole menu: op → its settings (anything else is refused) */
  const OPS = {
    grayscale: {}, invert: {}, emboss: {},
    brightness: {amount: N(-100, 100, 0)}, contrast: {amount: N(-100, 100, 0)}, gamma: {amount: N(0.2, 5, 1)},
    levels: {black: N(0, 254, 0), white: N(1, 255, 255)}, threshold: {level: N(0, 255, 128)}, posterize: {levels: N(2, 16, 4)},
    blur: {radius: N(0, 20, 2)}, sharpen: {amount: N(0, 300, 100)}, noise: {amount: N(0, 100, 20), seed: N(1, 99999, 7)},
    pixelate: {size: N(1, 64, 8)}, edges: {amount: N(0, 100, 100)},
    mirror: {side: E(['left', 'right', 'top', 'bottom'], 'left')}, flip: {axis: E(['h', 'v'], 'h')}, rotate: {deg: E([90, 180, 270], 90)},
    crop: {aspect: E(['square', '4:3', '3:4', '16:9', '9:16'], 'square')},
    vignette: {amount: N(0, 100, 50)}, scanlines: {gap: N(2, 20, 4), thickness: N(1, 10, 1), darkness: N(0, 100, 60)},
    halftone: {size: N(3, 24, 6)}, kaleido: {segments: N(2, 16, 6)},
    wave: {amp: N(0, 60, 10), freq: N(0.1, 20, 3), axis: E(['x', 'y'], 'x')}, swirl: {amount: N(-720, 720, 180)},
    tile: {n: N(1, 8, 2)}, shift: {x: N(-100, 100, 0), y: N(-100, 100, 0)},
    border: {size: N(0, 100, 10), color: E(COL, 'black')},
    mix: {with: E(['original', 'flip-h', 'flip-v'], 'original'), amount: N(0, 100, 50), mode: E(['normal', 'multiply', 'screen', 'difference'], 'normal')},
    text: {text: S(60, 'FOTITAS'), size: N(8, 200, 40), x: N(0, 100, 50), y: N(0, 100, 90), color: E(COL, 'white'), font: E(FONTS, 'mono'), outline: N(0, 20, 4)}
  };
  const bad = m => { const e = new Error(m); e.umod = true; throw e; };
  const str = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').slice(0, max);
  /* openmod/1 (docs/MOD-PROTOCOL.md): the same mod with a header any app can read. It becomes the format below, then passes the very same checks. */
  const NAMES = v => { if(v && typeof v === 'object'){ const l = typeof window !== 'undefined' && window.__i18n ? window.__i18n.lang : 'en'; return has(v, l) && typeof v[l] === 'string' ? v[l] : typeof v.en === 'string' ? v.en : Object.values(v).find(x => typeof x === 'string') || ''; } return v; };
  function fromOpen(j){
    if(j.kind !== undefined && j.kind !== 'effect') bad('This mod is a "' + str(j.kind, 20) + '". This version of FOTITAS runs "effect" mods.');
    const need = (j.needs && typeof j.needs === 'object' && j.needs) || {}, steps = j.body && j.body.steps;
    if(Array.isArray(need.steps)){ const no = need.steps.filter(x => typeof x !== 'string' || !has(OPS, x)); if(no.length) bad('This mod needs something this version of FOTITAS does not have: ' + no.slice(0, 5).map(x => str(x, 20)).join(', ') + '.'); }
    if(need.photos !== undefined && need.photos !== 0 && need.photos !== 1) bad('This mod needs ' + str(need.photos, 6) + ' photos. This version of FOTITAS gives a mod one photo.');
    if(Array.isArray(need.tools) && need.tools.length) bad('This mod needs tools this version of FOTITAS does not have: ' + need.tools.slice(0, 5).map(x => str(x, 20)).join(', ') + '.');
    if(Array.isArray(j.assets) && j.assets.length) bad('This mod has pictures inside. This version of FOTITAS cannot open them yet.');
    return {fotitas_mod: 1, id: str(j.id, 80).replace(/\//g, '-'), name: NAMES(j.name), icon: j.icon, author: j.author, version: j.version, desc: NAMES(j.desc),
      controls: (Array.isArray(j.controls) ? j.controls : []).map(c => c && typeof c === 'object' ? {...c, label: NAMES(c.label)} : c), steps}; }
  function parse(text){
    if(typeof text !== 'string') bad('Not a text file.');
    if(text.length > LIM.bytes) bad('The file is too big (64 KB max).');
    let j; try{ j = JSON.parse(text); }catch(_){ bad('This is not a .fotitas mod (it is not valid JSON).'); }
    const open = !!(j && typeof j === 'object' && j.format === 'openmod/1'), head = open ? {format: 'openmod/1', license: str(j.license, 30), basedOn: str(j.basedOn, 100)} : null; if(open) j = fromOpen(j);
    if(!j || typeof j !== 'object' || j.fotitas_mod !== 1) bad('This is not a .fotitas mod (missing "fotitas_mod": 1).');
    const m = {fotitas_mod: 1, id: str(j.id, 40).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, ''), name: str(j.name, 40).trim(), icon: Array.from(str(j.icon || '🧩', 16)).slice(0, 2).join('') || '🧩',
      author: str(j.author || 'someone', 32), desc: str(j.desc, LIM.str), version: str(j.version || '1', 14), controls: [], steps: []};
    if(!m.id) bad('The mod needs an "id" (letters, numbers, dashes).'); if(!m.name) bad('The mod needs a "name".');
    const ctl = Array.isArray(j.controls) ? j.controls : [];
    if(ctl.length > LIM.controls) bad('Too many controls (8 max).');
    const seen = new Set(), RES = /^(__proto__|constructor|prototype|toString|valueOf|hasOwnProperty)$/;
    ctl.forEach((c, i) => { const id = str(c && c.id, 20).replace(/[^a-zA-Z0-9_]/g, ''); if(!id) bad('Control ' + (i + 1) + ' needs an "id".'); if(RES.test(id) || seen.has(id)) bad('Control id "' + id + '" is reserved or used twice.'); seen.add(id);
      const type = ['slider', 'toggle', 'choice'].includes(c.type) ? c.type : 'slider', o = {id, type, label: str(c.label || id, 40)};
      if(type === 'slider'){ o.min = num(c.min, 0); o.max = num(c.max, 100); if(o.max <= o.min) o.max = o.min + 1; o.step = Math.max(0.01, num(c.step, 1)); o.value = clamp(num(c.value, o.min), o.min, o.max); }
      else if(type === 'toggle') o.value = c.value ? 1 : 0;
      else { o.options = (Array.isArray(c.options) ? c.options : []).slice(0, 12).map(v => typeof v === 'number' ? v : str(v, 30)); if(!o.options.length) bad('Choice "' + id + '" needs "options".'); o.value = o.options.includes(c.value) ? c.value : o.options[0]; }
      m.controls.push(o); });
    const steps = Array.isArray(j.steps) ? j.steps : bad('The mod needs a "steps" list.');
    if(!steps.length) bad('The mod has no steps.'); if(steps.length > LIM.steps) bad('Too many steps (40 max).');
    const ids = new Set(m.controls.map(c => c.id));
    steps.forEach((s, i) => { const op = s && s.op, spec = typeof op === 'string' && has(OPS, op) ? OPS[op] : null; if(!spec) bad('Step ' + (i + 1) + ': unknown "' + str(op, 20) + '". Allowed: ' + Object.keys(OPS).join(', ') + '.');
      const o = {op};
      Object.keys(s).forEach(k => { if(k === 'op') return;
        if(k === 'if'){ const r = ref(s.if); if(!r || !ids.has(r.c)) bad('Step ' + (i + 1) + ': "if" must name a control.'); o.if = r; return; }
        const p = has(spec, k) ? spec[k] : null; if(!p) bad('Step ' + (i + 1) + ' (' + op + '): unknown setting "' + str(k, 20) + '".');
        const r = ref(s[k]); if(r){ if(!ids.has(r.c)) bad('Step ' + (i + 1) + ': no control called "' + r.c + '".'); o[k] = r; return; }
        if(p.t === 'n'){ if(typeof s[k] !== 'number' || !isFinite(s[k])) bad('Step ' + (i + 1) + ' (' + op + '): "' + k + '" must be a number.'); o[k] = clamp(s[k], p.min, p.max); }
        else if(p.t === 'e'){ if(!p.vals.includes(s[k])) bad('Step ' + (i + 1) + ' (' + op + '): "' + k + '" must be one of ' + p.vals.join(', ') + '.'); o[k] = s[k]; }
        else o[k] = str(s[k], p.max); });
      m.steps.push(o); });
    if(m.steps.filter(s => HEAVY.has(s.op)).length > LIM.heavy) bad('Too many heavy steps (blur, sharpen, emboss, edges, halftone, kaleido, wave, swirl): ' + LIM.heavy + ' max.');
    if(head) m.open = head;
    return m;
  }
  function num(v, d){ return typeof v === 'number' && isFinite(v) ? v : d; }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function ref(v){ if(typeof v === 'string' && /^\$[a-zA-Z0-9_]{1,20}$/.test(v)) return {c: v.slice(1), times: 1, plus: 0};
    if(v && typeof v === 'object' && typeof v.control === 'string') return {c: v.control.slice(0, 20), times: num(v.times, 1), plus: num(v.plus, 0)}; return null; }
  function val(step, k, vals){ const spec = OPS[step.op][k]; let v = step[k];
    if(v === undefined) v = spec.def;
    else if(v && typeof v === 'object' && v.c){ const x = has(vals, v.c) ? vals[v.c] : spec.def; v = typeof x === 'number' ? x * v.times + v.plus : x; }
    if(spec.t === 'n') return clamp(+v || 0, spec.min, spec.max);
    if(spec.t === 'e'){ if(spec.vals.includes(v)) return v; const n = +v; return spec.vals.includes(n) ? n : spec.def; }
    return str(v, spec.max);
  }
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const ctx = c => c.getContext('2d', {willReadFrequently: true});
  const px = (c, fn) => { const x = ctx(c), id = x.getImageData(0, 0, c.width, c.height); fn(id.data, c.width, c.height); x.putImageData(id, 0, 0); return c; };
  const lum = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  const lut = (c, f) => { const t = new Uint8ClampedArray(256); for(let i = 0; i < 256; i++) t[i] = f(i); return px(c, d => { for(let i = 0; i < d.length; i += 4){ d[i] = t[d[i]]; d[i + 1] = t[d[i + 1]]; d[i + 2] = t[d[i + 2]]; } }); };
  const conv = (c, k, add, q0 = 1) => { const w = c.width, h = c.height, s = ctx(c).getImageData(0, 0, w, h).data, o = cv(w, h);
    return px(o, d => { for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ let r = 0, g = 0, b = 0, n = 0;
      for(let j = -1; j <= 1; j++) for(let i = -1; i <= 1; i++){ const q = ((clamp(y + j * q0, 0, h - 1)) * w + clamp(x + i * q0, 0, w - 1)) * 4, kk = k[n++]; r += s[q] * kk; g += s[q + 1] * kk; b += s[q + 2] * kk; }
      const p = (y * w + x) * 4; d[p] = r + add; d[p + 1] = g + add; d[p + 2] = b + add; d[p + 3] = 255; } }); };
  const remap = (c, f) => { const w = c.width, h = c.height, s = ctx(c).getImageData(0, 0, w, h).data, o = cv(w, h);
    return px(o, d => { for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const [u, v] = f(x, y, w, h), sx = clamp(Math.round(u), 0, w - 1), sy = clamp(Math.round(v), 0, h - 1), q = (sy * w + sx) * 4, p = (y * w + x) * 4;
      d[p] = s[q]; d[p + 1] = s[q + 1]; d[p + 2] = s[q + 2]; d[p + 3] = 255; } }); };
  const draw = (w, h, fn) => { const o = cv(w, h), x = o.getContext('2d'); fn(x, o); return o; };
  const RUN = {
    grayscale: c => px(c, d => { for(let i = 0; i < d.length; i += 4){ const v = lum(d, i); d[i] = d[i + 1] = d[i + 2] = v; } }),
    invert: c => lut(c, v => 255 - v),
    brightness: (c, p) => lut(c, v => v + p.amount * 2.55),
    contrast: (c, p) => { const f = (259 * (p.amount * 2.55 + 255)) / (255 * (259 - p.amount * 2.55)); return lut(c, v => f * (v - 128) + 128); },
    gamma: (c, p) => lut(c, v => 255 * Math.pow(v / 255, 1 / p.amount)),
    levels: (c, p) => { const a = Math.min(p.black, p.white - 1), b = Math.max(p.white, a + 1); return lut(c, v => (v - a) * 255 / (b - a)); },
    threshold: (c, p) => px(c, d => { for(let i = 0; i < d.length; i += 4){ const v = lum(d, i) >= p.level ? 255 : 0; d[i] = d[i + 1] = d[i + 2] = v; } }),
    posterize: (c, p) => { const n = Math.round(p.levels) - 1; return lut(c, v => Math.round(v / 255 * n) * 255 / n); },
    blur: (c, p) => { const r = Math.round(p.radius); if(r < 1) return c;   /* review: ctx.filter is missing on iPhone, so a hand box blur (3 passes ≈ gaussian) */
      return px(c, (d, w, h) => { const t = new Uint8ClampedArray(d.length); for(let pass = 0; pass < 3; pass++){ for(let y = 0; y < h; y++) for(let ch = 0; ch < 3; ch++){ let a = 0; for(let x = -r; x <= r; x++) a += d[(y * w + clamp(x, 0, w - 1)) * 4 + ch];
        for(let x = 0; x < w; x++){ t[(y * w + x) * 4 + ch] = a / (2 * r + 1); a += d[(y * w + Math.min(w - 1, x + r + 1)) * 4 + ch] - d[(y * w + Math.max(0, x - r)) * 4 + ch]; } }
        for(let x = 0; x < w; x++) for(let ch = 0; ch < 3; ch++){ let a = 0; for(let y = -r; y <= r; y++) a += t[(clamp(y, 0, h - 1) * w + x) * 4 + ch];
        for(let y = 0; y < h; y++){ d[(y * w + x) * 4 + ch] = a / (2 * r + 1); a += t[(Math.min(h - 1, y + r + 1) * w + x) * 4 + ch] - t[(Math.max(0, y - r) * w + x) * 4 + ch]; } } } }); },
    sharpen: (c, p, o, q) => { const a = p.amount / 100; return conv(c, [0, -a, 0, -a, 1 + 4 * a, -a, 0, -a, 0], 0, q); },
    emboss: (c, p, o, q) => conv(c, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 0, q),
    edges: (c, p, o, q) => { const e = conv(RUN.grayscale(c), [-1, -1, -1, -1, 8, -1, -1, -1, -1], 0, q), a = p.amount / 100; return px(e, d => { for(let i = 0; i < d.length; i += 4){ const v = 255 - d[i] * a; d[i] = d[i + 1] = d[i + 2] = v; } }); },
    noise: (c, p, o, q) => { let s = Math.round(p.seed) || 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const a = p.amount * 2.55;
      if(q > 1){ return px(c, (d, w, h) => { const gw = Math.ceil(w / q), g = new Float32Array(gw * Math.ceil(h / q)); for(let i = 0; i < g.length; i++) g[i] = (r() - 0.5) * a;   /* HD: the same grain, each speck q pixels wide */
        for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const n = g[(y / q | 0) * gw + (x / q | 0)], i = (y * w + x) * 4; d[i] += n; d[i + 1] += n; d[i + 2] += n; } }); }
      return px(c, d => { for(let i = 0; i < d.length; i += 4){ const n = (r() - 0.5) * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; } }); },
    pixelate: (c, p) => { const s = Math.max(1, Math.round(p.size)), t = cv(Math.ceil(c.width / s), Math.ceil(c.height / s)); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
      return draw(c.width, c.height, x => { x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, t.width * s, t.height * s); }); },
    mirror: (c, p) => draw(c.width, c.height, x => { const w = c.width, h = c.height; x.drawImage(c, 0, 0);
      if(p.side === 'left'){ x.translate(w, 0); x.scale(-1, 1); x.drawImage(c, 0, 0, w / 2, h, 0, 0, w / 2, h); }
      else if(p.side === 'right'){ x.translate(w, 0); x.scale(-1, 1); x.drawImage(c, w / 2, 0, w / 2, h, w / 2, 0, w / 2, h); }
      else if(p.side === 'top'){ x.translate(0, h); x.scale(1, -1); x.drawImage(c, 0, 0, w, h / 2, 0, 0, w, h / 2); }
      else { x.translate(0, h); x.scale(1, -1); x.drawImage(c, 0, h / 2, w, h / 2, 0, h / 2, w, h / 2); } }),
    flip: (c, p) => draw(c.width, c.height, x => { if(p.axis === 'h'){ x.translate(c.width, 0); x.scale(-1, 1); } else { x.translate(0, c.height); x.scale(1, -1); } x.drawImage(c, 0, 0); }),
    rotate: (c, p) => { const q = p.deg !== 180; return draw(q ? c.height : c.width, q ? c.width : c.height, (x, o) => { x.translate(o.width / 2, o.height / 2); x.rotate(p.deg * Math.PI / 180); x.drawImage(c, -c.width / 2, -c.height / 2); }); },
    crop: (c, p) => { const a = {square: 1, '4:3': 4 / 3, '3:4': 3 / 4, '16:9': 16 / 9, '9:16': 9 / 16}[p.aspect]; let w = c.width, h = c.height; if(w / h > a) w = h * a; else h = w / a;
      return draw(w, h, x => x.drawImage(c, (c.width - w) / 2, (c.height - h) / 2, w, h, 0, 0, w, h)); },
    vignette: (c, p) => draw(c.width, c.height, x => { const w = c.width, h = c.height; x.drawImage(c, 0, 0); const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.hypot(w, h) / 2);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + p.amount / 100 + ')'); x.fillStyle = g; x.fillRect(0, 0, w, h); }),
    scanlines: (c, p) => draw(c.width, c.height, x => { x.drawImage(c, 0, 0); x.fillStyle = 'rgba(0,0,0,' + p.darkness / 100 + ')'; const g = Math.max(1, Math.round(p.gap)), t = Math.min(g, Math.max(1, Math.round(p.thickness))); for(let y = 0; y < c.height; y += g) x.fillRect(0, y, c.width, t); }),
    halftone: (c, p) => { const s = Math.max(2, Math.round(p.size)), d = ctx(c).getImageData(0, 0, c.width, c.height).data;
      return draw(c.width, c.height, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
        for(let y = 0; y < c.height; y += s) for(let X = 0; X < c.width; X += s){ const cx = Math.min(c.width - 1, X + s / 2 | 0), cy = Math.min(c.height - 1, y + s / 2 | 0), v = lum(d, (cy * c.width + cx) * 4), r = (1 - v / 255) * s * 0.72;
          if(r > 0.3){ x.beginPath(); x.arc(X + s / 2, y + s / 2, r, 0, Math.PI * 2); x.fill(); } } }); },
    kaleido: (c, p) => { const n = Math.round(p.segments), seg = Math.PI * 2 / n; return remap(c, (x, y, w, h) => { const dx = x - w / 2, dy = y - h / 2, r = Math.hypot(dx, dy); let a = Math.atan2(dy, dx); a = ((a % seg) + seg) % seg; if(a > seg / 2) a = seg - a; return [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)]; }); },
    wave: (c, p) => remap(c, (x, y, w, h) => p.axis === 'x' ? [x + Math.sin(y / h * Math.PI * 2 * p.freq) * p.amp, y] : [x, y + Math.sin(x / w * Math.PI * 2 * p.freq) * p.amp]),
    swirl: (c, p) => remap(c, (x, y, w, h) => { const dx = x - w / 2, dy = y - h / 2, R = Math.min(w, h) / 2, r = Math.hypot(dx, dy); if(r >= R) return [x, y]; const a = Math.atan2(dy, dx) + (1 - r / R) * p.amount * Math.PI / 180; return [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)]; }),
    tile: (c, p) => { const n = Math.round(p.n); return draw(c.width, c.height, x => { const w = c.width / n, h = c.height / n; for(let j = 0; j < n; j++) for(let i = 0; i < n; i++) x.drawImage(c, i * w, j * h, w, h); }); },
    shift: (c, p) => draw(c.width, c.height, x => { const dx = Math.round(c.width * p.x / 100), dy = Math.round(c.height * p.y / 100); for(let j = -1; j <= 1; j++) for(let i = -1; i <= 1; i++) x.drawImage(c, dx + i * c.width, dy + j * c.height); }),
    border: (c, p) => { const b = Math.round(Math.min(c.width, c.height) * p.size / 400); return draw(c.width, c.height, x => { x.fillStyle = p.color === 'white' ? '#fff' : '#000'; x.fillRect(0, 0, c.width, c.height); x.drawImage(c, b, b, c.width - 2 * b, c.height - 2 * b); }); },
    mix: (c, p, orig) => draw(c.width, c.height, x => { x.drawImage(c, 0, 0); x.globalAlpha = p.amount / 100; x.globalCompositeOperation = p.mode === 'normal' ? 'source-over' : p.mode;
      if(p.with === 'flip-h'){ x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); } else if(p.with === 'flip-v'){ x.translate(0, c.height); x.scale(1, -1); x.drawImage(c, 0, 0); } else { const s = Math.max(c.width / orig.width, c.height / orig.height), sw = c.width / s, sh = c.height / s; x.drawImage(orig, (orig.width - sw) / 2, (orig.height - sh) / 2, sw, sh, 0, 0, c.width, c.height); } }),   /* review: cover-fit after rotate / crop */
    text: (c, p) => draw(c.width, c.height, x => { x.drawImage(c, 0, 0); const s = Math.round(p.size * c.width / 384), fs = (typeof LBL_FONTS !== 'undefined' && LBL_FONTS[p.font]) || (p.font === 'serif' ? 'bold {s}px Georgia,serif' : 'bold {s}px Arial,sans-serif');
      x.font = fs.replace('{s}', s); x.textAlign = 'center'; x.textBaseline = 'middle'; const X = c.width * p.x / 100, Y = c.height * p.y / 100;
      if(p.outline > 0){ x.lineWidth = p.outline * c.width / 384; x.lineJoin = 'round'; x.strokeStyle = p.color === 'white' ? '#000' : '#fff'; x.strokeText(p.text, X, Y); }
      x.fillStyle = p.color === 'white' ? '#fff' : '#000'; x.fillText(p.text, X, Y); })
  };
  /* big = HD: the long side of the result (never larger than the photo). Without it: 1000 px, exactly as always. */
  function run(m, img, vals, big){
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height, k = Math.min(1, (big || LIM.side) / Math.max(w0, h0));
    let c = cv(w0 * k, h0 * k); { const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); }
    const long = Math.max(c.width, c.height), q = m.open ? long / LIM.side : long / Math.min(LIM.side, Math.max(w0, h0)), qi = Math.max(1, Math.round(q));   /* openmod: pixel sizes always mean "for 1000 px", also on a small photo */
    const orig = c, V = Object.create(null); m.controls.forEach(ct => V[ct.id] = has(vals || {}, ct.id) ? vals[ct.id] : ct.value); vals = V;
    for(const s of m.steps){ if(s.if && !vals[s.if.c]) continue; if(!has(RUN, s.op)) continue; const p = {}; Object.keys(OPS[s.op]).forEach(kk => p[kk] = val(s, kk, vals)); if(q !== 1) (PIXELS[s.op] || []).forEach(kk => { p[kk] *= q; }); const r = RUN[s.op](c, p, orig, qi); if(r && r.getContext) c = r; }
    return c;
  }
  /* HD stays about as quick as the heaviest SD mod allowed: many or slow steps = a smaller HD picture (between 1000 and 2000 px) */
  const hdSide = m => Math.round(LIM.side * Math.min(2, Math.sqrt(Math.max(1, 64 / m.steps.reduce((a, s) => a + (HEAVY.has(s.op) ? 3 : 1), 0)))));
  return {parse, run, hdSide, OPS, LIM};
})();

const UMOD_SAMPLE = "{\n  \"fotitas_mod\": 1,\n  \"id\": \"zine-xerox\",\n  \"name\": \"Zine Xerox\",\n  \"icon\": \"📠\",\n  \"author\": \"FOTITAS\",\n  \"version\": \"1\",\n  \"desc\": \"A photocopy-of-a-photocopy look: crushed contrast, toner grain, a wobble and a stamped title.\",\n  \"controls\": [\n    {\"id\": \"crush\", \"label\": \"Toner (contrast)\", \"type\": \"slider\", \"min\": 0, \"max\": 90, \"value\": 55},\n    {\"id\": \"grain\", \"label\": \"Grain\", \"type\": \"slider\", \"min\": 0, \"max\": 80, \"value\": 30},\n    {\"id\": \"wobble\", \"label\": \"Copier wobble\", \"type\": \"slider\", \"min\": 0, \"max\": 12, \"value\": 3},\n    {\"id\": \"lines\", \"label\": \"Scan lines\", \"type\": \"toggle\", \"value\": 1},\n    {\"id\": \"title\", \"label\": \"Title\", \"type\": \"choice\", \"options\": [\"ZINE\", \"NO. 1\", \"COPY\", \"FOTITAS\"], \"value\": \"ZINE\"}\n  ],\n  \"steps\": [\n    {\"op\": \"grayscale\"},\n    {\"op\": \"contrast\", \"amount\": \"$crush\"},\n    {\"op\": \"noise\", \"amount\": \"$grain\", \"seed\": 42},\n    {\"op\": \"wave\", \"amp\": \"$wobble\", \"freq\": 2, \"axis\": \"x\"},\n    {\"op\": \"scanlines\", \"gap\": 5, \"thickness\": 1, \"darkness\": 35, \"if\": \"$lines\"},\n    {\"op\": \"border\", \"size\": 6, \"color\": \"white\"},\n    {\"op\": \"text\", \"text\": \"$title\", \"size\": 54, \"x\": 50, \"y\": 88, \"color\": \"black\", \"font\": \"typewriter\", \"outline\": 6}\n  ]\n}\n";
