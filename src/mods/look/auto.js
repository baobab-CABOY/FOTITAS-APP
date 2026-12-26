'use strict';
/* LOOK · ✨ AUTO (owner, 2026-12-25): sets the sliders so that as much of the picture as possible is still there on paper, for the dither that is chosen.
   It measures the picture as it will be printed (cropped, turned, at print size), in grey, before the Look:
     1 the darkest and lightest real tones go near black and white, but not on them (decent contrast, never more than doubled)
     2 the middle tone goes a little lighter than half: thermal paper prints darker than a screen, and how much depends on the dither
     3 dark parts that would close up are opened, light parts that would vanish are saved
     4 a little sharpening, less for a noisy picture
   lookAuto(grey, mode) is pure: numbers in, slider values out (tests/t36.js). Nothing is learned or sent. */
const AUTO_MID = {atk: .5, fs: .56, stucki: .55, bayer: .55, gameboy: .54, halftone: .56, lines: .54, ascii: .55, soft: .52, off: .5};   /* Atkinson already lightens by itself */
function lookAuto(g, mode, w){
  const H = new Float64Array(256), n = g.length || 1; for(let i = 0; i < g.length; i++) H[Math.max(0, Math.min(255, Math.round(g[i])))]++;
  const pct = p => { let s = 0; for(let v = 0; v < 256; v++){ s += H[v]; if(s >= n * p) return v; } return 255; };
  let lo = pct(.01), hi = pct(.99); if(hi - lo < 8) return {br: 0, ct: 0, gm: 1, th: 128, sf: 60, lkSharp: 0, lkShadow: 0, lkHigh: 0};   /* one flat tone: nothing to do */
  const k = Math.max(.9, Math.min(2, 226 / (hi - lo))), c = 66045 * (k - 1) / (259 + 255 * k), br = Math.max(-90, Math.min(90, 128 - (lo + hi) / 2)), at = v => Math.max(1, Math.min(254, k * (v + br - 128) + 128));
  const mid = at(pct(.5)), avg = (() => { let s = 0; for(let v = 0; v < 256; v++) s += H[v] * at(v); return s / n; })(), t = AUTO_MID[mode] || .55, m = (mid + avg) / 2 / 255;   /* median and mean together: a small dark subject on a white wall must not turn everything grey */
  let deep = 0; for(let v = 0; v < 256; v++) if(at(v) < 80) deep += H[v]; deep /= n;   /* a dark subject in front of the light: never darken it further, open it */
  const floor = deep > .1 ? Math.min(1.45, .95 + (deep - .1) * 2.5) : .65;
  const gm = Math.max(floor, Math.min(1.9, Math.log(Math.max(.04, Math.min(.96, m))) / Math.log(t))), end = v => 255 * Math.pow(at(v) / 255, 1 / gm);
  let dark = 0, light = 0; for(let v = 0; v < 256; v++){ const e = end(v); if(e < 48) dark += H[v]; else if(e > 226) light += H[v]; } dark /= n; light /= n;
  let noise = 0, q = 0; if(w) for(let i = w + 1; i < g.length - w - 1; i += 7){ noise += Math.abs(4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]); q++; } noise = q ? noise / q : 20;
  const step = (v, s) => Math.round(v / s) * s;
  return {br: step(br / 2.55, 1), ct: step(c / 2.55, 1), gm: +step(gm, .05).toFixed(2), th: 128, sf: 60, lkSharp: mode === 'off' ? 0 : step(Math.max(8, Math.min(35, 42 - noise * .5)), 1), lkShadow: step(Math.min(70, Math.max(0, dark - .12) * 170), 5), lkHigh: step(Math.min(60, Math.max(0, light - .22) * 130), 5)}; }
function lookAutoRun(){
  if(!src || src.bypass){ toast(T_(src ? 'This picture makes its own dots: the Look is skipped.' : 'Load or take a photo first')); return; }
  const ids = ['br', 'ct', 'gm', 'lkSharp', 'lkShadow', 'lkHigh', 'lkVig'], was = ids.map(i => $(i).value), R = cropRect(), across = sidewaysBanner ? R.h : R.w, along = sidewaysBanner ? R.w : R.h, w = 256, h = Math.max(8, Math.min(1600, Math.round(along * w / across))); let g;
  ids.forEach(i => { $(i).value = i === 'gm' ? 1 : 0; }); try{ g = computeGrayForSize(w, h, R); } finally { ids.forEach((i, k) => { $(i).value = was[k]; }); }
  const v = lookAuto(g, $('mode').value, w); Object.keys(v).forEach(i => { const e = $(i); if(!e) return; e.value = v[i]; ['input', 'change'].forEach(t => e.dispatchEvent(new Event(t, {bubbles: true}))); });
  draw(); toast(T_('Auto: the sliders are set for this picture and this shader.')); }
$('lkAuto').addEventListener('click', lookAutoRun);
