'use strict';
/* ---------- Endless Weird: every captured line is appended to one endless image, optional live print ---------- */
var weirdStream = null, weirdRow = 0, endless = null;
const ENDLESS_MAX_ROWS = 24000, ENDLESS_SEG = 1024;   /* stored image keeps the newest 24000 rows (~3 m); live print has no limit */

function endlessAppend(img){
  const e = endless; let y = 0;
  while(y < img.height){
    let sg = e.segs[e.segs.length - 1];
    if(!sg || sg.rows >= ENDLESS_SEG){
      const cv = document.createElement('canvas'); cv.width = e.w; cv.height = ENDLESS_SEG;
      sg = {cv, rows: 0, ctx: cv.getContext('2d')}; e.segs.push(sg);
    }
    const n = Math.min(img.height - y, ENDLESS_SEG - sg.rows);
    sg.ctx.putImageData(img, 0, sg.rows - y, 0, y, e.w, n);
    sg.rows += n; y += n; e.rows += n;
  }
  while(e.rows > ENDLESS_MAX_ROWS && e.segs.length > 1){ const d = e.segs.shift(); e.rows -= d.rows; e.dropped += d.rows; }
}

async function startWeirdPrint(){
  if(!printerReady()){ log('Endless: printer not connected, scanning on screen only.'); return; }
  if(isPrintingSessionActive || overheated){ log('Endless: printer busy, scanning on screen only.','err'); return; }
  const jobId = sessionOpen();
  const ws = {jobId, queue: [], qrows: 0, stop: false, task: null};
  weirdStream = ws;
  ws.task = (async () => {
    try{
      const sink = await makeSink(jobId, 240);
      log('Endless: live printing started','ok');
      while(true){
        if(streamAbort) break;
        if(ws.queue.length){
          const t0 = performance.now(), parts = []; let h = 0;
          while(ws.queue.length && h < 12){ const b = ws.queue.shift(); parts.push(b.mono); h += b.h; ws.qrows -= b.h; }
          let mono = parts[0];
          if(parts.length > 1){ mono = new Uint8Array(h * 384); let o = 0; for(const p of parts){ mono.set(p, o); o += p.length; } }
          if($('heatSafe').checked && heatTick() > 100) await heatWait(70, jobId);
          await sink.push(mono, 384, h);
          /* heat is counted by the sink / driver (once) */
          /* pace the lines so the printer never gets more than it can print (adjustable) */
          const want = h * (+$('weirdLineMs').value || 25), spent = performance.now() - t0;
          if(spent < want) await sleep(want - spent);
          continue;
        }
        if(ws.stop) break;
        await sleep(10);
      }
      await sink.end();
      log('Endless: live print finished','ok');
    }catch(e){ log('Endless Weird print failed: '+errStr(e),'err'); }
    finally{ ws.stop = true; if(weirdStream === ws) weirdStream = null; sessionClose(); }
  })();
}

/* One slice of `chunk` lines at `pos`. Going up, the lines inside the slice are read in reverse. Returns ImageData (outW x chunk). */
function grabWeirdSlice(tctx, dir, pos, chunk, sw, sh, up){
  const outW = dir === 'v' ? sw : sh;
  const out = tctx.createImageData(outW, chunk), o = out.data;
  if(dir === 'v'){
    const d = tctx.getImageData(0, pos, sw, chunk).data;
    for(let r = 0; r < chunk; r++){ const sr = up ? chunk - 1 - r : r; o.set(d.subarray(sr * sw * 4, (sr + 1) * sw * 4), r * sw * 4); }
  } else {
    /* horizontal sweep: each captured column becomes one printed row */
    const d = tctx.getImageData(pos, 0, chunk, sh).data;
    for(let r = 0; r < chunk; r++){
      const sc = up ? chunk - 1 - r : r;
      for(let x = 0; x < sh; x++){ const j = (x * chunk + sc) * 4, k = (r * sh + x) * 4; o[k] = d[j]; o[k+1] = d[j+1]; o[k+2] = d[j+2]; o[k+3] = 255; }
    }
  }
  return out;
}
function queueWeirdImg(img){
  const w = img.width, h = img.height, d = img.data, lum = new Float32Array(w * h);
  for(let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = 0.299*d[j] + 0.587*d[j+1] + 0.114*d[j+2];
  weirdStream.queue.push({mono: lumToMono(lum, w, h, weirdRow), w, h});
  weirdStream.qrows += h; weirdRow += h;
}

async function startWeirdScan(){
  if(slitActive){ finishSlitScan(); return; }
  if(!stream){
    const ok = await startCam(true, false);
    if(!ok) return;
  }
  scanMode = 'weird';
  const dir = $('weirdSweepDir').value;
  const sw = 384, sh = dir === 'v' ? 512 : 384, outW = 384, viewH = 512;
  slitCv.width = outW; slitCv.height = viewH;
  const ctx = slitCv.getContext('2d');
  ctx.fillStyle = '#141210'; ctx.fillRect(0, 0, outW, viewH);

  endless = {w: outW, segs: [], rows: 0, dropped: 0};
  slitAccum = null;
  /* on-screen window: the newest rows, scrolling up like paper coming out */
  const tail = document.createElement('canvas'); tail.width = outW; tail.height = viewH;
  const tl = tail.getContext('2d'); tl.fillStyle = '#141210'; tl.fillRect(0, 0, outW, viewH);
  let tailRows = 0;
  const tailAppend = img => {
    const n = img.height;
    if(tailRows + n <= viewH){ tl.putImageData(img, 0, tailRows); tailRows += n; }
    else { tl.drawImage(tail, 0, -(tailRows + n - viewH)); tl.putImageData(img, 0, viewH - n); tailRows = viewH; }
  };

  slitPos = 0; slitDirOsc = 1; slitActive = true; weirdRow = 0;
  vidWrap.hidden = true; $('paperSheet').hidden = true; slitCv.hidden = false;
  $('btnShot').hidden = true; if($('btnVidRec')){ $('btnVidRec').hidden = true; try{ if(VR.rec) vrStop(); }catch(_){} }
  $('btnStartWeirdScan').textContent = '■ Stop & keep image';
  const live = $('weirdPrint').value === 'on';
  if(live) startWeirdPrint();
  else log('Endless: live print is OFF, the image is stored when you press Stop.');
  updTabDots();

  const tmp = document.createElement('canvas'); tmp.width = sw; tmp.height = sh;
  const tctx = tmp.getContext('2d', {willReadFrequently: true});
  let passCount = 1, nextT = performance.now();

  const tick = now => {
    if(!slitActive || scanMode !== 'weird') return;
    const chunk = +$('weirdStep').value || 10;
    const lps = +$('weirdScanSpeed').value || 80;
    const printing = () => !!(weirdStream && !weirdStream.stop);
    const full = () => printing() && weirdStream.qrows >= Math.max(2 * chunk, 12);
    let grabbed = false, g = 0;
    while(now >= nextT && g < 24 && !full()){
      if(!grabbed){
        const vw = vid.videoWidth || 640, vh = vid.videoHeight || 480;
        const scale = Math.max(sw / vw, sh / vh), dw = vw * scale, dh = vh * scale;
        tctx.save();
        if(facing === 'user' || mirror){ tctx.translate(sw, 0); tctx.scale(-1, 1); }
        tctx.drawImage(vid, ...liveRect(vw, vh), (sw - dw)/2, (sh - dh)/2, dw, dh);
        tctx.restore();
        grabbed = true;
      }
      const img = grabWeirdSlice(tctx, dir, slitPos, chunk, sw, sh, slitDirOsc < 0 && $('weirdReverse').value === 'yes');
      endlessAppend(img); tailAppend(img);
      if(printing()) queueWeirdImg(img);
      const lim = (dir === 'v' ? sh : sw) - chunk;
      slitPos += chunk * slitDirOsc;
      if(slitPos >= lim){ slitPos = lim; slitDirOsc = -1; passCount++; }
      else if(slitPos <= 0){ slitPos = 0; slitDirOsc = 1; passCount++; }
      nextT += chunk / lps * 1000; g++;
    }
    if(now - nextT > 200 || full()) nextT = now;   /* never build up a backlog */
    ctx.fillStyle = '#141210'; ctx.fillRect(0, 0, outW, viewH);
    ctx.drawImage(tail, 0, 0);
    /* slit position marker on the right edge */
    const span = (dir === 'v' ? sh : sw), my = Math.round(slitPos / span * viewH);
    ctx.fillStyle = '#ff2e63'; ctx.fillRect(outW - 6, 0, 6, viewH); ctx.fillStyle = '#fff'; ctx.fillRect(outW - 6, Math.max(0, my - 2), 6, 5);
    $('info').textContent = `Endless Weird · ${endless.rows + endless.dropped} rows · ${((endless.rows + endless.dropped) / 80).toFixed(0)} cm · pass ${passCount}` + (printing() ? ' · printing' : ' · not printing');
    slitRaf = requestAnimationFrame(tick);
  };
  slitRaf = requestAnimationFrame(tick);
}

var slitFillRest = null;
function finishSlitScan(){
  if(slitFillRest){ try{ slitFillRest(); }catch(_){} slitFillRest = null; }   /* Dec 9b: Capture early = the rest from the last frame, never black */
  if(weirdStream) weirdStream.stop = true;
  let out;
  if(scanMode === 'weird'){
    if(!endless || !endless.rows){ endless = null; stopCam(); log('Endless: nothing captured.','err'); return; }
    out = document.createElement('canvas'); out.width = endless.w; out.height = endless.rows;
    const ox = out.getContext('2d'); let y = 0;
    for(const sg of endless.segs){ ox.drawImage(sg.cv, 0, 0, endless.w, sg.rows, 0, y, endless.w, sg.rows); y += sg.rows; }
    if(endless.dropped) log('Endless: stored image keeps the newest '+endless.rows+' rows ('+endless.dropped+' older rows were already printed or dropped).','err');
    endless = null;
  } else {
    if(!slitAccum) return;
    out = document.createElement('canvas'); out.width = slitAccum.width; out.height = slitAccum.height;
    out.getContext('2d').drawImage(slitAccum, 0, 0);
  }
  sidewaysBanner = false;
  $('btnStartWeirdScan').textContent = '▶ Start Endless';
  $('btnScan').textContent = '▶ Start scanline';
  src = {el: out, w: out.width, h: out.height, mod: scanMode === 'weird' ? 'weird' : 'scan'};
  rot = 0; stopCam(); draw();
  log((scanMode === 'weird' ? 'Endless Weird image stored' : 'Scan captured')+' ('+out.width+'×'+out.height+')','ok');
}

$('btnStartWeirdScan').addEventListener('click', () => {
  if(slitActive) finishSlitScan();
  else { scrollToStage(); startWeirdScan(); }
});
$('btnScan').addEventListener('click', () => {
  if(slitActive) finishSlitScan();
  else { scrollToStage(); startScanOnce(); }
});


