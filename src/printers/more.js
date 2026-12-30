'use strict';
/* MORE PRINTERS (owner, 2026-12-30): YHK, Phomemo M832, and names that were missing. Plain script, needs core.js. NOTHING here has been printed by FOTITAS.
     YHK    Gnzlt/ThermalPrinter PROTOCOL.md (MIT, printed by its author on an anko JLR-79430), abhigkar/YHK-Cat-Thermal-Printer (no licence: facts only)
     M832   creuzerm/ThermalBannerPrinter docs/protocols/1f11-gsv0.md (MIT)
     M100   mckennajp/label_maker (no licence: facts only): Aimotech / Quyin, same family as the M110
   Independent code; the facts and how sure they are: docs/PRINTER-PROTOCOLS.md §15 and §16. */
{
  const {B, cat, PAIR} = V2;

  /* ---- YHK ---- it never says "wait": too much at once loses rows and jams it. So: 100 rows, then a question; at most two unanswered. 1B 23 23 … is a firmware command: never sent. */
  const ASK = B(0x1E, 0x47, 3), BAND = 100;
  V2.add({id: 'yhk', label: 'YHK mini printers (anko…)', short: 'YHK', pairs: [PAIR.issc, PAIR.af30, PAIR.ff00, PAIR.spp], send: {size: 180, gap: 0, rows: 90}, maxRows: 4800,
    models: [{label: 'YHK mini printer (58 mm)', w: 384, v2: ['YHK'], ev: 'printed', note: 'recipe of Gnzlt/ThermalPrinter'}],
    fault: b => { const m = V2.memory(); m.t = ((m.t || '') + String.fromCharCode(...b)).slice(-300); let e = null;
      m.t = m.t.replace(/DPI=\d+,/g, () => { m.n = (m.n || 0) + 1; return ''; }).replace(/err:([\s\S])/g, (_, x) => { e = x.charCodeAt(0); return ''; });
      return e === null || !e ? null : e & 2 ? 'Printer: no paper' : e & 16 ? 'Printer: too hot, let it cool down' : e & 4 ? 'Printer: low battery' : null; },
    async talk(c, s){
      const m = c.k.mem, until = async (ok, ms) => { for(const t = performance.now(); !c.dry && !ok(); await c.pause(10)){ c.alive(); if(c.k.fault) c.fail(c.k.fault); if(performance.now() - t > ms) return false; } return true; };
      if(s.first){ m.n = m.sent = 0; m.t = ''; await c.send(B(0x1D, 0x67, 0x53)); await c.pause(60); await c.send(ASK); m.flow = await until(() => m.n > 0, 2000) && !c.dry; m.n = 0; c.say(m.flow ? 'the printer answers: sending piece by piece' : 'no answer: sending slowly'); }
      const room = async n => { if(!m.flow || await until(() => m.sent - m.n <= n, 8000)) return;
        const seen = m.n; await c.send(ASK); if(await until(() => m.n > seen, 4000)){ m.sent = m.n; return; }   /* one answer got lost: a new one means everything before it was handled */
        if(!c.stopped()) c.fail('The printer stopped answering. Switch it off and on, then connect again'); };
      for(let y = 0; y < s.h && !c.stopped();){
        await room(1); if(c.stopped()) break;
        const left = s.h - y, n = left < BAND + 30 ? left : BAND, first = s.first && !y;   /* no tiny last piece: two questions close together get one answer */
        await c.send(cat(first ? B(0x1B, 0x40, 0x1D, 0x49, 0xF0, [10, 15, 20, 25, 30][c.level - 1]) : B(), gsv0(48, n, regPack(s.m, s.w, y, n, false)), m.flow ? ASK : B()), m.flow ? {} : {rows: n * 2});
        m.sent = Math.max(m.sent, m.n) + 1; y += n;
      }
      if(s.last || c.stopped()) await c.send(new Uint8Array(4).fill(10));
      await room(0);
    }});

  /* ---- Phomemo M832: A4 / letter, 300 dpi ---- never on an M02X (core.js refuses it) */
  V2.add({id: 'm832', label: 'Phomemo M832 (A4, 300 dpi)', short: 'Phomemo M832', labels: true, pairs: [PAIR.ff00, PAIR.spp], send: {size: 180, gap: 20, rows: 90}, one: true, maxRows: 7000,
    models: [{label: 'Phomemo M832 / M832D (A4, 2352 dots)', w: 2352, dpi: 300, v2: ['M832'], ev: 'printed', note: 'recipe of ThermalBannerPrinter; the picture stays 48 mm wide, in the middle'}],
    build: (c, s) => { const g = gsv0(s.w >> 3, s.h, regPack(s.m, s.w, 0, s.h, false));
      return [{d: B(0x1F, 0x11, c.media === 'gap' ? 0x0A : c.media === 'mark' ? 0x26 : 0x0B, 0x1F, 0x11, 2, [1, 1, 2, 4, 4][c.level - 1], 0x1F, 0x11, 0x35, 0)}, {d: g, img: 8, rows: s.h}, ...(c.media === 'continuous' ? [{d: B(0x1B, 0x64, 1, 0x1B, 0x64, 2), end: true}] : []), {d: B(0x1F, 0x11, 0x11), end: true}]; }});

  /* ---- names ---- */
  fam('ph_m100', 'Ponek / Aimotech M100 (labels)', 'm110', ['M100', 'CY-M100'], 384, 203, 'Quyin label printer, M110 family (not tested on this model)');
}
