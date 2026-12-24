'use strict';
/* PeriPage driver (A6, A6+, C6, P21, A9, A40, P10 and siblings), Bluetooth LE. Plain script, loaded after legacy/.
   Uses the old engine's helpers (regOut = the only way out, heatTick / heatAdd / heatWait = heat guard, regStop = Stop).
   NOT printed by FOTITAS yet: see docs/STATUS.md. Independent code; protocol facts come from:
     A6+  elkusbry/peripage-tool: capture of the official iPhone app over BLE (2026-06): density, 10FFFE01, 1024 zeros,
          one GS v 0 block, ESC J 96, 10FFFE45. Without the last command newer firmware prints nothing.
     A6   aaa4xu/peripage docs/ble_protocol_v1.36.md: same commands, 12 zeros; FF03 credits; AA on FF01 at job end.
     P21  Techbrunch/peripage-p21: BLE prints; too fast = the end of the picture is lost, too slow = the link drops;
          a job without its end command freezes the printer until it is switched off and on.
     A40  TiMini-Print pull request 54 (printed over serial). P10: fpetru104/PeripageP10Pro-webprinter-app.
   FF03 flow control: 01 n = n more writes allowed (01 00 = pause) · 02 lo hi = biggest write. */
{
  const B = (...a) => Uint8Array.from(a), BLOCK_ROWS = 512, BLOCK_DOTS = 300000, FEED = 96;
  const FAULT = {   /* shown on screen: translated in i18n/data.js */
    1: 'Printer: no paper', 2: 'Printer: the cover is open', 3: 'Printer: too hot, let it cool down'};
  let link = null, tail = Promise.resolve();
  /* one state per Bluetooth connection: `gatt` is a new object each time the app connects */
  const L = () => { if(!link || link.gatt !== gatt) link = {gatt, avail: 0, seen: false, guessed: false, timed: false, paused: false,
    size: 0, max: 96, heard: 0, talks: false, fault: 0, done: null, text: null, fw: null, manual: false, next: 0}; return link; };

  function onFlow(b){
    const k = L(); k.heard = performance.now();
    if(b.length === 3 && b[0] === 2){ k.size = b[1] | (b[2] << 8); return; }
    if(b.length !== 2 || b[0] !== 1) return;
    const n = b[1]; k.paused = n === 0;
    if(k.timed){ k.timed = false; k.avail = n; }
    else k.avail += !k.seen && k.guessed && n >= 4 ? n - 4 : n;   /* the start-up grant came late: 4 were already assumed */
    k.seen = true;
  }
  function onReply(b){
    const k = L(); k.talks = true;
    if(b.length === 2 && b[0] === 0xFF){ if(FAULT[b[1]]) k.fault = b[1]; else if(b[1] === 5) k.fault = 0; else if(b[1] === 4) log('PeriPage: low battery', 'err'); return; }
    if(b.length === 2 && b[0] === 0xFD && b[1] <= 2){ k.paused = b[1] === 1; k.heard = performance.now(); return; }
    if(b[b.length - 1] === 0xAA && k.done) k.done();
    else if(k.text) k.text(String.fromCharCode(...b));
  }
  const baseNotify = onNotify;
  onNotify = function(id, dv){
    baseNotify(id, dv);
    if(id !== 'ff01' && id !== 'ff03') return;
    const b = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength); if(b.length) (id === 'ff03' ? onFlow : onReply)(b);
  };
  { const s = $('printerVariant'); if(s) s.addEventListener('change', () => { L().manual = true; }); }

  const check = (k, stop) => {
    if(k !== L() || !(dev && dev.gatt && dev.gatt.connected)) throw new Error('PeriPage: the printer disconnected');
    if(k.fault && stop) throw Object.assign(new Error(FAULT[k.fault]), {fault: true});
  };
  /* wait until the printer has room for one more write */
  async function room(k, stop, limit){
    if(!k.seen && !k.guessed){ k.guessed = true; k.avail = 4; k.heard = performance.now(); }
    let t0 = performance.now(), nudge = t0;
    while(!k.timed && (k.paused || k.avail < 1)){
      check(k, stop); if(stop && stop()) return;
      const now = performance.now(), quiet = now - Math.max(k.heard, t0);
      if(!k.seen && now - t0 > 600){ k.timed = true; log('PeriPage: no flow control from this printer, sending at a fixed speed'); break; }
      if(quiet > limit) throw new Error('PeriPage: the printer stopped answering. Switch it off and on, then connect again');
      if(k.seen && !k.paused && now - Math.max(nudge, k.heard) > 1500){ nudge = now; k.avail = 1; }   /* a lost notification must not freeze the job */
      await sleep(4);
    }
  }
  /* rowBytes > 0 = picture data: whole rows per write when they fit, never faster than the print head */
  async function send(ch, bytes, tag, rowBytes, stop, limit){
    const k = L();
    for(let o = 0; o < bytes.length;){
      if(stop && stop()) return o;
      if(!regDry()){ check(k, stop); await room(k, stop, limit || 10000); if(stop && stop()) return o; }
      let n = Math.min(k.max, k.size || k.max); if(rowBytes && rowBytes <= n) n -= n % rowBytes;
      const part = bytes.subarray(o, o + n);
      if(rowBytes && !regDry()){
        const now = performance.now(), rate = k.timed ? Math.min(85 * rowBytes, 8000) : 125 * rowBytes;
        if(k.next > now) await sleep(k.next - now);
        k.next = Math.max(k.next, now - 40) + part.length * 1000 / rate;
      }
      try{ if(!k.timed) k.avail--; await regOut(ch, part, tag); }
      catch(e){   /* some phones refuse writes over 20 bytes on this printer: go on with small ones */
        check(k); if(!k.timed) k.avail++;
        if(part.length <= 20) throw e;
        k.max = 20; log('PeriPage: ' + part.length + '-byte write refused (' + errStr(e) + '), using 20 bytes', 'err'); continue;
      }
      o += part.length;
    }
    return bytes.length;
  }

  /* firmware text such as "V1.36_203dpi": many names ("PeriPage_1A2B_BLE") do not say which print head is inside */
  async function firmware(ch){
    const k = L(); if(k.fw !== null || regDry()) return k.fw || '';
    const reply = new Promise(r => { k.text = r; setTimeout(() => r(''), 1200); });
    await send(ch, B(0x10, 0xFF, 0x20, 0xF1), 'firmware'); k.fw = await reply; k.text = null;
    log('PeriPage firmware: ' + (k.fw.replace(/[^\x20-\x7e]/g, '') || 'no answer')); return k.fw;
  }
  function headFor(md, fw){
    const m = /(\d{3})\s*dpi/i.exec(fw), hd = m && +m[1] >= 300;
    if(!m || L().manual || md.v || md.w > 576 || md.id === 'pp_hd' || hd === (md.dpi >= 300)) return md;
    const w = hd ? md.w * 1.5 : md.w / 1.5;
    log('PeriPage: firmware says ' + m[1] + ' dpi, using a ' + w + '-dot head (pick the exact model in Advanced to change it)', 'ok');
    return Object.assign({}, md, {w, dpi: hd ? 300 : 203});
  }

  function adler32(d){ let a = 1, b = 0; for(let i = 0; i < d.length; i++){ a = (a + d[i]) % 65521; b = (b + a) % 65521; } return [b >> 8, b & 255, a >> 8, a & 255]; }
  /* P21+: 1F 00, sizes high byte first, then a deflate stream; "stored" blocks are valid deflate and need no compressor */
  function packed(rb, rows, body){
    const n = body.length, len = n + 9, o = new Uint8Array(10 + len);
    o.set([0x1F, 0, rb >> 8, rb & 255, rows >> 8, rows & 255, len >>> 24, (len >> 16) & 255, (len >> 8) & 255, len & 255, 1, n & 255, n >> 8, ~n & 255, (~n >> 8) & 255]);
    o.set(body, 15); o.set(adler32(body), 15 + n); return o;
  }
  const HEAD_LEN = v => v === 'z' ? 15 : 8;

  async function printJob(mono, w, h, jobId){
    const ch = REG.peripage.find(), k = L(), stop = () => regStop(jobId); k.fault = 0;
    const md = headFor(modelOf('peripage'), await firmware(ch)), v = md.v || '', f = fitHead(regRot(mono), w, h, md), rb = f.w >> 3;
    const lvl = Math.max(0, Math.min(2, Math.round(regInten() / 82))), den = v === 'p21' ? lvl * 2 : v === 'a40' ? lvl * 2 + 1 : lvl;
    const fe = $('feed'), feed = fe.value === fe.defaultValue ? FEED : Math.max(0, Math.min(255, +fe.value | 0));   /* 96 = the official app: brings the picture past the tear bar */
    const label = labelMedia() !== 'continuous', safe = $('heatSafe').checked && !regDry();
    const START = v === 'p10' ? B(0x10, 0xFF, 0xF1, 0x02) : B(0x10, 0xFF, 0xFE, 0x01), END = v === 'p10' ? B(0x10, 0xFF, 0xF1, 0x45) : B(0x10, 0xFF, 0xFE, 0x45);
    if(v === 'p10' && !label && feed){ const m = new Uint8Array(f.w * (f.h + feed)); m.set(f.m); f.m = m; f.h += feed; }   /* P10: the feed is blank picture rows */
    log('PeriPage print start: ' + md.label + ', ' + f.w + ' × ' + f.h + ' rows, density ' + den + ' (new driver, not verified yet)');
    let open = false, owed = 0;   /* owed = picture bytes the printer still expects */
    const begin = async () => {
      open = true; await send(ch, START, 'start');
      if(v === 'z') await send(ch, B(0x1F, 0xB2, 0x10), 'start');
      if(v !== 'p10') await send(ch, new Uint8Array(rb === 72 && v !== 'z' ? 1024 : 12), 'zeros');
    };
    const finish = async wait => {
      const ack = wait && k.talks && !regDry() ? new Promise(r => { k.done = () => r(true); const t0 = performance.now(), iv = setInterval(() => { if(stop() || k.fault || performance.now() - t0 > 15000){ clearInterval(iv); r(false); } }, 100); }) : null;
      await send(ch, END, 'end', 0, null, 3000); open = false;
      if(ack){ log(await ack ? 'PeriPage: job accepted (AA)' : 'PeriPage: no end-of-job answer', 'ok'); k.done = null; }
    };
    try{
      await send(ch, B(0x10, 0xFF, 0x10, 0x00, den), 'density');
      const step = Math.max(8, Math.min(BLOCK_ROWS, Math.floor(BLOCK_DOTS / f.w)));
      for(let y = 0; y < f.h && !stop(); y += step){
        const rows = Math.min(step, f.h - y), dots = monoDots(f.m, y * f.w, (y + rows) * f.w);
        if(safe){ const left = Math.max(5, 100 - dots / heatBudget() * 100);
          if(heatTick() > left){ if(open) await finish(true); await heatWait(left, jobId); if(stop()) break; } }   /* never pause inside a job: the printer drops the link */
        if(!open) await begin();
        const body = regPack(f.m, f.w, y, rows, false), block = v === 'z' ? packed(rb, rows, body) : gsv0(rb, rows, body), hl = HEAD_LEN(v);
        owed = block.length - hl; await send(ch, block.subarray(0, hl), 'header');
        if(!regDry()) heatAdd(dots);
        for(let o = hl; o < block.length && !stop(); o += rb * 32){
          const part = block.subarray(o, o + rb * 32); owed -= await send(ch, part, 'rows', rb, stop); check(k, stop);
          $('info').textContent = 'Printing… ' + Math.round(Math.min(f.h, y + (o + part.length) / rb) * 100 / f.h) + '%';
        }
      }
      if(open && !stop()){
        if(label) await send(ch, B(0x1D, 0x0C), 'next label'); else if(feed && v !== 'p10') await send(ch, B(0x1B, 0x4A, feed), 'feed');
        await finish(true);
      }
      check(k, stop);
    }catch(e){ if(e.fault)$('info').textContent = e.message; throw e; }
    finally{   /* Stop or an error inside a job: white rows for what the printer still expects, then the end command */
      if(open && L() === k && dev && dev.gatt && dev.gatt.connected){
        try{ if(owed > 0) await send(ch, new Uint8Array(owed), 'blank', rb, null, 3000); await finish(false); log('PeriPage: job closed early'); }
        catch(e){ log('PeriPage: could not close the job (' + errStr(e) + '). If it stays silent, switch the printer off and on.', 'err'); }
      }
    }
  }
  REG.peripage.print = (mono, w, h, jobId) => {   /* one job at a time: a new print waits until a stopped one is closed */
    const run = tail.then(() => regStop(jobId) ? undefined : printJob(mono, w, h, jobId)); tail = run.catch(() => {}); return run;
  };
}
