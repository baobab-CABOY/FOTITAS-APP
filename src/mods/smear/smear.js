'use strict';
/* ---------- 4. Time smear: record once, then re-render any effect from the same recording ---------- */
const SM = {frames: null};
const SM_LABEL = {strobe: 'Strobe', trailsD: 'Dark trails', trailsL: 'Light trails', finish: 'Photo-finish', melt: 'Melt', wave: 'Wave melt', longexp: 'Long exposure', slices: 'Time slices', radial: 'Time ripple'};
function smPix(f){ return f.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, f.width, f.height).data; }
function smBg(frames){
  const n = Math.min(9, frames.length), N = frames[0].width * frames[0].height * 4, ds = [];
  for(let i = 0; i < n; i++) ds.push(smPix(frames[Math.round(i * (frames.length - 1) / Math.max(1, n - 1))]));
  const out = new Uint8ClampedArray(N), a = new Array(n);
  for(let p = 0; p < N; p++){ if((p & 3) === 3){ out[p] = 255; continue; } for(let i = 0; i < n; i++) a[i] = ds[i][p]; a.sort((x, y) => x - y); out[p] = a[n >> 1]; }
  return out;
}
/* strobe: the still background (median of the clip) + the moving things stamped at 7 moments */
function smStrobe(frames, thr){
  const Wd = frames[0].width, Ht = frames[0].height, bg = smBg(frames), out = new Uint8ClampedArray(bg), G = 7, F = frames.length;
  for(let g = 0; g < G; g++){
    const d = smPix(frames[Math.round(g * (F - 1) / (G - 1))]);
    for(let p = 0; p < out.length; p += 4){
      const df = Math.max(Math.abs(d[p] - bg[p]), Math.abs(d[p + 1] - bg[p + 1]), Math.abs(d[p + 2] - bg[p + 2]));
      if(df > thr){ const al = Math.min(1, (df - thr) / thr); for(let k = 0; k < 3; k++) out[p + k] = out[p + k] * (1 - al) + d[p + k] * al; }
    }
  }
  const c = mk(Wd, Ht); const id = c.getContext('2d').createImageData(Wd, Ht); id.data.set(out); c.getContext('2d').putImageData(id, 0, 0); return c;
}
/* trails: keep the darkest (or lightest) value each pixel ever had */
function smTrails(frames, dark){
  const c = mk(frames[0].width, frames[0].height), x = c.getContext('2d'); x.drawImage(frames[0], 0, 0);
  x.globalCompositeOperation = dark ? 'darken' : 'lighten'; frames.forEach(f => x.drawImage(f, 0, 0)); return c;
}
/* photo-finish: only the centre column of each frame, laid side by side = time runs left to right */
function smFinish(frames){
  const Wd = frames[0].width, Ht = frames[0].height, c = mk(384, Ht), x = c.getContext('2d'), F = frames.length, cx = Math.floor(Wd / 2);
  for(let px = 0; px < 384; px++) x.drawImage(frames[Math.min(F - 1, Math.floor(px * F / 384))], cx, 0, 1, Ht, px, 0, 1, Ht);
  return c;
}
function smear(frames, mode){
  const F = frames.length, Wd = frames[0].width, Ht = frames[0].height, c = mk(Wd, Ht), x = c.getContext('2d');
  for(let py = 0; py < Ht; py++){
    let t = py / (Ht - 1); if(mode === 'wave') t = .5 + .5 * Math.sin(t * Math.PI * 4);
    x.drawImage(frames[Math.max(0, Math.min(F - 1, Math.round(t * (F - 1))))], 0, py, Wd, 1, 0, py, Wd, 1);
  }
  return c;
}
function smRender(){ hdDraw(smRender0); }
function smRender0(){
  if(!SM.frames || SM.frames.length < 2){ msg('Record a clip first.'); return; }
  const m = $('ssMode').value, f = SM.frames; let c;
  if(m === 'strobe') c = smStrobe(f, +$('ssSens').value);
  else if(m === 'trailsD') c = smTrails(f, true); else if(m === 'trailsL') c = smTrails(f, false);
  else if(m === 'finish') c = smFinish(f); else if(m === 'longexp') c = smLong(f); else if(m === 'slices') c = smSlices(f); else if(m === 'radial') c = smRadial(f); else c = smear(f, m);
  const o = mk(384, Math.round(c.height * 384 / c.width)), ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(c, 0, 0, o.width, o.height);
  send(o, 'Time smear · ' + SM_LABEL[m]);
}
const slitRun = guard('Time smear', async () => {
  const dur = +$('ssDur').value, fine = hdOn(), F = Math.min(fine ? 72 : 96, Math.round(dur * 12)), fw = fine ? 512 : 320, fh = fw * 3 / 4, frames = [];   /* HD on while recording: bigger frames, a few less (memory) */
  await runCam(async () => {
    if(!(await countdown(3, 'get ready'))) return;
    const t0 = performance.now();
    for(let i = 0; i < F; i++){
      if(!stream || B.abort) return;
      setLiveCountdown('● ' + Math.max(0, dur - (performance.now() - t0) / 1000).toFixed(1) + 's');
      const c = grabFrameCanvas(false); if(c){ const d = mk(fw, fh); cover(d.getContext('2d'), c, 0, 0, fw, fh); frames.push(d); }
      await sleep(Math.max(0, t0 + (i + 1) * dur * 1000 / F - performance.now()));
    }
    setLiveCountdown(null);
    if(frames.length > 1){ SM.frames = frames; smRender(); msg('Recorded ' + frames.length + ' frames. Change the effect below: no need to record again.'); }
  });
});
