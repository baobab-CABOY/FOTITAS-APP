/* ===================== V1.8.3 🦌 MASK & FAWN: local effects with your finger, a subject mask (AI or painted), backgrounds and layering =====================
   Non-destructive: the photo (MF.base) never changes. Each effect has its own painted alpha map; the result is rebuilt from the
   photo every time (effect images × their maps × the subject / background mask), then the background choice and the other picture. */
const MF = {base: null, w: 0, h: 0, tool: 'blur', maps: {}, fx: {}, mask: null, other: null, seg: null, segLoading: null, drawing: false, last: null, t: 0};
const MF_MAX = 1000;
const mfCv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
/* review: reuse scratch canvases (iPhone Safari has a small canvas memory budget) */
const MF_POOL = {}; function mfTmp(k){ if(HD_REC) return mfCv(MF.w, MF.h);   /* a picture that must be remembered for HD gets its own */ let c = MF_POOL[k]; if(!c || c.width !== MF.w || c.height !== MF.h){ c = MF_POOL[k] = mfCv(MF.w, MF.h); } const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, c.width, c.height); return c; }
const mfFrame = () => JSON.stringify((lastPlainSrc && lastPlainSrc.frame) || 0);   /* the photo is taken as you see it: another crop = another start */
const mfWorked = () => MF.hasMask || Object.values(MF.maps).some(m => m && m.used);   /* paint is never thrown away because the crop changed: it comes back with the crop it was made on */
/* work on another picture and keep the paint (a mod before this one in the stack changed) */
function mfRebase(im){ const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = Math.min(1, MF_MAX / Math.max(w, h)), W1 = Math.round(w * k), H1 = Math.round(h * k), old = MF.base && mfWorked() ? MF.keep || (MF.keep = {maps: MF.maps, mask: MF.mask}) : null;   /* the paint as it was made: going to another size and back never softens it */
  MF.src = im; MF.srcKey = lastPlainSrc; MF.frame = mfFrame(); MF.w = W1; MF.h = H1; MF.base = mfCv(W1, H1); const x = MF.base.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W1, H1); x.drawImage(im, 0, 0, W1, H1); hdCopyOf(MF.base, im); MF.fx = {};
  const fit = c => { const n = mfCv(W1, H1); if(c){ n.getContext('2d').drawImage(c, 0, 0, W1, H1); n.used = c.used; } return n; }; MF.maps = {}; ['blur', 'dodge', 'burn', 'pix'].forEach(n => MF.maps[n] = fit(old && old.maps[n])); MF.mask = fit(old && old.mask); if(!old) MF.hasMask = false;
  const cv = $('mfCv'); cv.width = Math.min(W1, 768); cv.height = Math.round(H1 * cv.width / W1); $('mfMsg').textContent = ''; }
function mfLoadBase(){
  const st = STK.input('mask'); if(st && MF.base && MF.src === st) return true; if(st){ mfRebase(st); return true; }
  const im = genPhoto(); STK.took = {id: 'mask', el: im}; if(!im){ $('mfMsg').textContent = 'Open a photo first (Library or LIVE), then come back here.'; return false; }
  const w0 = im.naturalWidth || im.width, h0 = im.naturalHeight || im.height, k = Math.min(1, MF_MAX / Math.max(w0, h0));
  if(MF.base && (MF.src === im || (src && src.mod === 'maskfawn') || (MF.srcKey === lastPlainSrc && (MF.frame === mfFrame() || mfWorked())))) return true;   /* review: genPhoto() makes a new canvas each call */
  MF.srcKey = lastPlainSrc; MF.frame = mfFrame();
  MF.src = im; MF.w = Math.round(w0 * k); MF.h = Math.round(h0 * k); MF.base = mfCv(MF.w, MF.h); const x = MF.base.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, MF.w, MF.h); x.drawImage(im, 0, 0, MF.w, MF.h); hdCopyOf(MF.base, im);
  MF.maps = {}; ['blur', 'dodge', 'burn', 'pix'].forEach(k2 => MF.maps[k2] = mfCv(MF.w, MF.h)); MF.mask = mfCv(MF.w, MF.h); MF.fx = {}; MF.hasMask = false;
  const cv = $('mfCv'), cw = Math.min(MF.w, 768); cv.width = cw; cv.height = Math.round(MF.h * cw / MF.w); $('mfMsg').textContent = '';
  return true;
}
/* the full-picture version of each effect, made once per setting */
function mfFxImg(kind){
  const amt = +$('mfAmt').value, key = kind + ':' + amt; if(MF.fx[kind] && MF.fx[kind].key === key && (!HD_REC || HD_LOGS.has(MF.fx[kind].c))) return MF.fx[kind].c;
  let c; const b = MF.base;
  if(kind === 'blur'){ c = mfCv(MF.w, MF.h); const x = c.getContext('2d'); const s = Math.max(1, Math.round(amt / 2)), t = mfCv(MF.w / s, MF.h / s); t.getContext('2d').drawImage(b, 0, 0, t.width, t.height);   /* down-up = blur that also works on iPhone */
    const t2 = mfCv(t.width / 2, t.height / 2); t2.getContext('2d').drawImage(t, 0, 0, t2.width, t2.height); hdFlat(t2); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(t2, 0, 0, MF.w, MF.h); }
  else if(kind === 'pix'){ const s = Math.max(2, Math.round(amt * 1.5)), t = mfCv(Math.ceil(MF.w / s), Math.ceil(MF.h / s)); t.getContext('2d').drawImage(b, 0, 0, t.width, t.height); hdFlat(t); c = mfCv(MF.w, MF.h); const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, t.width * s, t.height * s); }
  else { c = mfCv(MF.w, MF.h); const k = 0.25 + amt / 40;
    hdPixels(c, [b], (o, [d]) => { for(let i = 0; i < d.length; i += 4){ for(let j = 0; j < 3; j++){ const v = d[i + j] / 255; o[i + j] = 255 * (kind === 'dodge' ? 1 - Math.pow(1 - v, 1 + k) : Math.pow(v, 1 + k)); } o[i + 3] = d[i + 3]; } }); }
  MF.fx[kind] = {key, c}; return c;
}
function mfMaskSoft(){   /* the subject mask with edge softness */
  const f = +$('mfFeather').value, M = HD_REC ? hdStill(MF.mask) : MF.mask; if(!f) return M; const c = mfTmp('soft'), x = c.getContext('2d'), s = Math.max(1, f / 2), t = mfCv(MF.w / s, MF.h / s);
  t.getContext('2d').drawImage(M, 0, 0, t.width, t.height); hdFlat(t); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, MF.w, MF.h); return c;
}
function mfCompose(keep){
  const out = keep ? mfCv(MF.w, MF.h) : mfTmp('out'), x = out.getContext('2d'), tgt = $('mfTarget').value, soft = MF.hasMask ? mfMaskSoft() : null;
  const limit = (c, mode) => { if(!soft || mode === 'all') return c; const t = mfTmp('lim'), y = t.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = mode === 'subj' ? 'destination-in' : 'destination-out'; y.drawImage(soft, 0, 0); return t; };
  x.drawImage(MF.base, 0, 0);
  ['blur', 'pix', 'dodge', 'burn'].forEach(k => { const m = MF.maps[k]; if(!m || !m.used) return; const t = mfTmp('fx'), y = t.getContext('2d'); y.drawImage(mfFxImg(k), 0, 0); y.globalCompositeOperation = 'destination-in'; y.drawImage(HD_REC ? hdStill(m) : m, 0, 0); x.drawImage(limit(t, tgt), 0, 0); });
  /* background and the other picture */
  const bg = $('mfBg').value;
  if(soft && bg !== 'keep'){
    const subj = mfTmp('subj'), sx = subj.getContext('2d'); sx.drawImage(out, 0, 0); sx.globalCompositeOperation = 'destination-in'; sx.drawImage(soft, 0, 0);
    const back = mfTmp('back'), bx = back.getContext('2d');
    if(bg === 'white' || bg === 'black'){ bx.fillStyle = bg === 'white' ? '#fff' : '#000'; bx.fillRect(0, 0, MF.w, MF.h); }
    else if(bg === 'blur' || bg === 'pix'){ bx.drawImage(mfFxImg(bg), 0, 0); }
    else if(bg === 'dots'){ bx.fillStyle = '#fff'; bx.fillRect(0, 0, MF.w, MF.h); bx.fillStyle = '#000'; const g = Math.max(6, Math.round(MF.w / 48)); for(let yy = 0; yy < MF.h; yy += g) for(let xx = (yy / g) % 2 ? g / 2 : 0; xx < MF.w; xx += g){ bx.beginPath(); bx.arc(xx, yy, g * .22, 0, 7); bx.fill(); } }
    else if(bg === 'other' && MF.other){
      const o = MF.other, s = Math.max(MF.w / o.width, MF.h / o.height), ow = MF.w / s, oh = MF.h / s, cover = (c2) => c2.drawImage(o, (o.width - ow) / 2, (o.height - oh) / 2, ow, oh, 0, 0, MF.w, MF.h);
      if($('mfOrder').value === 'inside'){   /* the other picture fills the subject shape; my background stays */
        const ins = mfTmp('ins'), ix = ins.getContext('2d'); cover(ix); ix.globalCompositeOperation = 'destination-in'; ix.drawImage(soft, 0, 0); x.drawImage(ins, 0, 0); return out; }
      cover(bx);
    } else { return out; }
    x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, MF.w, MF.h); x.drawImage(back, 0, 0); x.drawImage(subj, 0, 0);
  }
  return out;
}
function mfShow(){
  const cv = $('mfCv'), x = cv.getContext('2d'), out = MF.lastOut || mfCompose(); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(out, 0, 0, cv.width, cv.height);
  const sm = $('mfShow').value, edit = MF.tool === 'subj' || MF.tool === 'bg';
  if(MF.hasMask && (sm === 'always' || (sm === 'edit' && edit))){ const t = MF.ovl && MF.ovl.width === cv.width && MF.ovl.height === cv.height ? MF.ovl : (MF.ovl = mfCv(cv.width, cv.height)); t.getContext('2d').globalCompositeOperation = 'source-over'; t.getContext('2d').clearRect(0, 0, t.width, t.height); { const y = t.getContext('2d'); y.fillStyle = 'rgba(236,72,153,.45)'; y.fillRect(0, 0, t.width, t.height); y.globalCompositeOperation = 'destination-out'; y.drawImage(MF.mask, 0, 0, t.width, t.height); y.globalCompositeOperation = 'source-over'; x.drawImage(t, 0, 0); } }
}
function mfApply(quiet){
  if(window.fotQuiet && Date.now() < window.fotQuiet) return;
  MF.keep = null; if(!MF.base && !mfLoadBase()) return;   /* V1.8.4: after OFF, any change turns it back on */ MF.lastOut = hdDraw(() => mfCompose(true)); mfShow();   /* keep = its own canvas: it goes to the stage */
  clearTimeout(MF.t); MF.t = setTimeout(() => { try{ if(stream) stopCam(); }catch(_){} sidewaysBanner = false; if(!(src && src.mod === 'maskfawn')){ rot = 0; mirror = false; } src = {el: MF.lastOut, w: MF.w, h: MF.h, mod: 'maskfawn'}; draw(); try{ updTabDots(); modSwSync(); }catch(_){} if(!quiet) scrollToStage(); }, 90);
}
/* painting */
function mfPt(e){ const cv = $('mfCv'); return {x: e.offsetX / cv.offsetWidth * MF.w, y: e.offsetY / cv.offsetHeight * MF.h}; }   /* offsetX: right also when the picture is turned, mirrored or cropped on the stage */
function mfDab(p){
  const t = MF.tool, rad = +$('mfSize').value * MF.w / 768 / 2, a = +$('mfStr').value / 100;
  let c, mode = 'source-over', alpha = a * 0.35;
  if(t === 'subj' || t === 'bg'){ c = MF.mask; mode = t === 'subj' ? 'source-over' : 'destination-out'; alpha = 1; MF.hasMask = true; }
  else if(t === 'clean'){ ['blur', 'dodge', 'burn', 'pix'].forEach(k => { const y = MF.maps[k].getContext('2d'); y.globalCompositeOperation = 'destination-out'; y.globalAlpha = a; mfCircle(y, p, rad); }); return; }
  else { c = MF.maps[t]; c.used = true; }
  const y = c.getContext('2d'); y.globalCompositeOperation = mode; y.globalAlpha = alpha; mfCircle(y, p, rad);
}
function mfCircle(y, p, rad){ const g = y.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad); g.addColorStop(0, '#000'); g.addColorStop(.7, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.beginPath(); y.arc(p.x, p.y, rad, 0, 7); y.fill(); }
function mfStroke(p){ const l = MF.last; if(l){ const d = Math.hypot(p.x - l.x, p.y - l.y), st = Math.max(2, +$('mfSize').value * MF.w / 768 / 6); for(let s = st; s < d; s += st) mfDab({x: l.x + (p.x - l.x) * s / d, y: l.y + (p.y - l.y) * s / d}); } mfDab(p); MF.last = p; }
{ const cv = $('mfCv'); cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { if(!mfLoadBase()) return; cv.setPointerCapture(e.pointerId); MF.drawing = true; MF.last = null; mfStroke(mfPt(e)); MF.lastOut = mfCompose(); mfShow(); });
  cv.addEventListener('pointermove', e => { if(!MF.drawing) return; mfStroke(mfPt(e)); cancelAnimationFrame(MF.raf); MF.raf = requestAnimationFrame(() => { MF.lastOut = mfCompose(); mfShow(); }); });
  const up = () => { if(!MF.drawing) return; MF.drawing = false; MF.last = null; mfApply(true); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); }
$('mfTools').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if(!b) return; MF.tool = b.dataset.t; $('mfTools').querySelectorAll('[data-t]').forEach(o => o.classList.toggle('active', o === b)); if(MF.base) mfShow(); });
[['mfSize', 'mfSizeV'], ['mfStr', 'mfStrV'], ['mfAmt', 'mfAmtV'], ['mfFeather', 'mfFeatherV'], ['mfGrow', 'mfGrowV'], ['mfCut', 'mfCutV']].forEach(([a, b]) => $(a).addEventListener('input', () => { $(b).textContent = $(a).value; }));
['mfAmt', 'mfFeather', 'mfTarget', 'mfBg', 'mfOrder', 'mfShow'].forEach(id => $(id).addEventListener(id === 'mfAmt' || id === 'mfFeather' ? 'input' : 'change', () => { $('mfOtherBox').hidden = $('mfBg').value !== 'other'; if(MF.base) mfApply(true); if($('mfBg').value === 'other') mfRollRender();
  if(id === 'mfBg'){ const say = $('mfBg').value !== 'keep' && !MF.hasMask; $('mfMsg').textContent = say ? T_('Find or paint the subject first (tab Subject), then the background can change.') : ''; if(say) toast($('mfMsg').textContent); } }));
['mfGrow', 'mfCut'].forEach(id => $(id).addEventListener('change', () => { if(MF.segRaw) mfMaskFromSeg(); }));
$('mfAll').addEventListener('click', () => { if(!mfLoadBase()) return; const y = MF.mask.getContext('2d'); y.globalCompositeOperation = 'source-over'; y.globalAlpha = 1; y.fillStyle = '#000'; y.fillRect(0, 0, MF.w, MF.h); MF.hasMask = true; MF.segRaw = null; mfApply(true); });
$('mfNone').addEventListener('click', () => { if(!mfLoadBase()) return; MF.mask.getContext('2d').clearRect(0, 0, MF.w, MF.h); MF.hasMask = false; MF.segRaw = null; mfApply(true); });
$('mfInv').addEventListener('click', () => { if(!mfLoadBase() || !MF.hasMask) return; const t = mfCv(MF.w, MF.h), y = t.getContext('2d'); y.fillStyle = '#000'; y.fillRect(0, 0, MF.w, MF.h); y.globalCompositeOperation = 'destination-out'; y.drawImage(MF.mask, 0, 0);
  const m = MF.mask.getContext('2d'); m.globalCompositeOperation = 'copy'; m.globalAlpha = 1; m.drawImage(t, 0, 0); m.globalCompositeOperation = 'source-over'; MF.segRaw = null; mfApply(true); });
$('mfClear').addEventListener('click', () => { Object.values(MF.maps).forEach(m => { m.getContext('2d').clearRect(0, 0, MF.w, MF.h); m.used = false; }); mfApply(true); });
$('mfOff').addEventListener('click', () => modOff('tabMaskCard'));
/* AI subject (MediaPipe Selfie Segmentation, Apache-2.0, vendored in vendor/selfie; made for people) */
async function mfSegmenter(){
  if(MF.seg) return MF.seg; if(MF.segLoading) return MF.segLoading;
  MF.segLoading = (async () => { const base = new URL('vendor/selfie/', location.href).href;
    if(!window.SelfieSegmentation) await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = base + 'selfie_segmentation.js'; sc.onload = res; sc.onerror = () => rej(new Error('cannot load the AI (it needs the app online, not a local file)')); document.head.appendChild(sc); });
    const ss = new window.SelfieSegmentation({locateFile: f => base + f}); await ss.initialize(); MF.seg = ss; return ss; })();
  try{ return await MF.segLoading; }catch(e){ MF.segLoading = null; throw e; }
}
function mfMaskFromSeg(){
  const raw = MF.segRaw; if(!raw) return; const cut = +$('mfCut').value / 100 * 255, grow = +$('mfGrow').value * MF.w / 384;
  const t = mfCv(MF.w, MF.h), y = t.getContext('2d'), id = y.createImageData(MF.w, MF.h);
  for(let i = 0; i < raw.length; i++){ const v = raw[i], a = v >= cut ? 255 : Math.max(0, 255 - (cut - v) * 6); id.data[i * 4 + 3] = a; } y.putImageData(id, 0, 0);
  const m = MF.mask.getContext('2d'); m.globalCompositeOperation = 'copy'; m.globalAlpha = 1;
  if(grow){ m.clearRect(0, 0, MF.w, MF.h); m.globalCompositeOperation = grow > 0 ? 'source-over' : 'source-over'; const r = Math.abs(grow);
    if(grow > 0){ for(let a = 0; a < 6.28; a += .52) m.drawImage(t, Math.cos(a) * r, Math.sin(a) * r); }
    else { m.drawImage(t, 0, 0); m.globalCompositeOperation = 'destination-in'; for(let a = 0; a < 6.28; a += .52) m.drawImage(t, Math.cos(a) * r, Math.sin(a) * r); } }
  else m.drawImage(t, 0, 0);
  m.globalCompositeOperation = 'source-over'; MF.hasMask = true; mfApply(true);
}
$('mfAuto').addEventListener('click', async () => {
  if(!mfLoadBase()) return; const T = t => (window.__i18n ? window.__i18n.tr(t) : t); $('mfAuto').disabled = true; $('mfMsg').textContent = T('Looking for the subject… (first time: loading ≈ 6 MB)');
  try{ const ss = await mfSegmenter(); ss.setOptions({modelSelection: +$('mfModel').value}); let res = null; ss.onResults(r => { res = r; }); await ss.send({image: MF.base});
    if(!res || !res.segmentationMask) throw new Error('no mask');
    const t = mfCv(MF.w, MF.h), y = t.getContext('2d', {willReadFrequently: true}); y.drawImage(res.segmentationMask, 0, 0, MF.w, MF.h); const d = y.getImageData(0, 0, MF.w, MF.h).data, raw = new Uint8Array(MF.w * MF.h);
    let sum = 0; for(let i = 0; i < raw.length; i++){ raw[i] = Math.max(d[i * 4], d[i * 4 + 3]); sum += raw[i]; }
    MF.segRaw = raw; mfMaskFromSeg(); MF.tool = 'subj'; $('mfTools').querySelectorAll('[data-t]').forEach(o => o.classList.toggle('active', o.dataset.t === 'subj')); mfShow();
    $('mfMsg').textContent = sum / raw.length < 3 ? T('No person found. Paint the subject with 🖌, or try "People, wider".') : T('Subject found. Fix the edges with 🖌 Paint subject and ✂️ Paint background.');
  }catch(e){ $('mfMsg').textContent = T('The AI could not run here') + ' (' + errStr(e) + '). ' + T('Paint the subject with 🖌 instead.'); log('Mask & Fawn AI: ' + errStr(e), 'err'); }
  $('mfAuto').disabled = false;
});
/* the other picture: a photo, or one from the Roll */
function mfRollPic(it){ if(it.src && it.src.el) return it.src.el; if(it.mono && it.w){ const c = mfCv(it.w, it.h), x = c.getContext('2d'), id = x.createImageData(it.w, it.h); for(let i = 0; i < it.mono.length; i++){ const v = it.mono[i] ? 0 : 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; } x.putImageData(id, 0, 0); return c; } return it.thumb || null; }
function mfRollRender(){ const box = $('mfRoll'); box.innerHTML = ''; historyQueue.slice(0, 18).forEach(it => { if(!it.thumb) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'mf-th'; const c = it.thumb.cloneNode ? it.thumb : null;
    const im = document.createElement('canvas'); im.width = it.thumb.width; im.height = it.thumb.height; im.getContext('2d').drawImage(it.thumb, 0, 0); b.appendChild(im);
    b.addEventListener('click', async () => { try{ await rollHydrate(it); }catch(_){} MF.other = mfRollPic(it); box.querySelectorAll('.mf-th').forEach(o => o.classList.toggle('active', o === b)); mfApply(true); }); box.appendChild(b); });
  if(!box.children.length){ const p = document.createElement('p'); p.className = 'bhint'; p.textContent = 'Your Roll is empty: pick a photo instead.'; box.appendChild(p); } }
$('mfOtherFile').addEventListener('click', () => $('mfOtherIn').click());
$('mfOtherIn').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if(!f) return; const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { MF.other = im; mfApply(true); }; im.src = u; });
addModSwitch('tabMaskCard');
document.querySelector('#tabMaskCard > .tab-toggle').addEventListener('click', () => setTimeout(() => { if(!$('tabMaskCard').classList.contains('open')) return; if(mfLoadBase()) mfApply(true); }, 40));   /* opening = ON: you paint on the big picture (src/app/stage.js puts #mfCv there) */
['mfSize', 'mfStr', 'mfGrow', 'mfCut'].forEach(id => $(id).addEventListener('change', () => { if($('tabMaskCard').classList.contains('open') && !(src && src.mod === 'maskfawn') && (MF.hasMask || Object.values(MF.maps).some(m => m && m.used))) mfApply(true); }));   /* V1.8.4: sliders work again after OFF */

