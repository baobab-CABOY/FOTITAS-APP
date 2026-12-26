'use strict';
/* TIMINI V2: the printer families of TiMini Print Community that FOTITAS did not have yet (cat V5G / V5X / V5C, A4 cats, ESC * cats,
   Phomemo ESC, Luck and Luck A4, Instaprint, HPRT, Eleph, ToPrint, YK Astra). Re-implementation of timiniprint/protocol/ and printing/runtime/,
   Apache-2.0, Copyright 2026 Daniel Banecki: vendor/timini/LICENSE + NOTICE. The printer list is vendor/timini/catalog.js.
   tests/t27.js compares these builders with bytes made by TiMini's own code (tests/fixtures/timini_v2_golden.json). Not printed by FOTITAS yet. */
{
  const {B, cat, txt, le, be, be4, starts, PAIR, SERIAL} = V2;
  const C = window.TIMINI_CATALOG || {models: {}, names: {}, prefixes: []};
  const pkt = (pre, cmd, data) => { const p = B(data); return B(pre, cmd, 0, le(p.length), [...p], crc8p7(p), 0xFF); };
  const P51 = [0x51, 0x78], P12 = [0x12, 0x51, 0x78], P56 = [0x56, 0x88], P22 = [0x22, 0x21];
  const row = (s, y, lsb) => regPack(s.m, s.w, y, 1, lsb), rowsOf = (s, f) => Array.from({length: s.h}, (_, y) => f(y)).flat();
  const gs = s => gsv0(s.w >> 3, s.h, regPack(s.m, s.w, 0, s.h, false)), pick = (t, lvl) => t ? t[lvl <= 2 ? 0 : lvl >= 4 ? 2 : 1] : null;
  const z = (cmd, s) => { const c = V2.zlib10(regPack(s.m, s.w, 0, s.h, false)); return {d: cat(B(cmd, be(s.w >> 3), be(s.h), be4(c.length)), c), rows: s.h, end: true}; };   /* a compressed picture cannot be cut short: it is sent whole */

  /* ---- cat families ---- r = the TiMini recipe (catalogue row), lvl = 1..5 */
  function tiny(r, s, lvl){
    const pre = r.f === 'tiny_prefixed' ? P12 : P51, p = (c, d) => pkt(pre, c, d), en = pick(r.energy, lvl) || 0, eight = r.v === 'line_eight' || r.v === 'professional', out = [], k300 = r.dpi === 300;
    if(/^esc_star/.test(r.v || '')){
      let e = en; while(e > 255) e >>= 8;
      out.push({d: cat(B(0x1B, 0x40, 0x12, 0x23, e), p(0xBE, [0]))});
      for(let y = 0; y < s.h; y += 24){ const o = new Uint8Array(5 + s.w * 3 + 4); o.set([0x1B, 0x2A, 33, ...le(s.w)]); for(let x = 0; x < s.w; x++) for(let b = 0; b < 24; b++) if(y + b < s.h && s.m[(y + b) * s.w + x]) o[5 + x * 3 + (b >> 3)] |= 128 >> (b & 7); o.set([0x1B, 0x33, 0, 0x0A], 5 + s.w * 3); out.push({d: o, row: true, rows: 24}); }
      if(s.last) out.push({d: B(0x1B, 0x64, k300 ? 4 : 3), end: true}); out.push({d: p(0xA3, [0]), end: true}); return out;
    }
    if(r.pad){ const W = s.w + r.pad, o = new Uint8Array(W * s.h); for(let y = 0; y < s.h; y++) o.set(s.m.subarray(y * s.w, (y + 1) * s.w), y * W + r.pad); s = Object.assign({}, s, {m: o, w: W}); }
    if(r.v === 'professional') out.push({d: p(0xA6, [5])});
    out.push({d: p(0xA4, [0x30 + lvl])}); if(en > 0) out.push({d: p(0xAF, le(en))}); out.push({d: p(0xBE, [0])}, {d: p(0xBD, [r.speed])});
    for(let y = 0; y < s.h; y++){
      const rle = r.enc === 'tiny_rle' ? tinyRle(s.m.subarray(y * s.w, (y + 1) * s.w)) : null;
      out.push({d: rle && rle.length <= (s.w >> 3) ? p(0xBF, rle) : p(0xA2, [...row(s, y, r.lsb !== false)]), row: true, rows: 1});
      if(r.v !== 'professional' && (y + 1) % 200 === 0) out.push({d: p(0xBD, [r.speed]), row: true});
    }
    if(eight){ if(s.last) out.push({d: p(0xA1, [...le(r.lsb === false ? 100 : r.ppf * (k300 ? 72 : 48)), 0x11]), end: true}); out.push({d: p(0xA3, [0]), end: true}); return out; }
    if(s.last){ out.push({d: p(0xBD, [0]), end: true}); for(let i = 0; i < r.ppf; i++) out.push({d: p(0xA1, k300 ? [0x48, 0] : [0x30, 0]), end: true}); out.push({d: p(0xBD, [0]), end: true}, {d: p(0xA3, [0]), end: true}); }
    return out;
  }
  const LAT = [0xAA, 0x55, 0x17, 0x38, 0x44, 0x5F, 0x5F, 0x5F, 0x44, 0x38, 0x2C], LATEND = [0xAA, 0x55, 0x17, 0, 0, 0, 0, 0, 0, 0, 0x17];
  function v5g(r, s, lvl){
    const p = (c, d) => pkt(P51, c, d), out = [...(r.den ? [{d: p(0xF2, [1, pick(r.den, lvl)])}] : []), {d: p(0xA3, [0])}, {d: p(0xA4, [0x30 + lvl])}, {d: p(0xA6, LAT)}, {d: p(0xAF, le(pick(r.energy, lvl)))}, {d: p(0xBE, [0])}];
    if(s.first) out.push({d: p(0xBD, [0x0A])});
    for(let y = 0; y < s.h; y++) out.push({d: p(0xA2, [...row(s, y, true)]), row: true, rows: 1});
    if(s.last){ out.push({d: p(0xBD, [0x19]), end: true}); for(let i = 0; i < r.ppf; i++) out.push({d: p(0xA1, r.dpi === 300 ? [0x48, 0] : [0x30, 0]), end: true}); }
    out.push({d: p(0xA6, LATEND), end: true}, {d: p(0xA3, [0]), end: true}, {d: p(0xA3, [0]), end: true}); return out;
  }
  function v5c(r, s, lvl){
    const p = (c, d) => pkt(P56, c, d), out = [{d: p(0xA2, [lvl <= 2 ? 1 : lvl >= 4 ? 3 : 2, 1])}, {d: B(0x56, 0x88, 0xA3, 0, 1, 0, 1, 1, 0xFF)}];
    for(let y = 0; y < s.h; y++) out.push({d: p(0xA4, [...row(s, y, true)]), row: true, rows: 1});
    out.push({d: p(0xA6, [0x30, 0]), end: true}, {d: B(0x56, 0x88, 0xA1, 0, 1, 0, 0, 0, 0xFF), end: true}); return out;
  }
  const V5X_DENS = [0x58, 0x5A, 0x5D, 0x5F, 0x62], A9 = b => starts(b, P22, 0xA9);
  function v5x(r, s, lvl, media){
    const start = B(P22, 0xA9, 0, 4, 0, le(s.h), 0x30, media === 'gap' ? 1 : 0, 0, 0);
    return [{d: pkt(P22, 0xA2, [V5X_DENS[lvl - 1]])}, {d: start}, {ask: start}, {d: regPack(s.m, s.w, 0, s.h, true), img: 0, rows: s.h, bulk: true}, {d: B(P22, 0xAD, 0, 1, 0, 0, 0, 0), end: true}];
  }
  /* ---- pocket and label printers ---- */
  const PH = [[1, 100], [2, 100], [4, 100], [4, 150]];
  function phomemo(r, s, lvl, media){
    if(/^printmaster/.test(r.v)) return [{d: B(0x1B, 0x40, r.v.endsWith('m120') ? [0x1F, 0x11, 0x21, 1] : [])}, {d: gs(s), img: 8, rows: s.h}];
    const [d, k] = PH[pick([1, 2, 4], lvl) - 1], wide = media !== 'continuous' ? {m02s: 12, m02_pro: 7}[r.v] || 0 : 0;
    let q = s.first ? {m: cat(new Uint8Array(s.w * 4), s.m), w: s.w, h: s.h + 4} : s;
    if(wide){ const W = Math.ceil((s.w + wide) / 8) * 8, o = new Uint8Array(W * q.h); for(let y = 0; y < q.h; y++) o.set(q.m.subarray(y * s.w, (y + 1) * s.w), y * W + wide); q = {m: o, w: W, h: q.h}; }
    const out = []; if(s.first) out.push({d: B(0x1B, 0x40, 0x1F, 0x11, 2, d, r.safe ? [] : [0x1F, 0x11, 0x37, k, 0x1F, 0x11, media === 'mark' ? 0x26 : 0x0B, 0x1F, 0x11, 0x35, 0])});
    out.push({d: gs(q), img: 8, rows: q.h}); if(s.last) out.push({d: B(0x1B, 0x64, 2, 0x1B, 0x64, 2), end: true}); return out;
  }
  /* Luck: which paper bytes each variant wants, by medium */
  const TAG = 32, BLACK = 80, MARKED = {tag: [TAG, 1], black: [BLACK, 1]};
  function luck(r, s, lvl, media){
    const a4 = r.f === 'luck_normal_a4', v = r.v || '', lab = media !== 'continuous', blk = media === 'mark', x = [];
    const den = r.den ? pick(r.den, lvl) : pick([0, 1, 2], lvl), enable = B(0x10, 0xFF, 0xF1, /^qirui/.test(v) ? 2 : 3), lines = r.dpi === 300 ? ({qirui_q2: 130, a49h: 96}[v] || (a4 ? 216 : 120)) : ({lujiang_a4: 96, a4_tattoo_64_endline96: 96}[v] || (a4 ? 144 : 80));
    let paper = null, adjust = false, early = v === 'apl86';
    if(a4){ if(lab){ paper = blk ? BLACK : TAG; adjust = true; } else if(!/^luckp/.test(v)) paper = 16; }
    else if(/^lujiang/.test(v)){ if(lab) paper = blk ? BLACK : TAG; } else if(!/^qirui/.test(v) && lab && !blk) paper = TAG;
    const p = {d: B(0x1F, 0x80, 1, paper || 0)}, ok = b => b[0] === 0x4F || b[b.length - 1] === 0xAA;
    x.push({d: B(0x10, 0xFF, 0x10, 0, den)}, {wait: ok, ms: 300, name: 'density'}, {d: B(0x10, 0xFF, 0x40), q: true}, {wait: b => b.length <= 2, ms: 500, name: 'status'});
    if(paper && early) x.push(p); x.push({d: enable}, {d: new Uint8Array(12)}); if(paper && !early) x.push(p, {ms: 40});
    if(adjust && s.first) x.push({d: B(0x1F, 0x11, 81)});
    x.push(r.enc === 'luck_normal_compressed' ? z([0x1F, 0x10], s) : {d: gs(s), img: 8, rows: s.h});
    if(s.last){ x.push({d: lab ? B(0x1D, 0x0C) : B(0x1B, 0x4A, lines), end: true}); if(/^lujiang_normal/.test(v)) x.push({d: B(0x1B, 0xBB, 0xBB), end: true}); if(adjust) x.push({d: B(0x1F, 0x11, 80), end: true}); }
    x.push({d: B(0x10, 0xFF, 0xF1, 0x45), end: true}, {wait: ok, ms: 15000, name: 'end of job'}); return x;
  }
  const PAPER3 = m => B(0x10, 0xFF, 0x10, 3, m === 'gap' ? 2 : m === 'mark' ? 3 : 1);
  const hprt = (r, s, lvl, media) => [{d: PAPER3(media)}, {d: B(0x10, 0xFF, 0xFE, 1, Array(12).fill(0), 0x1B, 0x61, 1)}, {d: gs(s), img: 8, rows: s.h}, ...(s.last ? [{d: media === 'continuous' ? B(0x1B, 0x4A, 80) : B(0x1D, 0x0C), end: true}] : []), {d: B(0x10, 0xFF, 0xFE, 0x45, 0x10, 0xFF, 0x10, 0, pick([0, 1, 2], lvl)), end: true}];
  const inv = d => d.map(b => b ^ 255), num = v => String(+v.toFixed(2));
  const tspl = (r, s, lines, eol, end) => { const h = txt(lines.join(eol) + eol + 'BITMAP 0,0,' + (s.w >> 3) + ',' + s.h + ',0,'); return [{d: cat(h, inv(regPack(s.m, s.w, 0, s.h, false))), img: h.length, fill: 255, rows: s.h}, {d: txt(end), end: true}]; };
  function toprint(r, s, lvl, media){
    const mm = r.dpi === 300 ? 12 : 8, gap = media === 'gap', plain = media === 'continuous';
    const L = ['SIZE ' + num(s.w / mm) + ' mm,' + num(s.h / mm + (plain && s.last ? 5 : 0)) + ' mm', 'DIRECTION 0,0', (media === 'mark' ? 'BLINE ' : 'GAP ') + (plain ? 0 : 3) + ' mm,0 mm', 'SET RIBBON OFF', 'DENSITY ' + pick([6, 9, 13], lvl), 'REFERENCE 0,0', ...(gap ? ['SPEED 6'] : []), 'CLS'];
    const t = tspl(r, s, L, '\r\n', '\r\n\r\nPRINT 1,1\r\n'); return [{d: PAPER3(media)}, ...t];
  }
  const eleph = (r, s) => { const mm = r.dpi === 300 ? 12 : 8; return tspl(r, s, ['SIZE ' + Math.floor(s.w / mm) + ' mm,' + Math.floor(s.h / mm) + ' mm', 'CLS', 'DIRECTION 0'], '\n', '\nPRINT 1,1\n'); };
  const elephEsc = (r, s) => [{d: B(0x1B, 0x40, 0x1B, 0x61, 1)}, {d: (g => { g[3] = 0x30; return g; })(gs(s)), img: 8, rows: s.h}, {d: B(0x1D, 0x0C), end: true}];
  const insta = (r, s, lvl) => [{d: B(0x1B, 0x40, 0x1D, 0x49, 0xF0, pick(r.den || [12, 15, 18], lvl))}, {d: gs(s), img: 8, rows: s.h}, ...(s.last ? [{d: B(10, 10, 10, 10), end: true}] : [])];
  /* YK Astra (Orgstra S001, XEasyLabel HP6): 64 cmd seq lenLE payload 00000000 9B, 96-dot head */
  function yk(r, s, lvl, media){
    const hp6 = r.v !== 's001', plain = media === 'continuous', pad = hp6 ? r.pad || 0 : 6, out = []; let q = hp6 ? 1 : 0;
    const f = (c, d, o) => { out.push(Object.assign({d: B(0x64, c, q & 63, le(d.length), d, 0, 0, 0, 0, 0x9B)}, o)); q++; }, special = (m, n) => [m, ...le(n)];
    const body = new Uint8Array(96 * s.h); for(let y = 0; y < s.h; y++) body.set(s.m.subarray(y * s.w, y * s.w + Math.min(s.w, 96 - pad)), y * 96 + pad);
    let data = regPack(body, 96, 0, s.h, false); const step = hp6 ? 24 : 4;
    f(0x0A, [25]); f(9, [pick([5, 9, 13], lvl)]); if(!hp6) f(0x28, [1, plain ? 0 : media === 'mark' ? 2 : 1]);
    if(hp6) f(3, special(plain ? 0x12 : 2, plain ? 32 : 800)); else if(plain) f(4, le(12)); else { f(3, special(2, 800)); f(2, le(2)); }
    if(hp6 && !plain){ const fix = Math.trunc((1 - 1.03) * s.h / 2 - 4); if(fix < 0) data = data.subarray(Math.min(-fix, s.h - 1) * 12); }
    for(let o = 0; o < data.length; o += 12 * step){ const d = data.subarray(o, o + 12 * step); f(0, [...d], {row: true, rows: d.length / 12}); }
    if(plain && hp6){ f(3, special(0x11, 32), {end: true}); f(2, le(8), {end: true}); } else if(plain){ f(2, le(52), {end: true}); f(2, le(12), {end: true}); } else f(3, special(1, 800), {end: true});
    return out;
  }
  /* darkness tables the catalogue does not carry: [light, normal, dark] */
  const DEN = {miniprinter_v5g: [90, 110, 130], bq02_v5g: [100, 150, 200], mx07_v5g: [60, 80, 100], luckp_a41: [0, 7, 15], luck_itp06: [0, 2, 5], luck_a49h: [0, 3, 5], luck_apa49: [0, 3, 5], luck_apa41: [0, 2, 5]};
  /* blank dots left of the picture (heads wider than the paper) */
  const PAD = {professional_printer: 32, mv_b530: 32, zpa4z1: 64, pr89: 32, pr893: 48, mpa81: 32, gt09: 64, pr88: 64, a43: 32, p4: 24, x8: 64, xeasylabel_hp6_c: 5};
  const recipe = k => { const r = C.models[k]; return r && Object.assign({}, r, DEN[k] ? {den: DEN[k]} : {}, PAD[k] ? {pad: PAD[k]} : {}); };
  const BUILD = {tiny, tiny_prefixed: tiny, v5g, v5c, v5x, phomemo_esc: phomemo, luck_normal: luck, luck_normal_a4: luck, toprint_hprt_esc: hprt, toprint_tspl: toprint, eleph_tspl: eleph, eleph_esc: elephEsc, instaprint_core: insta, yk_astra_p1: yk};
  V2.timini = {BUILD, recipe, build: (r, s, lvl, media) => BUILD[r.f](r, s, lvl, media)};

  /* ---- the models: one row per different recipe, named after the printers that use it ---- */
  const byKey = {};
  Object.keys(C.names).forEach(n => { (byKey[C.names[n]] = byKey[C.names[n]] || []).push(n); });
  C.prefixes.forEach(([p, k]) => { if(p.length >= 4 && !(byKey[k] = byKey[k] || []).includes(p)) byKey[k].push(p); });
  V2.extraNames = [];
  function models(brand, fams){
    const rows = {};
    Object.keys(C.models).forEach(k => { const r = recipe(k); if(!fams.includes(r.f)) return;
      const sig = JSON.stringify([r.f, r.v, r.enc, r.w, r.dpi, r.speed, r.energy, r.ppf, r.lsb, r.den, r.pad]), m = rows[sig] = rows[sig] || {r, v2: [], w: r.w, dpi: r.dpi, ev: 'reported', note: 'recipe from TiMini Print'}; m.v2.push(...(byKey[k] || [])); m.key = m.key || k; });
    return Object.values(rows).map(m => { m.label = brand + ' ' + (!m.v2.length ? m.key.replace(/_/g, ' ') : [...new Set(m.v2.map(n => n.trim().replace(/[-_ ]+$/, '')))].slice(0, 4).join(' / ')) + (m.v2.length > 4 ? '…' : '') + (m.w > 1000 ? ' (A4)' : ''); return m; });
  }
  const build = (c, s) => BUILD[c.md.r.f](c.md.r, s, c.level, c.media), CATNOTIFY = [PAIR.ae30, ['ae3a', 'ae3b', 'ae3c'], ['ae80', 'ae81', 'ae82'], PAIR.ff00, PAIR.f18, PAIR.af30, PAIR.spp];
  const PAUSE = [[0x51, 0x78, 0xAE, 1, 1, 0, 0x10], [0x22, 0x21, 0xAE, 1, 1, 0, 0x10], [0x22, 0x21, 0xAE, 0, 1, 0, 0, 0], [0x22, 0x21, 0xA8, 0, 1, 0, 0x20], [0xAA, 1], [0x56, 0x88, 0xA7, 1, 1, 0, 1]], RESUME = [[0x51, 0x78, 0xAE, 1, 1, 0, 0], [0x22, 0x21, 0xAE, 1, 1, 0, 0], [0x22, 0x21, 0xAE, 0, 1, 0, 0x10], [0x22, 0x21, 0xA8, 0, 1, 0, 0x30], [0xAA, 0], [0x56, 0x88, 0xA7, 1, 1, 0, 0]];
  const FAULT = {1: 'Printer: no paper', 2: 'Printer: no paper', 3: 'Printer: no paper', 4: 'Printer: too hot, let it cool down', 8: 'Printer: low battery', 9: 'Printer: no paper'};
  V2.add({id: 'cat2', label: 'Cat printers V2 (TiMini)', short: 'Cat v2', pairs: CATNOTIFY, bulk: ['ae30', 'ae03'], send: {size: 180, gap: 6, rows: 80}, maxRows: 2400,
    note: 'second driver for the cat printers, all TiMini recipes; the first one stays in place', models: models('Cat', ['tiny', 'tiny_prefixed', 'v5g', 'v5c', 'v5x']),
    flow: {pause: b => b.length <= 9 && PAUSE.some(p => starts(b, p)), resume: b => b.length <= 9 && RESUME.some(p => starts(b, p))},
    fault: b => starts(b, 0x51, 0x78, 0xA3) || starts(b, 0x56, 0x88, 0xA1) ? FAULT[b[6]] : starts(b, 0x22, 0x21, 0xA1) && b[12] === 1 ? FAULT[b[13]] || 'Printer: check paper and cover' : null,
    build, async talk(c, s){
      const steps = build(c, s);
      if(c.md.r.f !== 'v5x') return c.run(steps);
      const [dens, start, , img, end] = steps; let r = null;
      await c.send(dens.d); await c.pause(50);
      for(const t0 = performance.now(); !c.stopped() && performance.now() - t0 < 60000;){ r = await c.ask(start.d, A9, 3000); if(!r) c.fail('The printer did not answer the print request'); if(c.dry || r[6] === 0) break; await c.pause(400); }   /* 1 = still busy with the last print */
      if(c.stopped()) return;
      await c.run([Object.assign({size: 180, gap: 12}, img), end]); await c.wait(b => starts(b, P22, 0xAA) || (starts(b, P22, 0xA1) && b[6] === 0), 3000 + s.h * 12);
    }});
  V2.add({id: 'luck2', label: 'Luck / Lujiang / Qirui V2 (+ A4 printers)', short: 'Luck v2 / A4', labels: true, pairs: [PAIR.ff00, PAIR.issc, PAIR.f18, PAIR.fff0, PAIR.spp], flow: {credits: true}, send: {size: 180, gap: 6, rows: 80}, maxRows: 2400,
    models: models('Luck', ['luck_normal', 'luck_normal_a4']), build});
  V2.add({id: 'phomemo2', label: 'Phomemo V2 (TiMini)', short: 'Phomemo v2', labels: true, pairs: [PAIR.ff00, PAIR.spp], send: {size: 128, gap: 20, rows: 80}, maxRows: 2400, note: 'second driver for Phomemo; the first ones stay in place',
    models: [{label: 'Phomemo M02 / T02 V2 (careful bytes only)', r: {f: 'phomemo_esc', v: 'm02', safe: true}, w: 384, dpi: 203, v2: [], ev: 'reported', note: 'recipe from TiMini Print, without the commands reported to brick an M02X'},
      {label: 'Phomemo M02 Pro V2', r: {f: 'phomemo_esc', v: 'm02_pro'}, w: 576, dpi: 300, v2: ['M02 Pro'], ev: 'reported'}, {label: 'Phomemo M02S V2', r: {f: 'phomemo_esc', v: 'm02s'}, w: 576, dpi: 300, v2: ['M02S'], ev: 'reported'},
      {label: 'Phomemo M110 V2 (Print Master bytes)', r: {f: 'phomemo_esc', v: 'printmaster_m110'}, w: 384, dpi: 203, v2: ['M110'], ev: 'reported', maxRows: 1200}, {label: 'Phomemo M120 V2 (Print Master bytes)', r: {f: 'phomemo_esc', v: 'printmaster_m120'}, w: 384, dpi: 203, v2: ['M120'], ev: 'reported', maxRows: 1200}], build});
  V2.add({id: 'mini2', label: 'Instaprint / ToPrint / HPRT / Eleph / Orgstra', short: 'Mini labels v2', labels: true, pairs: SERIAL, send: {size: 180, gap: 20, rows: 70}, maxRows: 2400,
    models: [...models('Mini', ['instaprint_core', 'toprint_hprt_esc', 'toprint_tspl', 'eleph_tspl', 'yk_astra_p1']), {label: 'Eleph label P1 (ESC mode)', r: {f: 'eleph_esc', v: 'p1', dpi: 203}, w: 384, dpi: 203, v2: [], ev: 'reported', note: 'recipe from TiMini Print'}], build});
}
