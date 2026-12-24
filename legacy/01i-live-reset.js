'use strict';
/* ---------- V1.6.0 Live filter: the current look (mode, brightness, contrast, gamma, threshold, invert) on the live camera ----------
   Printer-width preview (384 px wide), throttled to ~8 fps so phones stay cool. Nothing is printed or stored. */
let liveFx = false, liveFxRaf = 0, liveFxT = 0, viewRaw = false, preFx = null;
try{ liveFx = localStorage.getItem('fotitaLiveFx') === 'on'; }catch(_){}
function liveFxSync(){ const b = $('btnLiveFx'); if(!b) return; const on = stream ? liveFx : !viewRaw; b.classList.toggle('on', on); b.textContent = '◐'; b.title = on ? 'Filter ON (tap to see the original)' : 'Filter OFF (tap to see the look)'; }
function liveFxStart(){
  cancelAnimationFrame(liveFxRaf);
  const cv = $('liveFxCv');
  if((!liveFx && !preFx) || !stream || vidWrap.hidden){ cv.hidden = true; return; }
  try{ cv.style.objectFit = getComputedStyle(vid).objectFit || 'cover'; }catch(_){}
  cv.style.transform = vid.style.transform || 'none';
  liveFxT = 0; liveFxRaf = requestAnimationFrame(liveFxTick);
}
function liveFxTick(t){
  const cv = $('liveFxCv');
  if((!liveFx && !preFx) || !stream || vidWrap.hidden){ cv.hidden = true; return; }
  liveFxRaf = requestAnimationFrame(liveFxTick);
  if(t - liveFxT < 120 || !vid.videoWidth) return;
  liveFxT = t;
  const w = W, h = Math.max(8, Math.round(vid.videoHeight * W / vid.videoWidth));
  if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; }
  const x = cv.getContext('2d', {willReadFrequently: true});
  x.imageSmoothingEnabled = true; x.drawImage(vid, ...liveRect(vid.videoWidth, vid.videoHeight), 0, 0, w, h);
  if(preFx){ try{ const pf = preFx(cv); x.drawImage(pf, 0, 0, w, h); }catch(_){} }   /* Dec 9: Funny Mirror live */
  if($('mode').value === 'off' || !liveFx){ cv.hidden = false; return; }   /* Off look / filter off: colour (mirrored) video */
  const id = x.getImageData(0, 0, w, h), d = id.data, lum = new Float32Array(w * h);
  for(let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = 0.299 * d[j] + 0.587 * d[j+1] + 0.114 * d[j+2];
  const m = lumToMono(lum, w, h, 0);
  for(let i = 0, j = 0; i < m.length; i++, j += 4){ const v = m[i] ? 17 : 255; d[j] = d[j+1] = d[j+2] = v; d[j+3] = 255; }
  x.putImageData(id, 0, 0);
  cv.hidden = false;
}
$('btnLiveFx').addEventListener('click', () => {
  if(!stream){ viewRaw = !viewRaw; liveFxSync(); draw(); log(viewRaw ? 'Filter OFF: you see the original photo. Prints still use the look.' : 'Filter ON', 'ok'); return; }
  liveFx = !liveFx; try{ localStorage.setItem('fotitaLiveFx', liveFx ? 'on' : 'off'); }catch(_){}
  liveFxSync(); liveFxStart();
  log(liveFx ? 'Live filter ON: the live camera shows the look (tap Live to start the camera).' : 'Live filter OFF', 'ok');
});
liveFxSync();

/* ---------- V1.6.0 Reset: back to a fresh start. Keeps theme, profile, Roll, memory limit and printer connection. ---------- */
function appReset(){
  window.fotQuiet = Date.now() + 700;
  try{ masterStop(); }catch(_){}
  try{ if(typeof soStop === 'function' && typeof SO !== 'undefined' && SO.on) soStop(); }catch(_){}
  try{ const bs = $('btnBetaStop'); if(bs) bs.click(); }catch(_){}
  try{ stopCam(); }catch(_){}
  clearInterval(wiggleTimer); wiggleTimer = null; clearTimeout(stitchTimer);
  betaFx = null;
  /* close every tab */
  document.querySelectorAll('.tab-toggle[data-target]').forEach(btn => {
    const t = $(btn.dataset.target); if(t) t.hidden = true;
    const c = btn.closest('.tab-card'); if(c) c.classList.remove('open');
  });
  stereoTabOpen = false; dexpTabOpen = false;
  try{ stopDualSlotLive(); }catch(_){}
  /* every module control back to its default (not Advanced & Debug, profile, community) */
  const keep = el => FORM_SKIP.has(el.id) || el.closest('#advConsoleBody, #acctOverlay, #commPage, #cloudPage, #kiosk');
  document.querySelectorAll('input[id], select[id], textarea[id]').forEach(el => {
    if(el.type === 'file' || keep(el)) return;
    if(el.tagName === 'SELECT'){ let i = [...el.options].findIndex(o => o.defaultSelected); el.selectedIndex = i < 0 ? 0 : i; }
    else if(el.type === 'checkbox' || el.type === 'radio') el.checked = el.defaultChecked;
    else el.value = el.defaultValue;
  });
  applyLook('portrait');
  try{ if(window.__blend){ const F = window.__blend.FB; F.slots.A = F.slots.B = null; F.outSrc = null; ['fbThumbA', 'fbThumbB'].forEach(id => { const c = $(id); if(c) c.getContext('2d').clearRect(0, 0, c.width, c.height); }); } }catch(_){}
  const quiet = new Set(['fbT', 'stereoWindow','stZoom','stPanX','stPanY','dexpMix','dexpThresh','dexpAX','dexpAY','dexpAZ','dexpAR','dexpBX','dexpBY','dexpBZ','dexpBR']);
  document.querySelectorAll('input[type=range][id]').forEach(el => { if(!keep(el) && !quiet.has(el.id)) try{ el.dispatchEvent(new Event('input', {bubbles: true})); }catch(_){} });
  try{ $('btnPosterGap').textContent = '▯ Gap: OFF'; $('btnPosterGap').classList.remove('active'); $('stripChoiceBar').querySelectorAll('button').forEach(b => b.classList.toggle('active', +b.dataset.strips === 1)); $('stripBar').hidden = true; }catch(_){}
  try{ renderPanoFrames(); }catch(_){}
  /* clear every picture the modules hold (after the controls: some of them rebuild a picture) */
  clearTimeout(cutRun.t); clearTimeout(stitchTimer); clearInterval(wiggleTimer); wiggleTimer = null;
  src = null; last = null; lastSrcRef = null; lastArgs = null; posterStrips = []; posterOverview = null;
  panoFrames = []; stereoL = stereoR = null; dexpA = dexpB = null; cutOriginal = null; cutEdits = null;
  ['slotL','slotR','slotDexpA','slotDexpB'].forEach(id => { const e = $(id); if(e) e.classList.remove('loaded'); });
  try{ drawThumb('cvStereoL', null); drawThumb('cvStereoR', null); drawThumbContain('cvDexpA', null); drawThumbContain('cvDexpB', null); }catch(_){}
  $('ghostOverlay').hidden = true;
  /* view */
  rot = 0; mirror = false; sidewaysBanner = false; selectedStrips = 1; activeStripIdx = 0; posterGap = false;
  currentZoom = 100; cropCx = cropCy = 0.5; canvasMode = false; canvasW = canvasH = 1;
  $('zoomSlider').value = 100;
  $('cutInfo').textContent = '';
  try{ cutEditSync(); }catch(_){}
  /* empty stage */
  blank(); last = null; updBurn(); updPrint(); updTabDots();
  document.querySelectorAll('.tab-dot').forEach(d => d.classList.remove('on'));
  $('info').textContent = 'Fresh start. Take or load a photo.';
  $('aboutOverlay').hidden = true;
  try{ acctSettingsSoon(); }catch(_){}
  try{ updEmptyArt(); }catch(_){}
  try{ window.scrollTo(0, 0); }catch(_){}
  try{ allModsOff(); setTimeout(() => { allModsOff(); src = null; last = null; blank(); try{ modSwSync(); updEmptyArt(); }catch(_){} }, 750); }catch(_){}
  try{ sessionClear(); }catch(_){}
  log('Reset: fresh start (theme, profile and Roll kept).', 'ok');
}
let resetArm = 0;
/* Dec 9: one pop-up for every "are you sure?" (no browser dialogs: unreliable in Bluefy) */
function fotiAsk(title, text, choices){
  $('fotiAskT').textContent = title; $('fotiAskT').hidden = !title; $('fotiAskP').textContent = text || ''; $('fotiAskP').hidden = !text;
  const box = $('fotiAskBtns'); box.innerHTML = '';
  choices.forEach(([label, fn, cls], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.className = 'pill ' + (cls || (i ? '' : 'primary'));
    b.addEventListener('click', () => { $('fotiAsk').hidden = true; if(fn) fn(); }); box.appendChild(b); });
  $('fotiAsk').hidden = false;
}
$('btnReset').addEventListener('click', () => { void resetArm; fotiAsk('↺ Fresh start?', 'Clears the picture and every mod setting. Your theme, profile and Camera Roll stay.', [['↺ Fresh start', appReset, 'danger'], ['Cancel']]); });
$('btnAboutReset').addEventListener('click', appReset);

function lumToMono(lum, w, h, yOff){
  const br = +$('br').value * 2.55, ct = +$('ct').value * 2.55, gm = +$('gm').value, t = +$('th').value;
  const cf = (259 * (ct + 255)) / (255 * (259 - ct));
  const g = new Float32Array(w * h);
  for(let i = 0; i < g.length; i++){
    let v = lum[i] + br;
    v = cf * (v - 128) + 128;
    v = v < 0 ? 0 : v > 255 ? 255 : v;
    g[i] = 255 * Math.pow(v / 255, 1 / gm);
  }
  const m = ditherGrayToMono(g, w, h, $('mode').value, t, +$('sf').value, yOff || 0, 1);
  if($('invert').checked) for(let i = 0; i < m.length; i++) m[i] ^= 1;
  return m;
}
function canvasLum(cv){
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  const lum = new Float32Array(cv.width * cv.height);
  for(let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = 0.299*d[j] + 0.587*d[j+1] + 0.114*d[j+2];
  return lum;
}

async function makeSink(jobId, segRows){
  if($('printerModel').value === 'm02x'){
    const flip = $('rot180').checked;
    await m02xWrite(m02xHeader());
    let total = 0; const t0 = performance.now();
    return {
      async push(mono, w, h){
        if(streamAbort) return;
        const m = flip ? rot180Mono(mono) : mono;
        for(let y0 = 0; y0 < h; y0 += 255){
          if(streamAbort) return;
          await m02xWrite(m02xBlock(m, w, y0, Math.min(255, h - y0), h));
          /* V1.8.0: never run more than ~600 rows ahead of the paper (M02X prints ~80 rows/s) */
          const ahead = total + y0 + Math.min(255, h - y0) - (performance.now() - t0) / 1000 * 70;
          if(ahead > 600 && !streamAbort) await sleep((ahead - 600) / 70 * 1000);
        }
        heatAdd(monoDots(m, 0, m.length));
        total += h;
      },
      async end(){ await m02xEndJob(total); }
    };
  }
  let parts = [], n = 0;
  const flush = async () => {
    if(!n || streamAbort) return;
    const m = new Uint8Array(n * 384); let o = 0;
    for(const p of parts){ m.set(p, o); o += p.length; }
    const h = n; parts = []; n = 0;
    await curDriver().printBitmap(m, 384, h, jobId);
  };
  return {
    async push(mono, w, h){ parts.push(mono); n += h; if(n >= segRows) await flush(); },
    async end(){ await flush(); }
  };
}

async function panicStop(){
  masterStop();
  try{
    if(dev && dev.gatt && dev.gatt.connected && m02xChar && $('printerModel').value === 'm02x'){
      const rst = new Uint8Array([0x1B,0x40]);
      for(let k = 0; k < 2; k++){
        await BT.write(m02xChar, rst, {urgent: true, within: 400});
        await sleep(60);
      }
    }
  }catch(_){}
  log('EMERGENCY STOP: reset sent, disconnecting.','err');
  disconnect();
}
$('btnPanic').addEventListener('click', panicStop);

async function printOpticContinuous(){
  const cm = opticLenCm();
  if(!cm){ log('Optical: enter a total length in cm first.','err'); return; }
  if(!printerReady()){ log('Optical: connect the printer first.','err'); return; }
  if(isPrintingSessionActive || overheated){ log('Optical: printer busy or overheated.','err'); return; }
  const H = Math.round(cm * 80), fit = $('opticFit').value, P = opticParams(), model = $('printerModel').value;
  const {yMap} = opticMapping(fit, H);
  const BAND = 192;
  const jobId = sessionOpen(); opticAbort = false;
  try{
    const sink = await makeSink(jobId, Infinity);
    const starts = []; for(let y0 = 0; y0 < H; y0 += BAND) starts.push(y0);
    if(model === 'm02x' && $('rot180').checked) starts.reverse();
    log('Optical continuous: '+cm+' cm = '+H+' rows ('+fit+')','ok');
    let done = 0;
    for(const y0 of starts){
      if(opticAbort || streamAbort) break;
      const rows = Math.min(BAND, H - y0);
      const cv = opticRowsCanvas(P, y0, rows, fit, H);   /* V1.8.1: same rows as preview + export (fade included) */
      const mono = lumToMono(canvasLum(cv), W, rows, y0);
      await sink.push(mono, W, rows);
      done += rows;
      $('info').textContent = 'Optical print '+Math.round(done * 100 / H)+'% · '+(done / 80).toFixed(0)+' / '+cm+' cm';
      await sleep(0);
    }
    await sink.end();
    log(opticAbort || streamAbort ? 'Optical print stopped early ('+(done/80).toFixed(0)+' cm)' : 'Optical print complete','ok');
  }catch(e){ log('Optical print failed: '+errStr(e),'err'); }
  finally{ sessionClose(); }
}

