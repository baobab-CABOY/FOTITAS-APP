'use strict';
/* POCKET V2: Marklife, Phomemo tape and D30, Paperang, receipt printers, Funny Print, HPRT-type A4 rolls. Plain script, needs core.js + timini.js.
   Where the bytes come from (licences: docs/PRINTER-PROTOCOLS.md §13):
     Marklife        OpenTLP (MIT) and eigger/hass-marklife (MIT); credits on FF03
     Phomemo P12/A30 OpenTLP phomemo (MIT); D30 "1F 11 24" header: published by several projects, facts only
     Paperang        tinyprinter/python-paperang (MIT); session keys: pokibon3/paperang, xtawa/paperang_research (no licence: facts only)
     Receipts        NielsLeenheer/ReceiptPrinterEncoder and WebBluetoothReceiptPrinter (MIT), ESC/POS as published by Epson
     Funny Print     TiMini Print (Apache-2.0), families/funny_lx + runtime/funny_lx.py
     PD-A4           gostbear02-trainwreck/LocalPrintService (no licence: facts only) · Fichero D11s: 0xMH/fichero-printer (facts only)
   Not printed by FOTITAS yet. */
{
  const {B, cat, le, be, be4, le4, starts, PAIR, SERIAL} = V2;
  const gs = s => gsv0(s.w >> 3, s.h, regPack(s.m, s.w, 0, s.h, false)), pick3 = (t, l) => t[l <= 2 ? 0 : l >= 4 ? 2 : 1], ok = b => b[0] === 0x4F || b.includes(0xAA);
  const pic = s => ({d: gs(s), img: 8, rows: s.h}), feed = (c, n) => c.feed === null ? n : c.feed;

  /* ---- Marklife ---- */
  function marklife(c, s){
    const v = c.md.v, lab = c.media !== 'continuous', out = [], go = lab ? {d: B(0x1D, 0x0C), end: true} : {d: B(0x1B, 0x4A, feed(c, 91)), end: true};
    if(v === 'old'){ out.push({d: B(0x10, 0xFF, 0x10, 0, pick3([2, 6, 10], c.level))}, {ms: 40}, {d: new Uint8Array(15)}, {d: B(0x10, 0xFF, 0xF1, c.md.on || 2)}, pic(s)); if(s.last) out.push(go); out.push({d: B(0x10, 0xFF, 0xF1, 0x45), end: true}, {wait: ok, ms: 8000, name: 'end of job'}); return out; }
    if(v === 'p12'){ out.push({d: B(0x10, 0xFF, 0x10, 0, pick3([2, 6, 10], c.level))}, {ms: 40}, {d: new Uint8Array(6)}, {d: B(0x1F, 0xC0, 1, 0)}, pic(s)); if(s.last) out.push(go); out.push({d: B(0x1F, 0xC0, 1, 1), end: true}); return out; }
    const z = V2.zlib10(regPack(s.m, s.w, 0, s.h, false));
    if(v === 's2'){   /* order of a captured S2 job (thermal-label/marklife, printed on an S2) */
      out.push({d: B(0x1F, 0x70, 1, pick3([3, 10, 14], c.level))}, {d: B(0x10, 0xFF, 0xF1, 2)}, {d: cat(B(0x1F, 0x10, be(s.w >> 3), be(s.h), be4(z.length)), z), rows: s.h, end: true});
      if(lab) out.push({d: B(0x1D, 0x0C), end: true}); else if(s.last) out.push({d: B(0x1B, 0x4A, feed(c, 100)), end: true}); out.push({d: B(0x10, 0xFF, 0xF1, 0x45), end: true}, {wait: ok, ms: 8000, name: 'end of job'}); return out;
    }
    out.push({d: B(0x1F, 0x80, 1, lab ? 0x20 : 0x10)}, {ms: 40}, {d: B(0x1F, 0xC0, 1, 0)}); if(lab) out.push({d: B(0x1F, 0x11, 0x51)}); out.push({d: B(0x1F, 0x70, 1, pick3([4, 8, 12], c.level))});
    out.push({d: cat(B(0x1F, 0x10, be(s.w >> 3), be(s.h), be4(z.length)), z), rows: s.h, end: true}); if(s.last) out.push(go);   /* a compressed picture cannot be cut short: sent whole */
    out.push({d: B(0x1F, 0xC0, 1, 1), end: true}, {d: B(0x10, 0xFF, 0xF1, 0x45), end: true}); if(lab) out.push({d: B(0x1F, 0x11, 0x50), end: true}); out.push({wait: ok, ms: 8000, name: 'end of job'}); return out;
  }
  V2.add({id: 'marklife2', label: 'Marklife / Silvercrest / Lidl label makers', short: 'Marklife', labels: true, pairs: [PAIR.ff00, PAIR.issc, PAIR.f18, PAIR.spp], flow: {credits: true}, send: {size: 90, gap: 30, rows: 80}, maxRows: 2000, build: marklife,
    models: [{label: 'Marklife P15 / P11 / P7 / L12 (12 mm)', v: 'old', w: 96, v2: ['P15', 'P11', 'P7', 'L12', 'LP15', 'LP90', 'PPS1', 'BTW', 'LPD', 'PPL', 'MPL'], ev: 'reported', note: '10 FF commands, from OpenTLP'},
      {label: 'Marklife L13 / Lidl Silvercrest DP-L13 (12 mm)', v: 'old', on: 3, w: 96, v2: ['L13', 'DP-L13', 'SILVERCREST', 'MUNBYN L13'], ev: 'printed', note: '10 FF commands, from OpenTLP and mgurzixo/lidlprint'},
      {label: 'Marklife P12 (12 mm)', v: 'p12', w: 96, v2: [], ev: 'reported', note: 'a Phomemo P12 has the same name: pick this one by hand'},
      {label: 'Marklife P50 / P50S / L50 V2 (48 mm)', v: 'new', w: 384, v2: ['P50S', 'L50'], ev: 'reported', note: 'compressed pictures'},
      {label: 'Marklife P80 / P80S / L80 (72 mm)', v: 'new', w: 576, v2: ['P80', 'P80S', 'L80'], ev: 'reported', note: 'compressed pictures'},
      {label: 'Marklife D210 / LPC74 (48 mm)', v: 'new', w: 384, v2: ['D210', 'LPC74'], ev: 'reported', note: 'compressed pictures; D100 and D200 use another compression: no driver'},
      {label: 'Marklife S2 / Jammuk S2 / ET-Z0535 / M50 (48 mm)', v: 's2', w: 384, v2: ['S2', 'Jammuk_S2', 'ET-Z0535', 'M50'], ev: 'printed', note: 'from thermal-label/marklife'}]});

  /* ---- Phomemo tape (P12, A30) and D30 with the other header ---- */
  const wake = [[0x1F, 0x11, 0x38], [0x1F, 0x11, 0x11, 0x1F, 0x11, 0x12, 0x1F, 0x11, 0x09, 0x1F, 0x11, 0x13], [0x1F, 0x11, 0x09], [0x1F, 0x11, 0x19, 0x1F, 0x11, 0x11], [0x1F, 0x11, 0x19], [0x1F, 0x11, 0x07]];
  V2.add({id: 'phtape', label: 'Phomemo P12 / A30 tape, D30 V2', short: 'Phomemo P12 / D30 v2', labels: true, pairs: [PAIR.ff00, PAIR.spp], send: {size: 128, gap: 20, rows: 80}, one: true, maxRows: 2000,
    models: [{label: 'Phomemo P12 / P12 Pro (tape)', v: 'tape', w: 96, v2: ['P12', 'P12 Pro', 'Q037', 'Q090', 'Q091', 'Q094', 'Q112', 'Q129', 'Q245'], ev: 'reported', note: 'from OpenTLP'}, {label: 'Phomemo A30 (tape)', v: 'tape', w: 120, v2: ['A30', 'Q113', 'Q534', 'Q294', 'Q295', 'Q574', 'Q695', 'Q732', 'Q772', 'Q846'], ev: 'reported', note: 'from OpenTLP'},
      {label: 'Phomemo D30 / Q30 V2 (other header)', v: 'd30', w: 96, v2: [], ev: 'reported', note: 'second way to print on a D30; try it if the first one stays blank'}],
    build: (c, s) => c.md.v === 'd30' ? [{d: B(0x1F, 0x11, 0x24, 0, 0x1B, 0x40)}, pic(s)]
      : [...wake.flatMap(w => [{d: B(w)}, {wait: b => b.length > 0, ms: 500, name: 'start'}]), {d: B(0x1B, 0x40)}, pic(s), ...(s.last ? [{ms: 500}, {d: B(0x1B, 0x64, 0x0D), end: true}, {d: B(0x1B, 0x64, 0x0D), end: true}] : [])]});

  /* ---- Paperang ---- 02 cmd index lenLE data crc32(seed) 03; the seed is 0x35769521 after power-on, another one once the official app was connected */
  const SEEDS = [0x35769521, 0x33CE7A78, 0x06B8EF59], ppg = (k, cmd, i, d) => { const p = B(...d); return cat(B(2, cmd, i & 255, le(p.length)), p, B(le4(crc32s(p, k)), 3)); };
  V2.add({id: 'paperang2', label: 'Paperang V2 (P1 / P2 / P3 / F1)', short: 'Paperang v2', pairs: [PAIR.ff00, PAIR.issc, PAIR.spp], flow: {credits: true}, send: {size: 180, gap: 12, rows: 80}, maxRows: 2400, note: 'second driver: checks which key the printer uses, waits for its answers',
    models: [{label: 'Paperang P1 / P1S V2', w: 384, v2: ['Paperang_P1'], ev: 'reported'}, {label: 'Paperang P2 / P2S / P3 V2 (300 dpi)', w: 576, dpi: 300, v2: ['Paperang_P2', 'Paperang_P3'], ev: 'reported'}, {label: 'Paperang F1 (A4)', w: 1728, dpi: 203, v2: ['Paperang_F1'], ev: 'new'}],
    async talk(c, s){
      const m = c.k.mem, den = [50, 62, 75, 88, 100][c.level - 1]; let i = 0;
      const answer = b => b.length >= 10 && b[0] === 2 && b[1] === 0x19;
      if(!m.seed){ for(const k of SEEDS){ const r = await c.ask(ppg(k, 0x19, 0, [den]), answer, 1200); if(c.dry || (r && r[5] === 0)){ m.seed = k; break; } } if(!m.seed){ m.seed = SEEDS[0]; c.say('no answer about the key, using the usual one'); } else c.say('key found'); }
      else await c.send(ppg(m.seed, 0x19, 0, [den]));
      const rb = s.w >> 3, per = Math.max(1, Math.floor(1008 / rb)), body = regPack(s.m, s.w, 0, s.h, false), steps = [];
      for(let y = 0; y < s.h; y += per){ const n = Math.min(per, s.h - y); steps.push({d: ppg(m.seed, 0, i++, body.subarray(y * rb, (y + n) * rb)), row: true, rows: n}); }
      if(s.last) steps.push({d: ppg(m.seed, 0x1A, 0, le(feed(c, c.md.dpi === 300 ? 150 : 100))), end: true}); await c.run(steps);
    }});

  /* ---- receipt printers ---- */
  function receipt(c, s){
    const v = c.md.v, rb = s.w >> 3, band = c.md.band || 128, out = [];
    if(s.first) out.push({d: B(0x1B, 0x40, 0x1B, 0x61, 1)}); if(v === 'star') out.push({d: B(0x1B, 0x33, 24)});
    for(let y = 0; y < s.h; y += v === 'star' ? 24 : band){
      if(v === 'star'){ const o = new Uint8Array(6 + s.w * 3); o.set([0x1B, 0x2A, 33, ...le(s.w)]); for(let x = 0; x < s.w; x++) for(let b = 0; b < 24; b++) if(y + b < s.h && s.m[(y + b) * s.w + x]) o[5 + x * 3 + (b >> 3)] |= 128 >> (b & 7); o[5 + s.w * 3] = 0x0A; out.push({d: o, row: true, rows: 24}); continue; }
      const n = Math.min(band, s.h - y); out.push({d: gsv0(rb, n, regPack(s.m, s.w, y, n, false)), row: true, rows: n});   /* each band is complete in itself: Stop ends between two of them */
    }
    if(v === 'star') out.push({d: B(0x1B, 0x32), end: true}); if(s.last) out.push({d: B(0x1B, 0x4A, feed(c, 96)), end: true}); return out;
  }
  V2.add({id: 'escpos2', label: 'Receipt printers V2 (ESC/POS)', short: 'Receipt v2', pairs: SERIAL, send: {size: 100, gap: 10, rows: 80}, maxRows: 4800, note: 'second driver: more connection types, more widths, smaller blocks', build: receipt,
    models: [{label: 'Receipt 58 mm V2 (384 dots)', w: 384, v2: ['POS-58', 'POS58', 'M58', 'ZJ-58', 'GZM58', 'MHT-P5', 'NETUM', 'Netum', 'NT-1809', 'TM-P20', 'RP58', 'YHD-', 'KPOS'], ev: 'reported'}, {label: 'Receipt 80 mm V2 (576 dots)', w: 576, v2: ['POS-80', 'POS80', 'M80', 'ZJ-80', 'MHT-P8', 'RPP80', 'RPP320', 'RP80', 'RP326', 'RP331', 'RP332', 'TM-P80', 'TM-m30'], ev: 'reported'},
      {label: 'Receipt 112 mm V2 (832 dots)', w: 832, v2: ['MHT-L1081', 'RPP410', 'POS-110'], ev: 'new'}, {label: 'Rongta RPP02N / RPP200 / RPP300 V2', w: 384, band: 64, v2: ['RPP200', 'RPP210'], ev: 'reported', note: '100 bytes at a time, from ApOgEE/rpp02n-ble-pwa'},
      {label: 'Old receipt printer 58 mm (ESC * columns)', v: 'star', w: 384, v2: [], ev: 'new', note: 'for printers that print letters instead of the picture'}]});

  /* ---- 10 FF FE printers: PD-A4 (Jadens, Gloryang), Fichero / AiYin D11s ---- */
  V2.add({id: 'aiyin2', label: 'PD-A4 / Jadens A4 roll, Fichero D11s', short: 'PD-A4 / Fichero', labels: true, pairs: [PAIR.ff00, PAIR.f18, PAIR.spp], send: {size: 200, gap: 5, rows: 100}, maxRows: 4000,
    models: [{label: 'PD-A4 / Jadens / Gloryang (A4, 1632 dots)', v: 'pd', w: 1632, v2: ['PD-A4', 'JADENS'], ev: 'printed', note: 'recipe of LocalPrintService'}, {label: 'Fichero / AiYin D11s (12 mm labels)', v: 'd11s', w: 96, v2: ['FICHERO', 'D11s_', 'AiYin'], ev: 'printed', note: 'recipe of fichero-printer', send: {size: 180, gap: 20}}],
    build: (c, s) => c.md.v === 'pd' ? [{d: B(0x10, 0xFF, 0x10, 0, [5, 8, 10, 13, 15][c.level - 1])}, {ms: 80}, {d: B(0x10, 0xFF, 0xFE, 1)}, {ms: 80}, {d: new Uint8Array(12)}, {ms: 80}, {d: B(0x1B, 0x61, 1)}, {ms: 80}, pic(s), {ms: 500}, {d: B(0x10, 0xFF, 0xFE, 0x45), end: true}, {ms: 1500}]
      : [{d: B(0x10, 0xFF, 0x10, 0, pick3([0, 1, 2], c.level))}, {ms: 100}, {d: B(0x10, 0xFF, 0x84, c.media === 'continuous' ? 2 : c.media === 'mark' ? 1 : 0)}, {ms: 50}, {d: new Uint8Array(12)}, {d: B(0x10, 0xFF, 0xFE, 1)}, pic(s), {ms: 300}, ...(s.last ? [{d: c.media === 'continuous' ? B(0x1B, 0x4A, feed(c, 80)) : B(0x1D, 0x0C), end: true}, {ms: 300}] : []), {d: B(0x10, 0xFF, 0xFE, 0x45), end: true}, {wait: ok, ms: 8000, name: 'end of job'}]});

  /* ---- Funny Print LX-D: the printer checks an answer computed from its own address, then every packet is numbered ---- */
  const crc16 = d => { let c = 0; for(const b of d){ c ^= b << 8; for(let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; } return c; };
  V2.funnyCheck = (rnd, mac) => { const c = rnd.map(r => crc16([r, ...mac])); return {low: c.map(x => x & 255), high: c.map(x => x >> 8)}; };
  V2.add({id: 'funny2', label: 'Funny Print LX-D / BH-01', short: 'Funny LX', pairs: [['ffe6', 'ffe1', 'ffe2']], send: {size: 100, gap: 0, rows: 90}, maxRows: 4000,
    models: [{label: 'Funny Print LX-D / BH-01', w: 384, v2: ['LX-D', 'DOLEWA', 'BH-01', 'LX-D02', 'LX-D2', 'LX-D3', 'LX-D5'], ev: 'reported', note: 'recipe from TiMini Print'}],
    async talk(c, s){
      const m = c.k.mem, is = (...h) => b => starts(b, h);
      if(!m.known && !c.dry){
        const st = await c.ask(B(0x5A, 1, 0), is(0x5A, 1), 4000); if(!st || st.length < 10) c.fail('The printer did not say who it is');
        const rnd = Array.from({length: 10}, () => 1 + Math.floor(Math.random() * 0xFE)), k = V2.funnyCheck(rnd, [...st.subarray(4, 10)]);
        const low = await c.ask(B(0x5A, 0x0A, rnd), is(0x5A, 0x0A), 4000); if(!low || k.low.some((x, i) => low[2 + i] !== x)) c.fail('The printer refused the check');
        if(!await c.ask(B(0x5A, 0x0B, k.high), is(0x5A, 0x0B, 1), 4000)) c.fail('The printer refused the check'); m.known = true; m.dark = st[2] === 0 && st[3] === 3;
      }
      if(m.dark) await c.send(B(0x5A, 0x0C, [1, 2, 3, 5, 6][c.level - 1]));
      const pad = s.last ? feed(c, 60) : 0, rows = s.h + pad + (s.h + pad) % 2, img = cat(regPack(s.m, s.w, 0, s.h, false), new Uint8Array((rows - s.h) * 48)), total = rows / 2, head = [...be(total)];
      if(!await c.ask(B(0x5A, 4, head, 0, 0), is(0x5A, 4), 4000) && !c.dry) c.fail('The printer did not accept the picture');
      let delay = 20, again = 0, stop = 0;
      for(let i = 0; i < total;){
        c.alive(); const note = c.k.inbox.splice(0); for(const b of note){ if(starts(b, 0x5A, 5) && again < 10){ again++; i = Math.max(0, (b[2] << 8 | b[3]) - 1); } else if(starts(b, 0x5A, 7)) delay = Math.min(200, b[2] << 8 | b[3]); }
        if(c.stopped()) stop++;
        const part = stop ? new Uint8Array(96) : img.subarray(i * 96, i * 96 + 96);   /* after Stop: white, at full speed, so the printer gets all the packets it was promised */
        await c.send(cat(B(0x55, be(i)), part, B(0)), {whole: true, rows: stop ? 0 : 2, end: true}); if(!c.dry) await sleep(stop ? 5 : delay); i++;
        if(i === total && !c.dry){ const r = await c.wait(b => starts(b, 0x5A, 6) || starts(b, 0x5A, 5), 8000); if(!r) c.fail('The printer did not confirm the picture'); if(r[1] === 5 && again < 10){ again++; i = Math.max(0, (r[2] << 8 | r[3]) - 1); } }
      }
      await c.ask(B(0x5A, 4, head, 1), b => starts(b, 0x5A, 4) && b[4] === 1, 8000, {end: true});
    }});
}
