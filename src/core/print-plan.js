'use strict';
/* SEVERAL PRINTS FROM ONE TOUCH (owner, 2026-12-25). A mod that prints more than one thing gives a list; the normal PRINT button sends them one after the other.
     printPlan(() => null, or {wait: seconds between prints, feed: blank rows after each (undefined = the printer's own), tight: true = no paper pushed out between them, jobs: [{name, make: () => ({mono, w, h}), power?, speed?, soft?}]})
   power  0..1 of the app's own safe limit (never above it)      soft  0..1: how much of the black is kept, made in the picture, so it works on every printer
   speed  1 slow … 5 fast: the printer's own speed where it has one (Phomemo labels), else how fast the data is sent
   Every print goes through doPrint: heat guard, cool-off, Stop and the log stay as they are. Everything is put back at the end. Without a plan PRINT_TEST is neutral and no byte changes. */
const PRINT_TEST = {k: 1, speed: null, power: null, tail: v => PRINT_TEST.tight ? 0 : v, tight: false, m110: v => PRINT_TEST.speed || v, m02x: v => PRINT_TEST.power === null ? v : Math.max(1, Math.round(PRINT_TEST.power * v))};
const PLAN = {all: [], running: false, stop: false}, printPlan = f => PLAN.all.push(f);
/* never faster than FOTITAS sends today: a printer that gets too much loses lines. Printers with their own speed get it (3 = today), the others only slower sending (5 = today). Speed and darkness bytes other than today's: unverified on paper. */
const PLAN_K = m => m === 'm110' ? {1: 3, 2: 1.8, 3: 1, 4: 1, 5: 1} : {1: 3, 2: 2.2, 3: 1.6, 4: 1.25, 5: 1};
/* keep a part of the black dots, in a fine fixed pattern */
function softDots(mono, w, keep){ if(!(keep < 1)) return mono; const o = new Uint8Array(mono.length), t = Math.max(.08, keep); for(let i = 0; i < mono.length; i++) if(mono[i]) o[i] = (BAYER[((i / w | 0) & 7) * 8 + (i % w & 7)] + .5) / 64 < t ? 1 : 0; return o; }
async function runPlan(p){
  if(PLAN.running) return; if(!printerReady()){ toast(T_('Connect the printer first.')); return; }
  const keep = {inten: $('inten').value, feed: $('feed').value}, mine = dev; let done = 0, failed = false; PLAN.running = true; PLAN.stop = false;
  const gone = () => PLAN.stop || dev !== mine || !printerReady(), rest = async (s, n) => { for(let t = Date.now() + s * 1000; Date.now() < t && !gone();){ $('info').textContent = T_('Next print') + ' ' + n + ' · ' + Math.ceil((t - Date.now()) / 1000) + ' s'; await sleep(150); } };
  try{ for(let i = 0; i < p.jobs.length && !gone(); i++){ const j = p.jobs[i], m = j.make(); if(!m) continue;
      if(p.feed !== undefined) $('feed').value = p.feed;
      if(j.power !== undefined){ PRINT_TEST.power = j.power; $('inten').value = Math.max(10, Math.round(178 * j.power)); }
      if(j.speed){ PRINT_TEST.speed = j.speed; PRINT_TEST.k = PLAN_K($('printerModel').value)[Math.round(j.speed)] || 1; }
      PRINT_TEST.tight = !!p.tight && i < p.jobs.length - 1;   /* the paper goes out to the edge only after the last one */
      log((i + 1) + '/' + p.jobs.length + ' · ' + j.name, 'ok');
      const job = {mono: softDots(m.mono, m.w, j.soft === undefined ? 1 : j.soft), w: m.w, h: m.h, isTest: !labelOn()};
      try{ failed = await doPrint(job, true) === false; } finally { Object.assign(PRINT_TEST, {k: 1, speed: null, power: null, tight: false}); $('inten').value = keep.inten; $('feed').value = keep.feed; }
      if(failed || gone()) break; done++;
      for(let t = Date.now() + 4000 + m.h * 14; m02xStillPrinting && $('printerModel').value === 'm02x' && Date.now() < t && !gone();) await sleep(150);   /* the M02X says when it has finished */
      if(i < p.jobs.length - 1) await rest(p.wait || 0, (i + 2) + '/' + p.jobs.length); }
  } finally { PLAN.running = false; $('info').textContent = ''; updPrint(); toast(done + ' / ' + p.jobs.length + ' ' + T_('prints sent') + (failed ? '. ' + T_('The printer had a problem: the rest was not sent.') : '')); } return done; }
{ const ms = masterStop; masterStop = function(){ PLAN.stop = true; return ms.apply(this, arguments); }; $('btnMasterStop').addEventListener('click', () => { PLAN.stop = true; }, true); }
$('btnPrint').addEventListener('click', e => { if(!$('btnShot').hidden || stream) return; for(const f of PLAN.all){ const p = f(); if(p && p.jobs.length){ e.stopImmediatePropagation(); runPlan(p); return; } } }, true);
/* canvas → dots */
function dotsOf(c){ const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, mono = new Uint8Array(w * h); for(let i = 0; i < mono.length; i++) mono[i] = d[i * 4 + 3] > 127 && d[i * 4] < 128 ? 1 : 0; return {mono, w, h}; }
