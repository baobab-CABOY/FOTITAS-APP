'use strict';
/* PRINTERS V2: the shared part of every driver in src/printers/. Plain script, loaded after legacy/ and src/app/peripage.js.
   Owner rule (2026-12-23): a V2 driver stands BESIDE the older one. It never replaces it and never changes what an older name is detected as.
   NOTHING here has been printed by FOTITAS yet: every driver is unverified (docs/STATUS.md). Sources and licences: docs/PRINTER-PROTOCOLS.md §13.

   A driver only describes its jobs:   build(ctx, segment) -> [step, step, …]      (pure: bytes in, bytes out; tests/t27.js)
     step = {d: bytes}                 a command
            {d, img: n, fill}          picture data after n header bytes. On Stop the rest is sent as `fill` (white), so the printer is not left waiting
            {d, row: true}             one closed packet of picture rows. On Stop the remaining ones are skipped
            {wait: b => true, ms, must, name, again}   wait for an answer (must = error when it does not come; again = bytes to ask with, every `every` ms)
            {ms}                       pause
     and:   end: true                  closes the job: still sent after Stop
            rows: n                    picture rows inside d (speed limit); bulk: true = second channel; size / gap = own write size / pause
   Printers that need a conversation instead (Supvan, MakeID, Funny Print, Instax…) give talk(ctx, segment) and use ctx.send / ctx.ask.
   This file owns: write size, flow control, speed limit, heat guard, Stop, dry run, name detection, the two lists on screen. */
{
  const B = (...a) => Uint8Array.from(a.flat(Infinity)), cat = (...p) => { p = p.flat(); const o = new Uint8Array(p.reduce((a, b) => a + b.length, 0)); let n = 0; p.forEach(b => { o.set(b, n); n += b.length; }); return o; };
  const txt = s => new TextEncoder().encode(s), le = n => [n & 255, (n >> 8) & 255], be = n => [(n >> 8) & 255, n & 255], be4 = n => [n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255], le4 = n => be4(n).reverse();
  const starts = (b, ...h) => h.flat().every((x, i) => b[i] === x);
  const ISSC = '49535343-fe7d-4ae5-8fa9-9fafd205e455', E781 = 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', SPP = '00001101-0000-1000-8000-00805f9b34fb';
  /* [service, write, answers…]; the same serial-type channels under different numbers (NielsLeenheer/WebBluetoothReceiptPrinter, OpenTLP, wagenheimer/RongtaBleSdk) */
  const PAIR = {ff00: ['ff00', 'ff02', 'ff01', 'ff03'], f18: ['18f0', '2af1', '2af0'], issc: [ISSC, '49535343-8841-43f4-a8d4-ecbe34729bb3', '49535343-1e4d-4bd9-ba61-23c647249616'],
    e781: [E781, 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f', 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f'], ff80: ['ff80', 'ff82', 'ff81'], ff10: ['ff10', 'ff11', 'ff12'], ffe0: ['ffe0', 'ffe1', 'ffe1'], fff0: ['fff0', 'fff2', 'fff1'],
    ae30: ['ae30', 'ae01', 'ae02'], af30: ['af30', 'af02', 'af01'], fee7: ['fee7', 'fec7', 'fec8'], spp: [SPP, SPP, SPP]};
  const SERIAL = [PAIR.ff00, PAIR.f18, PAIR.issc, PAIR.e781, PAIR.ff80, PAIR.ff10, PAIR.fff0, PAIR.ffe0, PAIR.af30, PAIR.spp];
  const DRV = {}, IOS = /Bluefy|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const SIZES = [512, 240, 180, 100, 20];
  let link = null, tail = Promise.resolve(), noteId = '';

  /* one state per Bluetooth connection: `gatt` is a new object each time the app connects */
  const L = () => { if(!link || link.gatt !== gatt) link = {gatt, max: IOS ? 180 : 512, size: 0, credits: 0, seen: false, paused: false, heard: 0, next: 0, asks: [], inbox: [], mem: {}, busy: false}; return link; };
  const baseNotify = onNotify;
  onNotify = function(id, dv){ noteId = id; baseNotify(id, dv); };
  function heard(b, drv){
    const id = noteId, k = L(), f = drv.flow || {}; noteId = ''; k.heard = performance.now();
    if(f.credits && id === 'ff03'){   /* 01 n = n more writes, 02 lo hi = biggest write */
      if(b.length === 3 && b[0] === 2){ k.size = b[1] | (b[2] << 8); return; }
      if(b.length === 2 && b[0] === 1){ k.credits = (k.seen ? k.credits : 0) + b[1]; k.seen = true; return; }
    }
    if(f.pause && f.pause(b)){ k.paused = true; k.flow = true; return; }
    if(f.resume && f.resume(b)){ k.paused = false; k.flow = true; return; }
    const got = k.asks.find(a => a.ok(b));
    if(got){ k.asks = k.asks.filter(a => a !== got); got.done(b); } else { k.inbox.push(b); if(k.inbox.length > 40) k.inbox.shift(); }
    if(drv.fault){ const m = drv.fault(b); if(m) k.fault = m; }
  }
  const find = drv => { for(const p of drv.pairs){ const w = getC(p[0], p[1]); if(w && (w.properties.write || w.properties.writeWithoutResponse)) return w; } return null; };

  function context(drv, md, jobId){
    const k = L(), dry = regDry(), stopped = () => regStop(jobId), ch = find(drv), bulk = drv.bulk ? getC(...drv.bulk) : null;
    const o = Object.assign({size: 100, gap: 0, rows: 90}, drv.send, md.send);
    const alive = () => { if(!dry && (k !== L() || !(dev && dev.gatt && dev.gatt.connected))) throw new Error('The printer disconnected'); };
    async function send(d, s = {}){
      if(dry){ await regOut(ch, d, drv.id); return; }
      const c = s.bulk && bulk ? bulk : ch, t0 = performance.now(), rate = s.rows ? s.rows * 1000 / o.rows / d.length : 0;
      for(let i = 0; i < d.length;){
        alive();
        for(let t = performance.now(); (k.paused || (k.seen && k.credits < 1)) && !(s.end && performance.now() - t > 3000);){
          if(performance.now() - Math.max(t, k.heard) > (k.paused ? 60000 : 2000)){ if(k.paused) throw new Error('The printer stopped answering. Switch it off and on, then connect again'); k.credits = 1; break; }   /* a lost credit must not freeze the job */
          if(stopped() && !s.end) return i;
          await sleep(4); alive();
        }
        if(stopped() && s.stop) return i;
        const want = Math.min(s.size || o.size, k.max, k.size || 512), part = d.subarray(i, i + (s.whole ? Math.max(want, Math.min(d.length, k.max)) : want));
        if(rate){ if(k.next > performance.now()) await sleep(k.next - performance.now()); k.next = Math.max(k.next, performance.now() - 40) + part.length * rate; }
        try{ if(k.seen) k.credits--; await regOut(c, part, drv.id); }
        catch(e){   /* some phones refuse big writes: go on with smaller ones */
          alive(); if(part.length <= 20) throw e;
          k.max = SIZES.find(x => x < part.length); log(drv.name + ': ' + part.length + '-byte write refused (' + errStr(e) + '), using ' + k.max + ' bytes', 'err'); continue;
        }
        i += part.length;
        const gap = s.gap === undefined ? o.gap : s.gap; if(gap && !(k.seen || rate > gap / part.length)) await sleep(gap);
      }
      return d.length;
    }
    const wait = (ok, ms) => dry ? Promise.resolve(new Uint8Array(64)) : new Promise(res => {
      const old = k.inbox.find(ok); if(old){ k.inbox = k.inbox.filter(x => x !== old); return res(old); }
      const a = {ok, done: b => { clearTimeout(t); res(b); }}, t = setTimeout(() => { k.asks = k.asks.filter(x => x !== a); res(null); }, ms); k.asks.push(a); });
    async function ask(d, ok, ms, s){ k.inbox = []; const p = wait(ok, ms || 2000); await send(d, s); return p; }
    async function run(steps){
      let open = false, skip = false;
      try{
        for(const s of steps){
          if(k.fault && !skip){ const m = k.fault; log(drv.name + ': ' + m, 'err'); $('info').textContent = m; skip = true; k.error = m; }
          if(stopped()) skip = true;
          if(skip && (!s.end || !open || s.rows)) continue;   /* rows = a picture: once started it is finished, after Stop it never starts */
          if(s.ms && !s.d && !s.wait){ await regPause(s.ms); continue; }
          if(s.wait){
            if(skip) continue;
            const t0 = performance.now(), limit = s.ms || 2000; let r = null, asked = 0;
            while(!r && !dry && performance.now() - t0 < limit && !stopped() && !k.fault){ if(s.again && performance.now() - asked > (s.every || 400)){ asked = performance.now(); await send(s.again); } r = await wait(s.wait, 100); alive(); }
            if(!r && !dry && s.must && !stopped() && !k.fault) throw new Error('No answer from the printer (' + (s.name || 'status') + ')');
            continue;
          }
          open = true;
          if(s.img !== undefined){
            await send(s.d.subarray(0, s.img), s); const body = s.d.subarray(s.img), n = await send(body, Object.assign({stop: true}, s));
            if(!dry && n < body.length){ skip = true; await send(new Uint8Array(body.length - n).fill(s.fill || 0), Object.assign({}, s, {end: true, rows: (s.rows || 0) * (1 - n / body.length)})); }
          } else await send(s.d, s);
          if(s.d && s.ms) await regPause(s.ms);
        }
      } catch(e){ k.failed = true; if(open && k === L() && dev && dev.gatt && dev.gatt.connected && !e.closing) try{ for(const s of steps) if(s.end && s.d && !s.rows) await send(s.d, s); } catch(_){} throw e; }
    }
    return {k, drv, md, send, ask, wait, run, stopped, dry, alive, ch, jobId, pause: regPause, name: (dev && dev.name) || '',
      say: m => log(drv.name + ': ' + m), fail: m => { $('info').textContent = m; throw new Error(m); },
      progress: p => { $('info').textContent = 'Printing… ' + Math.min(100, Math.round(p * 100)) + '%'; }};
  }

  async function job(drv, mono, w, h, jobId, g){
    const md = modelOf(drv.id) || V2.byName(drv.id, (dev && dev.name) || '') || drv.models[0], c = context(drv, md, jobId), k = c.k; c.back = g ? g.back : 0; c.set = g ? g.set : {}; k.fault = null; k.error = null; k.failed = false; k.next = 0;
    c.media = labelMedia(); c.level = Math.max(1, Math.min(5, 1 + Math.round(regInten() / 44.5)));   /* 1 light … 3 normal (the app's default) … 5 dark */
    const fe = $('feed'); c.feed = fe.value === fe.defaultValue ? null : Math.max(0, Math.min(255, +fe.value | 0));
    if(drv.prepare) await drv.prepare(c);
    const f = drv.keep ? {m: regRot(mono), w, h} : fitHead(regRot(mono), w, h, c.md), budget = 300000, safe = $('heatSafe').checked && !c.dry;
    const cap = Math.max(8, Math.floor((c.md.maxRows || drv.maxRows || 65535) / 8) * 8), one = c.media !== 'continuous' || (drv.one && !(typeof drv.streams === 'function' && drv.streams(c))), step = one ? cap : Math.max(64, Math.min(cap, Math.floor(budget / f.w / 8) * 8 || 64));
    log(drv.name + ' print start: ' + c.md.label + ', ' + f.w + ' × ' + f.h + ' dots, ' + c.media + ' paper, darkness ' + c.level + '/5' + (c.md.ev === 'owner' ? '' : ' (new driver, not verified yet)'));
    k.busy = true;
    try{
      for(let y = 0, i = 0; y < f.h && !c.stopped(); y += step, i++){
        const rows = Math.min(step, f.h - y), dots = monoDots(f.m, y * f.w, (y + rows) * f.w) * (drv.page ? 384 / Math.max(384, f.w) : 1);   /* a wide page: the same heat per mm of head */
        if(safe){ const left = Math.max(5, 100 - dots / heatBudget() * 100); if(heatTick() > left) await heatWait(left, jobId); if(c.stopped()) break; }   /* pauses only between closed jobs */
        const seg = {m: f.m.subarray(y * f.w, (y + rows) * f.w), w: f.w, h: rows, first: !i, last: y + rows >= f.h, index: i, total: Math.ceil(f.h / step)};
        if(!c.dry) heatAdd(dots);
        if(drv.talk) await drv.talk(c, seg); else await c.run(drv.build(c, seg));
        c.progress((y + rows) / f.h); if(k.error) throw new Error(k.error);
      }
    } finally { k.busy = false; }
  }

  const refused = name => { const top = modelMatches(name)[0]; return !!(top && top.drv === 'm02x') && !/^(Mr\.?in_?)?(M02C?|T02E?|[QC]02E)(?![0-9A-Z])/i.test(name); };
  function add(drv){
    drv.models.forEach((m, i) => {
      const row = {id: drv.id + '_' + i, label: m.label, drv: drv.id, names: [], res: [], ev: m.ev || 'new', note: m.note || drv.note, w: m.w || 384, dpi: m.dpi || 203};
      drv.models[i] = m = Object.assign(row, m, {names: [], res: []}); m.v2 = drv.models[i].v2 || []; PRINTER_MODELS.push(m); MODEL_BY_ID[m.id] = m; });
    DRV[drv.id] = drv; const seen = drv.models.some(m => m.ev === 'owner'); drv.name = drv.label + (seen ? '' : ' (unverified)');
    PRINTERS.push({id: drv.id, label: drv.label, status: seen ? 'works (owner-tested)' : 'unverified', names: [], re: /(?!)/});
    if(drv.labels && !LABEL_DRIVERS.includes(drv.id)) LABEL_DRIVERS.push(drv.id);
    drv.pairs.forEach(p => { const u = fullU(p[0]); if(!SERVICES.includes(u)) SERVICES.push(u); });
    const listen = []; drv.pairs.forEach(p => p.slice(2).forEach(n => listen.push([p[0], n])));
    REG[drv.id] = {name: drv.name, widthPx: 384, v2: true, listen, find: () => find(drv), rx: b => heard(b.slice(), drv), print: (mono, w, h, id) => job(drv, mono, w, h, id),
      printBitmap(mono, w, h, jobId){   /* one job at a time: a new print waits until a stopped one is closed */
        const g = drv.page && window.tunePage ? tunePage(mono) : null;   /* src/app/tune.js: a page as wide as the paper. Read now, not in the queue: a stopped job that is still closing would clear it */
        const go = async () => {
          if(regStop(jobId) || !isPrintingSessionActive){ log('Aborting printBitmap: cancelled or stale job', 'err'); return; }
          if(!(dev && dev.gatt && dev.gatt.connected && find(drv))) throw new Error(drv.name + ': not connected or its characteristic is missing');
          if(w !== 384) throw new Error('Width must be 384');
          if(refused((dev && dev.name) || '')) throw new Error(drv.name + ' refused: these bytes are reported to jam or brick an M02X. Use the M02X driver.');
          regState.paused = false; if(regDry()) log('DRY RUN: nothing will be sent to the printer', 'ok');
          const p = g && g.p;
          await job(drv, p ? p.mono : mono, p ? p.w : w, p ? p.h : h, jobId, g); regDryEnd(); log(drv.name + ': job sent' + (regStop(jobId) ? ' (stopped early)' : ''), 'ok');
        };
        const run = tail.then(go); tail = run.catch(() => {}); return run;
      }};
    const o = document.createElement('option'); o.value = drv.id; o.textContent = drv.short || drv.label; $('printerModel').appendChild(o);
  }

  /* ---- names ---- a V2 name counts only when the older tables do not know the printer (or only know it has no driver) */
  const norm = s => String(s).toUpperCase().replace(/[ _-]+/g, '');
  function hits(name, id){
    const N = norm(name), out = [];
    Object.keys(DRV).forEach(d => { if(!id || d === id) DRV[d].models.forEach(m => { let best = 0; m.v2.forEach(n => { if(n instanceof RegExp ? n.test(name) : N.startsWith(norm(n)) && (norm(n).length > 3 || !/^[A-Z0-9]/i.test(name.slice(n.length)))) best = Math.max(best, n instanceof RegExp ? 50 : norm(n).length); }); if(best) out.push({m, best}); }); });
    return out.sort((a, b) => b.best - a.best).map(x => x.m);
  }
  const KEY = 'fotitasDriverFor', memory = () => { try{ return JSON.parse(localStorage.getItem(KEY) || '{}'); }catch(_){ return {}; } };
  const namedOld = n => modelMatches(n).length > 0 || !!printerByName(n);
  const oldDetect = detectModel;
  detectModel = function(){
    const name = (dev && dev.name) || '', keep = memory()[name];
    const o = keep && !DRV[keep.drv] && REG[keep.drv];   /* an older driver, chosen by hand for a printer nobody knows by name */
    if(o && o.find && o.find() && !namedOld(name)){ curModel = MODEL_BY_ID[keep.model] || PRINTER_MODELS.find(m => m.drv === keep.drv) || null; log('Using the driver you chose for this printer: ' + o.name, 'ok'); return keep.drv; }
    if(keep && DRV[keep.drv] && find(DRV[keep.drv])){ curModel = MODEL_BY_ID[keep.model] || hits(name, keep.drv)[0] || DRV[keep.drv].models[0]; log('Using the driver you chose for this printer: ' + DRV[keep.drv].label, 'ok'); return keep.drv; }
    const old = oldDetect.apply(this, arguments), by = printerByName(name), known = modelMatches(name).some(m => m.drv === old) || !!(by && by.id === old);   /* known = the older table itself says this driver, not a guess from the services */
    if(old && (known || old === 'tiny' || (old === 'cat' && !hits(name).length))) return old;
    const m = hits(name).find(x => find(DRV[x.drv])); if(m){ curModel = m; return m.drv; }
    return old;
  };
  const oldFill = fillVariant;
  fillVariant = function(keep){
    const id = $('printerModel').value, d = DRV[id];
    if(d && (!curModel || curModel.drv !== id)) curModel = hits((dev && dev.name) || '', id)[0] || d.models[0];
    return oldFill.call(this, keep || !!d);
  };
  /* a driver picked by hand is remembered for this printer; an older one only when no table knows the name (else picking it just forgets the V2 choice).
     Owner log 2026-12-30: a CT221D that printed with `tspl` went back to ESC/POS at the next connection */
  const learn = pick => { const name = dev && dev.name, id = typeof pick === 'string' ? pick : $('printerModel').value; if(!name || !dev.gatt || !dev.gatt.connected) return;
    const all = memory(); if(DRV[id] || (REG[id] && id !== 'custom' && !namedOld(name))) all[name] = {drv: id, model: curModel && curModel.drv === id ? curModel.id : ''}; else delete all[name];
    try{ localStorage.setItem(KEY, JSON.stringify(all)); }catch(_){} };
  { const wl = wzLog; wzLog = function(t){ const r = wl.apply(this, arguments), g = /^driver (\w+): ok$/.exec(t); if(g) learn(g[1]); return r; }; }   /* Connect your own printer: "Text, clear" */
  $('printerModel').addEventListener('change', () => setTimeout(learn, 0)); { const s = $('printerVariant'); if(s) s.addEventListener('change', () => setTimeout(learn, 0)); }

  window.V2 = {add, DRV, memory: () => L().mem, oldDetect: () => oldDetect(), PAIR, SERIAL, B, cat, txt, le, be, be4, le4, starts, hits, refused, byName: (id, n) => hits(n, id)[0] || null,
    names: () => { const s = new Set(); Object.values(DRV).forEach(d => d.models.forEach(m => m.v2.forEach(n => { if(typeof n === 'string') s.add(n); }))); (V2.extraNames || []).forEach(n => s.add(n)); return [...s]; }};
}
