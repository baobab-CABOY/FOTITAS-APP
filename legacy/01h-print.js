'use strict';
/* ---------- Printer Drivers & Non-Reentrant Session Lock ---------- */
const sleep = ms => new Promise(r => setTimeout(r, ms));
function crc8(arr){ const poly = $('crcv').value === '31' ? 0x31 : 0x07; let c = 0; for(const b of arr){ c ^= b; for(let i = 0; i < 8; i++) c = (c & 0x80) ? ((c << 1) ^ poly) & 0xff : (c << 1) & 0xff; } return c; }
function pkt(cmd, payload){
  const p = Uint8Array.from(payload), n = p.length, o = new Uint8Array(8 + n);
  o.set([0x22,0x21,cmd,0x00,n & 255,n >> 8]); o.set(p,6); o[6+n] = crc8(p); o[7+n] = 0xFF; return o;
}
async function wr(ch, bytes){ await BT.write(ch, bytes); }
let waiters = [], rxCount = 0;

function onNotify(id, dv){
  rxCount++;
  if(id !== 'ae02') return;
  const b = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
  if(b.length < 8 || b[0] !== 0x22 || b[1] !== 0x21) return;
  const cmd = b[2], n = b[4] | (b[5] << 8);
  const pl = b.subarray(6, 6+n);
  log('  RX cmd 0x'+cmd.toString(16)+' payload: '+hex(pl));
  if(cmd === 0xA1 && b.length >= 14){
    const st = decodeStatus(b);
    lastTemp = st.temp; lastTempAt = Date.now();
    setBatteryPct(st.battery);
    if(st.flag || st.temp >= 60) setHeatAlert(true, st.temp >= 60 ? st.temp+'°C' : 'ERR '+st.err);
    else setHeatAlert(false);
  }
  if(cmd === 0xAA && pl.length >= 1){
    if(pl[0] === 0xfc || (pl[0] !== 0x00 && pl[0] !== 0x01)) setHeatAlert(true, 'STOP');
  }
  waiters = waiters.filter(w => { if(w.cmd === cmd){ w.res(b); return false; } return true; });
}

function waitCmd(cmd, ms){
  return new Promise(res => {
    const w = {cmd, res}; waiters.push(w);
    setTimeout(() => { if(waiters.includes(w)){ waiters = waiters.filter(x => x !== w); res(null); } }, ms);
  });
}
function packRows(mono, w, h, lsb, rows){
  const rb = w >> 3, out = new Uint8Array(rb * rows);
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++)
    if(mono[y*w+x]) out[y*rb + (x >> 3)] |= lsb ? (1 << (x & 7)) : (0x80 >> (x & 7));
  return out;
}
function decodeStatus(b){ return {state:b[6], battery:b[9], temp:b[10], flag:b[12], err:b[13]}; }

async function getStatus(){
  const c1 = catChars.ae01; if(!c1) return null;
  const w = waitCmd(0xA1, 3000), p = pkt(0xA1, [0x00]);
  log('TX ae01: '+hex(p),'tx'); await wr(c1, p);
  const r = await w;
  if(!r){ log('No status answer within 3 s','err'); return null; }
  const st = decodeStatus(r);
  lastTemp = st.temp; lastTempAt = Date.now(); heatRefresh();
  setBatteryPct(st.battery);
  if(st.flag || st.temp >= 60) setHeatAlert(true, st.temp >= 60 ? st.temp+'°C' : 'ERR '+st.err);
  else setHeatAlert(false);
  log('Status: state '+st.state+', battery '+st.battery+'%, temp '+st.temp+'°C, flag '+st.flag+(st.flag ? ', error '+st.err : ' (OK)'), st.flag ? 'err' : 'ok');
  return st;
}

const catDriver = {
  name:'MXW01', widthPx:384,
  connect, disconnect,
  async printBitmap(mono, w, h, jobId){
    if(jobId !== currentPrintJobId || !isPrintingSessionActive || streamAbort){
      log('Aborting printBitmap: cancelled or stale job','err'); return;
    }
    const c1 = catChars.ae01, c3 = catChars.ae03;
    if(!(dev && dev.gatt.connected && c1 && c3)) throw new Error('Not connected (need ae01 + ae03)');
    if(w !== 384) throw new Error('Width must be 384');
    let m = mono;
    if($('rot180').checked){ m = new Uint8Array(mono.length); for(let i = 0; i < mono.length; i++) m[i] = mono[mono.length - 1 - i]; }
    const rows = Math.max(h + (+$('feed').value | 0), 90);
    const lsb = $('bits').value === 'lsb';
    const data = packRows(m, w, h, lsb, rows);
    const ctl = async (cmd, pl) => { const p = pkt(cmd, pl); log('TX ae01: '+hex(p),'tx'); await wr(c1, p); };
    const ch = Math.max(20, +$('chunk').value | 0), dl = +$('delay').value | 0;
    log('Print start ['+jobId+']: '+w+' × '+rows+' rows, '+data.length+' bytes');
    if($('heatSafe').checked && heatTick() > 75) await heatWait(55, jobId);
    heatAdd(monoDots(m, 0, m.length));
    await ctl(0xA2, [+$('inten').value & 255]);
    await sleep(50);
    const st = await getStatus();
    if(st && (st.flag || st.temp >= 60)){
      setHeatAlert(true, st.temp >= 60 ? st.temp+'°C' : 'ERR '+st.err);
      throw new Error('Printer overheated / stopped: wait for cooldown');
    }
    const r3 = parseInt($('rq3').value, 16) & 255, r4 = parseInt($('rq4').value, 16) & 255;
    const ack = waitCmd(0xA9, 3000);
    await ctl(0xA9, [rows & 255, rows >> 8, r3, r4]);
    const a = await ack;
    if(!a) throw new Error('No answer to print request: power-cycle the printer');
    if(a[6] !== 0){ setHeatAlert(true, 'BUSY/HOT'); throw new Error('Print request rejected (code '+a[6]+').'); }
    log('Print request accepted','ok');
    let n = 0;
    for(let o = 0; o < data.length; o += ch, n++){
      if(jobId !== currentPrintJobId || streamAbort) break;
      await wr(c3, data.subarray(o, o + ch));
      { const fp = frescoPace(), rowMs = fp.ms ? fp.ms * (ch / 48) : 0; if(dl || rowMs) await sleep(Math.max(dl, rowMs) * PRINT_TEST.k); }
      if(n % 150 === 0) log('  data '+Math.round(o * 100 / data.length)+'%');
    }
    log('Data sent: '+n+' writes','ok');
    const done = waitCmd(0xAA, 45000);
    await ctl(0xAD, [0x00]);
    let polling = $('poll').checked;
    (async () => { while(polling && jobId === currentPrintJobId && !streamAbort){ await sleep(3000); if(polling) await getStatus(); } })();
    const d = await done; polling = false;
    log(d ? 'Print complete (0xAA received)' : 'No complete notice within 45 s', d ? 'ok' : 'err');
    const cp = +$('coolPause').value || 0;
    if(cp > 0 && !streamAbort){ log('Cooldown pause: '+cp+'s…','ok'); await sleep(cp * 1000); }
  }
};

function testPattern(){
  const w = 384, h = 200, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,w,h); x.fillStyle = '#000';
  x.fillRect(0,0,w,6); x.fillRect(0,h-6,w,6); x.fillRect(0,0,6,h); x.fillRect(w-6,0,6,h); x.fillRect(12,12,28,28);
  x.fillRect(12, 140, w - 24, 40);
  x.font = 'bold 110px sans-serif'; x.textBaseline = 'top'; x.fillText('F', 70, 20);
  const d = x.getImageData(0,0,w,h).data, m = new Uint8Array(w*h);
  for(let i = 0; i < m.length; i++) m[i] = d[i*4] < 128 ? 1 : 0;
  return {mono:m, w, h};
}

function m02xHeader(){ return new Uint8Array([0x1B,0x40, 0x1B,0x61,0x01, 0x1F,0x11,0x02,PRINT_TEST.m02x(4)]); }
function m02xFooter(){ return new Uint8Array([0x1B,0x64,PRINT_TEST.tail(4), 0x1F,0x11,0x08, 0x1F,0x11,0x0E, 0x1F,0x11,0x07, 0x1F,0x11,0x09]); }
function m02xBlock(m, w, y0, rows, srcH){
  const out = new Uint8Array(8 + rows * 48);
  out.set([0x1D,0x76,0x30,0x00, 48,0, rows & 255, rows >> 8]);
  for(let y = 0; y < rows; y++){
    const sy = y0 + y;
    if(sy >= srcH) continue;
    for(let x = 0; x < 384; x++){
      if(m[sy * w + x]) out[8 + y * 48 + (x >> 3)] |= (0x80 >> (x & 7));
    }
  }
  return out;
}
function frescoPace(){ return (src && src.pano) ? {ms: +$('panoLineMs').value || 0, rest: +$('panoRest').value || 0, rows: Math.max(40, Math.round((+$('panoRestEvery').value || 3) * 80))} : {ms: 0, rest: 0, rows: 0}; }
async function restSleep(ms){ for(let t = 0; t < ms && !streamAbort; t += 250) await sleep(Math.min(250, ms - t)); }
async function m02xWrite(bytes){
  for(let o = 0; o < bytes.length; o += 160){
    if(streamAbort) return;
    const chunk = bytes.slice(o, o + 160);
    const t0 = performance.now();
    await BT.write(m02xChar, chunk);
    const dt = performance.now() - t0;
    if(dt > 1500) log('Printer stalled the link for '+(dt/1000).toFixed(1)+' s (buffer full or thermal pause)','err');
    await sleep(20 * PRINT_TEST.k);
  }
}
function rot180Mono(mono){ const r = new Uint8Array(mono.length); for(let i = 0; i < mono.length; i++) r[i] = mono[mono.length - 1 - i]; return r; }

/* M02X notify meanings from sgrankin/phomemo PROTOCOL.md (one M02X, fw 1.0.3). Logged only: nothing acts on them except
   the opt-in "wait for done" switch. */
let m02xDoneWaiter = null, m02xStillPrinting = false;
function m02xNote(t, v){
  const what = {0x04: 'battery? '+v+' % (answer to 1F 11 08; compare with the printer)', 0x03: v === 0xA9 ? 'TOO HOT' : v === 0xA8 ? 'temperature normal' : 'temperature flag '+v, 0x06: v === 0x88 ? 'NO PAPER' : v === 0x89 ? 'paper OK' : 'paper '+v, 0x05: v === 0x99 ? 'COVER OPEN' : v === 0x98 ? 'cover closed' : 'cover '+v, 0x0F: v === 0x0C ? 'print complete' : 'event '+v}[t];
  log('  M02X 1a '+t.toString(16).padStart(2, '0')+' '+v.toString(16).padStart(2, '0')+(what ? ' = '+what+' (meaning from sgrankin, unverified here)' : ''), 'rx');
  if(t === 0x0F && v === 0x0C && m02xDoneWaiter){ m02xDoneWaiter(); m02xDoneWaiter = null; }
  if(t === 0x0F && v === 0x0C && m02xStillPrinting){ m02xStillPrinting = false; setPrinterNote('✅ The printer says it has finished printing.'); log('M02X: printer finished printing (1A 0F 0C)', 'ok'); }
}
async function m02xEndJob(rowsSent){
  const feedRows = Math.max(0, +$('feed').value | 0);
  for(let y = 0; y < feedRows; y += 255){
    if(streamAbort) break;
    await m02xWrite(m02xBlock(new Uint8Array(0), 384, 0, Math.min(255, feedRows - y), 0));
  }
  await m02xWrite(m02xFooter());
  log('M02X: job data sent ('+rowsSent+' rows + '+feedRows+' feed). The printer may still be printing.','ok');
  m02xStillPrinting = true; setPrinterNote('🖨 All data sent. The printer is still printing…');
  if($('m02xWaitDone') && $('m02xWaitDone').checked && !streamAbort){   /* opt-in test (off by default: default bytes and timing unchanged) */
    const t0 = performance.now(), ok = await new Promise(r => { m02xDoneWaiter = () => r(true); const lim = 30000 + rowsSent * 15, iv = setInterval(() => { if(streamAbort || performance.now() - t0 > lim){ clearInterval(iv); r(false); } }, 200); });
    m02xDoneWaiter = null;
    log(ok ? 'M02X: printer said done (1A 0F 0C) after '+((performance.now() - t0) / 1000).toFixed(1)+' s' : 'M02X: no 1A 0F 0C within the timeout', ok ? 'ok' : 'err');
    if($('autoDisc') && $('autoDisc').checked){ if(!ok) await sleep(3000); disconnect(); }
    return;
  }
  if($('autoDisc') && $('autoDisc').checked && !streamAbort){
    const wait = 3000 + rowsSent * 12 + feedRows * 12;
    log('M02X: waiting '+(wait/1000).toFixed(0)+' s for the printer to finish, then disconnecting…');
    await sleep(wait);
    disconnect();
  }
}

const phomemoDriver = {
  name:'Phomemo M02X', widthPx:384,
  connect, disconnect,
  async printBitmap(mono, w, h, jobId){
    if(jobId !== currentPrintJobId || !isPrintingSessionActive || streamAbort){
      log('Aborting printBitmap: stale or cancelled job token','err'); return;
    }
    if(!(dev && dev.gatt && dev.gatt.connected && m02xChar)) throw new Error('Phomemo M02X not connected');
    if(w !== 384) throw new Error('Width must be 384');
    const m = $('rot180').checked ? rot180Mono(mono) : mono;
    const safe = $('heatSafe').checked;
    const band = safe ? 96 : 255;
    const total = monoDots(m, 0, m.length) / heatBudget() * 100;
    log('M02X print start ['+jobId+']: '+w+' × '+h+' rows · burn '+Math.round(total)+'% · '+(safe ? ' · heat-safe' : ''));
    if(safe && heatTick() > 75) await heatWait(55, jobId);
    await m02xWrite(m02xHeader());
    const fp = frescoPace(); let sinceRest = 0;
    const bandRows = fp.rest ? Math.min(band, fp.rows) : band;
    for(let y0 = 0; y0 < h; y0 += bandRows){
      if(jobId !== currentPrintJobId || streamAbort) break;
      const tb = performance.now();
      const rows = Math.min(bandRows, h - y0);
      const dots = monoDots(m, y0 * w, (y0 + rows) * w);
      if(safe){
        const room = 100 - dots / heatBudget() * 100;
        if(heatTick() > room) await heatWait(Math.max(5, room), jobId);
        if(jobId !== currentPrintJobId || streamAbort) break;
      }
      await m02xWrite(m02xBlock(m, w, y0, rows, h));
      heatAdd(dots);
      if(fp.ms){ const want = rows * fp.ms, spent = performance.now() - tb; if(spent < want) await sleep(want - spent); }
      sinceRest += rows;
      if(fp.rest && sinceRest >= fp.rows && y0 + rows < h){
        log('Mural rest (setting: Mural → rest): '+fp.rest+' s…'); $('info').textContent = 'Resting '+fp.rest+' s to cool the head…';
        await restSleep(fp.rest * 1000); sinceRest = 0;
      }
      $('info').textContent = 'Printing… '+Math.round((y0 + rows) * 100 / h)+'% · heat '+Math.round(heat.pct)+'%';
    }
    await m02xEndJob(h);
    const cp = +$('coolPause').value || 0;
    if(cp > 0 && !streamAbort){ log('Cooldown pause: '+cp+'s…','ok'); await sleep(cp * 1000); }
  }
};

/* ---------- More printer drivers (ported from MULTI 0.2). ALL UNVERIFIED on real hardware: bytes come from public
   reverse-engineering notes (docs/PRINTER-PROTOCOLS.md). M02X and MXW01 above keep their own, owner-tested code. ----------
   Each: { id, name, widthPx, find() -> characteristics or null, listen: [[svc,char]], rx(bytes), print(mono,w,h,jobId) } */
const regState = {paused: false, dryN: 0, dryB: 0};
let regWaiters = [];
const regDry = () => !!($('bleDry') && $('bleDry').checked);
const regStop = jobId => streamAbort || jobId !== currentPrintJobId;
const regInten = () => Math.min(+$('inten').value || 0, 178);   /* 70% safety cap on the 0..255 intensity */
const regRot = m => $('rot180').checked ? rot180Mono(m) : m;
function regWait(key, ms){
  if(regDry()) return Promise.resolve(new Uint8Array(16));
  return new Promise(res => {
    const w = {key, res}; regWaiters.push(w);
    setTimeout(() => { if(regWaiters.includes(w)){ regWaiters = regWaiters.filter(x => x !== w); res(null); } }, ms);
  });
}
const regFire = (key, b) => { regWaiters = regWaiters.filter(w => { if(w.key === key){ w.res(b); return false; } return true; }); };
async function regOut(ch, bytes, tag){
  if(regDry()){
    regState.dryN++; regState.dryB += bytes.length;
    if(regState.dryN <= 8) log('DRY '+(tag||'write')+' '+bytes.length+' B: '+hex(bytes.subarray(0, 32))+(bytes.length > 32 ? ' …' : ''), 'tx');
    return;
  }
  await BT.write(ch, bytes);
}
async function regChunks(ch, bytes, size, delay, tag, jobId){
  for(let o = 0; o < bytes.length; o += size){
    if(regStop(jobId)) return;
    await regOut(ch, bytes.subarray(o, Math.min(bytes.length, o + size)), tag);
    if(delay && !regDry()) await sleep(delay * PRINT_TEST.k);
  }
}
const regChunk = () => Math.max(20, +$('chunk').value | 0);
function regDryEnd(){ if(regDry()) log('DRY total: '+regState.dryN+' writes, '+regState.dryB+' bytes (nothing was sent)', 'ok'); regState.dryN = 0; regState.dryB = 0; }
async function regBands(m, w, h, jobId, send){   /* heat-safe banding, same estimator as the M02X path */
  const safe = $('heatSafe').checked && !regDry(), band = safe ? 96 : 255;
  for(let y0 = 0; y0 < h && !regStop(jobId); y0 += band){
    const rows = Math.min(band, h - y0), dots = monoDots(m, y0 * w, (y0 + rows) * w);
    if(safe){ const room = 100 - dots / heatBudget() * 100; if(heatTick() > room) await heatWait(Math.max(5, room), jobId); if(regStop(jobId)) break; }
    await send(y0, rows); if(!regDry()) heatAdd(dots);
    $('info').textContent = 'Printing… '+Math.round((y0 + rows) * 100 / h)+'% · heat '+Math.round(heat.pct)+'%';
  }
}
function regFit(m, w, h, W){   /* downscale a 384 px image to a narrower head (box filter, then threshold) */
  if(W === w) return {m, w, h};
  const nh = Math.max(1, Math.round(h * W / w)), o = new Uint8Array(W * nh), f = w / W;
  for(let y = 0; y < nh; y++){
    const y0 = Math.floor(y * h / nh), y1 = Math.max(y0 + 1, Math.floor((y + 1) * h / nh));
    for(let x = 0; x < W; x++){
      const x0 = Math.floor(x * f), x1 = Math.max(x0 + 1, Math.floor((x + 1) * f)); let c = 0, n = 0;
      for(let yy = y0; yy < y1; yy++) for(let xx = x0; xx < x1; xx++){ c += m[yy * w + xx]; n++; }
      o[y * W + x] = c * 2 >= n ? 1 : 0;
    }
  }
  return {m: o, w: W, h: nh};
}
function regPack(m, w, y0, rows, lsb){
  const rb = w >> 3, o = new Uint8Array(rb * rows);
  for(let y = 0; y < rows; y++) for(let x = 0; x < w; x++) if(m[(y0 + y) * w + x]) o[y * rb + (x >> 3)] |= lsb ? (1 << (x & 7)) : (0x80 >> (x & 7));
  return o;
}
const crc8p7 = arr => { let c = 0; for(const b of arr){ c ^= b; for(let i = 0; i < 8; i++) c = (c & 0x80) ? ((c << 1) ^ 7) & 255 : (c << 1) & 255; } return c; };
function p51(cmd, payload){   /* Cat GB0x: 51 78 cmd 00 lenLo lenHi payload crc8 FF (CRC-8 poly 0x07 over payload) — unverified */
  const p = Uint8Array.from(payload), n = p.length, o = new Uint8Array(8 + n);
  o.set([0x51, 0x78, cmd, 0, n & 255, n >> 8]); o.set(p, 6); o[6 + n] = crc8p7(p); o[7 + n] = 0xFF; return o;
}
function nbPkt(cmd, data){    /* Niimbot: 55 55 cmd len data xor AA AA — unverified */
  const d = Uint8Array.from(data); let x = cmd ^ d.length; for(const b of d) x ^= b;
  const o = new Uint8Array(7 + d.length); o.set([0x55, 0x55, cmd, d.length]); o.set(d, 4); o[4 + d.length] = x; o[5 + d.length] = 0xAA; o[6 + d.length] = 0xAA; return o;
}
const findFF = () => getC('ff00', 'ff02') || getC(NB_SVC, NB_CHR);
const LAT_START = [0xaa, 0x55, 0x17, 0x38, 0x44, 0x5f, 0x5f, 0x5f, 0x44, 0x38, 0x2c], LAT_END = [0xaa, 0x55, 0x17, 0, 0, 0, 0, 0, 0, 0, 0x17];
const nbWidth = n => /^(B1|B21|B203|B3S|B50)/i.test(n) ? 384 : /^B18/i.test(n) ? 192 : 96;

/* ---------- V1.7.7: TiMini "tiny" family (51 78), ported from TiMini Print Community (github.com/Dejniel/TiMini-Print,
   Apache-2.0, (c) 2026 Daniel Banecki). Equal to TiMini on tests/fixtures/timini_tiny_golden.json (t20).
   SC03h prints, feed 100 (owner). Licence: vendor/timini/LICENSE + NOTICE. ---------- */
function tinyRle(line){   /* run = colour<<7 | count (max 127); an all-white line still gets one run */
  const out = [], run = (c, k) => { while(k > 127){ out.push((c << 7) | 127); k -= 127; } if(k > 0) out.push((c << 7) | k); };
  let prev = line[0], k = 1, black = prev ? 1 : 0;
  for(let i = 1; i < line.length; i++){ const p = line[i]; if(p) black = 1; if(p === prev) k++; else { run(prev, k); prev = p; k = 1; } }
  if(black || !out.length) run(prev, k);
  return out;
}
const tinyEnergy = (m, blk) => { const e = m.energy; if(!e) return 0; const b = Math.max(1, Math.min(5, blk)); return b <= 2 ? e[0] : b >= 4 ? e[2] : e[1]; };
function tinyHead(m, blk){
  const p = [p51(0xA4, [0x30 + Math.max(1, Math.min(5, blk))])], en = tinyEnergy(m, blk);
  if(en > 0) p.push(p51(0xAF, [en & 255, (en >> 8) & 255]));
  p.push(p51(0xBE, [0]), p51(0xBD, [m.speed & 255]));
  return p;
}
function tinyRow(m, mono, w, y){
  const line = mono.subarray(y * w, (y + 1) * w), wb = (w + 7) >> 3;
  if(m.enc === 'tiny_rle'){ const r = tinyRle(line); if(r.length <= wb) return p51(0xBF, r); }
  return p51(0xA2, regPack(mono, w, y, 1, m.lsb !== false));
}
function tinyTail(m){
  const p = [p51(0xBD, [0])];
  for(let i = 0; i < Math.max(0, m.ppf | 0); i++) p.push(p51(0xA1, m.dpi === 300 ? [0x48, 0] : [0x30, 0]));
  p.push(p51(0xBD, [0]), p51(0xA3, [0]));
  return p;
}
function tinyJob(m, mono, w, h, blk){   /* whole job as one byte stream (used by tests and the dry-run total) */
  const parts = tinyHead(m, blk);
  for(let y = 0; y < h; y++){ parts.push(tinyRow(m, mono, w, y)); if((y + 1) % 200 === 0) parts.push(p51(0xBD, [m.speed & 255])); }
  parts.push(...tinyTail(m));
  const out = new Uint8Array(parts.reduce((a, b) => a + b.length, 0)); let o = 0; parts.forEach(b => { out.set(b, o); o += b.length; }); return out;
}

const REG = {
  /* Phomemo M110 / M120 / M220 labels: vivier/phomemo-tools bytes as quoted in public notes; head width assumed 384 */
  m110: {name: 'Phomemo M110 (unverified)', widthPx: 384, listen: [],
    find: findFF,
    async print(mono, w, h, jobId){
      const m = regRot(mono), ch = findFF(), send = b => regChunks(ch, b, 128, 20, 'ff02', jobId);
      const dens = Math.max(1, Math.min(15, Math.ceil(regInten() / 255 * 15)));
      log('M110 print start: '+w+' × '+h+' rows, density '+dens+' (unverified byte sequence)');
      await send(new Uint8Array([0x1B, 0x4E, 0x0D, 0x03, 0x1B, 0x4E, 0x04, dens, 0x1F, 0x11, 0x0A]));
      await regBands(m, w, h, jobId, (y0, rows) => send(m02xBlock(m, w, y0, rows, h)));
      await send(new Uint8Array([0x1F, 0xF0, 0x05, 0x00, 0x1F, 0xF0, 0x03, 0x00]));
    }},
  /* Cat GB01/02/03, GT01, YT01, MX05-MX10: A4 A6 AF BD BE, A2 rows (LSB), A6; AE flow control */
  gb0x: {name: 'Cat GB0x (unverified)', widthPx: 384, listen: [['ae30', 'ae02']],
    find: () => getC('ae30', 'ae01'),
    rx(b){
      if(b.length < 8 || b[0] !== 0x51 || b[1] !== 0x78) return;
      const cmd = b[2];
      if(cmd === 0xAE){ const was = regState.paused; regState.paused = b[6] === 0x10; if(was !== regState.paused) log('GB0x flow control: '+(regState.paused ? 'PAUSE (printer buffer full)' : 'resume'), 'rx'); return; }
      regFire('gb' + cmd, b);
    },
    async print(mono, w, h, jobId){
      const m = regRot(mono), c1 = getC('ae30', 'ae01'), sz = regChunk(), dl = Math.max(0, +$('delay').value | 0);
      const tx = (cmd, pl) => { const k = p51(cmd, pl); log('TX ae01: '+hex(k), 'tx'); return regChunks(c1, k, sz, dl, 'ae01', jobId); };
      const energy = Math.max(2000, Math.min(24000, Math.round(12000 * regInten() / 82)));
      log('GB0x print start: '+w+' × '+h+', energy '+energy+' (guessed scale, unverified)');
      await tx(0xA4, [0x32]); await tx(0xA6, LAT_START); await tx(0xAF, [energy & 255, energy >> 8]); await tx(0xBD, [0x23]); await tx(0xBE, [0x01]);
      const flow = async () => { let t = 0; while(regState.paused && !regStop(jobId) && t < 3000){ await sleep(20); t += 20; } };
      await regBands(m, w, h, jobId, async (y0, rows) => {
        for(let y = y0; y < y0 + rows && !regStop(jobId); y++){ await flow(); await regChunks(c1, p51(0xA2, regPack(m, w, y, 1, true)), sz, dl, 'a2 row', jobId); }
      });
      const feed = Math.max(0, +$('feed').value | 0), blank = p51(0xA2, new Uint8Array(48));
      for(let y = 0; y < feed && !regStop(jobId); y++){ await flow(); await regChunks(c1, blank, sz, dl, 'a2 blank', jobId); }
      await tx(0xA6, LAT_END);
      if(!regDry()) await sleep(300);
    }},
  /* Cat family, TiMini per-model recipe */
  tiny: {name: 'Cat TiMini recipe (unverified)', widthPx: 384, listen: [['ae30', 'ae02']],
    find: () => getC('ae30', 'ae01'),
    rx(b){ REG.gb0x.rx(b); },   /* same 51 78 AE pause/resume notify (TiMini: 5178AE0101001070FF / ...0000FF) */
    async print(mono, w, h, jobId){
      const tm = timiniMatch((dev && dev.name) || '');
      if(!timiniReady(tm)) throw new Error('No TiMini recipe for "'+((dev && dev.name) || '')+'": pick GB0x instead');
      const m = tm.m, mm = regRot(mono), c1 = getC('ae30', 'ae01'), blk = Math.max(1, Math.min(3, Math.ceil(regInten() / 255 * 5)));   /* heat cap: TiMini darkness <= 3 */
      const size = Math.max(20, m.chunk || regChunk()), dl = Math.max(m.delay | 0, +$('delay').value | 0);   /* Delay only slows */
      log('TiMini '+tm.key+' print start: '+w+' × '+h+', blackening '+blk+' → energy '+tinyEnergy(m, blk)+', speed '+m.speed+', '+m.enc+', chunks '+size+' B / '+dl+' ms (unverified)');
      const flow = async () => { let t = 0; while(regState.paused && !regStop(jobId) && t < 3000){ await sleep(20); t += 20; } };
      const send = async (parts, tag) => {
        const all = new Uint8Array(parts.reduce((a, b) => a + b.length, 0)); let o = 0; parts.forEach(b => { all.set(b, o); o += b.length; });
        for(let i = 0; i < all.length && !regStop(jobId); i += size){ await flow(); await regOut(c1, all.subarray(i, Math.min(all.length, i + size)), tag); if(dl && !regDry()) await sleep(dl); }
      };
      const head = tinyHead(m, blk); head.forEach(k => log('TX ae01: '+hex(k), 'tx')); await send(head, 'head');
      await regBands(mm, w, h, jobId, async (y0, rows) => {
        const parts = [];
        for(let y = y0; y < y0 + rows; y++){ parts.push(tinyRow(m, mm, w, y)); if((y + 1) % 200 === 0) parts.push(p51(0xBD, [m.speed & 255])); }
        await send(parts, 'rows');
      });
      const fe = $('feed'), fd = fe.value === fe.defaultValue && /^SC03h/i.test(dev.name || '') ? 100 : Math.max(0, +fe.value | 0), z = new Uint8Array(w), fp = []; for(let y = 0; y < fd; y++) fp.push(tinyRow(m, z, w, 0));
      if(fd && !regStop(jobId)) await send(fp, 'feed');
      if(!regStop(jobId)) await send(tinyTail(m), 'tail');
      if(!regDry()) await sleep(300);
    }},
  /* Niimbot D11/D110/D101 (96 px), B1/B21 (384 px), B18 (192 px): command order from the NiimBlue/niimprint libraries, from notes */
  niimbot: {name: 'Niimbot (unverified)', widthPx: 96, listen: [[NB_SVC, NB_CHR]],
    find: () => getC(NB_SVC, NB_CHR),
    rx(b){
      if(b.length < 7 || b[0] !== 0x55 || b[1] !== 0x55) return;
      log('  Niimbot RX cmd 0x'+b[2].toString(16)+' data: '+hex(b.subarray(4, 4 + b[3])), 'rx'); regFire('nb', b);
    },
    async print(mono, w0, h0, jobId){
      const n = (dev && dev.name) || '', c = getC(NB_SVC, NB_CHR), f = regFit(regRot(mono), w0, h0, nbWidth(n)), {m, w, h} = f, rb = w >> 3;
      const maxDen = /^D/i.test(n) ? 3 : 5, den = Math.max(1, Math.min(maxDen, Math.ceil(regInten() / 51)));
      log('Niimbot print start: '+w+' × '+h+' rows (scaled from '+w0+' px), density '+den+' (unverified command order)');
      const nb = async (cmd, data, wait) => {
        const k = nbPkt(cmd, data), r = wait === false ? null : regWait('nb', 1200);
        if(cmd !== 0x85) log('TX 0x'+cmd.toString(16)+': '+hex(k.subarray(0, 24)), 'tx');
        await regChunks(c, k, regChunk(), 8, 'nb 0x'+cmd.toString(16), jobId);
        const a = r ? await r : null; if(r && !a && !regDry()) log('Niimbot: no reply to 0x'+cmd.toString(16), 'err'); return a;
      };
      await nb(0x21, [den]); await nb(0x23, [1]); await nb(0x01, [1]); await nb(0x03, [1]);
      await nb(0x13, [h >> 8, h & 255, w >> 8, w & 255]); await nb(0x15, [0, 1]);
      for(let y = 0; y < h && !regStop(jobId); y++){
        const d = new Uint8Array(6 + rb); d.set([y >> 8, y & 255, 0, 0, 0, 1]); d.set(regPack(m, w, y, 1, false), 6);
        await nb(0x85, d, false);
        if((y & 15) === 0) $('info').textContent = 'Printing… '+Math.round(y * 100 / h)+'%';
      }
      await nb(0xE3, [1]);
      if(!regDry()) for(let i = 0; i < 40 && !regStop(jobId); i++){
        const r = await nb(0xA3, [1]), d = r ? r.subarray(4, 4 + r[3]) : null;
        if(d && d.length >= 4 && d[2] >= 100 && d[3] >= 100) break; await sleep(400);
      }
      await nb(0xF3, [1]);
    }},
  /* Generic BLE ESC/POS receipt printers: ESC @, GS v 0 raster (1 = black, MSB first), ESC d feed */
  escpos: {name: 'ESC/POS receipt (unverified)', widthPx: 384, listen: [],
    find: () => { for(const [a, b] of ESC_PAIRS){ const c = getC(a, b); if(c) return c; } return null; },
    async print(mono, w, h, jobId){
      const m = regRot(mono), c = REG.escpos.find(), rb = w >> 3, sz = regChunk();
      log('ESC/POS print start: '+w+' × '+h+' rows (GS v 0, unverified)');
      await regChunks(c, new Uint8Array([0x1B, 0x40]), sz, 20, 'init', jobId);
      await regBands(m, w, h, jobId, async (y0, rows) => {
        const body = regPack(m, w, y0, rows, false), all = new Uint8Array(8 + body.length);
        all.set([0x1D, 0x76, 0x30, 0x00, rb & 255, rb >> 8, rows & 255, rows >> 8]); all.set(body, 8);
        await regChunks(c, all, sz, 20, 'raster', jobId); if(!regDry()) await sleep(60);
      });
      const feed = Math.max(0, Math.min(255, Math.ceil((+$('feed').value | 0) / 24) + 1));
      await regChunks(c, new Uint8Array([0x1B, 0x64, feed]), sz, 20, 'feed', jobId);
    }}
};
/* ---------- V1.7.7 drivers (ports, see docs/PRINTER-CATALOGUE-COMPARISON.md §6). NOT printed by FOTITAS yet unless
   PRINTER_MODELS says 'owner'. M02X (phomemoDriver) and MXW01 (catDriver) above are untouched (tests/t20.js). ---------- */
const modelOf = drv => (curModel && curModel.drv === drv) ? curModel : PRINTER_MODELS.find(m => m.drv === drv);
const labelMedia = () => { const v = ($('labelMedia') && $('labelMedia').value) || 'auto'; return labelOn() && labelSensor() ? (v === 'mark' ? 'mark' : 'gap') : 'continuous'; };   /* V1.8.3: a label size always means gap (or marks); owner 50×30 test was sent as continuous and drifted */
async function regHeatGate(m, jobId){   /* one-block drivers cannot pause mid-label: wait before the job instead */
  if($('heatSafe').checked && !regDry() && heatTick() > 75) await heatWait(55, jobId);
  if(!regDry()) heatAdd(monoDots(m, 0, m.length));
}
function regResample(m, w, h, nw){   /* nearest neighbour, both axes (keeps dithering crisp) */
  const nh = Math.max(1, Math.round(h * nw / w)), o = new Uint8Array(nw * nh);
  for(let y = 0; y < nh; y++){ const sy = Math.min(h - 1, Math.floor(y * h / nh)); for(let x = 0; x < nw; x++) o[y * nw + x] = m[sy * w + Math.min(w - 1, Math.floor(x * w / nw))]; }
  return {m: o, w: nw, h: nh};
}
/* Fit the 384 px FOTITAS bitmap to a printer head. Same dpi: centre-crop (only if the cut columns are blank, as for labels
   laid out by Paper & labels) or pad, so millimetres stay true. Other dpi: resample by the dpi ratio first. Width ends on a
   multiple of 8 not wider than the head. Narrow head with ink outside: shrink (regFit). */
function fitHead(m, w, h, mdl){
  const W = Math.max(8, Math.floor(((mdl && mdl.w) || w) / 8) * 8), dpi = (mdl && mdl.dpi) || 203;
  let s = {m, w, h};
  if(Math.abs(dpi / 203 - 1) > 0.05) s = regResample(m, w, h, Math.round(w * dpi / 203));
  if(s.w === W) return s;
  if(s.w < W){ const o = new Uint8Array(W * s.h), x0 = (W - s.w) >> 1; for(let y = 0; y < s.h; y++) o.set(s.m.subarray(y * s.w, (y + 1) * s.w), y * W + x0); return {m: o, w: W, h: s.h}; }
  const x0 = (s.w - W) >> 1;
  for(let y = 0; y < s.h; y++) for(let x = 0; x < s.w; x++) if((x < x0 || x >= x0 + W) && s.m[y * s.w + x]) return regFit(s.m, s.w, s.h, W);
  const o = new Uint8Array(W * s.h); for(let y = 0; y < s.h; y++) o.set(s.m.subarray(y * s.w + x0, y * s.w + x0 + W), y * W);
  return {m: o, w: W, h: s.h};
}
const gsv0 = (rb, rows, body) => { const o = new Uint8Array(8 + body.length); o.set([0x1D, 0x76, 0x30, 0x00, rb & 255, rb >> 8, rows & 255, rows >> 8]); o.set(body, 8); return o; };
const regPause = ms => regDry() ? null : sleep(ms);
const findFF02 = () => getC('ff00', 'ff02');

/* Phomemo M110 / M120 / M220 labels. V1.7.6 sent the label in 96-row bands, one GS v 0 each: on label media each block
   becomes its own "page", which matches the owner report (a bit printed, a long gap, a bit). Now one GS v 0 for the whole
   image, as vivier/phomemo-tools, OpenTLP phomemo-m110 and Photoboot do. Media type from Advanced → Label paper. */
REG.m110 = {name: 'Phomemo M110/M120/M220 labels', widthPx: 384, listen: [],
  find: findFF02,
  async print(mono, w, h, jobId){
    const md = modelOf('m110'), f = fitHead(regRot(mono), w, h, md), ch = findFF02(), rb = f.w >> 3, media = labelMedia();
    const send = (b, tag) => regChunks(ch, b, 128, 20, tag, jobId);
    const dens = Math.max(1, Math.min(15, Math.round(regInten() / 82)));   /* V1.8.0: default 1 (owner: 5 very dark, 2 still dark); Advanced → Intensity raises it */
    const PAGE = Math.min(1200, Math.floor(65535 / rb)), pages = Math.ceil(f.h / PAGE);   /* V1.8.3: owner log 2026-12-13: 1200 rows printed, 1360 rows (65 280 B) refused at once with 1a 0b b8 and the printer dropped; blocks of ≤ 1200 rows */
    log('M110 print start: '+f.w+' × '+f.h+' rows, paper '+media+', '+(pages > 1 ? pages+' blocks of ≤ '+PAGE+' rows (the M110 refuses bigger ones, unverified for several blocks)' : 'one raster block')+', sent at ~60 rows/s (its print speed), density '+dens+' ['+md.label+']');
    if(pages > 1) log('M110: long image printed as '+pages+' pages; expect a thin seam between them', 'err');
    await regHeatGate(f.m, jobId);
    await send(Uint8Array.of(0x1B, 0x4E, 0x0D, PRINT_TEST.m110(3)), 'speed'); await regPause(30);
    await send(Uint8Array.of(0x1B, 0x4E, 0x04, dens), 'density'); await regPause(30);
    await send(Uint8Array.of(0x1F, 0x11, media === 'continuous' ? 0x0B : media === 'mark' ? 0x26 : 0x0A), 'media'); await regPause(30);
    /* pace: the M110 prints ~70 rows/s and drops data when its buffer overflows (owner: stopped at ~10 cm). First 300 rows fast, then 128 B / 45 ms ≈ 59 rows/s */
    let sent = 0;
    for(let y0 = 0; y0 < f.h && !regStop(jobId); y0 += PAGE){
      const rows = Math.min(PAGE, f.h - y0), blk = gsv0(rb, rows, regPack(f.m, f.w, y0, rows, false));
      const fast = Math.max(0, Math.min(blk.length, 8 + (300 - sent) * rb));
      if(fast) await send(blk.subarray(0, fast), 'raster');
      if(fast < blk.length) await regChunks(findFF02(), blk.subarray(fast), 128, 45, 'raster (paced)', jobId);
      sent += rows;
    }
    await regPause(300);
    await send(Uint8Array.of(0x1F, 0xF0, 0x05, 0x00, 0x1F, 0xF0, 0x03, 0x00), 'end');
  }};

/* Niimbot: port of MultiMote/niimbluelib (MIT) packet generator + print tasks. The task (job format) comes from the model
   id the printer reports (0x40/8), else from its name. V1.7.6 sent the old 1-byte print start + 4-byte page size to every
   model; the B1 needs 7 + 6 bytes (owner report: B1 connects but prints nothing). */
const NB_RESP = {0xC1: 0xC2, 0x21: 0x31, 0x23: 0x33, 0x01: 0x02, 0x03: 0x04, 0x13: 0x14, 0x15: 0x16, 0xE3: 0xE4, 0xA3: 0xB3, 0xF3: 0xF4, 0x20: 0x30, 0x86: 0xD3, 0xA5: 0xB5, 0x40: 0x48, 0xDC: 0xDE, 0x1A: 0x1B, 0x59: 0x69};
const nbState = {buf: [], waiters: [], info: null};
/* NiimBlueLib PrinterErrorCode (enumerations.ts) */
const NB_ERR = {1: 'cover open', 2: 'no paper / label not detected', 3: 'battery low', 4: 'battery problem', 6: 'data error', 7: 'printer too hot', 8: 'paper out', 9: 'printer busy', 0x10: 'wrong paper', 0x11: 'could not set paper type', 0x14: 'label roll not recognised (RFID). Niimbot printers only print on Niimbot RFID-tagged labels; other paper is refused by the printer itself', 0x1C: 'check the paper'};
function nbOnBytes(b){
  for(const x of b) nbState.buf.push(x);
  const q = nbState.buf;
  for(;;){
    let i = 0; while(i + 1 < q.length && !(q[i] === 0x55 && q[i + 1] === 0x55)) i++;
    if(i) q.splice(0, i);
    if(q.length < 7) return;
    const n = q[3], len = 7 + n; if(q.length < len) return;
    const f = Uint8Array.from(q.splice(0, len));
    if(f[len - 2] !== 0xAA || f[len - 1] !== 0xAA) continue;
    log('  Niimbot RX 0x'+f[2].toString(16)+': '+hex(f.subarray(4, 4 + n)), 'rx');
    nbState.waiters = nbState.waiters.filter(w => { if(w.want.includes(f[2]) || f[2] === 0xDB || f[2] === 0x00){ w.res(f); return false; } return true; });
  }
}
function nbWait(want, ms){ return new Promise(res => { const w = {want: [].concat(want), res}; nbState.waiters.push(w); setTimeout(() => { if(nbState.waiters.includes(w)){ nbState.waiters = nbState.waiters.filter(x => x !== w); res(null); } }, ms); }); }
async function nbAsk(c, cmd, data, jobId, ms){
  let p = nbPkt(cmd, data);
  if(cmd === 0xC1){ const q = new Uint8Array(p.length + 1); q[0] = 3; q.set(p, 1); p = q; }   /* NiimbotPacket.toBytes(): Connect gets a 03 prefix */
  const want = cmd === 0x40 ? 0x40 + data[0] : NB_RESP[cmd], r = regDry() ? null : nbWait(want, ms || 2000);
  log('TX 0x'+cmd.toString(16)+': '+hex(p.subarray(0, 24)), 'tx');
  await regOut(c, p, 'nb 0x'+cmd.toString(16)); if(!regDry()) await sleep(10);
  const a = r ? await r : null;
  if(a && a[2] === 0xDB){ const why = NB_ERR[a[4]]; throw new Error('Niimbot error '+a[4]+(why ? ': '+why : '')+' (after 0x'+cmd.toString(16)+')'); }
  if(a && a[2] === 0x00) log('Niimbot: command 0x'+cmd.toString(16)+' not supported by this printer', 'err');
  return a && a[2] === want ? a.subarray(4, 4 + a[3]) : null;
}
/* Utils.countPixelsForBitmapPacket: 3 per-third counts ("split") when the row fits in the head, else the total */
function nbCounts(row, headPx, mode){
  const chunk = Math.floor(headPx / 8 / 3), split = mode !== 'total' && chunk > 0 && row.length <= chunk * 3;
  let total = 0; const parts = [0, 0, 0];
  for(let i = 0; i < row.length; i++) for(let b = 0; b < 8; b++) if(row[i] & (1 << b)){ total++; if(split && i / chunk < 3) parts[Math.floor(i / chunk)]++; }
  return {total, parts: split ? parts : [0, total & 255, (total >> 8) & 255]};
}
/* ImageEncoder.encode + PacketGenerator.writeImageDataSingleColor (rows MSB first, repeats merged, check line every 200) */
function nbImagePackets(m, w, h, headPx, mode, checkLines){
  const rb = Math.ceil(w / 8), out = [];
  let last = null;
  const flush = () => { if(!last) return;
    if(last.void) out.push(nbPkt(0x84, [last.y >> 8, last.y & 255, last.rep]));
    else { const c = nbCounts(last.row, headPx, mode);
      if(c.total <= 6){ const idx = []; for(let i = 0; i < last.row.length; i++) for(let b = 0; b < 8; b++) if(last.row[i] & (0x80 >> b)){ const p = i * 8 + b; idx.push(p >> 8, p & 255); }
        out.push(nbPkt(0x83, [last.y >> 8, last.y & 255, ...c.parts, last.rep, ...idx])); }
      else out.push(nbPkt(0x85, [last.y >> 8, last.y & 255, ...c.parts, last.rep, ...last.row])); }
    last = null; };
  for(let y = 0; y < h; y++){
    const row = regPack(m, w, y, 1, false), isVoid = !row.some(v => v);
    if(last && last.void === isVoid && last.rep < 255 && (isVoid || row.every((v, i) => v === last.row[i]))) last.rep++;
    else { flush(); last = {y, rep: 1, void: isVoid, row}; }
    if(y % 200 === 199){ flush(); if(checkLines) out.push({check: y}); }
  }
  flush();
  return out;
}
async function nbIdentify(c, jobId){
  const n = (dev && dev.name) || '';
  if(nbState.info && nbState.info.devId === (dev && dev.id)) return nbState.info;
  const info = {devId: dev && dev.id, proto: 0, model: null};
  if(!regDry()){
    try{
      const r = await nbAsk(c, 0xC1, [1], jobId, 1500), res = r ? r[0] : 0;
      if(res === 2) info.proto = 1;
      if(res === 3){ const s = await nbAsk(c, 0xA5, [1], jobId, 1500); if(s && s.length >= 13){ const v = s[11] * 100 + s[12]; info.proto = v >= 302 ? 5 : v >= 300 ? 4 : v >= 204 ? 3 : 0; } }
      const id = await nbAsk(c, 0x40, [8], jobId, 1500);
      if(id){ const mid = id.length === 1 ? id[0] << 8 : (id[0] << 8) | id[1]; info.mid = mid; info.model = PRINTER_MODELS.find(m => m.drv === 'niimbot' && m.ids && m.ids.includes(mid)) || null; log('Niimbot reports model id '+mid+(info.model ? ' = '+info.model.label : ' (not in the table)')+', protocol v'+info.proto, 'ok'); }
      /* RFID label tag (0x1A → 0x1B, 1 data byte = no tag) and loaded paper (0x59 → 0x69, 18 bytes when known), parsePaperInfoResponse */
      const rf = await nbAsk(c, 0x1A, [1], jobId, 1500);
      if(rf){ if(rf.length <= 1){ info.rfid = null; log('Niimbot: no Niimbot label roll detected (no RFID tag). This printer refuses paper without a Niimbot tag.', 'err'); setPrinterNote('⚠️ No Niimbot label roll detected: Niimbot printers only print on Niimbot labels.'); }
        else { const bl = rf[8], bar = String.fromCharCode(...rf.subarray(9, 9 + bl)); info.rfid = {barcode: bar}; log('Niimbot: label roll '+bar+' detected', 'ok'); } }
      const pi = await nbAsk(c, 0x59, [1], jobId, 1500);
      if(pi && pi.length === 18){ const u = i => (pi[i] << 8) | pi[i + 1], gapPx = u(0), totPx = u(2), gap = u(5) / 10, tot = u(7) / 10, wMm = u(11) / 10, incl = info.mid === 785;
        info.paper = {wMm, hMm: Math.round((incl ? tot - gap : tot) * 10) / 10, type: pi[4]};
        log('Niimbot: loaded labels '+info.paper.wMm+' × '+info.paper.hMm+' mm (gap '+gap+' mm, type '+pi[4]+')', 'ok'); }
      else if(pi || info.rfid){ log('Niimbot: this printer does not report the label size'+(pi ? ' ('+pi.length+' bytes)' : '')+'. Set it in Advanced → "Fit every print to one label".', 'err'); if(!labelLock) setPrinterNote('🏷 '+(info.model ? info.model.label : 'Niimbot')+(info.rfid ? ' · roll '+info.rfid.barcode : '')+': set your label size in Advanced → "Fit every print to one label", or prints may run over two labels.'); }
    }catch(e){ log('Niimbot identify: '+errStr(e), 'err'); }
  }
  if(!info.model) info.model = modelMatches(n).find(m => m.drv === 'niimbot') || MODEL_BY_ID.nb_b1;
  nbState.info = info;
  if(info.paper && info.paper.wMm > 0 && info.paper.hMm > 0) setLabelLock({wMm: info.paper.wMm, hMm: info.paper.hMm, src: 'printer', name: info.rfid && info.rfid.barcode});
  return info;
}
function nbTask(md, proto){
  const id = md.id.replace('nb_', '').toUpperCase();
  if(id === 'D11' && (proto === 1 || proto === 2)) return 'D110';
  if(id === 'D110_M' && proto === 4) return 'D110M_V4';
  return md.v || (proto >= 4 ? 'D110M_V4' : 'B1');
}
REG.niimbot = {name: 'Niimbot labels', widthPx: 96, listen: [[NB_SVC, NB_CHR]],
  find: () => getC(NB_SVC, NB_CHR),
  rx(b){ nbOnBytes(b); },
  async print(mono, w0, h0, jobId){
    const c = getC(NB_SVC, NB_CHR); nbState.buf = [];
    const info = await nbIdentify(c, jobId), md = info.model, task = nbTask(md, info.proto);
    if(md !== curModel){ curModel = md; fillVariant(); }
    const head = md.w || (md.dpi > 203 ? 567 : 384), f = fitHead(regRot(mono), w0, h0, {w: head, dpi: md.dpi}), {m, w, h} = f, cols = Math.ceil(w / 8) * 8;
    const dmax = md.dmax || 5, den = Math.max(1, Math.min(dmax, Math.round(regInten() / 82 * (dmax >= 5 ? 3 : 2)), Math.ceil(dmax * .7)));
    const lt = {gap: 1, mark: 2, continuous: 3}[labelMedia()] || 1, u16 = n => [n >> 8 & 255, n & 255];
    const ask = (cmd, data, ms) => nbAsk(c, cmd, data, jobId, ms);
    const total = /^B21/.test(task) ? 'total' : 'auto', checks = /^B21/.test(task);
    log('Niimbot print start: '+md.label+', task '+task+', '+w+' × '+h+' rows (head '+head+'), density '+den+'/'+dmax+', label type '+lt+' (NiimBlueLib port, unverified)');
    await regHeatGate(m, jobId);
    if(task === 'D110M_V4'){ await ask(0x23, [lt]); await ask(0x21, [den]); await ask(0x01, [...u16(1), 0, 0, 0, 0, 0, 1, 0]); }   /* printStart9b: pages, 4 × 0, colour 0 = single, speed 1, flag 0 */
    else { await ask(0x21, [den]); await ask(0x23, [lt]);
      await ask(0x01, task === 'B1' ? [...u16(1), 0, 0, 0, 0, 0] : task === 'H1S' ? u16(1) : [1]); }
    if(task === 'D11_V1' || task === 'D110') await ask(0x20, [1]);
    if(task === 'B21_L2B'){ for(let i = 0; i < 5; i++){ const r = await ask(0x03, [1]); if(regDry() || (r && r[0])) break; await sleep(500); } }
    else if(task !== 'D110M_V4') await ask(0x03, [1]);
    if(task === 'D110M_V4'){ await regOut(c, nbPkt(0xA3, [1]), 'nb status'); await ask(0x13, [...u16(h), ...u16(cols), ...u16(1), 0, 0, 0, 0, 0, 0, 0]); }
    else if(task === 'B1') await ask(0x13, [...u16(h), ...u16(cols), ...u16(1)]);
    else if(task === 'H1S') await ask(0x13, [...u16(h), ...u16(cols), ...u16(1), 0, 0, 0]);
    else if(task === 'D11_V1') await ask(0x13, u16(h));
    else await ask(0x13, [...u16(h), ...u16(cols)]);
    if(task === 'D11_V1' || task === 'D110') await ask(0x15, u16(1));
    const pk = nbImagePackets(m, w, h, head, total, checks);
    for(let i = 0; i < pk.length && !regStop(jobId); i++){
      if(pk[i].check !== undefined){ await ask(0x86, [...u16(pk[i].check), 1]); continue; }
      await regOut(c, pk[i], 'nb row'); if(!regDry()) await sleep(10);
      if((i & 15) === 0) $('info').textContent = 'Printing… '+Math.round(i * 100 / pk.length)+'%';
    }
    if(regStop(jobId)){ try{ await ask(0xE3, [1], 800); await ask(0xF3, [1], 800); }catch(_){} log('Niimbot: stopped, page and job closed', 'err'); return; }
    const pageIdx = task === 'D11_V1' && !regDry() ? nbWait(0xE0, 10000) : null;   /* register before E3: E0 may come first */
    if(task === 'B21_L2B'){ for(let i = 0; i < 20; i++){ const r = await ask(0xE3, [1]); if(regDry() || (r && r[0])) break; await sleep(500); } }
    else await ask(0xE3, [1]);
    if(regDry()) return;
    const until = Date.now() + 60000;
    if(task === 'B21_V1'){ while(Date.now() < until && !regStop(jobId)){ const r = await ask(0xF3, [1]); if(r && r[0]) break; await sleep(500); } log('Niimbot: print end', 'ok'); return; }
    if(task === 'D11_V1'){ const r = await pageIdx; log(r ? 'Niimbot: page done' : 'Niimbot: no page-done notice within 8 s', r ? 'ok' : 'err'); }
    else if(task !== 'B21_L2B'){ let ok = false; while(Date.now() < until && !regStop(jobId)){ await sleep(300); const s = await ask(0xA3, [1], 5000); if(s && s.length >= 4){ if(s.length >= 10 && s[6]) throw new Error('Niimbot print error '+s[6]); if(((s[0] << 8) | s[1]) >= 1){ ok = true; break; } } } log(ok ? 'Niimbot: page printed' : 'Niimbot: no "printed" status within 60 s', ok ? 'ok' : 'err'); }
    await ask(0xF3, [1]);
    if(task === 'D110M_V4') await regOut(c, nbPkt(0xDC, [1]), 'nb heartbeat');
  }};

/* Cat GB family "prefixed" dialect (LY10 / LY11 / LP100): every 51 78 packet is preceded by 0x12 (OpenTLP catprinter-tiny
   PREFIXED_PREFIX, Photoboot cat.ts). The plain GB bytes above are unchanged. */
{ const gbPrint = REG.gb0x.print, P51 = p51;
  REG.gb0x.print = async function(mono, w, h, jobId){
    if(modelOf('gb0x').v !== 'prefixed') return gbPrint.call(this, mono, w, h, jobId);
    log('GB0x: prefixed dialect (12 51 78)');
    p51 = (cmd, payload) => { const p = P51(cmd, payload), o = new Uint8Array(p.length + 1); o[0] = 0x12; o.set(p, 1); return o; };
    try{ return await gbPrint.call(this, mono, w, h, jobId); } finally { p51 = P51; }
  }; }

/* Cat YTB01 / V5C: 56 88 framing, A7 pause/resume notify (OpenTLP catprinter-v5c, MIT) */
function p56(cmd, payload){ const p = Uint8Array.from(payload), n = p.length, o = new Uint8Array(8 + n); o.set([0x56, 0x88, cmd, 0, n & 255, n >> 8]); o.set(p, 6); o[6 + n] = crc8p7(p); o[7 + n] = 0xFF; return o; }
REG.v5c = {name: 'Cat V5C / YTB01', widthPx: 384, listen: [['ae30', 'ae02']],
  find: () => getC('ae30', 'ae01'),
  rx(b){ if(b.length >= 7 && b[0] === 0x56 && b[1] === 0x88 && b[2] === 0xA7){ regState.paused = b[6] === 0x01; log('V5C flow control: '+(regState.paused ? 'PAUSE' : 'resume'), 'rx'); } },
  async print(mono, w, h, jobId){
    const m = regRot(mono), c = getC('ae30', 'ae01'), den = Math.max(1, Math.min(3, Math.round(regInten() / 82 * 2)));
    const tx = async (k, tag) => { let t = 0; while(regState.paused && !regStop(jobId)){ if(t >= 10000) throw new Error('V5C: printer stayed paused for 10 s'); await sleep(20); t += 20; } await regOut(c, k, tag); if(!regDry()) await sleep(4); };
    log('V5C print start: '+w+' × '+h+', density '+den+' (OpenTLP port, unverified)');
    await regPause(600); await tx(p56(0xAA, [0]), 'init'); await regPause(100);
    await tx(p56(0xA2, [den, 2]), 'settings'); await tx(p56(0xA3, [1]), 'begin');
    await regBands(m, w, h, jobId, async (y0, rows) => { for(let y = y0; y < y0 + rows && !regStop(jobId); y++) await tx(p56(0xA4, regPack(m, w, y, 1, true)), 'row'); });
    await tx(p56(0xA6, [0x30, 0x00]), 'end'); await tx(p56(0xA1, [0]), 'status');
  }};

/* Phomemo continuous-paper printers other than the M02X path:
   s04     M02 Pro / M02S  = s04/phomemo m02.py (hardware-tested on an M02 Pro): ESC @, 1F 11 02 04, ESC a 1, ≤255-row GS v 0, ESC d 3; waits for 1A 0F 0C
   p2      P2 / P2S        = Photoboot phomemo.ts (printed on a P2S): ESC @, 1F 11 02 density, 128-row GS v 0, ESC J feed
   mseries M03 / M200 / M250 / M260 = OpenTLP phomemo-m-series: ESC @, ESC 7 heat, GS | density, one GS v 0, ESC J
   m04     M04S / M04AS    = OpenTLP phomemo-m04: 1F 11 02 / 37 / 0B / 35 00, one GS v 0, ESC d 2 */
let phDoneWaiter = null;
REG.phomemo = {name: 'Phomemo P2 / M02 Pro / M02S / M03 / M04', widthPx: 384, listen: [['ff00', 'ff03'], ['ff00', 'ff01']],
  find: findFF02,
  rx(b){ if(b.length >= 3 && b[0] === 0x1A && b[1] === 0x0F && b[2] === 0x0C && phDoneWaiter){ phDoneWaiter(); phDoneWaiter = null; } },
  async print(mono, w, h, jobId){
    const md = modelOf('phomemo'), v = md.v || 'p2', f = fitHead(regRot(mono), w, h, md), rb = f.w >> 3, ch = findFF02();
    const send = (b, tag, sz, dl) => regChunks(ch, b, sz || 128, dl === undefined ? 20 : dl, tag, jobId);
    const lvl8 = Math.max(1, Math.min(8, Math.round(regInten() / 82 * 4))), heatT = [40, 60, 80, 100, 120, 140, 160, 200][lvl8 - 1];
    log('Phomemo print start: '+md.label+' ('+v+'), '+f.w+' × '+f.h+' rows');
    if(v === 's04' || v === 'p2'){
      const band = v === 'p2' ? 128 : 255, safe = $('heatSafe').checked && !regDry();
      await send(v === 's04' ? Uint8Array.of(0x1B, 0x40, 0x1F, 0x11, 0x02, 0x04, 0x1B, 0x61, 0x01) : Uint8Array.of(0x1B, 0x40, 0x1F, 0x11, 0x02, Math.max(1, Math.min(4, Math.round(regInten() / 82 * 3)))), 'init', 128, v === 'p2' ? 0 : 20);
      for(let y0 = 0; y0 < f.h && !regStop(jobId); y0 += band){
        const rows = Math.min(band, f.h - y0), dots = monoDots(f.m, y0 * f.w, (y0 + rows) * f.w);
        if(safe){ const room = 100 - dots / heatBudget() * 100; if(heatTick() > room) await heatWait(Math.max(5, room), jobId); }
        await send(gsv0(rb, rows, regPack(f.m, f.w, y0, rows, false)), 'raster', v === 'p2' ? 200 : 128, v === 'p2' ? 0 : 20);
        if(!regDry()) heatAdd(dots);
        $('info').textContent = 'Printing… '+Math.round((y0 + rows) * 100 / f.h)+'%';
      }
      if(v === 'p2'){ await send(Uint8Array.of(0x1B, 0x4A, 80), 'feed', 128, 0); return; }
      const done = regDry() ? null : new Promise(r => { phDoneWaiter = r; const t0 = performance.now(), lim = 15000 + f.h * 12, iv = setInterval(() => { if(regStop(jobId) || performance.now() - t0 > lim){ clearInterval(iv); r(); } }, 200); });
      await send(Uint8Array.of(0x1B, 0x64, 0x03), 'feed');
      if(done){ await done; log(phDoneWaiter ? 'Phomemo: no 1A 0F 0C within the timeout' : 'Phomemo: print complete (1A 0F 0C)', phDoneWaiter ? 'err' : 'ok'); phDoneWaiter = null; }
      return;
    }
    await regHeatGate(f.m, jobId);
    if(v === 'm04'){
      await send(Uint8Array.of(0x1F, 0x11, 0x02, Math.round(lvl8 / 8 * 15)), 'density'); await regPause(30);
      await send(Uint8Array.of(0x1F, 0x11, 0x37, Math.round(100 + (lvl8 - 1) * 50 / 3)), 'heat'); await regPause(30);
      await send(Uint8Array.of(0x1F, 0x11, 0x0B), 'continuous'); await regPause(30);
      await send(Uint8Array.of(0x1F, 0x11, 0x35, 0x00), 'raw'); await regPause(30);
      await send(gsv0(rb, f.h, regPack(f.m, f.w, 0, f.h, false)), 'raster', 256, 20);
      await regPause(300); await send(Uint8Array.of(0x1B, 0x64, 0x02), 'feed'); await regPause(30); await send(Uint8Array.of(0x1B, 0x64, 0x02), 'feed'); await regPause(500);
      return;
    }
    await send(Uint8Array.of(0x1B, 0x40), 'init'); await regPause(100);
    await send(Uint8Array.of(0x1B, 0x37, 0x07, heatT, 0x02), 'heat'); await regPause(30);
    await send(Uint8Array.of(0x1D, 0x7C, lvl8), 'density'); await regPause(50);
    await send(gsv0(rb, f.h, regPack(f.m, f.w, 0, f.h, false)), 'raster');
    await regPause(300); await send(Uint8Array.of(0x1B, 0x4A, 80), 'feed'); await regPause(800);
  }};

/* Phomemo D30 / D35 / D50 / Q30 / Q31 / Q32 narrow labels (OpenTLP phomemo-dq, MIT) */
REG.dq = {name: 'Phomemo D30 / Q30 labels', widthPx: 96, listen: [],
  find: findFF02,
  async print(mono, w, h, jobId){
    const md = modelOf('dq'), f = fitHead(regRot(mono), w, h, md), rb = f.w >> 3, ch = findFF02(), send = (b, tag) => regChunks(ch, b, 128, 20, tag, jobId);
    const lvl8 = Math.max(1, Math.min(8, Math.round(regInten() / 82 * 4)));
    log('Phomemo D/Q print start: '+md.label+', '+f.w+' × '+f.h+' rows (OpenTLP port, unverified)');
    await regHeatGate(f.m, jobId);
    await send(Uint8Array.of(0x1B, 0x37, 0x07, [40, 60, 80, 100, 120, 140, 160, 200][lvl8 - 1], 0x02), 'heat'); await regPause(30);
    await send(Uint8Array.of(0x1F, 0x11, labelMedia() === 'continuous' ? 0x0B : 0x0A), 'media'); await regPause(30);
    const body = regPack(f.m, f.w, 0, f.h, false), all = new Uint8Array(2 + 8 + body.length); all.set([0x1B, 0x40]); all.set(gsv0(rb, f.h, body), 2);
    await send(all, 'raster'); await regPause(30);
    await send(Uint8Array.of(0x1B, 0x64, 0x00), 'end');
  }};

/* PeriPage: the driver is src/app/peripage.js (loaded after legacy/); this stub only registers it. */
REG.peripage = {name: 'PeriPage', widthPx: 384, listen: [['ff00', 'ff01'], ['ff00', 'ff03']], find: () => findFF02() || getC('49535343-fe7d-4ae5-8fa9-9fafd205e455', '49535343-8841-43f4-a8d4-ecbe34729bb3')};

/* LuckPrinter SDK pocket printers + Marklife P50 (Photoboot luck.ts, MIT): wake, enable (per firmware), density, GS v 0, stop, feed */
const LUCK_DIALECT = {lujiang: [[0x10, 0xFF, 0xF1, 0x03], [0x10, 0xFF, 0xF1, 0x45]], marklife: [[0x10, 0xFF, 0xF1, 0x02], [0x10, 0xFF, 0xF1, 0x45]], aiyin: [[0x10, 0xFF, 0xFE, 0x01], [0x10, 0xFF, 0xFE, 0x45]]};
REG.luck = {name: 'LuckJingle / Marklife P50 pocket', widthPx: 384, listen: [],
  find: () => getC('ff00', 'ff02') || getC('18f0', '2af1') || getC(NB_SVC, NB_CHR) || getC('49535343-fe7d-4ae5-8fa9-9fafd205e455', '49535343-8841-43f4-a8d4-ecbe34729bb3'),
  async print(mono, w, h, jobId){
    const md = modelOf('luck'), d = LUCK_DIALECT[md.v] || LUCK_DIALECT.lujiang, f = fitHead(regRot(mono), w, h, md), rb = f.w >> 3, ch = REG.luck.find();
    const send = (b, tag) => regChunks(ch, b, 128, 30, tag, jobId), den = Math.max(0, Math.min(2, Math.round(regInten() / 82)));
    log('Luck print start: '+md.label+' ('+(md.v || 'lujiang')+'), '+f.w+' × '+f.h+' rows (Photoboot port, unverified)');
    await send(new Uint8Array(12), 'wake'); await send(Uint8Array.from(d[0]), 'enable'); await send(Uint8Array.of(0x10, 0xFF, 0x10, 0x00, den), 'density'); await regPause(100);
    await regBands(f.m, f.w, f.h, jobId, (y0, rows) => send(gsv0(rb, rows, regPack(f.m, f.w, y0, rows, false)), 'raster'));
    await regPause(500); await send(Uint8Array.from(d[1]), 'stop'); await send(Uint8Array.of(0x1B, 0x4A, 80), 'feed');
  }};

/* Paperang P1 / P2 over BLE (Photoboot paperang.ts, MIT): 02 cmd 00 len16 payload crc32(seed 0x35769521) 03 */
const PAPERANG_SVC = '49535343-fe7d-4ae5-8fa9-9fafd205e455', PAPERANG_CHR = '49535343-6daa-4d02-abf6-19569aca69fe';
let crc32T = null;
function crc32s(bytes, seed){ if(!crc32T){ crc32T = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crc32T[n] = c >>> 0; } } let c = (seed ^ 0xFFFFFFFF) >>> 0; for(const b of bytes) c = (crc32T[(c ^ b) & 255] ^ (c >>> 8)) >>> 0; return (c ^ 0xFFFFFFFF) >>> 0; }
function ppgPkt(cmd, payload){ const d = Uint8Array.from(payload), o = new Uint8Array(10 + d.length), c = crc32s(d, 0x35769521); o.set([0x02, cmd, 0, d.length & 255, d.length >> 8]); o.set(d, 5); o.set([c & 255, (c >>> 8) & 255, (c >>> 16) & 255, c >>> 24, 0x03], 5 + d.length); return o; }
REG.paperang = {name: 'Paperang P1 / P2', widthPx: 384, listen: [],
  find: () => getC(PAPERANG_SVC, PAPERANG_CHR),
  async print(mono, w, h, jobId){
    const md = modelOf('paperang'), f = fitHead(regRot(mono), w, h, md), rb = f.w >> 3, ch = REG.paperang.find(), per = Math.max(1, Math.floor(500 / rb));
    const out = async (b, tag) => { await regOut(ch, b, tag); if(!regDry()) await sleep(10); };
    log('Paperang print start: '+md.label+', '+f.w+' × '+f.h+' rows (Photoboot port, unverified)');
    await out(ppgPkt(25, [[0, 75, 85, 95, 110][Math.max(1, Math.min(4, Math.round(regInten() / 82 * 3)))]]), 'heat');
    await regBands(f.m, f.w, f.h, jobId, async (y0, rows) => { for(let y = y0; y < y0 + rows && !regStop(jobId); y += per){ const r = Math.min(per, y0 + rows - y); await out(ppgPkt(0, regPack(f.m, f.w, y, r, false)), 'rows'); } });
    await out(ppgPkt(26, [80]), 'feed');
  }};

/* ESC/POS: 80 mm heads (MPT-3 / MTP-3) get the image centred at its true size; 58 mm bytes unchanged */
{ const escPrint = REG.escpos.print;
  REG.escpos.print = function(mono, w, h, jobId){ const md = modelOf('escpos'); if(!md || md.w === w) return escPrint.call(this, mono, w, h, jobId); const f = fitHead(mono, w, h, md); return escPrint.call(this, f.m, f.w, f.h, jobId); }; }

Object.keys(REG).forEach(id => {
  const d = REG[id];
  d.printBitmap = async function(mono, w, h, jobId){
    if(regStop(jobId) || !isPrintingSessionActive){ log('Aborting printBitmap: cancelled or stale job','err'); return; }
    if(!(dev && dev.gatt && dev.gatt.connected && d.find())) throw new Error(d.name+': not connected or its characteristic is missing');
    if(w !== 384) throw new Error('Width must be 384');
    if(regDry()) log('DRY RUN: nothing will be sent to the printer', 'ok');
    { const top = modelMatches((dev && dev.name) || '')[0];   /* V1.7.7: these drivers send 1B 4E 04 / 1F 11 > 14, reported to jam or brick an M02X */
      if(top && top.drv === 'm02x' && ['m110', 'dq', 'phomemo', 'peripage', 'luck'].includes(id)) throw new Error(d.name+' refused: this printer\'s name says M02 / M02X, and these bytes are reported to jam or brick it. Use the M02X driver.'); }
    regState.paused = false;
    await d.print(mono, w, h, jobId);
    regDryEnd();
    log(d.name+': job sent'+(regStop(jobId) ? ' (stopped early)' : ''), 'ok');
  };
});
function regChar(model){ const d = REG[model]; return d ? d.find() : null; }
function regRx(dv){
  const d = REG[$('printerModel').value];
  if(d && d.rx) d.rx(new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength));
}
async function regListen(){   /* subscribe to the characteristics the chosen driver reads from (if discovery didn't already) */
  const d = REG[$('printerModel').value]; if(!d) return;
  for(const [s, ch] of d.listen){
    const c = getC(s, ch), key = fullU(ch);
    if(!c || regSubs.has(key) || !(c.properties.notify || c.properties.indicate)) continue;
    try{
      await BT.notify(c, dv => { log('RX '+short(c.uuid)+': '+hex(dv), 'rx'); regRx(dv); });
      regSubs.add(key); log('  notifications on for '+short(c.uuid));
    }catch(e){ log('  startNotifications '+short(c.uuid)+' failed: '+e.message, 'err'); }
  }
}
function modelReady(model){
  if(curModel && curModel.drv === 'none') return false;   /* V1.7.7: known printer without a driver: no path may print */
  if(model === 'm02x') return !!m02xChar;
  if(model === 'cat') return !!(catChars.ae01 && catChars.ae03);
  return !!regChar(model);
}
function curDriver(){
  const model = $('printerModel').value;
  return model === 'm02x' ? phomemoDriver : model === 'cat' ? catDriver : REG[model];
}

function updPrint(){
  const model = $('printerModel').value;
  const connected = !!(dev && dev.gatt && dev.gatt.connected);
  const driverReady = modelReady(model);
  const bleOk = connected && driverReady && !printing && !isPrintingSessionActive && !overheated && !(curModel && curModel.drv === 'none');   /* V1.7.7: a known printer without a driver gets no bytes until a driver is picked by hand */
  $('btnPrint').disabled = $('btnShot').hidden ? (!bleOk || !last) : false;
  $('btnSave').disabled = !last;
  $('btnSaveRoll').disabled = !last;
  $('btnTest').disabled = !bleOk;
  $('btnStat').disabled = !(model === 'cat' && connected && catChars.ae01 && !printing && !isPrintingSessionActive);
  $('btnProbe').disabled = !(model === 'cat' && connected && catChars.ae01 && catChars.ae03 && !printing && !isPrintingSessionActive);
  updateCamSign(connected);
}

async function probeSize(){
  if(printing || isPrintingSessionActive) return;
  const jobId = 'probe_' + Date.now();
  isPrintingSessionActive = true; currentPrintJobId = jobId; printing = true; streamAbort = false; updPrint();
  try{
    const c1 = catChars.ae01, c3 = catChars.ae03;
    if(!(dev && dev.gatt.connected && c1 && c3)) throw new Error('Not connected');
    const t = testPattern(), rows = t.h, img = packRows(t.mono, t.w, t.h, true, rows), exp = img.length;
    const ctl = async (cmd, pl) => { const p = pkt(cmd, pl); log('TX ae01: '+hex(p),'tx'); await wr(c1, p); };
    const ch = 20, dl = +$('delay').value | 0, cap = exp * 4;
    log('PROBE: '+rows+' rows requested');
    await ctl(0xA2, [+$('inten').value & 255]); await sleep(50);
    const ack = waitCmd(0xA9, 3000);
    await ctl(0xA9, [rows & 255, rows >> 8, parseInt($('rq3').value, 16) & 255, parseInt($('rq4').value, 16) & 255]);
    if(!(await ack)) throw new Error('No answer to print request');
    const rx0 = rxCount; let sent = 0;
    while(sent < cap && rxCount === rx0 && !streamAbort){
      const part = sent < exp ? img.subarray(sent, sent + ch) : new Uint8Array(ch);
      await wr(c3, part); sent += part.length;
      if(dl) await sleep(dl);
    }
    await ctl(0xAD, [0x00]);
    await sleep(4000);
  }catch(e){ log('Probe failed: '+errStr(e),'err'); }
  finally{
    isPrintingSessionActive = false; currentPrintJobId = null; printing = false; updPrint();
  }
}

async function doPrint(m, isReprint){
  if(isPrintingSessionActive || overheated || !m){
    log('Print request ignored: session active or overheated','err');
    return false;
  }

  const jobId = 'job_' + Date.now() + '_' + Math.random().toString(36).substr(2,4);
  isPrintingSessionActive = true;
  currentPrintJobId = jobId;
  printing = true;
  streamAbort = false;
  updPrint();

  try{
    if(!isReprint && m !== null && last === m) saveToHistory(m, true);
    const driver = curDriver();
    { const hn = $('heatNote'); if(hn) hn.hidden = true; }
    if(labelOn() && !m.labelFit && !m.color && !m.isTest){ m = labelFit(m); log('Fitted to one '+labelLock.wMm+' × '+labelLock.hMm+' mm label', 'ok'); }
    { const lv = lighterFor($('printerModel').value); if(lv > 0 && !m.color && !m.isTest) log('Lighter for this printer: '+lv+' % (tone curve, already in the preview)', 'ok'); }
    log(`Starting print job [${jobId}] via ${driver.name}…`, 'ok');
    await driver.printBitmap(m.mono, m.w, m.h, jobId);
  }catch(e){
    log('Print failed: '+errStr(e),'err'); return false;
  }finally{
    if(!currentPrintJobId || currentPrintJobId === jobId) sessionClose();   /* not the next job */
    log(`Print job [${jobId}] finished & session unlocked.`, 'ok');
  }
}

$('btnPrint').addEventListener('click', () => {
  if(src && src.opticLong && activeZineSubTab === 'p3Optic' && opticLenCm() > 0) printOpticContinuous();
  else if(last) doPrint(last, false);
});
$('btnTest').addEventListener('click', () => { const t = testPattern(); if(t) t.isTest = true; doPrint(t, true); });   /* V1.8.2: the test card is printed as is (no lightener, no label fit) */
/* V1.7.3 Cook: the current photo with its look, frame and caption becomes a new Zine Maker picture layer */
function cookCanvas(){
  if(!src || !last) return null;
  let r = null; try{ r = renderHD(1200); }catch(_){}
  if(r && r.color) return r.color;
  const m = r && r.mono ? r : last;
  if(!m.mono && last.color) return last.color;
  const c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
  const x = c.getContext('2d'), id = x.createImageData(m.w, m.h);
  for(let i = 0, j = 0; i < m.mono.length; i++, j += 4){ const v = m.mono[i] ? 0 : 255; id.data[j] = id.data[j+1] = id.data[j+2] = v; id.data[j+3] = 255; }
  x.putImageData(id, 0, 0); return c;
}
$('btnCook').addEventListener('click', () => {
  if(typeof window.z8Cook !== 'function') return;
  const c = cookCanvas();
  if(!c){ log('Cook: load or take a photo first (tap 🖼 Photo to see it).', 'err'); return; }
  window.z8Cook(c);
});
/* in Zine Maker page view, Print sends the page you see (the photo underneath stays as it was) */
$('btnPrint').addEventListener('click', e => {
  if(!document.body.classList.contains('z8-on') || document.body.classList.contains('z8-photo') || !$('btnShot').hidden || typeof window.z8PageCanvas !== 'function') return;
  e.stopImmediatePropagation();
  const keep = {src, rot, mirror, side: sidewaysBanner, zoom: currentZoom, cx: cropCx, cy: cropCy, cw: canvasW, ch: canvasH, last};
  const pc = window.z8PageCanvas();
  src = {el: pc, w: pc.width, h: pc.height, mod: 'zine-page'}; rot = 0; mirror = false; sidewaysBanner = false; draw();
  const job = last;
  src = keep.src; rot = keep.rot; mirror = keep.mirror; sidewaysBanner = keep.side; lastSrcRef = keep.src;
  currentZoom = keep.zoom; cropCx = keep.cx; cropCy = keep.cy; canvasW = keep.cw; canvasH = keep.ch;
  if(src) draw(); else last = keep.last;
  if(job) doPrint(job, false);
}, true);
$('btnProbe').addEventListener('click', probeSize);
function applyPreset(){ const v = $('preset').value.split(','); $('chunk').value = v[0]; $('delay').value = v[1]; }
$('preset').addEventListener('change', applyPreset);
if(/Bluefy/i.test(navigator.userAgent)) $('preset').value = '96,20';
applyPreset();
$('btnStat').addEventListener('click', () => getStatus());
$('inten').addEventListener('input', () => { $('inv').textContent = $('inten').value; });
$('inv').textContent = $('inten').value;
$('coolPause').addEventListener('input', () => { $('cpv').textContent = $('coolPause').value + 's'; });
$('cpv').textContent = $('coolPause').value + 's';
$('heatBudget').addEventListener('input', () => { $('hbv').textContent = $('heatBudget').value + 'k'; updBurn(); heatRefresh(); });
$('hbv').textContent = $('heatBudget').value + 'k';
$('heatHalf').addEventListener('input', () => { $('hhv').textContent = $('heatHalf').value + 's'; });
$('hhv').textContent = $('heatHalf').value + 's';
setInterval(heatRefresh, 1000);

/* ---------- Streaming print layer & Master STOP ---------- */
var streamAbort = false, opticAbort = false;

function printerReady(){
  const model = $('printerModel').value;
  const connected = !!(dev && dev.gatt && dev.gatt.connected);
  return connected && modelReady(model);
}
function sessionOpen(){
  const jobId = 'job_' + Date.now() + '_' + Math.random().toString(36).substr(2,4);
  isPrintingSessionActive = true; currentPrintJobId = jobId; printing = true; streamAbort = false; updPrint();
  return jobId;
}
function sessionClose(){
  isPrintingSessionActive = false; currentPrintJobId = null; printing = false; updPrint();
}

function masterStop(){
  if(stream && !slitActive && !vidWrap.hidden){ try{ stopCam(); }catch(_){} }   /* V1.7.3: Stop ends the live view too */
  streamAbort = true;
  opticAbort = true;
  if(typeof weirdStream !== 'undefined' && weirdStream) weirdStream.stop = true;
  if(slitActive) finishSlitScan();
  isPrintingSessionActive = false;
  currentPrintJobId = null;
  printing = false;
  updPrint();
  log('STOP: active print / stream / scanner halted.', 'err');
}
$('btnMasterStop').addEventListener('click', masterStop);

