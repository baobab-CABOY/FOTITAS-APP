'use strict';
/* ---------- Creative Pipeline & Unified Frame Stamp Rendering ---------- */
const W = 384;
const KERNELS = {
  fs:[[1,0,7/16],[-1,1,3/16],[0,1,5/16],[1,1,1/16]],
  atk:[[1,0,1/8],[2,0,1/8],[-1,1,1/8],[0,1,1/8],[1,1,1/8],[0,2,1/8]],
  stucki:[[1,0,8/42],[2,0,4/42],[-2,1,2/42],[-1,1,4/42],[0,1,8/42],[1,1,4/42],[2,1,2/42],[-2,2,1/42],[-1,2,2/42],[0,2,4/42],[1,2,2/42],[2,2,1/42]]
};
const BAYER = (() => {
  let m = [0], n = 1;
  while(n < 8){
    const nm = new Array(4*n*n);
    for(let y = 0; y < n; y++) for(let x = 0; x < n; x++){
      const v = m[y*n+x];
      nm[y*2*n+x] = 4*v; nm[y*2*n+x+n] = 4*v+2; nm[(y+n)*2*n+x] = 4*v+3; nm[(y+n)*2*n+x+n] = 4*v+1;
    }
    m = nm; n *= 2;
  }
  return m;
})();
const ASCII_RAMP = ' .:-=+*#%@';

const view = $('view'), vid = $('vid'), vidWrap = $('vidWrap'), slitCv = $('slitCv'), work = document.createElement('canvas');
const DESKTOP = typeof matchMedia === 'function' && matchMedia('(pointer:fine)').matches && !matchMedia('(pointer:coarse)').matches && !/iPhone|iPad|Android/i.test(navigator.userAgent);
if(DESKTOP) document.documentElement.classList.add('desktop');
let betaFx = null;   /* live effect hook (BETA lab ASCII): canvas -> canvas */
let src = null, rot = 0, mirror = false, facing = 'environment', stream = null, last = null, raf = 0, lastUrl = null;
let slitActive = false, slitRaf = 0, slitPos = 0, slitAccum = null, slitDirOsc = 1, scanMode = 'once';
let posterStrips = [], activeStripIdx = 0, selectedStrips = 1, sidewaysBanner = false;
let currentZoom = 100, cropCx = 0.5, cropCy = 0.5, lastSrcRef = null, lastArgs = null, nextSrcMod = null;
/* V1.6.0 Canvas: canvasW / canvasH = share of the (zoomed) frame kept across / down. 1 = whole. */
let canvasMode = false, canvasW = 1, canvasH = 1;
const CANVAS_MIN = 0.15;
const PRINT_MAX_ROWS = 24000;   /* Dec 9b: ~3 m; was 3600 with a frame and 8000 without (banners stopped midway) */
let currentLookKey = 'portrait', lookCustom = false;
function updSplitDots(){ const bm = (src && src.mod === 'beta' && src.bm) || '', mp = {dotStkSheet: 'sticker', dotReceipt: 'receipt', dotSmear: 'smear', dotAscii: 'ascii', dotSketch: 'sketch', dotHaiku: 'haiku', dotMorph: 'morph', dotDoodle: 'doodle'};
  Object.entries(mp).forEach(([d, k]) => { const e = $(d); if(e) e.classList.toggle('on', bm === k || (betaFx && $('betaMod') && $('betaMod').value === k)); });
  const fm = $('dotMirror'); if(fm) fm.classList.toggle('on', !!betaFx && $('tabMirrorCard') && $('tabMirrorCard').classList.contains('open')); }
function updTabDots(){ try{ updSplitDots(); }catch(_){}
  const m = (src && src.mod) || '';
  const on = {dotStereo: m === 'stereo', dotDexp: m === 'dexp', dotPoster: selectedStrips > 1 || !!posterGap, dotStrip: !stripSaved && (selectedStrips > 1 || !!posterGap), dotFrame: $('frame').value !== 'none' || !!$('caption').value.trim() || !!getStampText(), dotZine: m === 'zine', dotOptic: m === 'optic', dotPixel: m === 'pixel',
    dotWeird: m === 'weird' || (slitActive && scanMode === 'weird'), dotPano: m === 'fresco', dotBeta: m === 'beta', dotBlend: m === 'blend', dotBooth: m === 'booth' || m === 'scan'};
  for(const id in on){ const e = $(id); if(e) e.classList.toggle('on', !!on[id]); }
}

window.addEventListener('resize', fitView);

function syncSoftSliderVisibility(){
  const m = $('mode').value;
  $('softRow').hidden = (m !== 'soft');
}

function schedule(){ cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }

function blank(){
  view.width = W; view.height = 240;
  const c = view.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0,0,W,240);
  c.fillStyle = '#666'; c.font = '14px monospace'; c.textAlign = 'center';
  c.fillText('Live / Booth / Stereo / Double Exp / Mural', W/2, 124);
  last = null;
  applyZoom();
}

function getStampText(){
  const opt = $('stampOpt').value;
  const cap = $('caption').value.trim();
  const d = new Date();
  const yyyy = d.getFullYear(), mm = String(d.getMonth()+1).padStart(2,'0'), dd = String(d.getDate()).padStart(2,'0');
  const hh = String(d.getHours()).padStart(2,'0'), mi = String(d.getMinutes()).padStart(2,'0');
  if(opt === 'date') return cap ? `${cap} · ${yyyy}.${mm}.${dd}` : `${yyyy}.${mm}.${dd}`;
  if(opt === 'datetime') return cap ? `${cap} · ${yyyy}.${mm}.${dd} ${hh}:${mi}` : `${yyyy}.${mm}.${dd} ${hh}:${mi}`;
  if(opt === 'sign') return cap;
  return '';
}

/* ditherGrayToMono with optional dotScale (1 = 1px dot, 2 = 2x2 dot cell, 3 = 3x3 dot cell) */
function ditherGrayToMono(g, w, h, mode, t, sfVal, yOff, dotScale){
  if(mode === 'off') mode = 'fs';   /* Off look has no dither of its own; print fallback */
  yOff = yOff || 0;
  dotScale = Math.max(1, Math.round(dotScale || 1));   /* V1.7.3: whole dots only (fractional = NaN reads) */
  const mono = new Uint8Array(w * h);

  if(dotScale > 1){
    const gw = Math.max(1, Math.ceil(w / dotScale));
    const gh = Math.max(1, Math.ceil(h / dotScale));
    const coarse = new Float32Array(gw * gh);
    for(let gy = 0; gy < gh; gy++){
      for(let gx = 0; gx < gw; gx++){
        let sum = 0, cnt = 0;
        for(let dy = 0; dy < dotScale; dy++){
          for(let dx = 0; dx < dotScale; dx++){
            const sx = gx * dotScale + dx, sy = gy * dotScale + dy;
            if(sx < w && sy < h){ sum += g[sy * w + sx]; cnt++; }
          }
        }
        coarse[gy * gw + gx] = cnt ? (sum / cnt) : 255;
      }
    }
    const subMono = ditherGrayToMono(coarse, gw, gh, mode, t, sfVal, Math.floor(yOff / dotScale), 1);
    for(let y = 0; y < h; y++){
      const sy = Math.min(gh - 1, Math.floor(y / dotScale));
      for(let x = 0; x < w; x++){
        const sx = Math.min(gw - 1, Math.floor(x / dotScale));
        mono[y * w + x] = subMono[sy * gw + sx];
      }
    }
    return mono;
  }

  if(mode === 'gameboy'){
    const scale = 3, gw = Math.floor(w / scale), gh = Math.floor(h / scale);
    const small = new Float32Array(gw * gh);
    for(let gy = 0; gy < gh; gy++){
      for(let gx = 0; gx < gw; gx++){
        let sum = 0, cnt = 0;
        for(let dy = 0; dy < scale; dy++) for(let dx = 0; dx < scale; dx++){
          const sx = gx*scale + dx, sy = gy*scale + dy;
          if(sx < w && sy < h){ sum += g[sy*w + sx]; cnt++; }
        }
        const avg = (sum / cnt) + (128 - t);
        small[gy*gw + gx] = avg < 64 ? 0 : avg < 128 ? 85 : avg < 192 ? 170 : 255;
      }
    }
    for(let y = 0; y < h; y++){
      for(let x = 0; x < w; x++){
        const gx = Math.min(gw - 1, Math.floor(x / scale));
        const gy = Math.min(gh - 1, Math.floor(y / scale));
        const val = small[gy*gw + gx];
        const b = (BAYER[((y+yOff)&7)*8 + (x&7)] + 0.5) * 4;
        mono[y*w + x] = val < b ? 1 : 0;
      }
    }
    return mono;
  }

  if(mode === 'halftone'){
    const freq = 0.92;
    for(let y = 0; y < h; y++){
      for(let x = 0; x < w; x++){
        const yy = y + yOff;
        const u = x * 0.866 - yy * 0.5;
        const v = x * 0.5 + yy * 0.866;
        const spot = (Math.sin(u * freq) * Math.sin(v * freq) + 1) * 127.5;
        const lum = g[y*w + x] + (128 - t);
        mono[y*w + x] = lum < spot ? 1 : 0;
      }
    }
    return mono;
  }

  if(mode === 'lines'){
    const pitch = 4;
    for(let y = 0; y < h; y++){
      const phase = Math.abs(((y + yOff) % pitch) - (pitch - 1) / 2) / (pitch / 2);
      for(let x = 0; x < w; x++){
        const lum = Math.max(0, Math.min(255, g[y*w + x] + (128 - t)));
        const darkness = 1 - lum / 255;
        mono[y*w + x] = darkness > phase * 0.95 ? 1 : 0;
      }
    }
    return mono;
  }

  if(mode === 'ascii'){
    /* Dec 9: the old ASCII mod lives here now: letter sets, your words, size 1–24 (1–4 = fine dithering at that cell size),
       and the zoom makes the letters bigger (it magnifies the ASCII) */
    const zf = Math.max(1, (typeof currentZoom === 'number' ? currentZoom : 100) / 100);
    const fs0 = Math.max(1, +(($('asciiSize') || {}).value || 8)), fs = Math.max(1, Math.round(fs0 * zf)), gp = Math.max(0, +(($('asciiGap') || {}).value || 0));
    const aset = ($('asciiSet') || {}).value || 'classic';
    if(fs < 2){   /* Dec 9b: only size 1 dithers; 2–4 stay letters (tiny texture), no jump to blocks */
      const cols = Math.max(1, Math.floor(w / fs)), rows = Math.max(1, Math.floor(h / fs)), gg = new Float32Array(cols * rows);
      for(let r = 0; r < rows; r++) for(let c = 0; c < cols; c++){ let sm = 0, n = 0; for(let dy = 0; dy < fs; dy++) for(let dx = 0; dx < fs; dx++){ sm += g[(r * fs + dy) * w + c * fs + dx]; n++; } gg[r * cols + c] = sm / n + (128 - t); }
      for(let r = 0; r < rows; r++) for(let c = 0; c < cols; c++){ const i = r * cols + c, old = gg[i], nw = old < 128 ? 0 : 255, e = (old - nw) / 8;
        if(!nw) for(let dy = 0; dy < fs; dy++) for(let dx = 0; dx < fs; dx++) mono[(r * fs + dy) * w + c * fs + dx] = 1;
        [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]].forEach(([a, b]) => { const X = c + a, Y = r + b; if(X >= 0 && X < cols && Y < rows) gg[Y * cols + X] += e; }); }
      return mono;
    }
    const RAMPS_L = {classic: ASCII_RAMP, blocks: ' ░▒▓█', binary: '  10', dots: '  ·∘○◉●', hatch: ' .-|/\\x%#', letters: ' IJLTFCVYEZKXRHAGDOQNBWM'};
    const words = ((($('asciiText') || {}).value) || 'FOTITAS ').replace(/\s+/g, ' '); let wk = 0;
    const cw = Math.max(3, Math.round(fs * 0.75) + gp), ch = fs + gp, cols = Math.floor(w / cw), rows = Math.floor(h / ch);
    const ox = Math.floor((w - cols * cw) / 2), oy = Math.floor((h - rows * ch) / 2);
    const ac = document.createElement('canvas'); ac.width = w; ac.height = h;
    const ctx = ac.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#000'; ctx.font = 'bold ' + fs + 'px monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    for(let r = 0; r < rows; r++){
      let line = '';
      for(let c = 0; c < cols; c++){
        let sum = 0, cnt = 0;
        for(let dy = 0; dy < ch; dy++) for(let dx = 0; dx < cw; dx++){
          const sx = ox + c*cw + dx, sy = oy + r*ch + dy;
          if(sx < w && sy < h){ sum += g[sy*w + sx]; cnt++; }
        }
        const lum = Math.max(0, Math.min(255, (sum / cnt) + (128 - t)));
        if(aset === 'words'){ const k2 = words[wk++ % words.length]; if(k2 === ' ' || lum > 240) continue; const sz = Math.max(3, Math.round(fs * (.45 + (1 - lum / 255) * .85))); ctx.font = 'bold ' + sz + 'px monospace'; ctx.fillText(k2, ox + c * cw + cw / 2, oy + r * ch + ch / 2); continue; }
        const RP = RAMPS_L[aset] || ASCII_RAMP, idx = Math.min(RP.length - 1, Math.floor((1 - lum / 255) * RP.length));
        const chr = RP[idx];
        if(chr !== ' ') ctx.fillText(chr, ox + c * cw + cw / 2, oy + r * ch + ch / 2);
      }
    }
    const d = ctx.getImageData(0, 0, w, h).data;
    for(let i = 0; i < w*h; i++) mono[i] = d[i*4] < 160 ? 1 : 0;
    return mono;
  }

  const K = KERNELS[mode];
  const band = 8 + sfVal * 1.2;
  const add = (x,y,e) => { if(x >= 0 && x < w && y < h) g[y*w+x] += e; };
  for(let y = 0; y < h; y++){
    for(let x = 0; x < w; x++){
      const i = y*w + x, old = g[i];
      if(mode === 'soft'){
        let sv = (old - (t - band)) / (2*band); sv = sv < 0 ? 0 : sv > 1 ? 1 : sv; sv = sv*sv*(3 - 2*sv);
        const n = (52.9829189 * ((0.06711056*x + 0.00583715*(y+yOff)) % 1)) % 1;
        mono[i] = sv > n ? 0 : 1; continue;
      }
      if(mode === 'bayer'){
        mono[i] = old < (BAYER[((y+yOff)&7)*8 + (x&7)] + 0.5) * 3.984375 + (t - 128) ? 1 : 0;
        continue;
      }
      const nw = old < t ? 0 : 255, e = old - nw;
      mono[i] = nw === 0 ? 1 : 0;
      for(const k of K) add(x+k[0], y+k[1], e*k[2]);
    }
  }
  return mono;
}

function heartPath(c, x, y, w, h){   /* V1.7.3 heart-shape frame */
  c.beginPath(); c.moveTo(x + w / 2, y + h * 0.28);
  c.bezierCurveTo(x + w * 0.42, y - h * 0.04, x - w * 0.02, y + h * 0.02, x, y + h * 0.32);
  c.bezierCurveTo(x, y + h * 0.6, x + w * 0.38, y + h * 0.78, x + w / 2, y + h);
  c.bezierCurveTo(x + w * 0.62, y + h * 0.78, x + w, y + h * 0.6, x + w, y + h * 0.32);
  c.bezierCurveTo(x + w * 1.02, y + h * 0.02, x + w * 0.58, y - h * 0.04, x + w / 2, y + h * 0.28); c.closePath();
}
/* V1.7.3 Dec 8: kid frames, minimalist faces drawn in a few strokes */
function kidFace(x, cx, cy, r, kind){
  x.save(); x.lineWidth = Math.max(2, r * .14); x.lineCap = 'round'; x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#000';
  const e = r * .36, ey = cy - r * .2;
  if(kind % 4 === 0){ /* grimace: squint eyes + teeth */ x.beginPath(); x.moveTo(cx - e - r * .15, ey - r * .1); x.lineTo(cx - e + r * .15, ey + r * .05); x.moveTo(cx + e + r * .15, ey - r * .1); x.lineTo(cx + e - r * .15, ey + r * .05); x.stroke();
    x.strokeRect(cx - r * .45, cy + r * .2, r * .9, r * .32); x.beginPath(); for(let k = 1; k < 4; k++){ x.moveTo(cx - r * .45 + k * r * .225, cy + r * .2); x.lineTo(cx - r * .45 + k * r * .225, cy + r * .52); } x.stroke(); }
  else if(kind % 4 === 1){ /* tongue out */ x.beginPath(); x.arc(cx - e, ey, r * .1, 0, 7); x.arc(cx + e, ey, r * .1, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - r * .4, cy + r * .25); x.lineTo(cx + r * .4, cy + r * .25); x.stroke(); x.beginPath(); x.arc(cx + r * .1, cy + r * .3, r * .18, 0, Math.PI); x.stroke(); }
  else if(kind % 4 === 2){ /* shock: O mouth, big eyes */ x.beginPath(); x.arc(cx - e, ey, r * .16, 0, 7); x.arc(cx + e, ey, r * .16, 0, 7); x.stroke(); x.beginPath(); x.ellipse(cx, cy + r * .38, r * .16, r * .22, 0, 0, 7); x.stroke(); }
  else { /* zigzag teeth grin */ x.beginPath(); x.arc(cx - e, ey, r * .1, 0, 7); x.arc(cx + e, ey, r * .1, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - r * .5, cy + r * .2); for(let k = 0; k <= 6; k++) x.lineTo(cx - r * .5 + k * r / 6, cy + r * (k % 2 ? .45 : .2)); x.stroke(); }
  x.restore();
}
function drawFrameDeco(x, f, W2, H2, px, py, iw, ih, T, S){
  if(f.startsWith('kid')){ x.save(); x.strokeStyle = '#000'; x.fillStyle = '#000'; x.lineWidth = Math.max(3, T);
    x.strokeRect(px - T / 2, py - T / 2, iw + T, ih + T);
    const r = 15 * S, along = (fn) => { const st = r * 2.6; let k = 0; for(let a = r + 4 * S; a < W2 - r; a += st){ fn(a, r + 5 * S, k++); fn(W2 - a, H2 - r - 5 * S, k++); } for(let b = r * 3.6; b < H2 - r * 3; b += st){ fn(r + 5 * S, b, k++); fn(W2 - r - 5 * S, H2 - b, k++); } };
    if(f === 'kidFaces') along((a, b, k) => kidFace(x, a, b, r, k));
    else if(f === 'kidMonsters') along((a, b, k) => { x.save(); x.lineWidth = Math.max(2, r * .14); x.fillStyle = '#000'; x.beginPath(); x.moveTo(a - r, b + r * .8); x.quadraticCurveTo(a - r, b - r * 1.1, a, b - r); x.quadraticCurveTo(a + r, b - r * 1.1, a + r, b + r * .8); for(let t = 0; t < 4; t++) x.lineTo(a + r - (t + .5) * r / 2, b + (t % 2 ? r * .8 : r * .45)); x.closePath(); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(a + (k % 2 ? 0 : -r * .3), b - r * .25, r * .28, 0, 7); if(!(k % 2)) x.arc(a + r * .3, b - r * .25, r * .28, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(a, b - r * .2, r * .1, 0, 7); x.fill(); x.restore(); });
    else if(f === 'kidClouds'){ x.lineWidth = Math.max(2, T * .7); const R0 = 14 * S; x.beginPath(); for(let a = R0; a < W2; a += R0 * 1.6){ x.moveTo(a + R0, R0 * 1.1); x.arc(a, R0 * 1.1, R0, 0, Math.PI, true); x.moveTo(a + R0, H2 - R0 * 1.1); x.arc(a, H2 - R0 * 1.1, R0, 0, Math.PI); } for(let b = R0 * 2.6; b < H2 - R0 * 2; b += R0 * 1.6){ x.moveTo(R0 * 1.1, b - R0); x.arc(R0 * 1.1, b, R0, -Math.PI / 2, Math.PI / 2, true); x.moveTo(W2 - R0 * 1.1, b - R0); x.arc(W2 - R0 * 1.1, b, R0, -Math.PI / 2, Math.PI / 2); } x.stroke();
      kidFace(x, W2 - 30 * S, 30 * S, 18 * S, 1); }
    else if(f === 'kidCrown'){ const cw = 120 * S, cx0 = W2 / 2, top = 4 * S, h = 30 * S; x.beginPath(); x.moveTo(cx0 - cw / 2, top + h); for(let k = 0; k <= 4; k++) x.lineTo(cx0 - cw / 2 + k * cw / 4, top + (k % 2 ? h * .35 : 0)); x.lineTo(cx0 + cw / 2, top + h); x.closePath(); x.fill();
      for(let k = 0; k < 14; k++){ const a = (k * 97) % (W2 - 30 * S) + 15 * S, b = k % 2 ? H2 - 14 * S : (k % 3 ? 16 * S : H2 / 2); if(Math.abs(a - cx0) < cw / 2 + 10 * S && b < 50 * S) continue; x.save(); x.translate(a, b); x.beginPath(); for(let i = 0; i < 10; i++){ const ang = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 4 * S : 10 * S; x.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } x.fill(); x.restore(); } }
    else if(f === 'kidBubbles'){ x.lineWidth = Math.max(2, T * .6); for(let k = 0; k < 26; k++){ const t = k / 26, per = 2 * (W2 + H2); let d = t * per, a, b; if(d < W2){ a = d; b = 14 * S; } else if((d -= W2) < H2){ a = W2 - 14 * S; b = d; } else if((d -= H2) < W2){ a = W2 - d; b = H2 - 14 * S; } else { a = 14 * S; b = H2 - (d - W2); }
        x.beginPath(); x.arc(a, b, (5 + (k * 7) % 9) * S, 0, 7); x.stroke(); }
      x.save(); x.font = '900 ' + Math.round(22 * S) + 'px Impact,"Arial Black",sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.lineWidth = 5 * S; x.strokeText('WOW!', W2 - 46 * S, 34 * S); x.fillStyle = '#000'; x.fillText('WOW!', W2 - 46 * S, 34 * S); x.restore(); }
    x.restore(); return; }
  x.save(); x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineWidth = T; x.lineJoin = 'round';
  const box = (i) => x.strokeRect(i + T / 2, i + T / 2, W2 - 2 * i - T, H2 - 2 * i - T);
  if(f === 'simple') box(Math.round(4 * S));
  else if(f === 'thick'){ x.lineWidth = T * 2; x.strokeRect(T, T, W2 - 2 * T, H2 - 2 * T); }
  else if(f === 'rounded'){ x.beginPath(); const r = 24 * S; x.roundRect ? x.roundRect(T / 2 + 3 * S, T / 2 + 3 * S, W2 - T - 6 * S, H2 - T - 6 * S, r) : x.rect(T / 2, T / 2, W2 - T, H2 - T); x.stroke(); }
  else if(f === 'double'){ box(Math.round(3 * S)); x.lineWidth = Math.max(1, T / 2); box(Math.round(3 * S) + T * 2 + 2); }
  else if(f === 'dots'){ const st = Math.max(6, T * 2.4); for(let a = st / 2; a < W2; a += st){ x.beginPath(); x.arc(a, st / 2 + 2, T * 0.7, 0, 7); x.arc(a, H2 - st / 2 - 2, T * 0.7, 0, 7); x.fill(); } for(let b = st * 1.5; b < H2 - st; b += st){ x.beginPath(); x.arc(st / 2 + 2, b, T * 0.7, 0, 7); x.arc(W2 - st / 2 - 2, b, T * 0.7, 0, 7); x.fill(); } }
  else if(f === 'stamp'){ const r = 6 * S, st = r * 3; x.beginPath(); x.rect(0, 0, W2, H2); x.rect(r * 1.6, r * 1.6, W2 - r * 3.2, H2 - r * 3.2); x.fill('evenodd');
    x.globalCompositeOperation = 'destination-out'; for(let a = st / 2; a < W2; a += st){ x.beginPath(); x.arc(a, 0, r, 0, 7); x.arc(a, H2, r, 0, 7); x.fill(); } for(let b = st / 2; b < H2; b += st){ x.beginPath(); x.arc(0, b, r, 0, 7); x.arc(W2, b, r, 0, 7); x.fill(); }
    x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, W2, H2); x.globalCompositeOperation = 'source-over'; x.lineWidth = Math.max(1, T / 3); x.strokeRect(px - 4 * S, py - 4 * S, iw + 8 * S, ih + 8 * S); }
  else if(f === 'receipt'){ const z = 9 * S; x.fillStyle = '#000'; x.beginPath(); x.moveTo(0, 0); for(let a = 0; a <= W2; a += z * 2){ x.lineTo(a + z, z); x.lineTo(a + z * 2, 0); } x.closePath(); x.fill();
    x.beginPath(); x.moveTo(0, H2); for(let a = 0; a <= W2; a += z * 2){ x.lineTo(a + z, H2 - z); x.lineTo(a + z * 2, H2); } x.closePath(); x.fill();
    x.setLineDash([5 * S, 4 * S]); x.lineWidth = Math.max(1, 1.5 * S); x.beginPath(); x.moveTo(8 * S, py + ih + 6 * S); x.lineTo(W2 - 8 * S, py + ih + 6 * S); x.stroke(); x.setLineDash([]); }
  else if(f === 'comic'){ x.lineWidth = Math.max(2, T); x.strokeRect(px, py, iw, ih); x.fillRect(px + iw, py + T * 1.2, T * 1.4, ih); x.fillRect(px + T * 1.2, py + ih, iw + T * 0.2, T * 1.4); }
  else if(f === 'heart'){ heartPath(x, px - T / 2, py - T / 2, iw + T, ih + T); x.stroke(); }
  else if(f === 'circle'){ x.beginPath(); x.ellipse(px + iw / 2, py + ih / 2, iw / 2 + T / 2, ih / 2 + T / 2, 0, 0, 7); x.stroke(); }
  else if(f === 'hearts' || f === 'stars'){ const sz = 22 * S, st = sz * 1.35;
    const draw = (cx, cy) => { x.save(); x.translate(cx, cy); const k = sz / 40;
      if(f === 'hearts'){ x.beginPath(); x.moveTo(0, 12 * k); x.bezierCurveTo(-24 * k, -6 * k, -12 * k, -22 * k, 0, -10 * k); x.bezierCurveTo(12 * k, -22 * k, 24 * k, -6 * k, 0, 12 * k); x.fill(); }
      else { x.beginPath(); for(let i = 0; i < 10; i++){ const r = i % 2 ? 7 * k : 17 * k, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); }
      x.restore(); };
    for(let a = st / 2; a < W2; a += st){ draw(a, sz * 0.6); draw(a, H2 - sz * 0.6); } for(let b = st * 1.2; b < H2 - st * 0.8; b += st){ draw(sz * 0.6, b); draw(W2 - sz * 0.6, b); } }
  else if(f === 'tape'){ const tw = 70 * S, th = 22 * S;
    [[px, py, -0.6], [px + iw, py, 0.6], [px, py + ih, 0.6], [px + iw, py + ih, -0.6]].forEach(([cx, cy, a]) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = '#fff'; x.fillRect(-tw / 2, -th / 2, tw, th); x.lineWidth = Math.max(1, 1.5 * S); x.strokeRect(-tw / 2, -th / 2, tw, th);
      x.fillStyle = '#000'; for(let i = -tw / 2 + 6 * S; i < tw / 2; i += 9 * S) x.fillRect(i, -th / 2 + 3 * S, 3 * S, th - 6 * S); x.restore(); }); }
  else if(f === 'torn'){ let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280; const j = 7 * S;
    x.fillStyle = '#fff'; const edge = (ax, ay, bx, by, nx, ny) => { x.beginPath(); x.moveTo(ax - nx * j * 3, ay - ny * j * 3); const n = Math.max(8, Math.round(Math.hypot(bx - ax, by - ay) / (6 * S)));
      for(let i = 0; i <= n; i++){ const t = i / n, d = rnd() * j; x.lineTo(ax + (bx - ax) * t + nx * d, ay + (by - ay) * t + ny * d); } x.lineTo(bx - nx * j * 3, by - ny * j * 3); x.closePath(); x.fill(); };
    edge(px, py, px + iw, py, 0, 1); edge(px, py + ih, px + iw, py + ih, 0, -1); edge(px, py, px, py + ih, 1, 0); edge(px + iw, py, px + iw, py + ih, -1, 0);
    x.lineWidth = Math.max(1, T / 3); x.strokeRect(T / 2, T / 2, W2 - T, H2 - T); }
  x.restore();
}
function composeWithFrame(photoMono, pw, ph, targetW, photoCv){   /* photoCv: colour photo (Off look) → returns {canvas} */
  targetW = targetW || W;
  const frame = $('frame').value;
  const stamp = getStampText();
  const cap = $('caption').value.trim();
  const scaleFactor = targetW / W;

  let padTop = 0, padSide = 0, padBot = 0;
  const tsz = Math.max(8, +(($('frameSize') || {}).value || 13));   /* V1.7.3 text size; the text strip grows with it */
  const tTop0 = ($('framePos') || {}).value === 'top', tSide = ['left', 'right', 'sides'].includes(($('framePos') || {}).value), taS = Math.max(26, Math.round(tsz * 2));   /* V1.8.1: text on the sides */
  if(frame === 'polaroid'){ padTop = 18; padSide = 18; padBot = Math.max(54, Math.round(tsz * 2.6)); if(tSide && (cap || stamp)){ padSide += taS; padBot = 54; } }
  else if(frame === 'ticket'){ padTop = 26; padSide = 22; padBot = Math.max(40, Math.round(tsz * 2.2 + 12)); }
  else if(frame === 'film'){ padTop = 14; padSide = 32; padBot = Math.max(28, Math.round(tsz * 1.9)); }
  else if(stamp || cap){ const ta = Math.max(26, Math.round(tsz * 2)); if(tSide) padSide = ta; else if(tTop0) padTop = ta; else padBot = ta; }   /* Dec 9b: text gets its own strip (never on the picture), above or below, date or not */
  /* V1.7.3 more frames: one margin around the photo, text strip below or above */
  const NEWF = ['simple', 'thick', 'rounded', 'double', 'dots', 'stamp', 'receipt', 'comic', 'circle', 'heart', 'hearts', 'stars', 'tape', 'torn', 'kidFaces', 'kidMonsters', 'kidClouds', 'kidCrown', 'kidBubbles'];
  const thick = Math.max(1, +(($('frameThick') || {}).value || 6)), isNew = NEWF.includes(frame), tTop = ($('framePos') || {}).value === 'top';
  if(isNew){
    const deco = {hearts: 30, stars: 30, stamp: 22, receipt: 18, tape: 22, torn: 18, comic: 14, circle: 16, heart: 16, kidFaces: 40, kidMonsters: 40, kidClouds: 34, kidCrown: 40, kidBubbles: 36}[frame] || 0;
    const m = Math.max(deco, thick * 2 + 8);
    padSide = m; padTop = m; padBot = m + (frame === 'comic' ? thick : 0);
    if(cap || stamp){ const ta = Math.round(tsz * 2.2); if(tSide) padSide += ta; else if(tTop) padTop += ta; else padBot += ta; }
    padSide = padSide; /* scaled below */
  }

  padTop = Math.round(padTop * scaleFactor);
  padSide = Math.round(padSide * scaleFactor);
  padBot = Math.round(padBot * scaleFactor);

  const outW = targetW;
  const innerW = Math.max(16, outW - padSide * 2);
  const innerH = Math.round(ph * (innerW / pw));
  const outH = Math.min(Math.round(PRINT_MAX_ROWS * Math.max(1, scaleFactor)), padTop + innerH + padBot);   /* HD export scales the cap too; print (scale 1) unchanged */

  const fc = document.createElement('canvas');
  fc.width = outW; fc.height = outH;
  const ctx = fc.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, outW, outH);

  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';

  if(frame === 'film'){
    ctx.fillRect(0, 0, outW, outH);
    ctx.fillStyle = '#fff';
    const stepY = Math.max(12, Math.round(26 * scaleFactor));
    for(let y = Math.round(10 * scaleFactor); y < outH - Math.round(12 * scaleFactor); y += stepY){
      ctx.fillRect(Math.round(8 * scaleFactor), y, Math.round(14 * scaleFactor), Math.round(16 * scaleFactor));
      ctx.fillRect(outW - Math.round(22 * scaleFactor), y, Math.round(14 * scaleFactor), Math.round(16 * scaleFactor));
    }
  }

  if(frame === 'ticket'){
    ctx.lineWidth = Math.max(2, 2 * scaleFactor);
    ctx.strokeRect(10 * scaleFactor, 10 * scaleFactor, outW - 20 * scaleFactor, outH - 20 * scaleFactor);
    const tearY = outH - padBot + 8 * scaleFactor;
    ctx.setLineDash([4 * scaleFactor, 4 * scaleFactor]);
    ctx.beginPath(); ctx.moveTo(18 * scaleFactor, tearY); ctx.lineTo(outW - 18 * scaleFactor, tearY); ctx.stroke();
    ctx.setLineDash([]);
  }

  if(frame === 'polaroid'){
    /* thick black outline so the card stands out from the white paper, plus a thin line around the photo */
    const lw = Math.max(5, Math.round(6 * scaleFactor));
    ctx.lineWidth = lw; ctx.strokeRect(lw / 2, lw / 2, outW - lw, outH - lw);
    ctx.lineWidth = Math.max(2, Math.round(2 * scaleFactor));
    ctx.strokeRect(padSide - ctx.lineWidth, padTop - ctx.lineWidth, innerW + ctx.lineWidth * 2, innerH + ctx.lineWidth * 2);
  }

  const T = Math.max(1, Math.round(thick * scaleFactor)), S = scaleFactor;
  if(frame === 'heart'){ ctx.save(); heartPath(ctx, padSide, padTop, innerW, innerH); ctx.clip(); }
  if(frame === 'circle'){ ctx.save(); ctx.beginPath(); ctx.ellipse(padSide + innerW / 2, padTop + innerH / 2, innerW / 2, innerH / 2, 0, 0, Math.PI * 2); ctx.clip(); }
  if(frame === 'rounded'){ ctx.save(); const r = Math.min(innerW, innerH) * 0.12; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(padSide, padTop, innerW, innerH, r) : ctx.rect(padSide, padTop, innerW, innerH); ctx.clip(); }
  if(photoCv){
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photoCv, padSide, padTop, innerW, innerH);
  } else {
    const pc = document.createElement('canvas'); pc.width = pw; pc.height = ph;
    const pid = pc.getContext('2d').createImageData(pw, ph);
    for(let i = 0, j = 0; i < photoMono.length; i++, j += 4){
      const v = photoMono[i] ? 0 : 255;
      pid.data[j] = pid.data[j+1] = pid.data[j+2] = v; pid.data[j+3] = 255;
    }
    pc.getContext('2d').putImageData(pid, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pc, padSide, padTop, innerW, innerH);
  }
  if(frame === 'circle' || frame === 'rounded' || frame === 'heart') ctx.restore();
  if(isNew) drawFrameDeco(ctx, frame, outW, outH, padSide, padTop, innerW, innerH, T, S);

  const displayLabel = stamp || cap || '';
  if(displayLabel && tSide && frame !== 'film' && frame !== 'ticket'){
    ctx.fillStyle = '#000'; const fk = ($('frameFont') || {}).value || 'mono', px = Math.max(8, Math.round(tsz * scaleFactor));
    ctx.font = (typeof LBL_FONTS !== 'undefined' && fk !== 'mono' && LBL_FONTS[fk]) ? LBL_FONTS[fk].replace('{s}', px) : 'bold ' + px + 'px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const pos = $('framePos').value, cx = Math.round(taS * scaleFactor / 2 + 4 * scaleFactor), len = innerH - 8 * scaleFactor;
    const side = (x, a) => { ctx.save(); ctx.translate(x, padTop + innerH / 2); ctx.rotate(a); ctx.fillText(displayLabel, 0, 0, len); ctx.restore(); };
    if(pos === 'left' || pos === 'sides') side(cx, -Math.PI / 2);
    if(pos === 'right' || pos === 'sides') side(outW - cx, Math.PI / 2);
  }
  else if(displayLabel){
    ctx.fillStyle = frame === 'film' ? '#fff' : '#000';
    const fk = ($('frameFont') || {}).value || 'mono', px = Math.max(8, Math.round(tsz * scaleFactor));
    ctx.font = (typeof LBL_FONTS !== 'undefined' && fk !== 'mono' && LBL_FONTS[fk]) ? LBL_FONTS[fk].replace('{s}', px) : 'bold ' + px + 'px monospace';
    const al = ($('frameAlign') || {}).value || 'center';
    /* V1.7.3: vertically centred in the frame's text area (was 12 px above the bottom edge = too low) */
    let top = outH - padBot, bot = outH;
    if(frame === 'ticket'){ top = outH - padBot + 8 * scaleFactor; bot = outH - 10 * scaleFactor; }
    else if(frame === 'polaroid'){ bot = outH - Math.max(5, Math.round(6 * scaleFactor)); }
    else if(isNew){ if(tTop){ top = 0; bot = padTop - Math.round(4 * S); } else { top = padTop + innerH + Math.round(4 * S); bot = outH - Math.round(Math.min(padSide, 30 * S) * 0.6); } }
    else if(frame !== 'film' && tTop){ top = 0; bot = padTop; }
    ctx.textBaseline = 'middle'; ctx.textAlign = frame === 'none' && !padBot && !padTop ? 'right' : al;
    const m = (frame === 'film' ? 34 : frame === 'none' ? 10 : 24) * scaleFactor;
    const tx = ctx.textAlign === 'left' ? m : ctx.textAlign === 'right' ? outW - m : outW / 2;
    if(frame === 'none' && !padBot && !padTop){ ctx.textBaseline = 'alphabetic'; ctx.fillText(displayLabel, outW - 10 * scaleFactor, outH - 8 * scaleFactor, outW - 20 * scaleFactor); }
    else ctx.fillText(displayLabel, tx, (top + bot) / 2, outW - m * 2);
  }
  if(photoCv) return {canvas: fc};

  const outId = ctx.getImageData(0, 0, outW, outH).data;
  const outMono = new Uint8Array(outW * outH);
  const inv = $('invert').checked;
  for(let i = 0; i < outMono.length; i++){
    const black = outId[i*4] < 128 ? 1 : 0;
    outMono[i] = inv ? (black ^ 1) : black;
  }
  return {mono: outMono, w: outW, h: outH};
}

function renderBitmapToView(imgObj, tagNote, disp, ov){
  lastArgs = [imgObj, tagNote, disp, ov];
  if(labelOn() && !ov) imgObj = labelFit(imgObj, !!(imgObj && imgObj.fromDraw));
  const printObj = imgObj;
  if(imgObj && imgObj.labelFit && imgObj.view){ imgObj = Object.assign({labelFit: true}, imgObj.view); }
  else if(imgObj && imgObj.labelFit && imgObj.W && imgObj.W < imgObj.w){ const W = imgObj.W, x0 = (imgObj.w - W) >> 1, mm = new Uint8Array(W * imgObj.h); for(let y = 0; y < imgObj.h; y++) mm.set(imgObj.mono.subarray(y * imgObj.w + x0, y * imgObj.w + x0 + W), y * W); imgObj = {mono: mm, w: W, h: imgObj.h, labelFit: true}; }
  const dsrc = ov || imgObj;
  const w = dsrc.w, h = dsrc.h, m = dsrc.mono;
  /* disp = true: bitmap is printed sideways (rotated 90° CW); show it upright */
  const vw = imgObj.color ? imgObj.color.width : (disp ? h : w), vh = imgObj.color ? imgObj.color.height : (disp ? w : h);
  let full = document.createElement('canvas'); full.width = vw; full.height = vh;
  const fctx = full.getContext('2d');
  const outId = fctx.createImageData(vw, vh), d = outId.data;
  if(imgObj.color){ /* Off look: original colours */ }
  else if(!disp){
    for(let i = 0; i < w*h; i++){
      const j = i * 4, v = m[i] ? 0 : 255;
      d[j] = d[j+1] = d[j+2] = v; d[j+3] = 255;
    }
  } else {
    for(let py = 0; py < h; py++) for(let px = 0; px < w; px++){
      const j = ((w - 1 - px) * vw + py) * 4, v = m[py * w + px] ? 0 : 255;
      d[j] = d[j+1] = d[j+2] = v; d[j+3] = 255;
    }
  }
  if(imgObj.color){ full = imgObj.color; }
  else fctx.putImageData(outId, 0, 0);
  if(viewRaw && !stream && !ov && !disp && src && !betaFx){ try{ full = drawRegionColor(vw, vh, cropRect()); }catch(_){} }   /* V1.7.3: filter OFF = see the original photo (prints stay 1-bit) */
  if(ov){
    const sw = imgObj.w, n = ov.n, g = ov.gap || 0, st = sw + g;
    fctx.fillStyle = '#9ca3af';
    for(let i = 1; i < n; i++){
      const a0 = i * st - g, gw = Math.max(1, g);
      if(disp) fctx.fillRect(0, a0, vw, gw); else fctx.fillRect(a0, 0, gw, vh);
    }
    fctx.strokeStyle = '#ec4899'; fctx.lineWidth = Math.max(3, Math.round(Math.max(vw, vh) / 400));
    if(disp) fctx.strokeRect(1.5, activeStripIdx * st + 1.5, vw - 3, sw - 3);
    else fctx.strokeRect(activeStripIdx * st + 1.5, 1.5, sw - 3, vh - 3);
  }
  /* Preview: halve step by step (box-like averaging) so downscaled dither stays smooth, never a noisy skip-sample */
  if(viewOnlyZoom() && currentZoom > 100){
    /* Fresco view zoom: show a window of the finished print (crisp dots), the print itself is untouched */
    const z = currentZoom / 100, hFill = vw * stageMaxH() / Math.max(1, stageW());
    let cw = Math.max(1, Math.round(vw / z)), ch = Math.max(1, Math.round(vh / z));
    if(vh > hFill * 1.05){   /* V1.8.3: a tall strip (Optical, long prints) gets wider as you zoom, until it fills the stage; then it looks closer. View only. */
      const r = (vh / z) / hFill; if(r >= 1){ cw = vw; ch = Math.round(vh / z); } else { cw = Math.max(1, Math.round(vw * r)); ch = Math.max(1, Math.round(hFill * r)); } }
    const sx = Math.round(Math.min(vw - cw, Math.max(0, lookX * vw - cw / 2))), sy = Math.round(Math.min(vh - ch, Math.max(0, lookY * vh - ch / 2)));
    const cc = document.createElement('canvas'); cc.width = cw; cc.height = ch;
    const cx = cc.getContext('2d'); cx.imageSmoothingEnabled = false; cx.drawImage(full, sx, sy, cw, ch, 0, 0, cw, ch);
    full = cc;
  }
  const fitS = Math.min(stageW() / full.width, stageMaxH() / full.height);
  const target = Math.max(1, Math.round(full.width * Math.min(1, fitS) * Math.min(2, window.devicePixelRatio || 1)));
  let cur = full;
  while(cur.width > target * 1.5){
    const nx = document.createElement('canvas');
    nx.width = Math.max(1, Math.ceil(cur.width / 2)); nx.height = Math.max(1, Math.ceil(cur.height / 2));
    const c2 = nx.getContext('2d'); c2.imageSmoothingEnabled = true; c2.imageSmoothingQuality = 'high';
    c2.drawImage(cur, 0, 0, nx.width, nx.height); cur = nx;
  }
  view.width = cur.width; view.height = cur.height;
  view.getContext('2d').drawImage(cur, 0, 0);
  view.style.imageRendering = imgObj.color ? 'auto' : '';   /* colour photo (Off look) must stay smooth */
  last = printObj && printObj.labelFit ? printObj : imgObj;
  applyZoom();
  updBurn();
  updPrint();
  updTabDots();
  $('info').textContent = imgObj.w+' × '+imgObj.h+' px · '+Math.round(imgObj.h/8)+' mm'
    + (disp ? ' · sideways' : '') + (currentZoom > 100 ? (viewOnlyZoom() ? ' · view ' : ' · crop ')+Math.round(currentZoom)+'%' : '') + (canvasAllowed() && (canvasW < 0.999 || canvasH < 0.999) ? ' · canvas '+Math.round(canvasW*100)+'×'+Math.round(canvasH*100)+'%' : '') + (tagNote ? ' · '+tagNote : '');
}

/* ---- Source access: mip chain keeps the original at full resolution and avoids aliasing when downscaling ---- */
function srcMip(level){
  if(!src.mips) src.mips = [src.el];
  while(src.mips.length <= level){
    const p = src.mips[src.mips.length - 1];
    const pw = p.naturalWidth || p.width, ph = p.naturalHeight || p.height;
    const c = document.createElement('canvas');
    c.width = Math.max(1, pw >> 1); c.height = Math.max(1, ph >> 1);
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(p, 0, 0, c.width, c.height);
    src.mips.push(c);
  }
  return src.mips[level];
}
/* "View frame" = original after user rotation + mirror (what you see). Crop & strips are cut in this frame. */
function viewDims(){ const o = rot % 2 === 1; return {vw: o ? src.h : src.w, vh: o ? src.w : src.h}; }
/* View-frame rectangle -> bounding box in untouched SOURCE space (undoes mirror + rotation). */
function srcBoxFor(reg){
  const {vw, vh} = viewDims();
  const th = -rot * Math.PI / 2, cs = Math.round(Math.cos(th)), sn = Math.round(Math.sin(th));
  let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18;
  for(const [px, py] of [[reg.x, reg.y],[reg.x + reg.w, reg.y],[reg.x, reg.y + reg.h],[reg.x + reg.w, reg.y + reg.h]]){
    let rx = px - vw/2; const ry = py - vh/2;
    if(mirror) rx = -rx;
    const qx = rx * cs - ry * sn, qy = rx * sn + ry * cs;
    const sx = qx + src.w/2, sy = qy + src.h/2;
    x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
  }
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(src.w, x1); y1 = Math.min(src.h, y1);
  return {x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0)};
}

/* Gray values of a view-frame region, drawn straight from the untouched original into targetW×targetH.
   Banner (sideways) mode rotates the region 90° CW so the long side runs along the roll.
   Fresco sources are composed on demand from the ORIGINAL frames, so every zoom / strip keeps full detail. */
function computeGrayForSize(targetW, targetH, reg){
  const extra = sidewaysBanner ? 1 : 0;
  const s = extra ? targetW / reg.h : targetW / reg.w;
  const odd = rot % 2 === 1;
  let S = {w: src.w, h: src.h}, R = reg, img;
  if(src.layers){
    const bb = srcBoxFor(reg);
    img = composeFresco(bb, s);
    S = {w: bb.w, h: bb.h};
    R = {x: 0, y: 0, w: odd ? bb.h : bb.w, h: odd ? bb.w : bb.h};
  } else {
    let lvl = 0, k = s;
    while(k < 0.5 && lvl < 10){ k *= 2; lvl++; }
    img = lvl ? srcMip(lvl) : src.el;
  }
  const vw = odd ? S.h : S.w, vh = odd ? S.w : S.h;
  const tCv = document.createElement('canvas'); tCv.width = targetW; tCv.height = targetH;
  const c = tCv.getContext('2d', {willReadFrequently:true});
  c.fillStyle = '#fff'; c.fillRect(0, 0, targetW, targetH);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.save();
  c.translate(targetW/2, targetH/2);
  c.rotate(extra * Math.PI / 2);
  c.scale(s, s);
  c.translate(-(R.x + R.w/2), -(R.y + R.h/2));
  c.translate(vw/2, vh/2);
  if(mirror) c.scale(-1, 1);
  c.rotate(rot * Math.PI / 2);
  c.drawImage(img, -S.w/2, -S.h/2, S.w, S.h);
  c.restore();

  const id = c.getImageData(0, 0, targetW, targetH), d = id.data, g = new Float32Array(targetW * targetH);
  const byp = !!(src && src.bypass), br = byp ? 0 : +$('br').value * 2.55, ct = byp ? 0 : +$('ct').value * 2.55, gm = byp ? 1 : +$('gm').value;   /* V1.8.1: Shader Lab output skips the Look */
  const cf = (259 * (ct + 255)) / (255 * (259 - ct));
  for(let i = 0, j = 0; i < g.length; i++, j += 4){
    let v = 0.299*d[j] + 0.587*d[j+1] + 0.114*d[j+2] + br;
    v = cf * (v - 128) + 128;
    v = v < 0 ? 0 : v > 255 ? 255 : v;
    g[i] = 255 * Math.pow(v / 255, 1 / gm);
  }
  if(!byp) lookExtras(g, targetW, targetH);
  { const lk = byp ? 0 : lighterNow(); if(lk > 0){ const e = 1 / (1 + 1.6 * lk), lift = 0.22 * lk; for(let i = 0; i < g.length; i++){ let v = 255 * Math.pow(Math.max(0, Math.min(255, g[i])) / 255, e); g[i] = v + (255 - v) * lift; } } }   /* V1.8.3 Lighter: a tone curve before the dots (was: thinning dots after) */
  return g;
}
/* V1.8.1 Look: sharpen, open shadows, save highlights, vignette (on the grey picture, before the dither) */
function lookExtras(g, w, h){
  const sh = +(($('lkSharp') || {}).value || 0) / 100, lo = +(($('lkShadow') || {}).value || 0) / 100, hi = +(($('lkHigh') || {}).value || 0) / 100, vg = +(($('lkVig') || {}).value || 0) / 100;
  if(lo || hi){ for(let i = 0; i < g.length; i++){ let v = g[i] / 255; if(lo) v += lo * 0.6 * v * (1 - v) * (1 - v) * 2.2; if(hi) v -= hi * 0.6 * v * v * (1 - v) * 2.2; g[i] = v < 0 ? 0 : v > 1 ? 255 : v * 255; } }
  if(sh && w > 2 && h > 2){ const o = Float32Array.from(g), k = sh * 1.6;
    for(let y = 1; y < h - 1; y++) for(let x = 1, i = y * w + 1; x < w - 1; x++, i++){ const b = (o[i - 1] + o[i + 1] + o[i - w] + o[i + w] + o[i]) / 5, v = o[i] + k * (o[i] - b); g[i] = v < 0 ? 0 : v > 255 ? 255 : v; } }
  if(vg){ const cx = w / 2, cy = h / 2, R = Math.hypot(cx, cy);
    for(let y = 0; y < h; y++) for(let x = 0, i = y * w; x < w; x++, i++){ const r = Math.hypot(x - cx, y - cy) / R, f = Math.max(0, (r - 0.45) / 0.55); const e = f * f * Math.abs(vg); g[i] = vg > 0 ? g[i] * (1 - 0.85 * e) : g[i] + (255 - g[i]) * 0.85 * e; } }
}

/* One tile = one printed piece, always cut from the original region and filtered AFTER cutting.
   Aspect ratio is kept: output is W wide, height follows the region's shape (no stretching). */
function renderTile(reg, scale){
  const extra = sidewaysBanner;
  const across = extra ? reg.h : reg.w, along = extra ? reg.w : reg.h;
  const sc = W / across;
  let th = Math.max(8, Math.round(along * sc));
  let r = reg;
  if(th > PRINT_MAX_ROWS){
    log('Print longer than ' + PRINT_MAX_ROWS + ' rows (3 m): end cut.','err');
    th = PRINT_MAX_ROWS;
    const al = PRINT_MAX_ROWS / sc;
    r = extra ? {x: reg.x, y: reg.y, w: al, h: reg.h} : {x: reg.x, y: reg.y, w: reg.w, h: al};
  }
  const byp = !!(src && src.bypass), mode = byp ? 'soft' : $('mode').value, t = byp ? 128 : +$('th').value, sf = byp ? 0 : +$('sf').value;
  if(scale <= 1){
    const g = computeGrayForSize(W, th, r);
    return {mono: ditherGrayToMono(g, W, th, mode, t, sf, 0, 1), w: W, h: th};
  }
  const hw = W * scale, hh = th * scale;
  const g = computeGrayForSize(hw, hh, r);
  const hm = ditherGrayToMono(g, hw, hh, mode, t, sf, 0, scale);
  const hc = document.createElement('canvas'); hc.width = hw; hc.height = hh;
  const hid = hc.getContext('2d').createImageData(hw, hh);
  for(let i = 0, j = 0; i < hm.length; i++, j += 4){
    const v = hm[i] ? 0 : 255;
    hid.data[j] = hid.data[j+1] = hid.data[j+2] = v; hid.data[j+3] = 255;
  }
  hc.getContext('2d').putImageData(hid, 0, 0);
  const sc2 = document.createElement('canvas'); sc2.width = W; sc2.height = th;
  const sctx = sc2.getContext('2d');
  sctx.imageSmoothingEnabled = false;
  sctx.drawImage(hc, 0, 0, W, th);
  const sd = sctx.getImageData(0, 0, W, th).data;
  const sm = new Uint8Array(W * th);
  for(let i = 0; i < sm.length; i++) sm[i] = sd[i*4] < 128 ? 1 : 0;
  return {mono: sm, w: W, h: th};
}

/* Poster strips: split the (cropped) original region first, then dither each piece.
   vertical   = N pieces side by side (poster is N paper-widths wide)
   horizontal = N bands of the image at normal size, one after the other */
let posterOverview = null, posterGap = false;
function buildPosterStrips(R, numStrips){
  posterStrips = [];
  posterOverview = null;
  if(activeStripIdx >= numStrips) activeStripIdx = 0;
  const bar = $('stripBar');
  const scaleOpt = +$('posterScaleMode').value || 1;
  const scaleBadge = scaleOpt === 1 ? '1× Res' : scaleOpt === 2 ? '2× Fine' : '3× Micro';
  const N = Math.max(1, numStrips | 0);
  $('posterDims').textContent = `${N}× · ${$('posterRes').value === 'sd' ? 'SD' : scaleBadge}${posterGap ? ' · gap' : ''}`;

  if(N === 1){
    activeStripIdx = 0;
    bar.hidden = true;
    const t = renderTile(R, scaleOpt);
    return composeWithFrame(t.mono, t.w, t.h, W);
  }

  const extra = sidewaysBanner, inv = $('invert').checked;
  /* Paper gap: the joint between two strips can't be printed (paper margin). The image runs on behind it, so the
     4 mm (32 dots) under each joint is SKIPPED, never printed as white. Virtual poster = N strips + (N-1) gaps. */
  const GAP = posterGap ? 32 : 0, VW = N * W + (N - 1) * GAP;
  const sd = $('posterRes').value === 'sd';
  const across = extra ? R.h : R.w;
  if(!sd){
    for(let i = 0; i < N; i++){
      const off = across * i * (W + GAP) / VW, len = across * W / VW;
      const reg = extra ? {x: R.x, y: R.y + off, w: R.w, h: len} : {x: R.x + off, y: R.y, w: len, h: R.h};
      const t = renderTile(reg, scaleOpt);
      if(inv) for(let k = 0; k < t.mono.length; k++) t.mono[k] ^= 1;
      posterStrips.push(t);
    }
  } else {
    /* SD: the look is applied once at single-strip size, then enlarged (nearest neighbour) and cut */
    const base = renderTile(R, 1), k = VW / W;
    if(inv) for(let q = 0; q < base.mono.length; q++) base.mono[q] ^= 1;
    let VL = Math.round(base.h * k);
    if(VL > 8000){ log('SD poster strips capped at 8000 rows (100 cm) each.', 'err'); VL = 8000; }
    const bxs = new Int32Array(VW); for(let x = 0; x < VW; x++) bxs[x] = Math.min(W - 1, Math.floor(x / k));
    for(let i = 0; i < N; i++){
      const s0 = i * (W + GAP), x0 = extra ? VW - s0 - W : s0, m = new Uint8Array(W * VL);
      for(let y = 0; y < VL; y++){
        const row = Math.min(base.h - 1, Math.floor(y / k)) * W, o = y * W;
        for(let x = 0; x < W; x++) m[o + x] = base.mono[row + bxs[x0 + x]];
      }
      posterStrips.push({mono: m, w: W, h: VL});
    }
  }

  /* Overview: whole poster side by side, so the full image is always visible */
  const oh = Math.max(...posterStrips.map(t => t.h)), ow = VW;
  const om = new Uint8Array(ow * oh);
  posterStrips.forEach((t, i) => {
    const col = extra ? (N - 1 - i) : i;
    for(let y = 0; y < t.h; y++) om.set(t.mono.subarray(y * W, (y + 1) * W), y * ow + col * (W + GAP));
  });
  posterOverview = {mono: om, w: ow, h: oh, n: N, gap: GAP};

  bar.hidden = false;
  bar.innerHTML = '';
  posterStrips.forEach((_, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pill' + (idx === activeStripIdx ? ' active' : '');
    b.textContent = String(idx + 1); b.title = `Print strip ${idx+1} of ${N}`;
    b.addEventListener('click', () => pickPosterStrip(idx));
    bar.appendChild(b);
  });
  return posterStrips[activeStripIdx];
}

function pickPosterStrip(idx){
  if(!posterOverview || !posterStrips[idx]) return;
  const N = posterStrips.length;
  activeStripIdx = idx;
  $('stripBar').querySelectorAll('button').forEach((el, k) => el.classList.toggle('active', k === idx));
  renderBitmapToView(posterStrips[idx], `Strip ${idx+1}/${N} · ready to print`, sidewaysBanner, posterOverview);
  updBurn(); updPrint();
}
/* tap a strip on the preview to choose it */
view.addEventListener('click', e => {
  const a = lastArgs, ov = a && a[3];
  if(!ov || !ov.n || ov.n < 2) return;
  const r = view.getBoundingClientRect(), disp = a[2];
  const f = disp ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
  const pos = f * ov.w, idx = Math.max(0, Math.min(ov.n - 1, Math.floor(pos / (a[0].w + (ov.gap || 0)))));
  pickPosterStrip(idx);
});

/* Colour copy of a view-frame region, no filter (Off look) */
function drawRegionColor(targetW, targetH, reg){
  const s = targetW / reg.w, odd = rot % 2 === 1;
  let S = {w: src.w, h: src.h}, R = reg, img;
  if(src.layers){
    const bb = srcBoxFor(reg);
    img = composeFresco(bb, s);
    S = {w: bb.w, h: bb.h};
    R = {x: 0, y: 0, w: odd ? bb.h : bb.w, h: odd ? bb.w : bb.h};
  } else {
    let lvl = 0, k = s;
    while(k < 0.5 && lvl < 10){ k *= 2; lvl++; }
    img = lvl ? srcMip(lvl) : src.el;
  }
  const vw = odd ? S.h : S.w, vh = odd ? S.w : S.h;
  const cv = document.createElement('canvas'); cv.width = targetW; cv.height = targetH;
  const c = cv.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, targetW, targetH);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.save();
  c.translate(targetW / 2, targetH / 2);
  c.scale(s, s);
  c.translate(-(R.x + R.w / 2), -(R.y + R.h / 2));
  c.translate(vw / 2, vh / 2);
  if(mirror) c.scale(-1, 1);
  c.rotate(rot * Math.PI / 2);
  c.drawImage(img, -S.w / 2, -S.h / 2, S.w, S.h);
  c.restore();
  return cv;
}
function offAdjust(cv){
  const br = +$('br').value * 2.55, ct = +$('ct').value * 2.55, gm = +$('gm').value || 1, inv = $('invert').checked;
  if(!br && !ct && Math.abs(gm - 1) < 0.001 && !inv) return cv;
  const cf = (259 * (ct + 255)) / (255 * (259 - ct)), lut = new Uint8ClampedArray(256);
  for(let v0 = 0; v0 < 256; v0++){
    let v = cf * (v0 + br - 128) + 128; v = v < 0 ? 0 : v > 255 ? 255 : v;
    v = 255 * Math.pow(v / 255, 1 / gm); lut[v0] = inv ? 255 - v : v;
  }
  const x = cv.getContext('2d', {willReadFrequently: true}), id = x.getImageData(0, 0, cv.width, cv.height), d = id.data;
  for(let j = 0; j < d.length; j += 4){ d[j] = lut[d[j]]; d[j+1] = lut[d[j+1]]; d[j+2] = lut[d[j+2]]; }
  x.putImageData(id, 0, 0); return cv;
}
function drawOff(){
  const sr = rot, sb = sidewaysBanner;
  let cv;
  try{
    if(src.pano && rot === 3) rot = 0;   /* vertical fresco: show it upright */
    sidewaysBanner = false;
    const R = cropRect();
    const cap = Math.min(1, Math.sqrt(16e6 / Math.max(1, R.w * R.h)), 8192 / Math.max(R.w, R.h));
    cv = drawRegionColor(Math.max(1, Math.round(R.w * cap)), Math.max(1, Math.round(R.h * cap)), R);
  } finally { rot = sr; sidewaysBanner = sb; }
  /* Off = no dither filter, but brightness / contrast / gamma / invert, frame and caption still apply (in colour) */
  cv = offAdjust(cv);
  if($('frame').value !== 'none' || getStampText() || $('caption').value.trim()) cv = composeWithFrame(null, cv.width, cv.height, cv.width, cv).canvas;
  /* basic 1-bit copy so Print still works */
  const pw = W, ph = Math.min(PRINT_MAX_ROWS, Math.max(8, Math.round(cv.height * W / cv.width)));
  const sm = document.createElement('canvas'); sm.width = pw; sm.height = ph;
  const sx = sm.getContext('2d', {willReadFrequently: true});
  sx.fillStyle = '#fff'; sx.fillRect(0, 0, pw, ph); sx.imageSmoothingQuality = 'high'; sx.drawImage(cv, 0, 0, pw, ph);
  const d = sx.getImageData(0, 0, pw, ph).data, g = new Float32Array(pw * ph);
  for(let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = 0.299 * d[j] + 0.587 * d[j+1] + 0.114 * d[j+2];
  renderBitmapToView({mono: ditherGrayToMono(g, pw, ph, 'fs', 128, +$('sf').value, 0, 1), w: pw, h: ph, color: cv}, 'Original colors ' + cv.width + '×' + cv.height + ' (Save exports this)', false, null);
}

function drawFx(){
  let R = cropRect(); const z = currentZoom / 100, vz = betaFx.viewZoom && z > 1.001;
  if(vz) R = {x: R.x + R.w / 2 - R.w * z / 2, y: R.y + R.h / 2 - R.h * z / 2, w: R.w * z, h: R.h * z};   /* Dec 8: in ASCII the zoom magnifies the result, it does not re-crop the photo */
  const k = Math.min(1, 900 / Math.max(R.w, R.h));
  const cv = drawRegionColor(Math.max(1, Math.round(R.w * k)), Math.max(1, Math.round(R.h * k)), R);
  let out = betaFx(cv);
  if(vz){ const ow = out.width, oh = out.height, cw = ow / z, ch = oh / z, o2 = document.createElement('canvas'); o2.width = ow; o2.height = Math.round(oh); const x2 = o2.getContext('2d'); x2.imageSmoothingEnabled = false; x2.drawImage(out, (ow - cw) / 2, (oh - ch) / 2, cw, ch, 0, 0, ow, oh); out = o2; }
  const w = out.width, h = out.height;
  const d = out.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, w, h).data, mono = new Uint8Array(w * h);
  for(let i = 0, j = 0; i < mono.length; i++, j += 4) mono[i] = (0.299 * d[j] + 0.587 * d[j+1] + 0.114 * d[j+2]) < 128 ? 1 : 0;
  renderBitmapToView({mono, w, h}, 'Live effect (zoom and options rebuild it)', false, null);
}
function draw(){
  ['br','ct','gm','th','sf'].forEach(k => { $(k+'v').textContent = $(k).value; });
  $('offNote').hidden = $('mode').value !== 'off';
  syncSoftSliderVisibility();
  if(!src) return;
  if(src.mod === 'banner' && (!sidewaysBanner || rot)){ sidewaysBanner = true; rot = 0; }   /* V1.8.0: a banner always prints the long way */
  if(src !== lastSrcRef){
    frameNew();
    lastSrcRef = src;
  }
  clampCrop();
  if(betaFx && !src.pano){
    try{ drawFx(); return; }catch(e){ log('Live effect failed: ' + (e && e.message || e), 'err'); betaFx = null; }
  }
  if($('mode').value === 'off' && !(src && src.bypass)){ drawOff(); return; }
  const chosen = buildPosterStrips(cropRect(), selectedStrips); if(chosen) chosen.fromDraw = true;
  renderBitmapToView(chosen, (selectedStrips > 1 ? 'Strip '+(activeStripIdx+1)+'/'+selectedStrips+' selected' : '') + (sidewaysBanner ? ' Sideways' : ''), sidewaysBanner, posterOverview);
}

/* ---------- Export PNG & Save to Roll ---------- */
/* V1.6.0 HD export: the same crop and look, rendered at the photo's own resolution (up to 3200 px across, 24 MP).
   Frame / caption scale with it. Printing is unchanged (always 384 px). */
function renderHD(maxW){
  if(!src || betaFx) return null;
  const R = cropRect(), extra = sidewaysBanner;
  const across = extra ? R.h : R.w, along = extra ? R.w : R.h;
  let HW = Math.max(W, Math.min(maxW || 3200, Math.round(across)));
  let hh = Math.max(8, Math.round(along * HW / across));
  if(HW * hh > 24e6){ const k = Math.sqrt(24e6 / (HW * hh)); HW = Math.max(W, Math.round(HW * k)); hh = Math.max(8, Math.round(hh * k)); }
  if($('mode').value === 'off' && !(src && src.bypass)){   /* Off look: the colour crop at full size, with frame / caption */
    let cv = drawRegionColor(HW, hh, R);
    if($('frame').value !== 'none' || getStampText() || $('caption').value.trim()) cv = composeWithFrame(null, cv.width, cv.height, cv.width, cv).canvas || cv;
    return {color: cv, w: cv.width, h: cv.height};
  }
  const g = computeGrayForSize(HW, hh, R);
  /* V1.7.3: dither every pixel of the big image (was: printer-sized dots blown up by a fractional factor = blank white) */
  let mono = ditherGrayToMono(g, HW, hh, $('mode').value, +$('th').value, +$('sf').value, 0, 1), w = HW, h = hh;
  if($('frame').value !== 'none' || getStampText() || $('caption').value.trim()){
    const f = composeWithFrame(mono, HW, hh, HW); mono = f.mono; w = f.w; h = f.h;   /* frame applies invert */
  } else if($('invert').checked) for(let i = 0; i < mono.length; i++) mono[i] ^= 1;
  return {mono, w, h};
}
function isTouchDevice(){ try{ return matchMedia('(pointer:coarse)').matches; }catch(_){ return false; } }
function exportCurrentImage(hd){
  if(!last) return;
  const {sc, tag} = exportCanvas(hd);
  exportBlob(sc, tag);
}
/* V1.8.0: a long Optical strip exports at full length (owner: export was only a short part). Cap 300 cm for memory. */
function exportCanvas(hd){
  let sc, tag = '';
  if(src && src.opticLong && opticLenCm() > 0){ try{ return {sc: opticFullCanvas(), tag: '-optical-'+Math.min(opticLenCm(), 300)+'cm'}; }catch(e){ log('Full-length Optical export failed: '+errStr(e), 'err'); } }
  if(hd === true){
    let r = null;
    try{ r = renderHD(); }catch(e){ log('HD export failed: '+errStr(e)+'. Exporting printer size.', 'err'); }
    if(r && r.color && r.w > last.w){ sc = r.color; tag = '-HD'; }
    else if(r && r.mono && r.w > last.w){
      sc = document.createElement('canvas'); sc.width = r.w; sc.height = r.h;
      const x = sc.getContext('2d'), id = x.createImageData(r.w, r.h);
      for(let i = 0, j = 0; i < r.mono.length; i++, j += 4){ const v = r.mono[i] ? 0 : 255; id.data[j] = id.data[j+1] = id.data[j+2] = v; id.data[j+3] = 255; }
      x.putImageData(id, 0, 0); tag = '-HD';
    }
    else log(betaFx ? 'HD: live effects export at printer size.' : 'HD: the original is not bigger than the print. Exporting printer size.', 'ok');
  }
  if(sc){ /* HD canvas ready */ }
  else if(last.color){ sc = last.color; }
  else {
    sc = document.createElement('canvas');
    sc.width = last.w; sc.height = last.h;
    const id = sc.getContext('2d').createImageData(last.w, last.h);
    for(let i = 0, j = 0; i < last.mono.length; i++, j += 4){
      const v = last.mono[i] ? 0 : 255;
      id.data[j] = id.data[j+1] = id.data[j+2] = v; id.data[j+3] = 255;
    }
    sc.getContext('2d').putImageData(id, 0, 0);
  }
  return {sc, tag};
}
function exportBlob(sc, tag){
  sc.toBlob(async blob => {
    if(!blob) return;
    const fname = `fotitas${tag}-${Date.now()}.png`;
    const file = new File([blob], fname, {type: 'image/png'});
    if(isTouchDevice() && navigator.canShare && navigator.canShare({files: [file]})){   /* V1.7.3: computers just download */
      try{
        await navigator.share({files: [file], title: 'FOTITAS'});
        log('Exported / Shared PNG ('+sc.width+'×'+sc.height+')','ok');
        return;
      }catch(e){
        if(e && e.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    log('Exported PNG ('+sc.width+'×'+sc.height+')','ok');
  }, 'image/png');
}
$('btnSave').addEventListener('click', () => { if(!last) return; $('exportMenu').hidden = !$('exportMenu').hidden; });
$('btnExportSD').addEventListener('click', () => { $('exportMenu').hidden = true; exportCurrentImage(false); });
$('btnExportHD').addEventListener('click', () => { $('exportMenu').hidden = true; exportCurrentImage(true); });

$('btnSaveRoll').addEventListener('click', () => {
  if(!last) return;
  saveToHistory(last);
  const btn = $('btnSaveRoll');
  const orig = btn.innerHTML;
  btn.innerHTML = '✓ Saved!';
  setTimeout(() => { btn.innerHTML = orig; }, 1100);
  log('Saved bitmap to Roll ('+last.w+'×'+last.h+')','ok');
});

