'use strict';
/* LABELS V2: TSPL / ZPL / CPCL label printers (Rongta, Zebra, Nelko, Polono…), Detonger, MakeID, DYMO LetraTag, Supvan / Katasymbol, Brother P-touch,
   Niimbot with a hand-picked print task, Instax. Plain script, needs core.js.
   Where the bytes come from (licences: docs/PRINTER-PROTOCOLS.md §13):
     TSPL, ZPL     published by TSC and Zebra; which Rongta speaks which: mohanken/label-printer (no licence: facts only) · RP4xx channels: blankspeaker/Rongta-Label-BLE (GPL: facts only)
     CPCL on a Rongta RPP30        wagenheimer/RongtaBleSdk (MIT)
     Polono PM290C                 ryancnelson/PM290C-labelprinter (no licence: facts only)
     Detonger / DothanTech         tony-cloud/flutter_lpapi_printer (MIT), angmengong20-ui/mo_printcoffeelabel (no licence: facts only)
     MakeID L1 / E1                pkoevesdi/makeid-l1c-driver (MIT), GopherTLI/open-e1-printer (MIT)
     DYMO LetraTag 200B            thermal-label/letratag (MIT)
     Supvan T50 / T80, E10 / T10, E11, E12   khromov/supvan-katasymbol-printer-web-ui (MIT); the LZMA writer is ours (deflate.js)
     Niimbot                       MultiMote/niimbluelib (MIT), the port in legacy/ is reused as it is
     Brother P-touch               Brother's published raster commands
     Instax Link                   javl/InstaxBLE (MIT), linssenste/instax-link-web (MIT)
   Not printed by FOTITAS yet. */
{
  const {B, cat, txt, le, be, be4, le4, starts, PAIR, SERIAL} = V2;
  const pick3 = (t, l) => t[l <= 2 ? 0 : l >= 4 ? 2 : 1], mm = (dots, dpi) => String(+(dots / (dpi >= 290 ? 11.811 : 8)).toFixed(1)), HEX = '0123456789ABCDEF';
  const pack = s => regPack(s.m, s.w, 0, s.h, false);

  /* ---- TSPL / ZPL / CPCL ---- */
  const TILE = 64;
  function inkTiles(d, rb, h){   /* only tiles with ink are sent: TILE rows high, cut to the used bytes left and right */
    const out = [];
    for(let y0 = 0; y0 < h; y0 += TILE){ const rows = Math.min(TILE, h - y0), used = Array.from({length: rb}, (_, b) => { for(let y = y0; y < y0 + rows; y++) if(d[y * rb + b]) return true; return false; }), a = used.indexOf(true); if(a >= 0) out.push({y: y0, rows, a, n: used.lastIndexOf(true) - a + 1}); }
    return out;
  }
  function tspl(c, s){
    const d = pack(s), rb = s.w >> 3, dpi = c.md.dpi, L = 'SIZE ' + mm(s.w, dpi) + ' mm,' + mm(s.h, dpi) + ' mm\r\n' + (c.media === 'mark' ? 'BLINE 3 mm,0 mm' : 'GAP ' + (c.media === 'gap' ? 3 : 0) + ' mm,0 mm') + '\r\nDIRECTION ' + (c.md.dir === undefined ? 1 : c.md.dir) + ',0\r\nREFERENCE 0,0\r\nDENSITY ' + [3, 6, 8, 11, 14][c.level - 1] + (c.md.noSpeed ? '' : '\r\nSPEED 3') + '\r\nCLS\r\n', out = [{d: txt(L)}];
    for(const t of inkTiles(d, rb, s.h)){ const x = new Uint8Array(t.n * t.rows); for(let y = 0; y < t.rows; y++) x.set(d.subarray((t.y + y) * rb + t.a, (t.y + y) * rb + t.a + t.n).map(v => v ^ 255), y * t.n); const H = txt('BITMAP ' + t.a * 8 + ',' + t.y + ',' + t.n + ',' + t.rows + ',0,'); out.push({d: cat(H, x), img: H.length, fill: 255, rows: t.rows}, {d: txt('\r\n'), end: true}); }
    out.push({d: txt('PRINT 1,1\r\n'), end: true}); return out;
  }
  /* Zebra's published ASCII compression: count letters G–Y = 1–19 and g–z = 20–400 before a hex digit, "," = rest white, "!" = rest black, ":" = the row above again */
  const count = n => { let s = ''; for(; n > 419; n -= 400) s += 'z'; if(n >= 20) s += String.fromCharCode(102 + Math.floor(n / 20)); if(n % 20) s += String.fromCharCode(70 + n % 20); return s; };
  function zplData(d, rb, h){
    const rows = Array.from({length: h}, (_, y) => Array.from(d.subarray(y * rb, (y + 1) * rb), v => HEX[v >> 4] + HEX[v & 15]).join(''));
    return rows.map((r, y) => { if(y && r === rows[y - 1]) return ':'; const runs = r.match(/(.)\1*/g), last = runs.length - 1; return runs.map((u, i) => i === last && u[0] === '0' ? ',' : i === last && u[0] === 'F' ? '!' : (u.length > 1 ? count(u.length) : '') + u[0]).join(''); }).join('');
  }
  const zpl = (c, s) => { const d = pack(s), rb = s.w >> 3, n = rb * s.h, lab = c.media !== 'continuous';
    return [{d: txt('^XA\r\n^MN' + (c.media === 'mark' ? 'M' : lab ? 'Y' : 'N') + '\r\n^PW' + s.w + '\r\n^LL' + s.h + '\r\n^LH0,0\r\n~SD' + String([6, 10, 15, 20, 26][c.level - 1]).padStart(2, '0') + '\r\n^PR3\r\n^FO0,0^GFA,' + n + ',' + n + ',' + rb + ',' + zplData(d, rb, s.h) + '^FS\r\n^PQ1\r\n^XZ\r\n'), rows: s.h, end: true}]; };   /* text: a cut graphic would leave the printer waiting, so it is sent whole */
  const cpcl = (c, s) => { const d = pack(s); let x = ''; for(const v of d) x += HEX[v >> 4] + HEX[v & 15]; return [{d: txt('! 0 200 200 ' + s.h + ' 1\r\nPAGE-WIDTH ' + s.w + '\r\nTONE ' + [-20, 0, 30, 60, 100][c.level - 1] + '\r\nEG ' + (s.w >> 3) + ' ' + s.h + ' 0 0 ' + x + '\r\n' + (c.media === 'continuous' ? '' : 'FORM\r\n') + 'PRINT\r\n'), rows: s.h, end: true}]; };
  /* Polono: header first, then the printer says how many bytes it takes (F0 00 hi lo), 63 00 = printed */
  async function pm290(c, s){
    const d = pack(s).map(v => v ^ 255), room = b => b.length >= 4 && b[0] === 0xF0; let o = 0;
    await c.ask(B(0x1B, 0x21, 0x3F, 13, 10), b => b.length <= 2, 1500);
    let r = await c.ask(txt('SIZE 54 mm,' + Math.ceil(s.h / 8) + ' mm\r\n' + (c.media === 'continuous' ? 'GAP 0,0' : 'GAP 2 mm,0 mm') + '\r\nDIRECTION 0,0\r\nDENSITY ' + [4, 7, 10, 12, 15][c.level - 1] + '\r\nCLS\r\nPRINT 1,1\r\nBITMAP 0,0,' + (s.w >> 3) + ',' + s.h + ',1,'), room, 5000, {whole: true});
    while(o < d.length){ if(!r) c.fail('The printer did not ask for the picture'); await c.pause(400); const n = c.dry ? d.length : Math.min(d.length - o, (r[2] << 8) | r[3]); if(!n) c.fail('The printer has no room'); const part = d.subarray(o, o + n); await c.send(c.stopped() ? new Uint8Array(n).fill(255) : part, {size: 240, gap: 15, end: true}); o += n; if(o < d.length) r = await c.wait(room, 10000); }
    if(!await c.wait(b => b[0] === 0x63, 20000)) c.say('no "printed" answer');
  }
  const ZEBRA = ['38eb4a80-c570-11e3-9507-0002a5d5c51b', '38eb4a82-c570-11e3-9507-0002a5d5c51b', '38eb4a81-c570-11e3-9507-0002a5d5c51b'];
  V2.add({id: 'label2', label: 'Label printers V2 (TSPL / ZPL / CPCL)', short: 'Rongta / labels v2', labels: true, pairs: [ZEBRA, ...SERIAL], send: {size: 180, gap: 10, rows: 90}, maxRows: 2400, note: 'second driver for Rongta and other label printers',
    models: [{label: 'Rongta RP420 / RP421 / RP425 V2 (ZPL, 4 inch)', v: 'zpl', w: 832, v2: [], ev: 'reported', note: 'ZPL: for a Rongta that ignores the TSPL driver'}, {label: 'Rongta / Rekdom TSPL V2 (4 inch)', v: 'tspl', w: 832, v2: ['RP422', 'RP410'], ev: 'reported'},
      {label: 'Rongta / Rekdom TSPL V2 (48 mm)', v: 'tspl', w: 384, v2: [], ev: 'reported'}, {label: 'Rongta RPP30 / RPP320 labels (CPCL, 72 mm)', v: 'cpcl', w: 576, v2: ['RPP30'], ev: 'printed', note: 'set the printer to CPCL: hold Power + Feed'},
      {label: 'Zebra ZD / ZQ / ZT (ZPL, Bluetooth LE)', v: 'zpl', w: 384, v2: ['ZQ', 'ZD4', 'ZD6', 'ZT2', 'ZT4', 'ZSB', 'Zebra'], ev: 'new'}, {label: 'Zebra ZPL 4 inch', v: 'zpl', w: 832, v2: [], ev: 'new'},
      {label: 'Polono PM290C / PM290', v: 'pm290', w: 384, v2: ['PM290C', 'PM290'], ev: 'printed', maxRows: 1200}, {label: 'Phomemo D520 / PM-241 (TSPL, 4 inch)', v: 'tspl', w: 832, v2: ['D520', 'PM-241', 'PM241'], ev: 'reported'},
      {label: 'Nelko P21 / P22 (TSPL, 12 mm)', v: 'tspl', w: 96, dir: 1, noSpeed: true, v2: ['Nelko', 'P21', 'P22'], ev: 'printed', note: 'from merlinschumacher/nelko-p21-capture, also over Bluetooth LE'}, {label: 'Nelko PL70e / PM220 / PM230 (TSPL)', v: 'tspl', w: 384, v2: ['PL70', 'PM220', 'PM230'], ev: 'new'},
      {label: 'iDPRT / HPRT / Xprinter 4 inch (TSPL)', v: 'tspl', w: 832, v2: ['SP410', 'SP420', 'SP320', 'XP-420', 'XP-460', 'XP-D463', 'N41', 'D450', 'JD-268', 'POLONO', 'PL60', 'PL420'], ev: 'new'}],
    build: (c, s) => ({tspl, zpl, cpcl})[c.md.v](c, s), async talk(c, s){ return c.md.v === 'pm290' ? pm290(c, s) : c.run(({tspl, zpl, cpcl})[c.md.v](c, s)); }});

  /* ---- Detonger / DothanTech ---- 1F cmd length data checksum; equal rows are sent once with a count */
  const sh = n => n >= 192 ? [(n >> 8) | 0xC0, n & 255] : [n], dt = (cmd, d) => { const b = [cmd, ...sh(d.length), ...d]; return B(0x1F, b, ~b.reduce((a, x) => a + x, 0) & 255); };
  V2.add({id: 'detonger', label: 'Detonger / DothanTech labels', short: 'Detonger', labels: true, pairs: [PAIR.ff00, PAIR.f18, PAIR.issc, PAIR.spp], send: {size: 180, gap: 20, rows: 70}, maxRows: 1600,
    models: [{label: 'Detonger 48 mm (203 dpi)', w: 384, v2: ['DETONG', 'DothanTech', /-[DO][0-9]{4,5}[0-9A-Z]{2,5}[0-9]{2}$/i], ev: 'printed', note: 'from flutter_lpapi_printer and mo_printcoffeelabel'}, {label: 'Detonger 48 mm (300 dpi)', w: 560, dpi: 300, v2: [], ev: 'reported'}, {label: 'Detonger P1 (40 mm)', w: 320, v2: [], ev: 'printed'}, {label: 'Detonger P0 (12 mm)', w: 96, v2: [], ev: 'reported'}],
    build(c, s){ const rb = s.w >> 3, d = pack(s), out = [{d: dt(0x43, [[2, 4, 6, 9, 12][c.level - 1]])}, {d: dt(0x44, [1])}, {d: dt(0x42, [c.media === 'gap' ? 2 : c.media === 'mark' ? 3 : 0])}, {ms: 200}, {d: dt(0x20, [0x40, 0x30 + (s.index & 15), 0, 0, 0, 0, 0, 0])}, {d: dt(0x27, [...sh(rb), 1])}];
      for(let y = 0; y < s.h;){ const r = d.subarray(y * rb, (y + 1) * rb); let n = 1; while(y + n < s.h && n < 8000 && d.subarray((y + n) * rb, (y + n + 1) * rb).every((v, i) => v === r[i])) n++; let o = 0; while(o < rb && !r[o]) o++; out.push({d: dt(0x21, [...sh(n - 1), ...sh(o), ...r.subarray(o)]), row: true, rows: n}); y += n; }
      out.push({d: dt(0x28, []), end: true}); return out; }});

  /* ---- MakeID ---- 66 lengthLE cmd data checksum; pictures in LZO blocks, the printer answers each block */
  const mk = (cmd, d) => { const p = cat(d.map(x => typeof x === 'number' ? B(x) : x)), b = cat(B(0x66, le(5 + p.length), cmd), p); return cat(b, B(-b.reduce((a, x) => a + x, 0) & 255)); };
  const MKERR = {1: 'no tape', 3: 'tape used up', 4: 'no tape', 5: 'tape chip not detected', 6: 'cover open', 8: 'too hot', 13: 'no tape', 15: 'tape error', 16: 'cancelled on the printer'};
  V2.add({id: 'makeid', label: 'MakeID L1 / E1 label makers', short: 'MakeID', labels: true, pairs: [['abf0', 'abf1', 'abf2'], PAIR.spp], one: true, send: {size: 180, gap: 4, rows: 60}, maxRows: 2400,
    models: [{label: 'MakeID L1-C (16 mm tape)', v: 'l1', w: 96, v2: ['L1C', 'L1-C'], ev: 'printed', note: 'from pkoevesdi/makeid-l1c-driver'}, {label: 'MakeID E1 (tape)', v: 'e1', w: 96, v2: ['MakeID'], ev: 'printed', note: 'from GopherTLI/open-e1-printer', send: {size: 58, gap: 8}}],
    async talk(c, s){
      const l1 = c.md.v === 'l1', per = l1 ? 85 : 170, d = pack(s), any = () => true; if(l1) for(let i = 0; i < d.length; i += 2){ const x = d[i]; d[i] = d[i + 1]; d[i + 1] = x; }
      const read = b => { if(!b) return 'none'; if(starts(b, 0x23, 0x23)) b = b.subarray(4); if(b.length < 36) return b[3] === 0x11 ? 'abort' : 'again'; const k = b[4] & 63; return k && k !== 23 ? k : b[4] & 128 ? 'wait' : b[4] & 64 ? 'again' : 'ok'; };
      const need = r => { if(typeof r === 'number') c.fail('Printer: ' + (MKERR[r] || 'error ' + r)); if(r === 'abort') c.fail('Printer: print refused'); };
      need(read(await c.ask(mk(0x10, [0]), any, 3000))); await c.ask(mk(0x10, [2]), any, 2000);
      const n = Math.ceil(s.h / per), dark = l1 ? [8, 11, 15, 20, 26][c.level - 1] : [10, 15, 20, 25, 30][c.level - 1], tag = dark | (c.media === 'continuous' || !l1 ? 0x20 : 0);
      for(let i = 0; i < n; i++){
        const rows = Math.min(per, s.h - i * per), raw = d.subarray(i * per * 12, (i * per + rows) * 12), f = mk(0x1B, [B(tag, 3, 1, 0, 1, 0, 1, le(s.h), le(rows), Math.min(255, n - 1 - i), 0), V2.lzoLiterals(c.stopped() ? new Uint8Array(raw.length) : raw)]);
        let r = 'again'; for(let t = 0; t < 5 && r === 'again'; t++) r = c.dry ? (await c.send(f), 'ok') : read(await c.ask(f, any, 10000, {rows, end: true}));
        for(let t = 0; r === 'wait' && t < 300; t++){ await c.pause(200); r = read(await c.ask(mk(0x10, [0]), any, 3000)); } need(r); if(l1 && r !== 'ok') c.fail('The printer stopped answering');
      }
      for(let t = 0; t < 60 && !c.dry; t++){ if(read(await c.ask(mk(0x10, [0]), any, 3000)) !== 'wait') break; await c.pause(300); }
    }});

  /* ---- DYMO LetraTag 200B ---- 32-dot columns, numbered pieces */
  V2.add({id: 'letratag', label: 'DYMO LetraTag 200B', short: 'LetraTag 200B', labels: true, pairs: [['be3dd650-2b3d-42f1-99c1-f0f749dd0678', 'be3dd651-2b3d-42f1-99c1-f0f749dd0678', 'be3dd652-2b3d-42f1-99c1-f0f749dd0678']], one: true, send: {size: 180, gap: 5, rows: 60}, maxRows: 1500,
    models: [{label: 'DYMO LetraTag 200B (12 mm tape)', w: 32, dpi: 203, v2: ['Letratag'], ev: 'printed', note: 'from thermal-label/letratag'}],
    async talk(c, s){
      const tailCols = 48, img = new Uint8Array((s.h + tailCols) * 4); for(let y = 0; y < s.h; y++) for(let x = 1; x < 31; x++) if(s.m[y * 32 + x]){ const q = 31 - x; img[y * 4 + 3 - (q >> 3)] |= 128 >> (q & 7); }
      const body = cat(B(0x1B, 0x73, 154, 2, 0, 0, 0x1B, 0x23, 1, 0x1B, 0x44, 0x81, 2, le4(s.h + tailCols), le4(32)), img, B(0x1B, 0x70, 0x30, 0x1B, 0x41, 0x1B, 0x51)), h = B(0xFF, 0xF0, 0x12, 0x34, le4(body.length)), per = 176, n = Math.ceil(body.length / per);
      if(n > 200) c.fail('Too long for this printer'); await c.send(cat(h, B(h.reduce((a, x) => a + x, 0) & 255)), {whole: true, end: true});
      for(let i = 0; i < n; i++){ const q = body.subarray(i * per, i * per + per), p = i && i < n - 1 && c.stopped() ? new Uint8Array(q.length) : q;   /* after Stop: white */
        await c.send(cat(B(i >= 27 ? i + 1 : i), p, i === n - 1 ? B(0x12, 0x34) : B()), {whole: true, size: 180, end: true}); }   /* piece 27 is skipped on purpose: the printer reserves that number */
      const r = await c.wait(b => b.length >= 3, 5000 + s.h * 15); if(r && !c.dry) c.say('answer ' + hex(r));
    }});

  /* ---- Supvan / Katasymbol ---- 7E 5A frames, status after every step, pictures as LZMA */
  const SV = {full: 0x10, status: 0x11, check: 0x12, start: 0x13, stop: 0x14, next: 0x5C, back: 0xBA, heat: 0xC9};
  const svCmd = (cmd, a = 0, b = 0) => { const f = B(0x7E, 0x5A, 0x0C, 0, 0x10, 1, 0xAA, cmd, 0, 0, 0, 1, le(a), le(b)); const s = f.subarray(10).reduce((x, y) => x + y, 0); f[8] = s & 255; f[9] = s >> 8; return f; };
  const svData = z => { const n = Math.ceil(z.length / 500), out = []; for(let i = 0; i < n; i++){ const f = new Uint8Array(512); f.set([0x7E, 0x5A, 0xFC, 1, 0x10, 2, 0xAA, 0xBB, 0, 0, i, n]); f.set(z.subarray(i * 500, i * 500 + 500), 12); const s = f.subarray(10).reduce((x, y) => x + y, 0); f[8] = s & 255; f[9] = (s >> 8) & 255; out.push(f); } return out; };
  function svBuffers(s, kind, level, gap){   /* columns run along the paper; low bit first */
    const bpc = s.w >> 3, t15 = kind === 't15', size = t15 ? 4000 : 4096, per = t15 ? 332 : Math.floor((size - 22) / bpc), out = [], den = t15 ? [2, 3, 4, 5, 7][level - 1] : [2, 3, 4, 6, 9][level - 1];
    const col = y => { const o = new Uint8Array(bpc); for(let x = 0; x < s.w; x++) if(s.m[y * s.w + (s.w - 1 - x)]) o[x >> 3] |= 1 << (x & 7); return o; };
    for(let y = 0; y < s.h; y += per){ const n = Math.min(per, s.h - y), last = y + n >= s.h, b = new Uint8Array(size);
      b[2] = (y ? 0 : 2) | (last ? 0x0C : 0) | (t15 && last ? 0x10 : 0); b[3] = t15 ? (den << 2) | 0x10 : (den << 2) | (gap ? 0x40 : 0); b[4] = n & 255; b[5] = n >> 8; b[6] = bpc; b[8] = 1; b[10] = 1; if(kind === 'e12') b[12] = den;
      for(let i = 0; i < n; i++) b.set(col(y + i), 14 + i * bpc); let sum = 0; for(let i = 2; i < 14; i++) sum += b[i]; for(let k = 1; k <= Math.floor((n * bpc + 14) / 256); k++) sum += b[k * 256 - 1]; b[0] = sum & 255; b[1] = (sum >> 8) & 255; out.push(b); }
    return {buffers: out, den};
  }
  V2.supvan = {svCmd, svData, svBuffers};
  const SVN = {t50: ['T0096', 'T0117', 'T0118', 'T0129', 'T0147', 'T0148', 'T0170', 'T0178', 'T0205', 'T0211', 'T0212', 'T0213', 'T0221', 'T0162', 'T0163', 'T0112', 'T0101', 'T0046', 'T0149', 'T0159', 'T0200', 'T0100', 'T0145', 'T0150', 'T0201', 'T0151', 'T0113', 'T0152', 'T0160', 'T0202', 'T0097', 'T0153', 'T0161', 'T0206', 'T0154', 'T0114', 'T0146', 'T0155', 'T0115', 'T0156'],
    e12: ['T0187', 'T0188', 'T0189', 'T0190', 'T0228', 'T0229', 'T0194', 'T0195', 'T0196', 'T0197', 'T0230', 'T0231', 'T0138', 'T0139', 'T0181', 'T0182', 'T0183', 'T0184', 'T0224', 'T0225', 'T0216', 'T0217', 'T0218', 'T0219', 'T0226', 'T0227'],
    t15: '0010 0026 0035 0039 0043 0065 0060 0126 0127 0011 0028 0059 0066 0036 0040 0044 0071 0075 0012 0027 0058 0067 0037 0041 0045 0061 0068 0078 0073 0077 0007 0025 0034 0038 0042 0057 0064 0017 0072 0082 0087 0092 0131 0135 0144 0177 0180 0207 0208 0222 0081 0086 0091 0124 0125 0132 0136 0143 0176 0179 0209 0210 0223 0084 0089 0094 0085 0090 0095 0098 0133 0137 0083 0088 0093 0130 0134 0006 0032 0232 0236 0070 0076 0140 0001 0002 0003 0004 0005 0008 0009 0074 0079 0080 0141'.split(' ').map(x => 'T' + x)};
  V2.add({id: 'supvan', label: 'Supvan / Katasymbol labels', short: 'Supvan', labels: true, send: {size: 128, gap: 10}, maxRows: 2400, one: true,
    pairs: [['0000e0ff-3c17-d293-8e48-14fe2e4da212', 'ffe9', 'ffe1'], ['a002', 'c302', 'c305'], ['ff00', 'ff02', 'ff01'], ['18f0', '2af1', '2af0'], ['fee7', 'fec1', 'fec1'], PAIR.spp],
    models: [{label: 'Supvan T50 / A50, Katasymbol T50M Pro (48 mm)', v: 't50', w: 384, v2: ['T50', ...SVN.t50], ev: 'printed', note: 'from khromov/supvan-katasymbol-printer-web-ui'}, {label: 'Supvan T80 / A80 (72 mm)', v: 't50', w: 576, v2: ['T80'], ev: 'reported'},
      {label: 'Supvan / Katasymbol E10, T10, T11, T12, A10 (12 mm)', v: 't15', w: 96, v2: SVN.t15, ev: 'printed', note: 'from khromov/supvan-katasymbol-printer-web-ui'}, {label: 'Supvan / Katasymbol E11, E12 (12 mm)', v: 'e12', w: 96, v2: SVN.e12, ev: 'reported'}],
    async talk(c, s){
      const v = c.md.v, t15 = v === 't15', {buffers, den} = svBuffers(s, v, c.level, c.media !== 'continuous'), F = b => starts(b, 0x7E, 0x5A);
      const ask = async (cmd, a, b, soft) => { for(let i = 0; i < 2; i++){ const r = await c.ask(svCmd(cmd, a, b), x => F(x) && x[7] === cmd, 4000, {end: true}); if(r) return r; } if(!soft) c.fail('The printer does not answer'); return null; };
      const status = async () => { const r = await ask(SV.status), b = c.dry ? new Uint8Array(6) : r.subarray(14, 20);
        const e = b[2] & 8 ? 'cover open' : b[0] & 0x10 || (b[3] & 1 && v !== 't50') ? 'label roll not installed' : b[0] & 2 ? 'no label detected' : b[0] & 4 ? 'labels used up' : b[1] & 8 ? 'too hot, let it cool down' : ''; if(e) throw Object.assign(new Error('Printer: ' + e), {device: true}); return {full: b[0] & 1, busy: b[1] & 4, printing: b[2] & 0x40}; };
      const until = async (ok, what, ms, soft) => { const t0 = performance.now(); for(;;){ const q = await status(); if(c.dry || ok(q)) return true; if(c.stopped() && !soft) return false; if(performance.now() - t0 > ms){ if(soft) return false; c.fail('Timed out: ' + what); } await c.pause(80); } };
      const chunks = []; if(t15) buffers.forEach(b => chunks.push({z: V2.lzmaLiterals(b), n: 1})); else for(let i = 0; i < buffers.length;){ let n = Math.min(v === 't50' ? 8 : 4, buffers.length - i), z = V2.lzmaLiterals(cat(buffers.slice(i, i + n))); while(z.length > 4096 && n > 1){ n--; z = V2.lzmaLiterals(cat(buffers.slice(i, i + n))); } chunks.push({z, n}); i += n; }
      if(chunks.some(x => x.z.length > 5000)) c.fail('Too much detail for this printer: choose a lighter look');
      const speed = v === 't50' ? (chunks[0].n >= buffers.length ? 51 : chunks[0].n * 6 + 3) : chunks.length > 1 ? 20 : 40; let started = false;
      try{
        if(t15){ await until(q => !q.busy, 'printer busy', 6000, true); await ask(SV.heat, Math.trunc(Math.fround(Math.fround(Math.fround((den - 1) / 10) + Math.fround(0.8)) * 100)), 0, true); } else { await ask(SV.check); await until(q => !q.busy && !q.printing, 'printer busy', 15000); }
        if(c.stopped()) return; await ask(SV.start); started = true; await until(q => q.printing, 'start', 8000); if(t15) await ask(SV.back, 0, 0, true);
        for(const x of chunks){ if(!await until(q => !q.full, 'room in the printer', 30000) || c.stopped()) break; const frames = svData(x.z); await ask(SV.next, 512, frames.length);
          for(const f of frames){ c.k.inbox = []; await c.send(f, {size: 128, gap: 10, end: true}); if(v !== 't50') await c.wait(() => true, 2000); } await c.pause(t15 ? 50 : 20); await ask(SV.full, t15 ? 0 : x.z.length, t15 ? 0 : speed); }
        if(!c.stopped()) await until(q => !q.printing && !q.busy, 'end of print', 60000 + s.h * 30);
      } finally { if(started && !c.dry){ try{ const r = await c.ask(svCmd(SV.status), x => F(x) && x[7] === SV.status, 1500, {end: true}); if(r && r[16] & 0x40) await c.send(svCmd(SV.stop), {end: true}); }catch(_){} } }
    }});

  /* ---- Brother P-touch (Classic Bluetooth) ---- published raster commands, 180 dpi, 128-dot head, tape in the middle */
  V2.add({id: 'ptouch', label: 'Brother P-touch (Classic Bluetooth)', short: 'P-touch', labels: true, pairs: [PAIR.spp], one: true, send: {size: 512, gap: 0, rows: 120}, maxRows: 3000, keep: false,
    models: [{label: 'Brother PT-P300BT (12 mm tape)', w: 64, dpi: 180, tape: 12, v2: ['PT-P300'], ev: 'reported'}, {label: 'Brother PT-P710BT and others (24 mm tape)', w: 128, dpi: 180, tape: 24, v2: ['PT-P710', 'PT-P910', 'PT-D', 'PT-E'], ev: 'reported'}, {label: 'Brother PT-P710BT and others (12 mm tape)', w: 64, dpi: 180, tape: 12, v2: [], ev: 'reported'}],
    build(c, s){ const off = (128 - s.w) >> 4, d = pack(s), rb = s.w >> 3, out = [{d: new Uint8Array(100)}, {d: B(0x1B, 0x40, 0x1B, 0x69, 0x61, 1, 0x1B, 0x69, 0x7A, 0x84, 0, c.md.tape, 0, le4(s.h), 0, 0, 0x1B, 0x69, 0x4D, 0x40, 0x1B, 0x69, 0x4B, 8, 0x1B, 0x69, 0x64, 14, 0, 0x4D, 2)}];
      for(let y = 0; y < s.h; y++){ const r = new Uint8Array(16); r.set(d.subarray(y * rb, (y + 1) * rb), off); out.push({d: r.some(v => v) ? B(0x47, 17, 0, 15, [...r]) : B(0x5A), row: true, rows: 1}); }
      out.push({d: B(0x1A), end: true}); return out; }});

  /* ---- Niimbot V2 ---- the port of NiimBlueLib in legacy/ prints; here the person chooses the print task when the automatic choice fails */
  { const T = {B1: 'B1, B21 C2B, M2, N1, D101, D110 M', D110: 'D110, B21S, newer D11', D110M_V4: 'D11 H, B1 Pro, B21 Pro, C1, EP1C', D11_V1: 'old D11, D11S', B21_V1: 'B21', B21_L2B: 'B21 L2B', H1S: 'H1S'}, auto = nbTask;
    V2.add({id: 'niimbot2', label: 'Niimbot V2 (choose the print task)', short: 'Niimbot v2', labels: true, pairs: [PAIR.e781], one: true, models: Object.keys(T).map(k => ({label: 'Niimbot task ' + k + ' (' + T[k] + ')', task: k, v2: [], ev: 'reported', note: 'same driver as Niimbot, with this print task whatever the printer says'}))});
    REG.niimbot2.rx = b => REG.niimbot.rx(b);
    REG.niimbot2.printBitmap = async function(mono, w, h, jobId){ const md = modelOf('niimbot2'), keep = curModel, sel = $('printerModel'); nbTask = () => md.task;
      try{ await REG.niimbot.printBitmap(mono, w, h, jobId); } finally { nbTask = auto; curModel = keep; if(sel.value === 'niimbot2') fillVariant(true); } }; }

  /* ---- Instax Link ---- real film: the picture goes out as a JPEG in numbered packets */
  const IX = ['70954782-2d83-473d-9e5f-81e1d02d5273', '70954783-2d83-473d-9e5f-81e1d02d5273', '70954784-2d83-473d-9e5f-81e1d02d5273'];
  const ix = (op, d) => { const p = d ? B(d) : B(), b = cat(B(0x41, 0x62, be(p.length + 7), op >> 8, op & 255), p); return cat(b, B((255 - (b.reduce((a, x) => a + x, 0) & 255)) & 255)); };
  V2.instaxPacket = ix;
  async function jpeg(s, W, H, limit){
    const a = document.createElement('canvas'); a.width = s.w; a.height = s.h; const x = a.getContext('2d'), im = x.createImageData(s.w, s.h); for(let i = 0; i < s.m.length; i++){ im.data.fill(s.m[i] ? 0 : 255, i * 4, i * 4 + 3); im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0);
    const turn = (s.w > s.h) !== (W > H) && W !== H, k = Math.min(W / (turn ? s.h : s.w), H / (turn ? s.w : s.h));
    for(const soft of [2, 3, 5]){   /* film shows real greys: average the printer dots back into tones; softer when the file would be too big */
      const g = document.createElement('canvas'), c = document.createElement('canvas'), gx = g.getContext('2d'), y = c.getContext('2d'); g.width = Math.max(1, Math.round(s.w / soft)); g.height = Math.max(1, Math.round(s.h / soft)); c.width = W; c.height = H;
      gx.imageSmoothingEnabled = y.imageSmoothingEnabled = true; gx.imageSmoothingQuality = y.imageSmoothingQuality = 'high'; gx.drawImage(a, 0, 0, g.width, g.height);
      y.fillStyle = '#fff'; y.fillRect(0, 0, W, H); y.translate(W / 2, H / 2); if(turn) y.rotate(Math.PI / 2); y.drawImage(g, -s.w * k / 2, -s.h * k / 2, s.w * k, s.h * k);
      for(let q = .92; q > .4; q -= .1){ const u = c.toDataURL('image/jpeg', q), b = Uint8Array.from(atob(u.slice(u.indexOf(',') + 1)), z => z.charCodeAt(0)); if(b.length <= limit) return b; }
    }
    throw new Error('The picture is too heavy');
  }
  V2.add({id: 'instax', label: 'Fujifilm Instax Link (uses film)', short: 'Instax Link', pairs: [IX], keep: true, one: true, send: {size: 182, gap: 8},
    models: [{label: 'Instax mini / Square / Wide Link', w: 384, v2: ['INSTAX'], ev: 'printed', note: 'from javl/InstaxBLE; one print = one film; black and white picture for now'}],
    async talk(c, s){
      const is = op => b => starts(b, 0x61, 0x42) && ((b[4] << 8) | b[5]) === op, ask = (op, d, ms) => c.ask(ix(op, d), is(op), ms || 5000);
      const info = await ask(2, [0]); let W = 600, H = 800; if(!c.dry){ if(!info || info.length < 12) c.fail('The Instax did not say its film size'); W = (info[8] << 8) | info[9]; H = (info[10] << 8) | info[11]; } if(![600, 800, 1260].includes(W)) c.fail('Unknown Instax film size ' + W + ' × ' + H);
      const fn = await ask(2, [2]); if(fn && !c.dry && (fn[8] & 15) === 0) c.fail('Instax: no film left');
      const data = await jpeg(s, W, H, W === 600 ? 64000 : 104000), per = W === 800 ? 1808 : 900, good = r => c.dry || (r && r[6] === 0);
      if(!good(await ask(0x1000, [2, 0, 0, 0, ...be4(data.length)]))) c.fail('The Instax refused the picture');
      for(let o = 0, i = 0; o < data.length; o += per, i++){ if(c.stopped()){ await ask(0x1003, []); return; } const p = new Uint8Array(per); p.set(data.subarray(o, o + per)); if(!good(await ask(0x1001, [...be4(i), ...p]))) c.fail('The Instax stopped taking the picture'); c.progress(o / data.length); }
      if(!good(await ask(0x1002, []))) c.fail('The Instax did not accept the picture'); if(c.stopped()){ await ask(0x1003, []); return; }
      if(!good(await ask(0x1080, [], 10000))) c.fail('The Instax did not print: check film, cover and battery');
    }});
}
