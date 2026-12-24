'use strict';
/* ---------- Empty-stage art: shown when nothing is loaded, live or scanning ---------- */
function updEmptyArt(){
  const empty = !src && !last && $('vidWrap').hidden && $('slitCv').hidden && !slitActive;
  $('emptyArt').hidden = !empty;
}
updEmptyArt(); setInterval(updEmptyArt, 300);

/* ---------- Double-click (or double-tap on a slider) a control = back to its default ---------- */
(function(){
  const SEL = 'input[type=range],input[type=number],select';
  function reset(el){
    if(el.disabled) return false;
    if(el.tagName === 'SELECT'){ let i = [...el.options].findIndex(o => o.defaultSelected); if(i < 0) i = 0; if(el.selectedIndex === i) return false; el.selectedIndex = i; }
    else { const dv = el.defaultValue; if(el.value === dv) return false; el.value = dv; }
    el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true}));
    log('Reset to default: ' + (el.getAttribute('aria-label') || el.id || 'control'));
    return true;
  }
  document.addEventListener('dblclick', e => { const el = e.target.closest && e.target.closest(SEL); if(el) reset(el); });
  let lt = 0, lel = null, sx = 0;
  document.addEventListener('pointerdown', e => { sx = e.clientX; });
  document.addEventListener('pointerup', e => {
    const el = e.target.closest && e.target.closest('input[type=range]');
    if(!el || Math.abs(e.clientX - sx) > 4){ lt = 0; lel = null; return; }
    const t = Date.now();
    if(lel === el && t - lt < 350){ reset(el); lt = 0; lel = null; } else { lt = t; lel = el; }
  });
})();
/* ====================== V1.4.1: memory limit (Advanced & Debug) ======================
   Rough count of everything kept in memory (decoded pixels = w × h × 4 bytes, plus a fixed share for the app).
   Safe / Balanced cap it so the app does not run out of memory and crash (iPhone first); Off = no cap, with a warning. */
const MEM_MODES = {safe: {cap: 200e6, name: 'Safe'}, balanced: {cap: 400e6, name: 'Balanced'}, off: {cap: Infinity, name: 'Off'}};
const MEM_APP_BASE = 40e6;   /* the app itself: code, UI, fonts, logo (estimate) */
const MEM_ITEM_EST = 12e6;   /* typical imported Roll item (2600 px photo + thumb) */
let memMode = 'balanced';
try{ const m = localStorage.getItem('fotitaMemLimit'); if(MEM_MODES[m]) memMode = m; }catch(_){}
function memUsed(skip){
  const seen = new Set((skip || []).filter(Boolean)); let b = MEM_APP_BASE;
  const add = o => {
    if(!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
    if(ArrayBuffer.isView(o)){ b += o.byteLength; return; }
    if('el' in o && !o.tagName){ add(o.el); (o.mips || []).forEach(add); return; }   /* a source {el, w, h, mips} */
    const w = o.naturalWidth || o.videoWidth || o.width || 0, h = o.naturalHeight || o.videoHeight || o.height || 0;
    if(typeof w === 'number' && typeof h === 'number' && w > 0 && h > 0) b += w * h * 4;
  };
  try{ document.querySelectorAll('canvas').forEach(add); }catch(_){}
  add(src);
  if(last && typeof last === 'object') for(const k in last){ const v = last[k]; if(v && typeof v === 'object') add(v); }
  try{ panoFrames.forEach(add); }catch(_){}
  for(const it of historyQueue){ add(it.src); (it.frames || []).forEach(add); if(it.mods) Object.values(it.mods).forEach(add); add(it.thumb); add(it.mono); }
  [stereoL, stereoR, dexpA, dexpB].forEach(add);
  try{ if(cutOriginal) add(cutOriginal.el); }catch(_){}
  return b;
}
const memCap = () => MEM_MODES[memMode].cap;
function memRoom(skip){ return memMode === 'off' ? Infinity : Math.max(0, memCap() - memUsed(skip)); }
/* objects that a new photo replaces: the current source, unless a Roll item still holds it */
function memSkipSrc(){ if(!src || historyQueue.some(it => it.src === src)) return []; return [src, src.el].concat(src.mips || []); }
/* scale that lets a w×h photo fit (1 = as is, 0 = refuse: under ~800 px long side would be useless) */
function memFitImage(w, h, skip){
  const room = memRoom(skip), need = w * h * 4;
  if(need <= room) return 1;
  const k = Math.sqrt(room / need) * 0.95;
  return k * Math.max(w, h) >= 800 ? k : 0;
}
function memDenied(what){
  log('Memory limit (' + MEM_MODES[memMode].name + ', ' + Math.round(memCap() / 1e6) + ' MB) reached: ' + what + ' was not loaded. Clear some Roll items or Mural frames, or change the limit in ⚙️ Advanced & Debug.', 'err');
  $('info').textContent = 'Memory full: clear some Roll items or Mural frames (or change the limit in Advanced & Debug).';
  memRefresh();
}
function memAllow(bytes, what, skip){
  if(memMode === 'off' || bytes <= memRoom(skip)) return true;
  memDenied(what); return false;
}
function memRefresh(){
  const used = memUsed(), cap = memCap(), off = memMode === 'off';
  const pct = off ? 0 : Math.min(100, used / cap * 100);
  $('memFill').style.width = (off ? Math.min(100, used / 1e9 * 100) : pct).toFixed(1) + '%';
  $('memBar').classList.toggle('full', !off && pct >= 90);
  $('memTxt').textContent = '≈ ' + Math.round(used / 1e6) + ' MB used' + (off ? ' · no limit' : ' of ' + Math.round(cap / 1e6) + ' MB (' + Math.round(pct) + ' %)')
    + (!off && used > cap ? ' · over the limit: new photos are blocked until you free some space' : '');
  $('memWarn').hidden = !off;
  document.querySelectorAll('#memModes button').forEach(b => { const on = b.dataset.mem === memMode; b.classList.toggle('active', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
}
function setMemMode(m){
  if(!MEM_MODES[m]) return;
  memMode = m;
  try{ localStorage.setItem('fotitaMemLimit', m); }catch(_){}
  memRefresh();
  if(m === 'off') log('Memory limit OFF: no cap on photos. Stability may be affected: the app can slow down, reload or crash.', 'warn');
  else log('Memory limit: ' + MEM_MODES[m].name + ' (' + Math.round(memCap() / 1e6) + ' MB)', 'ok');
}
document.querySelectorAll('#memModes button').forEach(b => b.addEventListener('click', () => setMemMode(b.dataset.mem)));
$('btnToggleConsole').addEventListener('click', () => { if(!$('advConsoleBody').hidden) memRefresh(); });
setInterval(() => { if(!$('advConsoleBody').hidden) memRefresh(); }, 3000);
memRefresh();

