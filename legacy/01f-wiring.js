'use strict';
/* ---------- Event Wiring ---------- */
$('btnLive').addEventListener('click', () => stream && !slitActive ? stopCam() : startCam(false, false));
$('btnSelfie').addEventListener('click', toggleSelfie);
$('btnShot').addEventListener('click', shot);
$('btnFlipLive').addEventListener('click', () => $('btnSelfie').click());
function capPanel(which){
  ['scan', 'booth'].forEach(k => { const open = k === which && $(k + 'Panel').hidden; $(k + 'Panel').hidden = !open; $(k === 'scan' ? 'btnScanMenu' : 'btnBoothMenu').classList.toggle('active', open); });
}
$('btnScanMenu').addEventListener('click', () => capPanel('scan'));
$('btnBoothMenu').addEventListener('click', () => capPanel('booth'));
/* V1.7.3: while Live is on, the big Print button becomes TAKE PHOTO (btnShot stays hidden by CSS; its hidden flag = live state) */
const PRINT_HTML = $('btnPrint').innerHTML;
function liveShutterSync(){
  const live = !$('btnShot').hidden, b = $('btnPrint');
  document.body.classList.toggle('live-on', live); try{ liveFxSync(); }catch(_){}
  b.classList.toggle('live-shot', live);
  b.innerHTML = live ? '<span class="star-edge">●</span><span>Take photo</span><span class="star-edge">●</span>' : PRINT_HTML;
  if(live) b.disabled = false; else updPrint();
}
new MutationObserver(liveShutterSync).observe($('btnShot'), {attributes: true, attributeFilter: ['hidden']});
$('btnPrint').addEventListener('click', e => { if(window.VID && VID.on) return; if(!$('btnShot').hidden){ e.stopImmediatePropagation(); shot(); } }, true);   /* V1.8.4: Video mode records instead */
$('btnBooth').addEventListener('click', runPhotoBooth);
$('stripChoiceBar').addEventListener('click', e => {
  const btn = e.target.closest('button[data-strips]');
  if(!btn) return;
  selectedStrips = +btn.dataset.strips || 1;
  activeStripIdx = 0; currentZoom = 100; cropCx = cropCy = 0.5;
  $('stripChoiceBar').querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
  schedule();
  scrollToStage();
});
$('posterScaleMode').addEventListener('change', schedule);
/* V1.7.3 Look & Frame tabs. Strip cuts only while its tab is open; leaving it keeps the settings for next time. */
let stripSaved = {n: 1, gap: false, act: 0};
function stripSuspend(){ if(stripSaved) return; stripSaved = {n: selectedStrips, gap: posterGap, act: activeStripIdx}; selectedStrips = 1; posterGap = false; activeStripIdx = 0; }
function stripResume(){ if(!stripSaved) return; selectedStrips = stripSaved.n; posterGap = stripSaved.gap; activeStripIdx = stripSaved.act; stripSaved = null; }
function stripCardSync(){ if(!$('tabStripBody').hidden) stripResume(); updTabDots(); schedule(); }
function lfStripRestore(){ if(selectedStrips > 1 || posterGap){ stripSaved = null; schedule(); } }
function asciiSync(){ if($('asciiTextRow')) $('asciiTextRow').hidden = $('asciiSet').value !== 'words'; $('frameThickV').textContent = $('frameThick').value; $('asciiOpts').hidden = $('mode').value !== 'ascii'; $('asciiSizeV').textContent = $('asciiSize').value; $('asciiGapV').textContent = $('asciiGap').value; $('frameSizeV').textContent = $('frameSize').value; }
['asciiSize', 'asciiGap', 'asciiText', 'frameSize', 'frameFont', 'frameAlign', 'frameThick', 'framePos'].forEach(id => { $(id).addEventListener('input', () => { asciiSync(); schedule(); }); $(id).addEventListener('change', () => { asciiSync(); schedule(); }); });
$('mode').addEventListener('change', asciiSync); $('asciiSet').addEventListener('change', () => { asciiSync(); schedule(); }); asciiSync();
$('posterRes').addEventListener('change', schedule);
$('btnPosterGap').addEventListener('click', () => {
  posterGap = !posterGap;
  $('btnPosterGap').textContent = '▯ Gap: ' + (posterGap ? 'ON (skip 4 mm/joint)' : 'OFF');
  $('btnPosterGap').classList.toggle('active', posterGap);
  schedule();
});
$('btnCam').addEventListener('click', () => $('fCam').click());
$('btnLib').addEventListener('click', () => $('fLib').click());
/* V1.7.3 Dec 8: on a 3D card, rotate / mirror act on the two eye pictures inside, so the card stays horizontal and the 3D never breaks */
function stereoEyeOp(op){
  if(!(src && src.stereoCard && stereoL && stereoR)) return false;
  const tf = c => { const o = document.createElement('canvas'), r = op === 'rot'; o.width = r ? c.height : c.width; o.height = r ? c.width : c.height; const x = o.getContext('2d');
    if(r){ x.translate(o.width, 0); x.rotate(Math.PI / 2); } else { x.translate(o.width, 0); x.scale(-1, 1); } x.drawImage(c, 0, 0); return o; };
  const L = tf(stereoL), Rr = tf(stereoR); if(op === 'flip'){ stereoL = Rr; stereoR = L; } else { stereoL = L; stereoR = Rr; }
  drawThumb('cvStereoL', stereoL); drawThumb('cvStereoR', stereoR); autoAlignAndComposeStereo(true);
  log(op === 'rot' ? '3D: both eye pictures turned (for photos taken with the phone sideways); the card stays horizontal. If the 3D looks wrong, turn again.' : '3D: mirrored and eyes swapped, the depth stays right.', 'ok'); return true;
}
$('btnRot').addEventListener('click', () => { if(stereoEyeOp('rot')) return; rot = (rot + 1) % 4; schedule(); });
$('btnRotPoster').addEventListener('click', () => { rot = (rot + 1) % 4; schedule(); });
$('btnFlip').addEventListener('click', () => { if(stereoEyeOp('flip')) return; mirror = !mirror; schedule(); });
$('stEyeShape').addEventListener('change', () => { if(stereoL && stereoR && src && src.mod === 'stereo') autoAlignAndComposeStereo(!lastAlign); });
['fCam','fLib'].forEach(id => $(id).addEventListener('change', e => { loadFile(e.target.files[0]); e.target.value = ''; }));
['mode','frame','stampOpt','br','ct','gm','th','sf','invert'].forEach(id => $(id).addEventListener('input', schedule));
['lkSharp','lkShadow','lkHigh','lkVig'].forEach(id => $(id).addEventListener('input', () => { $(id + 'V').textContent = $(id).value; schedule(); }));
$('caption').addEventListener('input', schedule);
['mode','br','ct','gm','th','invert'].forEach(id => { $(id).addEventListener('input', refreshLookBadge); $(id).addEventListener('change', refreshLookBadge); });
blank(); applyLook('portrait');

/* ---------- Camera Roll: every item is a full snapshot (source image + all settings + module inputs) ---------- */
const historyQueue = [];
const ROLL_MAX = 30;
const FORM_SKIP = new Set(['cloudPass','cloudUser','cloudRecovery','acctPass','acctName','kLockPass','delPass','delWord','searchQ',   /* V1.8.3 review: never store passwords */
  'prefHelp','bleAll','bleDry','panoRes','wsel','hexin','printerModel','crcv','rq3','rq4','bits','preset','chunk','delay','autoDisc','poll','feed','rot180',
  'heatBudget','heatSafe','scanSecs','scanDir','boothCount','boothDelay','weirdSweepDir','weirdPrint','weirdStep','weirdScanSpeed','weirdLineMs',
  'rngGhostOp','zoomSlider','panX','panY','panoLineMs','panoRest','panoRestEvery','weirdReverse']);
const MOD_LABEL = {fresco:'Mural', stereo:'3D', dexp:'Double exp', zine:'Zine', optic:'Optic', weird:'Endless', beta:'Made', scan:'Scan', booth:'Booth', collage:'Decoupage', pixel:'Pixel art', zine8:'Zine', 'zine-page':'Zine page', mirror:'Funny mirror', blend:'Face blend', artlib:'Art library'};
function collectForm(){
  const o = {};
  document.querySelectorAll('input[id],select[id],textarea[id]').forEach(el => {
    if(el.type === 'file' || el.type === 'password' || FORM_SKIP.has(el.id)) return;
    o[el.id] = el.type === 'checkbox' ? el.checked : el.value;
  });
  return o;
}
function applyForm(o){
  for(const id in o){
    const el = $(id); if(!el || el.type === 'file') continue;
    if(el.type === 'checkbox') el.checked = !!o[id]; else el.value = o[id];
  }
}
function makeThumb(){
  const vw = view.width || 1, vh = view.height || 1, sc = Math.min(192 / vw, 152 / vh, 1);
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(vw * sc)); c.height = Math.max(1, Math.round(vh * sc));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(view, 0, 0, c.width, c.height);
  return c;
}
function snapshotState(){
  if(!last) return null;
  const it = {
    t: Date.now(), ts: new Date().toTimeString().slice(0, 5), form: collectForm(),
    st: {rot, mirror, zoom: currentZoom, cx: cropCx, cy: cropCy, cvw: canvasW, cvh: canvasH, side: sidewaysBanner, strips: selectedStrips, active: activeStripIdx,
         gap: posterGap, look: currentLookKey, custom: lookCustom, zine: activeZineSubTab},
    w: last.w, h: last.h, kind: 'bitmap', src: null, frames: null, mods: null, mono: null, thumb: makeThumb()
  };
  const m = src && src.mod;
  if(src && m === 'fresco' && panoFrames.length){ it.kind = 'fresco'; it.frames = panoFrames.slice(); if(it.st) it.st.fo = panoFrames.map(f => [f._ax || 0, f._cx || 0]); }
  else if(src){ it.kind = 'image'; it.src = src; }
  else it.mono = new Uint8Array(last.mono);
  if(m === 'stereo' || m === 'para'){ if(stereoL && stereoR) it.mods = {stereoL, stereoR}; }
  if(m === 'dexp'){ if(dexpA && dexpB) it.mods = {dexpA, dexpB}; }
  if(m === 'blend' && window.__blend){ const fs = window.__blend.FB.slots; if(fs.A && fs.B) it.mods = {fbA: fs.A.c, fbB: fs.B.c}; }
  it.label = (MOD_LABEL[m] || 'Photo') + (selectedStrips > 1 ? ' ×' + selectedStrips : ''); it.autoTags = rollAutoTags(it);
  return it;
}
function saveToHistory(img, auto){
  if(!auto && window.z8IsOpen && window.z8IsOpen() && window.z8SheetCanvas){   /* V1.7.3 Dec 8: Zine Maker open = the whole zine goes to the roll */
    const sh = window.z8SheetCanvas(), th = document.createElement('canvas'), k = Math.min(192 / sh.width, 152 / sh.height); th.width = Math.round(sh.width * k); th.height = Math.round(sh.height * k); th.getContext('2d').drawImage(sh, 0, 0, th.width, th.height);
    historyQueue.unshift({t: Date.now(), ts: new Date().toTimeString().slice(0, 5), form: collectForm(), st: {rot: 0, mirror: false, zoom: 100, cx: .5, cy: .5, cvw: 1, cvh: 1, side: false, strips: 1, active: 0, gap: false, look: currentLookKey, custom: lookCustom, zine: activeZineSubTab},
      w: sh.width, h: sh.height, kind: 'image', src: {el: sh, w: sh.width, h: sh.height, mod: 'zine8'}, frames: null, mods: null, mono: null, thumb: th, label: 'Zine · 8 pages'});
    rollTrim(); renderHistory(); log('📖 The whole zine (folding sheet) is in the Camera Roll.', 'ok'); return;
  }
  const it = snapshotState(); if(!it) return;
  const top = historyQueue[0];
  if(auto && top && top.src && top.src === it.src && JSON.stringify(top.form) === JSON.stringify(it.form) && JSON.stringify(top.st) === JSON.stringify(it.st)) return;
  historyQueue.unshift(it);
  rollTrim();
  renderHistory();
}

async function loadRollItem(it){
  if(stream || slitActive) stopCam();
  clearInterval(wiggleTimer); wiggleTimer = null; clearTimeout(stitchTimer);
  if(it.kind === 'bitmap'){
    src = null; last = {mono: new Uint8Array(it.mono), w: it.w, h: it.h};
    renderBitmapToView(last, 'Roll ' + it.ts, false); scrollToStage(); return;
  }
  applyForm(it.form);
  const st = it.st;
  if(it.mods){
    if(it.mods.stereoL){ stereoL = it.mods.stereoL; stereoR = it.mods.stereoR; $('slotL').classList.add('loaded'); $('slotR').classList.add('loaded'); drawThumb('cvStereoL', stereoL); drawThumb('cvStereoR', stereoR); }
    if(it.mods.fbA && window.__blend){ if(modsOff.includes('tabBlendCard')) log('This picture was made with Face Blend: add it in the Mod Store to edit faces A and B again.', 'warn'); else window.__blend.restore(it.mods.fbA, it.mods.fbB); }
    if(it.mods.dexpA){ dexpA = it.mods.dexpA; dexpB = it.mods.dexpB; $('slotDexpA').classList.add('loaded'); $('slotDexpB').classList.add('loaded'); drawThumbContain('cvDexpA', dexpA); drawThumbContain('cvDexpB', dexpB); }
  }
  if(it.kind === 'fresco'){ panoFrames = it.frames.slice(); (st.fo || []).forEach((o, i) => { if(panoFrames[i]){ panoFrames[i]._ax = o[0]; panoFrames[i]._cx = o[1]; } }); renderPanoFrames(); stitchPanorama(false, true); }
  else { src = it.src; }
  rot = st.rot; mirror = !!st.mirror; sidewaysBanner = !!st.side;
  selectedStrips = st.strips || 1; activeStripIdx = st.active || 0;
  posterGap = !!st.gap; stripSaved = {n: 1, gap: false, act: 0}; lfStripRestore();
  $('btnPosterGap').textContent = '▯ Gap: ' + (posterGap ? 'ON (skip 4 mm/joint)' : 'OFF'); $('btnPosterGap').classList.toggle('active', posterGap);
  $('stripChoiceBar').querySelectorAll('button').forEach(b => b.classList.toggle('active', +b.dataset.strips === selectedStrips));
  currentZoom = st.zoom || 100; cropCx = st.cx == null ? .5 : st.cx; cropCy = st.cy == null ? .5 : st.cy;
  canvasW = st.cvw || 1; canvasH = st.cvh || 1;
  currentLookKey = st.look || 'portrait'; lookCustom = !!st.custom; setLookUI();
  if(st.zine){
    activeZineSubTab = st.zine === 'p3Fav' ? 'p3Sticker' : st.zine;
    if(activeZineSubTab !== 'p3Optic'){
      $('p3Tabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.tab === activeZineSubTab && (!b.dataset.set || b.dataset.set === stkSet)));
      ['p3Type','p3Cipher','p3Sticker','p3Fav'].forEach(id => $(id).hidden = (id !== activeZineSubTab));
    }
  }
  opticParams(); $('inv').textContent = $('inten').value; $('cpv').textContent = $('coolPause').value + 's';
  lastSrcRef = src;
  draw();
  scrollToStage();
  log('Roll item restored with all its settings ('+it.label+')','ok');
}

