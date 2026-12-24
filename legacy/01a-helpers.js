
'use strict';
/* ---------- Helpers ---------- */
const $ = id => document.getElementById(id);
const logEl = $('log');
function log(msg, kind){
  const d = document.createElement('div');
  if(kind) d.className = kind;
  d.textContent = new Date().toISOString().slice(11,23) + ' ' + msg;
  logEl.appendChild(d);
  while(logEl.childNodes.length > 600) logEl.removeChild(logEl.firstChild);
  logEl.scrollTop = logEl.scrollHeight;
}
const hex = dv => Array.from(new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength))
  .map(b => b.toString(16).padStart(2,'0')).join(' ');
const short = u => { u = String(u).toLowerCase(); return u.length === 4 ? u : u.slice(4,8); };
function errStr(e){
  if(e instanceof Error) return e.name+': '+e.message;
  let j=''; try{ j=JSON.stringify(e, Object.getOwnPropertyNames(Object(e))); }catch(_){}
  return 'non-Error '+typeof e+' -> '+String(e)+' '+j;
}

function scrollToStage(){
  const el = $('mainStageCard');
  if(el) el.scrollIntoView({behavior:'smooth', block:'start'});
}

function triggerFlash(){
  const fl = $('flashOverlay');
  if(!fl) return;
  fl.classList.add('active');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      fl.classList.remove('active');
    });
  });
}

function setLiveCountdown(text){
  const ov = $('liveCountdownOverlay');
  const bd = $('liveCountdownBadge');
  if(text === null || text === undefined){
    ov.hidden = true;
    return;
  }
  bd.textContent = text;
  ov.hidden = false;
}

/* ---------- Collapsible Drawers & Console ---------- */
let stereoTabOpen = false, dexpTabOpen = false, dexpCamWanted = false;
/* V1.8.2: one handler, also used by cards made later (BETA generators, community mods) */
function tabToggleClick(btn){
    const target = $(btn.dataset.target);
    const card = btn.closest('.tab-card');
    const willOpen = target.hidden;
    if(willOpen && card && card.parentElement && card.parentElement.id === 'tabGrid')   /* V1.7.3: opening a mod closes the last one */
      document.querySelectorAll('#tabGrid > .tab-card.open').forEach(c => { if(c !== card){ const t = c.querySelector(':scope > .tab-toggle'); if(t) t.click(); } });
    target.hidden = !willOpen;
    card.classList.toggle('open', willOpen);

    stereoTabOpen = !$('tabStereoBody').hidden;
    dexpTabOpen = !$('tabDexpBody').hidden;

    if(stereoTabOpen || (dexpTabOpen && dexpCamWanted)) startDualSlotLive();   /* Dec 9: double exposure opens its camera only when asked */
    else stopDualSlotLive();

    if(btn.dataset.target === 'tabZineBody' && willOpen){
      if(activeZineSubTab === 'p3Optic') activeZineSubTab = stickerTab();
      if(activeZineSubTab !== 'p3Fav') updateZineLivePreview();
    }
    if(btn.dataset.target === 'tabOpticBody' && willOpen){ activeZineSubTab = 'p3Optic'; if(!(src && src.mod === 'optic')) opticDice(true); updateZineLivePreview(); }   /* V1.8.1: a fresh random pattern each time you open it */
    if(btn.dataset.target === 'tabBookletBody' && typeof window.z8Mode === 'function') window.z8Mode(willOpen);
    if(btn.dataset.target === 'tabStripBody') setTimeout(stripCardSync, 0);
}
function wireTabToggle(btn){ if(btn.dataset.wired) return; btn.dataset.wired = '1'; btn.addEventListener('click', () => tabToggleClick(btn)); }
document.querySelectorAll('.tab-toggle').forEach(wireTabToggle);

$('btnToggleConsole').addEventListener('click', () => {
  const body = $('advConsoleBody');
  const chev = $('consoleChev');
  const open = body.hidden;
  body.hidden = !open;
  chev.textContent = open ? '▾' : '▸';
});

