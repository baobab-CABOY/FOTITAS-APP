'use strict';
/* ---------- Fresco (multi-photo stitch, rendered on demand from the original frames) ---------- */
let panoFrames = [];

function frameStats(f){
  if(f._stat) return f._stat;
  const sw = 64, sh = Math.max(8, Math.round(64 * f.height / f.width));
  const c = document.createElement('canvas'); c.width = sw; c.height = sh;
  const x = c.getContext('2d'); x.drawImage(f, 0, 0, sw, sh);
  const d = x.getImageData(0, 0, sw, sh).data;
  let sum = 0, sq = 0; const n = sw * sh;
  for(let i = 0; i < d.length; i += 4){ const l = 0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2]; sum += l; sq += l*l; }
  const mean = sum / n;
  f._stat = {mean, std: Math.sqrt(Math.max(1, sq / n - mean * mean))};
  return f._stat;
}

function renderPanoFrames(){
  const ov = +$('panoOverlap').value || 25;
  const exp = +$('panoExp').value;
  $('povOverlap').textContent = ov + '%';
  $('povExp').textContent = exp + '%';
  $('povVig').textContent = $('panoVig').value + '%';
  updFrescoStatus();

  const box = $('panoFrameList');
  box.innerHTML = '';
  if(!panoFrames.length){
    box.textContent = 'No frames yet.';
    return;
  }
  panoFrames.forEach((f, i) => {
    const cell = document.createElement('div');
    cell.style.cssText = 'display:inline-flex;flex-direction:column;align-items:center;gap:2px;margin:2px;padding:3px;border:1.5px solid var(--line);border-radius:6px;background:var(--bg);vertical-align:top';
    const th = document.createElement('canvas');
    const tw = Math.max(24, Math.round(44 * f.width / f.height));
    th.width = tw; th.height = 44; th.style.cssText = 'display:block;border-radius:2px;background:#000';
    th.getContext('2d').drawImage(f, 0, 0, tw, 44);
    const lab = document.createElement('span'); lab.textContent = '#' + (i + 1); lab.style.fontWeight = '700';
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:2px';
    const mk = (txt, title, fn, dis) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.title = title; b.disabled = !!dis;
      b.style.cssText = 'min-height:24px;width:26px;padding:0;font-size:12px;flex:0 0 26px;box-shadow:1px 1px 0 var(--line)';
      b.addEventListener('click', fn); return b;
    };
    row.appendChild(mk('◀', 'Move earlier', () => moveFrame(i, -1), i === 0));
    row.appendChild(mk('▶', 'Move later', () => moveFrame(i, 1), i === panoFrames.length - 1));
    row.appendChild(mk('✕', 'Remove this frame', () => removeFrame(i)));
    const row2 = document.createElement('div'); row2.style.cssText = 'display:flex;gap:2px';
    const horiz = $('panoDir').value === 'horizontal';
    /* cross = up/down for a horizontal mural (left/right for vertical); along = more / less overlap */
    row2.appendChild(mk(horiz ? '↑' : '←', 'Nudge this photo', () => nudgeFrame(i, 0, -0.01)));
    row2.appendChild(mk(horiz ? '↓' : '→', 'Nudge this photo', () => nudgeFrame(i, 0, 0.01)));
    row2.appendChild(mk('‹', 'More overlap with the previous photo', () => nudgeFrame(i, -0.01, 0), i === 0));
    row2.appendChild(mk('›', 'Less overlap with the previous photo', () => nudgeFrame(i, 0.01, 0), i === 0));
    cell.appendChild(th); cell.appendChild(lab); cell.appendChild(row); cell.appendChild(row2);
    box.appendChild(cell);
  });
}
function nudgeFrame(i, da, dc){
  const f = panoFrames[i]; if(!f) return;
  f._ax = Math.max(-0.5, Math.min(0.5, (f._ax || 0) + da)); f._cx = Math.max(-0.3, Math.min(0.3, (f._cx || 0) + dc));
  stitchSoon();
}
/* Auto-align: each photo against the previous one, on small edge maps (robust to exposure), searching overlap and cross shift */
function autoAlignMural(){
  const n = panoFrames.length; if(n < 2){ log('Auto-align needs 2 photos or more.', 'err'); return; }
  const horiz = $('panoDir').value === 'horizontal', ovPct = (+$('panoOverlap').value || 25) / 100;
  const B = 120, base = horiz ? panoFrames[0].height : panoFrames[0].width;
  const edges = f => {
    const w = horiz ? Math.max(8, Math.round(B * f.width / f.height)) : B, h = horiz ? B : Math.max(8, Math.round(B * f.height / f.width));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(f, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h), e = new Float32Array(w * h);
    for(let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = 0.299 * d[j] + 0.587 * d[j+1] + 0.114 * d[j+2];
    for(let y = 1; y < h - 1; y++) for(let xx = 1; xx < w - 1; xx++){ const i = y * w + xx; e[i] = Math.abs(g[i+1] - g[i-1]) + Math.abs(g[i+w] - g[i-w]); }
    return {w, h, e, len: horiz ? w : h};
  };
  const at = (E, a, c) => horiz ? E.e[c * E.w + a] : E.e[a * E.w + c];
  let prev = edges(panoFrames[0]); panoFrames[0]._ax = 0; panoFrames[0]._cx = panoFrames[0]._cx || 0;
  let found = 0;
  for(let i = 1; i < n; i++){
    const cur = edges(panoFrames[i]);
    const step = Math.max(2, Math.round(prev.len * (1 - ovPct)));
    let best = Infinity, bA = 0, bC = 0;
    const RA = Math.round(B * 0.18), RC = Math.round(B * 0.1);
    for(let da = -RA; da <= RA; da++){
      const off = step + da; if(off < 4 || off > prev.len - 6) continue;
      for(let dc = -RC; dc <= RC; dc++){
        let sum = 0, cnt = 0;
        for(let a = off; a < prev.len; a += 2){ const a2 = a - off; if(a2 >= cur.len) break;
          for(let c = 2; c < B - 2; c += 2){ const c2 = c - dc; if(c2 < 1 || c2 >= B - 1) continue; sum += Math.abs(at(prev, a, c) - at(cur, a2, c2)); cnt++; } }
        if(cnt < 60) continue;
        const sc = sum / cnt; if(sc < best){ best = sc; bA = da; bC = dc; }
      }
    }
    if(best < Infinity){ found++; panoFrames[i]._ax = bA / B; panoFrames[i]._cx = (panoFrames[i-1]._cx || 0) + bC / B; }
    prev = cur;
  }
  renderPanoFrames(); stitchPanorama(false, true);
  log(`Mural auto-align: ${found} of ${n - 1} joins matched. Nudge by hand if one looks off.`, found ? 'ok' : 'err');
}
function moveFrame(i, dir){
  const j = i + dir;
  if(j < 0 || j >= panoFrames.length) return;
  [panoFrames[i], panoFrames[j]] = [panoFrames[j], panoFrames[i]];
  renderPanoFrames();
  stitchPanorama(false, true);
}
function removeFrame(i){
  panoFrames.splice(i, 1);
  renderPanoFrames();
  if(panoFrames.length) stitchPanorama(false, true);
  else $('btnPanoClear').click();
}

const FR_MAXROWS = 40000;   /* technical safety cap only (~500 cm), not a paper setting */
const FR_BUDGET_HD = 48e6;   /* total frame pixels kept in memory (about 190 MB of canvas) */
const FR_RES = {sd: {max: 1280, budget: 20e6}, hd: {max: 4096, budget: FR_BUDGET_HD}};
const frRes = () => FR_RES[$('panoRes') && $('panoRes').value] || FR_RES.sd;
let FR_BUDGET = FR_RES.sd.budget;
function frescoLayout(frames, horiz, ovPct){
  const base = horiz ? frames[0].height : frames[0].width;
  const dims = frames.map(f => horiz
    ? {w: Math.max(40, Math.round(base * f.width / f.height)), h: base}
    : {w: base, h: Math.max(40, Math.round(base * f.height / f.width))});
  const pos = []; let cur = 0, tot = 0;
  dims.forEach((d, i) => {
    if(i > 0){ const p = dims[i-1]; cur += Math.max(20, Math.round((horiz ? p.w : p.h) * (1 - ovPct) + (frames[i]._ax || 0) * base)); }
    pos.push(cur); tot = Math.max(tot, cur + (horiz ? d.w : d.h));
  });
  /* V1.6.0 cross nudges: keep only the band every photo covers (no white edges) */
  const offs = frames.map(f => Math.round((f._cx || 0) * base)), oMax = Math.max(...offs), oMin = Math.min(...offs);
  const cross = offs.map(o => o - oMax), band = Math.max(40, base - (oMax - oMin));
  const pw = horiz ? tot : band, ph = horiz ? band : tot;
  const rows = Math.round(Math.max(pw, ph) / Math.min(pw, ph) * 384);   /* printed length in rows (384 px wide) */
  return {base, dims, pos, cross, tot, pw, ph, rows, cm: rows / 80};
}
function updFrescoStatus(){
  const el = $('panoBadge'); if(!el) return;
  if(!panoFrames.length){ el.textContent = 'No frames yet'; el.classList.remove('bad'); return; }
  const lay = frescoLayout(panoFrames, $('panoDir').value === 'horizontal', (+$('panoOverlap').value || 25) / 100);
  const px = panoFrames.reduce((a, f) => a + f.width * f.height, 0);
  el.textContent = `${panoFrames.length} frame${panoFrames.length > 1 ? 's' : ''} · ${lay.cm.toFixed(0)} cm of paper · memory ${Math.round(px / FR_BUDGET * 100)}%`;
  el.classList.toggle('bad', lay.rows > FR_MAXROWS);
}

function addPanoCanvas(cv, batch){
  const cw0 = cv.naturalWidth || cv.width, ch0 = cv.naturalHeight || cv.height, RS = frRes();
  FR_BUDGET = RS.budget;
  const used = panoFrames.reduce((a, f) => a + f.width * f.height, 0), memLeft = memRoom() / 4;
  if(memLeft < 1.5e6){ memDenied('another Mural frame'); return false; }
  const left = Math.min(FR_BUDGET - used, memLeft);
  if(left < 1.5e6){ log('Mural memory is full (' + Math.round(used / 1e6) + ' MP). Remove a frame first.', 'err'); return false; }
  /* near-native resolution; only the phone-safe ceiling (4096 px) and the shared memory budget limit it */
  const psc = Math.min(1, RS.max / Math.max(cw0, ch0), Math.sqrt(left / (cw0 * ch0)));
  const norm = document.createElement('canvas');
  norm.width = Math.max(1, Math.round(cw0 * psc)); norm.height = Math.max(1, Math.round(ch0 * psc));
  { const nx = norm.getContext('2d'); nx.imageSmoothingQuality = 'high'; nx.drawImage(cv, 0, 0, norm.width, norm.height); }
  const lay = frescoLayout(panoFrames.concat([norm]), $('panoDir').value === 'horizontal', (+$('panoOverlap').value || 25) / 100);
  if(lay.rows > FR_MAXROWS){
    log(`This frame would make the mural ${lay.cm.toFixed(0)} cm, too long for the app to hold in memory. Not added.`, 'err');
    return false;
  }
  panoFrames.push(norm);
  renderPanoFrames();
  if(batch) stitchSoon(); else stitchPanorama(false);
  return true;
}

async function snapPanoFrame(){
  if(!stream){
    const ok = await startCam(false, true);
    if(!ok) return;
  }
  triggerFlash();
  const snap = grabFrameCanvas(true);
  if(snap){
    addPanoCanvas(snap);
    log(`Mural frame #${panoFrames.length} snapped`, 'ok');
  }
}

/* Renders box (stitched coordinates) at k px per unit from the ORIGINAL frames:
   exposure-matched, feathered over the overlap with the previous frame (per-pixel alpha, no compositing modes). */
function composeFresco(box, k){
  const maxPx = 24e6;
  let kk = k;
  if(box.w * kk * box.h * kk > maxPx) kk = Math.sqrt(maxPx / (box.w * box.h));
  const cw = Math.max(1, Math.round(box.w * kk)), ch = Math.max(1, Math.round(box.h * kk));
  const out = document.createElement('canvas'); out.width = cw; out.height = ch;
  const octx = out.getContext('2d');
  octx.fillStyle = '#fff'; octx.fillRect(0, 0, cw, ch);
  for(const L of src.layers){
    const dx = (L.x - box.x) * kk, dy = (L.y - box.y) * kk, dw = L.w * kk, dh = L.h * kk;
    const ix0 = Math.max(0, Math.floor(dx)), iy0 = Math.max(0, Math.floor(dy));
    const ix1 = Math.min(cw, Math.ceil(dx + dw)), iy1 = Math.min(ch, Math.ceil(dy + dh));
    if(ix1 <= ix0 || iy1 <= iy0) continue;
    const tw = ix1 - ix0, th = iy1 - iy0;
    const t = document.createElement('canvas'); t.width = tw; t.height = th;
    const tc = t.getContext('2d', {willReadFrequently: true});
    tc.imageSmoothingEnabled = true; tc.imageSmoothingQuality = 'high';
    tc.drawImage(L.img, dx - ix0, dy - iy0, dw, dh);
    const needAdj = Math.abs(L.a - 1) > 0.002 || Math.abs(L.b) > 0.2;
    const ovPx = L.ov * kk, vig = L.vig || 0, seam = L.seam || 'feather';
    if(needAdj || ovPx > 1 || vig > 0){
      const id = tc.getImageData(0, 0, tw, th), d = id.data;
      for(let y = 0; y < th; y++){
        for(let x = 0; x < tw; x++){
          const j = (y * tw + x) * 4;
          if(vig > 0){
            /* lens edge fix: brighten towards the corners of each photo (phone lenses darken them) */
            const lx = (ix0 + x + 0.5 - dx) / dw - 0.5, ly = (iy0 + y + 0.5 - dy) / dh - 0.5, gk = 1 + vig * 0.9 * (lx * lx + ly * ly) * 2;
            d[j] = Math.min(255, d[j] * gk); d[j+1] = Math.min(255, d[j+1] * gk); d[j+2] = Math.min(255, d[j+2] * gk);
          }
          if(needAdj){
            const r = d[j] * L.a + L.b, g = d[j+1] * L.a + L.b, b = d[j+2] * L.a + L.b;
            d[j] = r < 0 ? 0 : r > 255 ? 255 : r; d[j+1] = g < 0 ? 0 : g > 255 ? 255 : g; d[j+2] = b < 0 ? 0 : b > 255 ? 255 : b;
          }
          if(ovPx > 1){
            const u = L.horiz ? (ix0 + x + 0.5 - dx) : (iy0 + y + 0.5 - dy);
            if(u < ovPx){
              let t = u / ovPx;
              if(seam === 'smooth') t = t * t * (3 - 2 * t);
              else if(seam === 'hard') t = t < 0.5 ? 0 : 1;
              d[j+3] = Math.max(0, Math.min(255, Math.round(255 * t)));
            }
          }
        }
      }
      tc.putImageData(id, 0, 0);
    }
    octx.drawImage(t, ix0, iy0);
  }
  return out;
}

function stitchPanorama(andScroll, quiet){
  const n = panoFrames.length;
  if(!n) return;
  updFrescoStatus();
  if(n === 1){
    const f = panoFrames[0];
    src = {el: f, w: f.width, h: f.height, mod: 'fresco'};
    rot = 0; sidewaysBanner = false; stopCam(); draw();
    if(andScroll) scrollToStage();
    return;
  }
  const horiz = $('panoDir').value === 'horizontal';
  const ovPct = (+$('panoOverlap').value || 25) / 100;
  const st = Math.max(0, Math.min(1, (+$('panoExp').value || 0) / 100));
  const lay = frescoLayout(panoFrames, horiz, ovPct);
  const {dims, pos, cross, pw, ph} = lay;
  const seam = $('panoSeam').value, vig = (+$('panoVig').value || 0) / 100;

  /* Exposure match: pull each frame's mean lightness (and a bit of its contrast) toward the group average. */
  const stats = panoFrames.map(frameStats);
  const mt = stats.reduce((a, q) => a + q.mean, 0) / n, sdt = stats.reduce((a, q) => a + q.std, 0) / n;
  const layers = panoFrames.map((f, i) => {
    const q = stats[i];
    const g = Math.max(0.6, Math.min(1.6, 1 + (sdt / q.std - 1) * st * 0.6));
    const a = g, b = q.mean * (1 - g) + (mt - q.mean) * st;
    const prevLen = i > 0 ? (horiz ? dims[i-1].w : dims[i-1].h) : 0;
    const ov = i > 0 ? Math.max(0, prevLen + pos[i-1] - pos[i]) : 0;
    return {img: f, x: horiz ? pos[i] : cross[i], y: horiz ? cross[i] : pos[i], w: dims[i].w, h: dims[i].h, ov, horiz, a, b, seam, vig};
  });

  const wasPano = !!(src && src.pano);
  src = {el: null, w: pw, h: ph, pano: true, mod: 'fresco', layers, keepView: true};
  src.el = composeFresco({x: 0, y: 0, w: pw, h: ph}, Math.min(1, 1600 / Math.max(pw, ph)));   /* small stand-in, never printed */

  if(horiz){ rot = 0; sidewaysBanner = pw > ph * 1.15; }
  else { rot = ph > pw * 1.15 ? 3 : 0; sidewaysBanner = rot === 3; }
  if(!wasPano){ currentZoom = 100; cropCx = cropCy = 0.5; }
  stopCam(); draw();
  if(andScroll) scrollToStage();
  if(!quiet) log(`Mural stitched (${n} frames, ${pw}×${ph}, ${lay.cm.toFixed(0)} cm)`, 'ok');
}
let stitchTimer = 0;
function stitchSoon(){ clearTimeout(stitchTimer); stitchTimer = setTimeout(() => stitchPanorama(false, true), 160); }

$('btnPanoSnap').addEventListener('click', snapPanoFrame);
const panoOpen = () => !!($('tabPanoBody') && !$('tabPanoBody').hidden);
$('btnPanoRoll').addEventListener('click', () => { renderHistory(); rollShow(); log('Roll: tap "🧩 To mural" on the pictures you want, in order.', 'ok'); });
$('btnPanoCur').addEventListener('click', () => {
  const el = (lastPlainSrc && lastPlainSrc.el) || (src && !src.pano && src.mod !== 'fresco' && src.el);
  if(!el){ log('No photo on the stage yet.', 'err'); return; }
  if(addPanoCanvas(el)) log('Mural frame #'+panoFrames.length+' from the current photo', 'ok');
});
$('btnPanoLoad').addEventListener('click', () => $('fPano').click());
$('fPano').addEventListener('change', async e => {
  const files = Array.from(e.target.files || []);
  e.target.value = '';
  for(const f of files){
    const url = URL.createObjectURL(f);
    const im = new Image(); im.src = url;
    try{ await im.decode(); }catch(err){ URL.revokeObjectURL(url); log('Mural: could not open '+f.name, 'err'); continue; }
    URL.revokeObjectURL(url);
    const ok = addPanoCanvas(im, files.length > 1);
    im.src = '';   /* let iOS free the full-size decode right away */
    if(!ok) break;
    await sleep(0);
  }
});
$('panoRes').addEventListener('change', () => {
  const RS = frRes(); FR_BUDGET = RS.budget;
  let n = 0;
  panoFrames = panoFrames.map(f => {
    const k = RS.max / Math.max(f.width, f.height); if(k >= 1) return f;
    const c = document.createElement('canvas'); c.width = Math.round(f.width * k); c.height = Math.round(f.height * k);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(f, 0, 0, c.width, c.height); n++; return c;
  });
  log('Mural quality: '+$('panoRes').value.toUpperCase()+(n ? ' ('+n+' frames reduced)' : '')+'. HD only affects frames added from now on.', 'ok');
  renderPanoFrames(); if(panoFrames.length) stitchSoon();
});
$('btnPanoClear').addEventListener('click', () => {
  clearTimeout(stitchTimer);
  panoFrames = []; renderPanoFrames();
  src = null; last = null; lastSrcRef = null; posterStrips = []; posterOverview = null;
  sidewaysBanner = false; rot = 0; 
  currentZoom = 100; cropCx = cropCy = 0.5;
  $('stripBar').hidden = true;
  blank(); updBurn(); updPrint();
  $('info').textContent = 'Mural cleared.';
  log('Mural frames and image cleared.', 'ok');
});
$('btnPanoAlign').addEventListener('click', autoAlignMural);
$('btnPanoStraight').addEventListener('click', () => { panoFrames.forEach(f => { f._ax = 0; f._cx = 0; }); renderPanoFrames(); if(panoFrames.length) stitchPanorama(false, true); log('Mural alignment reset.', 'ok'); });
['panoDir','panoOverlap','panoExp','panoSeam','panoVig'].forEach(id => {
  $(id).addEventListener('input', () => { renderPanoFrames(); if(panoFrames.length >= 1) stitchSoon(); });
  $(id).addEventListener('change', () => { renderPanoFrames(); if(panoFrames.length >= 1) stitchSoon(); });
});

