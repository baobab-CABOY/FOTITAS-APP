'use strict';
/* ---------- Presets (Cutest replaces Cool giveaway; Xerox removed; Natural & Game Boy tuned) ---------- */
const LOOK_NAMES = {
  natural:'Natural', portrait:'High-Key Portrait', cutest:'💖 Cutest',
  gameboy:'Game Boy', halftone:'Halftone', ascii:'ASCII', blueprint:'Blueprint', off:'Off', lines:'〰 Scanlines'
};
const LOOKS = {
  natural:   {mode:'atk',      br:0,   ct:0,   gm:1.0,  th:132, inv:false, inten:85, coolPause:0},
  portrait:  {mode:'fs',       br:0,   ct:0,   gm:1.22, th:136, inv:false, inten:82, coolPause:0},
  cutest:    {mode:'stucki',   br:0,   ct:0,   gm:0.7,  th:134, inv:false, inten:76, coolPause:0},
  lines:     {mode:'lines',    br:8,   ct:15,  gm:1.0,  th:128, inv:false, inten:86, coolPause:0},
  gameboy:   {mode:'gameboy',  br:0,   ct:0,   gm:1.0,  th:128, inv:false, inten:88, coolPause:0},
  halftone:  {mode:'halftone', br:14,  ct:12,  gm:1.05, th:130, inv:false, inten:88, coolPause:0},
  ascii:     {mode:'ascii',    br:15,  ct:20,  gm:1.1,  th:128, inv:false, inten:92, coolPause:0},
  blueprint: {mode:'stucki',   br:10,  ct:10,  gm:1.0,  th:128, inv:true,  inten:72, coolPause:0},
  off:       {mode:'off',      br:0,   ct:0,   gm:1.0,  th:128, inv:false, inten:85, coolPause:0}
};

function setLookUI(){
  if(typeof asciiSync === 'function' && $('asciiOpts')) asciiSync();
  document.querySelectorAll('#presetBar .pill').forEach(b => b.classList.toggle('active', !lookCustom && b.dataset.look === currentLookKey));
  if($('lookBadge')) $('lookBadge').textContent = lookCustom ? 'Custom' : (LOOK_NAMES[currentLookKey] || currentLookKey);
}
function refreshLookBadge(){
  const L = LOOKS[currentLookKey]; if(!L) return;
  lookCustom = L.mode !== $('mode').value || +$('br').value !== L.br || +$('ct').value !== L.ct
    || Math.abs(+$('gm').value - L.gm) > 0.001 || +$('th').value !== L.th || $('invert').checked !== L.inv;
  setLookUI();
}
function applyLook(key){
  const L = LOOKS[key];
  if(!L) return;
  currentLookKey = key; lookCustom = false;
  $('mode').value = L.mode; setLookUI();   /* Dec 9b: options follow the new mode (was the previous one = press twice) */
  $('br').value = L.br; $('ct').value = L.ct; $('gm').value = L.gm; $('th').value = L.th;
  $('invert').checked = L.inv;
  $('inten').value = L.inten; $('inv').textContent = L.inten;
  $('coolPause').value = L.coolPause; $('cpv').textContent = L.coolPause + 's';
  syncSoftSliderVisibility();
  schedule();
}

$('presetBar').addEventListener('click', e => {
  const btn = e.target.closest('button[data-look]');
  if(btn) applyLook(btn.dataset.look);
});

$('btnApplyCool30').addEventListener('click', () => {
  $('coolPause').value = 30;
  $('cpv').textContent = '30s';
  $('inten').value = 62;
  $('inv').textContent = '62';
  log('Applied 30s cool-off pause & lower printhead intensity (62) for strip printing.', 'ok');
});

