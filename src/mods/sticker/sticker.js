'use strict';
function stkPad(kind){ return kind === 'none' ? 14 : kind === 'film' ? 36 : (kind === 'hearts' || kind === 'stars' || kind === 'cats') ? 34 : 26; }
/* remember the photo that was on screen before the Zine tab replaced it */
var stkKeepBase = false;
function stkRememberPhoto(){
  if(stkKeepBase) return;
  if(!src || src.mod === 'zine' || src.mod === 'optic' || !src.el || src.pano) return;
  try{
    const sw = src.el.videoWidth || src.el.naturalWidth || src.el.width || src.w, sh = src.el.videoHeight || src.el.naturalHeight || src.el.height || src.h;
    if(!sw || !sh) return;
    const k = Math.min(1, 1600 / Math.max(sw, sh)), c = document.createElement('canvas');
    c.width = Math.round(sw * k); c.height = Math.round(sh * k); c.getContext('2d').drawImage(src.el, 0, 0, c.width, c.height);
    stkBase = c;
  }catch(_){}
}
/* V1.7.3: Icons = one big sticker (1 row) or a sheet, no Make / Frame; Useful = the templates */
let stkMode = 'icons', stkOvr = null;   /* Dec 9: Useful moved to the USEFUL mod (it renders through stkOvr) */
function stkKindEff(){ return stkOvr ? stkOvr.kind : 'sticker'; }
function stkFrameEff(){ return stkOvr ? (stkOvr.frame || 'none') : 'none'; }
function buildStickerCanvas(){
  const kind = stkKindEff(), frame = stkFrameEff(), text = stkOvr ? (stkOvr.text || '') : '';
  const n = stkOvr ? (stkOvr.n || 6) : 1, size = stkOvr ? .7 : (+$('stkPSize').value || 40) / 100, pad = stkPad(frame);
  const usePhoto = !stkOvr && kind === 'sticker' && $('stkUsePhoto').checked && stkBase;
  const c = document.createElement('canvas'); c.width = W;
  const font = (px, b) => (b ? 'bold ' : '') + px + 'px Space Mono, Courier New, monospace';
  const iconAt = stkIconAtFn();
  const inner = W - pad * 2;
  let h;
  if(usePhoto) h = Math.round(stkBase.height * W / stkBase.width);
  else if(kind === 'sticker') h = Math.round(inner * size) + pad * 2 + (text ? 44 : 0);
  else if(kind === 'sheet'){ h = pad * 2 + n * Math.round(inner / 4) + (text ? 40 : 0); }
  else if(kind === 'todo' || kind === 'lined') h = pad * 2 + 56 + n * 38;
  else if(kind === 'dots') h = pad * 2 + Math.max(4, n) * 32;
  else if(kind === 'cal') h = pad * 2 + 74 + 6 * 46;
  else if(kind === 'ticket') h = 230;
  else if(kind === 'tag') h = 240;
  else h = 200;
  c.height = Math.max(80, h);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#000'; x.strokeStyle = '#000';
  if(usePhoto){
    x.drawImage(stkBase, 0, 0, W, c.height);
    const s = Math.round(W * size), ic = stkHalo(stkIconCanvas(iconAt(0), s), Math.max(3, Math.round(s * 0.04)));
    const px = (+$('stkX').value) / 100, py = (+$('stkY').value) / 100, ang = (+$('stkRot').value || 0) * Math.PI / 180;
    /* Dec 9: rotates around its centre and always stays on the photo */
    x.save(); x.translate(ic.width / 2 + px * Math.max(0, W - ic.width), ic.height / 2 + py * Math.max(0, c.height - ic.height)); x.rotate(ang); x.drawImage(ic, -ic.width / 2, -ic.height / 2); x.restore();
    if(text){ x.font = font(22, true); x.textAlign = 'center'; const tw = x.measureText(text).width + 24; x.fillStyle = '#fff'; x.fillRect(W / 2 - tw / 2, c.height - pad - 40, tw, 32); x.fillStyle = '#000'; x.fillText(text, W / 2, c.height - pad - 17); }
  } else if(kind === 'sticker'){
    const s = Math.round(inner * (stkOvr ? size : 1)); x.drawImage(stkIconCanvas(iconAt(0), s), (W - s) / 2, pad);
    if(text){ x.font = font(24, true); x.textAlign = 'center'; x.fillText(text, W / 2, pad + s + 32); }
  } else if(kind === 'sheet'){
    let y = pad;
    if(text){ x.font = font(22, true); x.textAlign = 'center'; x.fillText(text, W / 2, y + 26); y += 40; }
    const cell = Math.round(inner / 4), s = Math.round(cell * 0.8);
    for(let r = 0; r < n; r++) for(let k = 0; k < 4; k++){ x.drawImage(stkIconCanvas(iconAt(r * 4 + k), s), pad + k * cell + (cell - s) / 2, y + r * cell + (cell - s) / 2); }
  } else if(kind === 'todo' || kind === 'lined'){
    x.font = font(24, true); x.textAlign = 'left'; x.fillText(text || (kind === 'todo' ? 'TO DO' : 'NOTES'), pad + 6, pad + 32);
    x.fillRect(pad + 6, pad + 42, inner - 12, 3);
    for(let i = 0; i < n; i++){
      const y = pad + 56 + i * 38 + 30;
      if(kind === 'todo'){ x.lineWidth = 2.5; x.strokeRect(pad + 8, y - 20, 20, 20); x.fillRect(pad + 38, y, inner - 46, 1.5); }
      else x.fillRect(pad + 6, y, inner - 12, 1.5);
    }
  } else if(kind === 'dots'){
    if(text){ x.font = font(18, true); x.textAlign = 'center'; x.fillText(text, W / 2, pad + 6); }
    for(let y = pad + 16; y < c.height - pad; y += 16) for(let a = pad + 8; a < W - pad; a += 16){ x.beginPath(); x.arc(a, y, 1.6, 0, Math.PI * 2); x.fill(); }
  } else if(kind === 'cal'){
    const d = new Date(), y0 = d.getFullYear(), m0 = d.getMonth(), first = (new Date(y0, m0, 1).getDay() + 6) % 7, days = new Date(y0, m0 + 1, 0).getDate();
    const cw = inner / 7, top = pad + 74;
    x.textAlign = 'center'; x.font = font(24, true);
    x.fillText(text || d.toLocaleString('en', {month: 'long'}).toUpperCase() + ' ' + y0, W / 2, pad + 30);
    x.font = font(14, true); ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((t, i) => x.fillText(t, pad + cw * i + cw / 2, pad + 60));
    x.lineWidth = 1.2;
    for(let i = 0; i < 42; i++){
      const r = Math.floor(i / 7), k = i % 7, dn = i - first + 1;
      x.strokeRect(pad + k * cw, top + r * 46, cw, 46);
      if(dn >= 1 && dn <= days){ x.font = font(14, dn === d.getDate()); x.textAlign = 'left'; x.fillText(String(dn), pad + k * cw + 4, top + r * 46 + 16); if(dn === d.getDate()){ x.lineWidth = 3; x.strokeRect(pad + k * cw + 2, top + r * 46 + 2, cw - 4, 42); x.lineWidth = 1.2; } }
    }
  } else if(kind === 'ticket'){
    x.textAlign = 'center'; x.font = font(16, true); x.fillText('★ FOTITAS ★', W / 2, pad + 24);
    x.font = font(40, true); x.fillText(text || 'ADMIT ONE', W / 2, pad + 84, inner - 20);
    x.setLineDash([8, 6]); x.lineWidth = 2; x.beginPath(); x.moveTo(pad, 150); x.lineTo(W - pad, 150); x.stroke(); x.setLineDash([]);
    x.font = font(14, false); const sn = 'Nº ' + String(Math.floor(Math.random() * 900000) + 100000);
    x.fillText(sn + ' · ' + new Date().toLocaleDateString(), W / 2, 182);
    x.fillStyle = '#fff'; for(const b of [150]){ x.beginPath(); x.arc(0, b, 14, 0, Math.PI * 2); x.arc(W, b, 14, 0, Math.PI * 2); x.fill(); }
  } else if(kind === 'tag'){
    stkRR(x, pad, pad, inner, 74, 14); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = font(36, true); x.fillText('HELLO', W / 2, pad + 40); x.font = font(15, true); x.fillText('my name is', W / 2, pad + 64);
    x.fillStyle = '#000'; x.font = font(text.length > 12 ? 28 : 40, true); x.fillText(text || '________', W / 2, pad + 140, inner - 12);
  }
  stkFrame(x, W, c.height, frame);
  return c;
}
function stkSync(){
  const photo = $('stkUsePhoto').checked;
  $('stkKindRow').hidden = true; $('stkFrameRow').hidden = true; $('stkIconsBox').hidden = false;
  $('stkPos').hidden = !photo;
  $('stkPhotoInfo').hidden = !(photo && !stkBase); $('stkPhotoInfo').textContent = 'Load a photo first (Camera / Library), then switch this on.';
  $('stkSizeV').textContent = $('stkSize').value + '%'; $('stkNV').textContent = $('stkN').value;
}


/* ---------- V1.7.3 Sticker module: sets, Mix, Label sheets, Favorites ---------- */
let stkSet = 'useful', stkMix = false, stkMixSeed = 1;
function stkRand(seed){ let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ t >>> 15, 1 | t); r ^= r + Math.imul(r ^ r >>> 7, 61 | r); return ((r ^ r >>> 14) >>> 0) / 4294967296; }; }
function stkSetKeys(){ return STK_SETS[stkSet] || STK_SETS.cute; }
function stkIconAtFn(){
  if(!stkMix) return () => stkIcon;
  const keys = stkSetKeys(), rnd = stkRand(stkMixSeed), pick = [];
  return i => { while(pick.length <= i) pick.push(keys[Math.floor(rnd() * keys.length)]); return pick[i]; };
}
function stkRenderPicker(){
  const g = $('stkIcons'); if(!g) return;
  g.innerHTML = ''; g.dataset.set = stkSet;
  stkSetKeys().forEach(k => {
    if(!STK_ICONS[k]) return; const b = document.createElement('button'); b.type = 'button'; b.dataset.icon = k; b.title = STK_ICONS[k][0];
    const cv = stkIconCanvas(k, 40); cv.style.cssText = 'width:30px;height:30px;display:block;margin:0 auto'; b.appendChild(cv);
    const t = document.createElement('span'); t.textContent = STK_ICONS[k][0]; b.appendChild(t);
    b.classList.toggle('active', !stkMix && k === stkIcon); g.appendChild(b);
  });
  $('stkMix').classList.toggle('active', stkMix);
}
$('stkIcons').addEventListener('click', e => {
  const b = e.target.closest('button[data-icon]'); if(!b) return;
  stkIcon = b.dataset.icon; stkMix = false;
  $('stkIcons').querySelectorAll('button').forEach(o => o.classList.toggle('active', o === b)); $('stkMix').classList.remove('active');
  updateZineLivePreview();
});
$('stkMix').addEventListener('click', () => {   /* each tap = a new random mix from this set */
  stkMix = true; stkMixSeed = (Math.random() * 1e9) | 0;
  $('stkIcons').querySelectorAll('button').forEach(o => o.classList.remove('active')); $('stkMix').classList.add('active');
  updateZineLivePreview();
});

/* Label: one line by default, label sheets in a grid (owner V1.7.3 review) */
const LBL_FONTS = {mono: 'bold {s}px "Space Mono","Courier New",monospace', typewriter: '{s}px "FT Special Elite","American Typewriter","Courier New",monospace',
  courier: '{s}px "FT Courier Prime","Courier New",monospace', cutive: '{s}px "FT Cutive Mono","Courier New",monospace', zmarker: '{s}px "FT Permanent Marker","Marker Felt",cursive', scrawl: '{s}px "FT Rock Salt","Bradley Hand",cursive',
  bangers: '{s}px "FT Bangers",Impact,sans-serif', glitch: '{s}px "FT Rubik Glitch",Impact,sans-serif', graffiti: '{s}px "FT Sedgwick","Marker Felt",cursive', scribble: '{s}px "FT Reenie Beanie","Bradley Hand",cursive', impact: '{s}px Impact,"Arial Black",sans-serif', implabel: '{s}px "FT Impact Label",Impact,sans-serif', implabelrev: '{s}px "FT Impact Label Reversed",Impact,sans-serif',
  sans: 'bold {s}px Arial,Helvetica,sans-serif', georgia: 'italic bold {s}px Georgia,serif', marker: 'bold {s}px "Marker Felt","Comic Sans MS",cursive', hand: '{s}px "Bradley Hand","Comic Sans MS",cursive',
  comic: 'bold {s}px "Comic Sans MS",cursive', dynamo: '700 {s}px "FT Saira XC",Impact,"Arial Narrow",sans-serif', steno: '{s}px "OCR A Std","OCR A Extended","Courier New",monospace', serif: '{s}px Georgia,"Times New Roman",serif', script: '{s}px "Snell Roundhand","Brush Script MT",cursive', chalk: 'bold {s}px "Chalkboard SE",Chalkboard,"Comic Sans MS",cursive', note: '{s}px Noteworthy,"Bradley Hand",cursive', didot: 'bold {s}px Didot,"Bodoni 72",Georgia,serif', futura: 'bold {s}px Futura,"Century Gothic",sans-serif', avenir: '{s}px "Avenir Next",Avenir,Arial,sans-serif', copper: '{s}px Copperplate,"Copperplate Gothic Light",serif', rockwell: 'bold {s}px Rockwell,"Courier New",serif', papyrus: '{s}px Papyrus,fantasy', party: '{s}px "Party LET","Comic Sans MS",cursive', symbols: '{s}px Wingdings,"Zapf Dingbats","Arial Unicode MS",sans-serif', stencil: 'bold {s}px "Stencil","Arial Black",sans-serif', round: 'bold {s}px "Arial Rounded MT Bold","Arial Rounded MT",Arial,sans-serif'};
const LBL_SUGG = ['make art, not war', 'WARNING', 'DANGER', 'PILLS\nmorning · noon · night', 'EXPIRY DATE: __ / __ / __', 'I love you !', 'OPENED ON: __ / __', 'LEFTOVERS\ndo not eat ♥',
  'PRIVATE · knock first', 'RETURN TO: ____________', 'FRAGILE · handle with care', 'HANDMADE WITH ♥', 'SPICY !!', 'FREE HUGS', 'THIS IS NOT A DRILL', 'water me on Sundays'];
function lblFit(x, lines, fontKey, size, maxW, maxH){
  let s = size;
  for(; s > 6; s--){ x.font = (LBL_FONTS[fontKey] || LBL_FONTS.mono).replace('{s}', s); const w = Math.max(...lines.map(l => x.measureText(l).width)); if(w <= maxW && lines.length * s * 1.18 <= maxH) break; }
  return s;
}
function buildLabelCanvas(){
  const text = ($('lblText').value || '').replace(/\s+$/, '') || ' ';
  const lines = text.split('\n'), cols = +$('lblCols').value || 1, rows = +$('lblRows').value || 1;
  const vert = $('lblDir').value === 'v', style = $('lblStyle').value, align = $('lblAlign').value, font = $('lblFont').value;
  const gap = cols > 1 || rows > 1 ? 8 : 0, lw = Math.floor((W - gap * (cols - 1)) / cols), lh = Math.max(40, Math.round((+$('lblH').value || 14) * 8));
  const c = document.createElement('canvas'); c.width = W; c.height = rows * lh + gap * (rows - 1);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  for(let r = 0; r < rows; r++) for(let k = 0; k < cols; k++){
    const ox = k * (lw + gap), oy = r * (lh + gap), pad = style === 'plain' ? 4 : 10;
    x.save(); x.translate(ox, oy); x.fillStyle = '#000'; x.strokeStyle = '#000';
    if(style === 'border'){ x.lineWidth = 3; x.strokeRect(2, 2, lw - 4, lh - 4); }
    else if(style === 'double'){ x.lineWidth = 3; x.strokeRect(2, 2, lw - 4, lh - 4); x.lineWidth = 1.2; x.strokeRect(7, 7, lw - 14, lh - 14); }
    else if(style === 'rounded'){ x.lineWidth = 3; stkRR(x, 2, 2, lw - 4, lh - 4, Math.min(18, lh / 3)); x.stroke(); }
    else if(style === 'banner'){ stkRR(x, 1, 1, lw - 2, lh - 2, 6); x.fill(); }
    else if(style === 'dymo' || style === 'impact'){ stkRR(x, 1, 1, lw - 2, lh - 2, Math.min(style === 'impact' ? 4 : 10, lh / 4)); x.fill(); x.fillStyle = '#fff'; for(let i = 0; i < lw * lh / 140; i++) x.fillRect(Math.random() * lw, Math.random() * lh, 1, 1); x.fillStyle = '#000'; }   /* V1.8.2: a real-looking embossed tape (grain, then letters that wobble) */
    else if(style === 'cut'){ x.lineWidth = 2; x.setLineDash([8, 6]); x.strokeRect(1, 1, lw - 2, lh - 2); x.setLineDash([]); }
    else if(style === 'tag'){ x.lineWidth = 3; x.beginPath(); x.moveTo(lh * 0.35, 2); x.lineTo(lw - 2, 2); x.lineTo(lw - 2, lh - 2); x.lineTo(lh * 0.35, lh - 2); x.lineTo(2, lh / 2); x.closePath(); x.stroke(); x.beginPath(); x.arc(lh * 0.3, lh / 2, Math.min(7, lh / 8), 0, Math.PI * 2); x.stroke(); }
    const tagPad = style === 'tag' ? lh * 0.45 : 0;
    const bw = (vert ? lh : lw) - pad * 2 - tagPad, bh = (vert ? lw : lh) - pad * 2;
    const s = lblFit(x, lines, font, +$('lblSize').value || 28, bw, bh);
    const dymo = style === 'dymo' || style === 'impact', imp = style === 'impact'; x.fillStyle = style === 'banner' || dymo ? '#fff' : '#000'; x.textBaseline = 'middle';
    x.translate(tagPad + (lw - tagPad) / 2, lh / 2); if(vert) x.rotate(-Math.PI / 2);
    x.textAlign = align; const ax = align === 'left' ? -bw / 2 : align === 'right' ? bw / 2 : 0;
    if(dymo){ x.font = fontCss(imp ? 'implabelrev' : 'dynamo', s);   /* V1.8.4: Impact Label tape uses the real font (white letters on the black tape) */ lines.forEach((l, i) => { const yy = (i - (lines.length - 1) / 2) * s * 1.18, up = l.toUpperCase(), tw = x.measureText(up).width * 1.08; let cx = align === 'left' ? -bw / 2 : align === 'right' ? bw / 2 - tw : -tw / 2;
        for(const ch of up){ const cw = x.measureText(ch).width * 1.08; x.save(); x.translate(cx + cw / 2, yy + (Math.random() - .5) * s * .08); x.rotate((Math.random() - .5) * .06); x.textAlign = 'center';
          if(imp){ x.fillStyle = '#fff'; x.fillText(ch, 0, 0); }   /* V1.8.3 Impact Label look-alike: rounded, punched, a press line through the middle */
          else x.fillText(ch, 0, 0); x.restore(); cx += cw; } }); }
    else lines.forEach((l, i) => x.fillText(l, ax, (i - (lines.length - 1) / 2) * s * 1.18));
    x.restore();
  }
  return c;
}
(function lblInit(){
  const box = $('lblSugg');
  LBL_SUGG.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = t.replace('\n', ' · '); b.dataset.t = t; box.appendChild(b); });
  box.addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if(!b) return; $('lblText').value = b.dataset.t; lblRows(); updateZineLivePreview(); });
  const lblRows = () => { $('lblText').rows = Math.min(5, Math.max(1, $('lblText').value.split('\n').length)); };
  $('lblText').addEventListener('input', lblRows);
  const vals = () => { $('lblSizeV').textContent = $('lblSize').value; $('lblColsV').textContent = $('lblCols').value; $('lblRowsV').textContent = $('lblRows').value; $('lblHV').textContent = $('lblH').value + ' mm'; };
  ['lblSize', 'lblCols', 'lblRows', 'lblH'].forEach(id => $(id).addEventListener('input', vals)); vals();
})();

/* Favorites: any Useful / Cute / Label / QR setup, kept on this device */
const FAV_KEY = 'fotitasStickerFavs', FAV_IDS = {p3Sticker: ['stkUsePhoto', 'stkX', 'stkY', 'stkPSize', 'stkRot'], p3Type: ['lblText', 'lblFont', 'lblStyle', 'lblAlign', 'lblSize', 'lblCols', 'lblRows', 'lblH', 'lblDir'], p3Cipher: ['cipherInput', 'cipherStyle']};
function favLoad(){ try{ return JSON.parse(localStorage.getItem(FAV_KEY) || '[]') || []; }catch(_){ return []; } }
function favSave(a){ try{ localStorage.setItem(FAV_KEY, JSON.stringify(a)); return true; }catch(_){ log('Favorites: this device is out of space.', 'err'); return false; } }
function favAdd(){
  const tab = activeZineSubTab; if(!FAV_IDS[tab]) return;
  const v = {}; FAV_IDS[tab].forEach(id => v[id] = $(id).type === 'checkbox' ? $(id).checked : $(id).value);
  const c = tab === 'p3Sticker' ? buildStickerCanvas() : tab === 'p3Type' ? buildLabelCanvas() : buildCipherSlipCanvas();
  const k = Math.min(1, 120 / c.width), t = document.createElement('canvas'); t.width = Math.round(c.width * k); t.height = Math.max(1, Math.round(Math.min(c.height, c.width * 1.6) * k));
  t.getContext('2d').drawImage(c, 0, 0, c.width, Math.min(c.height, c.width * 1.6), 0, 0, t.width, t.height);
  const thumb = t.toDataURL('image/png'), a = favLoad();
  if(a.some(f => f.thumb === thumb)){ fotiAsk('★ Already a favorite', 'This exact sticker is already in your favorites.', [['OK']]); return; }   /* Dec 9: no duplicates */
  let photo = null;   /* Dec 9: keep the modded sticker (photo + position + angle), not only the icon */
  if(tab === 'p3Sticker' && $('stkUsePhoto').checked && stkBase){ const k2 = Math.min(1, 600 / Math.max(stkBase.width, stkBase.height)), pc = document.createElement('canvas'); pc.width = Math.round(stkBase.width * k2); pc.height = Math.round(stkBase.height * k2); pc.getContext('2d').drawImage(stkBase, 0, 0, pc.width, pc.height); photo = pc.toDataURL('image/jpeg', .82); }
  a.unshift({tab, mode: stkMode, set: stkSet, icon: stkIcon, mix: stkMix ? stkMixSeed : 0, v, photo, thumb, t: Date.now()});
  if(favSave(a.slice(0, 60))){ log('★ Saved to favorites.', 'ok'); $('btnFavAdd').textContent = '★ Saved'; setTimeout(() => { $('btnFavAdd').textContent = '☆ Add to favorites'; }, 1200); }
}
function favRender(){
  const g = $('favGrid'), a = favLoad(); g.innerHTML = '';
  $('favEmpty').hidden = a.length > 0;
  a.forEach((f, i) => {
    const d = document.createElement('div'); d.className = 'fav-item';
    const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.title = 'Use this one';
    const im = new Image(); im.src = f.thumb; im.alt = ''; b.appendChild(im);
    const x = document.createElement('button'); x.type = 'button'; x.className = 'fav-x'; x.dataset.del = i; x.textContent = '✕'; x.title = 'Remove';
    d.appendChild(b); d.appendChild(x); g.appendChild(d);
  });
}
function zineShowTab(tab, mode){
  activeZineSubTab = tab;
  if(mode){ stkMode = mode; if(mode === 'icons' && +$('stkN').value > 4) $('stkN').value = 1; if(mode === 'useful' && +$('stkN').value < 3) $('stkN').value = 6; }
  $('p3Tabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab && (!b.dataset.mode || b.dataset.mode === stkMode)));
  $('stkSets').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.set === stkSet));
  if(tab === 'p3Sticker') stkSync();
  ['p3Type', 'p3Cipher', 'p3Sticker', 'p3Fav'].forEach(id => $(id).hidden = (id !== tab));
  $('favBar').hidden = tab === 'p3Fav';
  if(tab === 'p3Sticker' && $('stkIcons').dataset.set !== stkSet){ if(!stkMix && !stkSetKeys().includes(stkIcon)) stkIcon = stkSetKeys()[0]; stkRenderPicker(); }
  if(tab === 'p3Fav') favRender(); else updateZineLivePreview();
}
$('favGrid').addEventListener('click', e => {
  const a = favLoad(), del = e.target.closest('[data-del]');
  if(del){ a.splice(+del.dataset.del, 1); favSave(a); favRender(); return; }
  const b = e.target.closest('button[data-i]'); if(!b) return;
  const f = a[+b.dataset.i]; if(!f) return;
  Object.keys(f.v || {}).forEach(id => { const e2 = $(id); if(!e2) return; if(e2.type === 'checkbox') e2.checked = !!f.v[id]; else e2.value = f.v[id]; });
  if(f.photo){ const im = new Image(); im.onload = () => { const pc = document.createElement('canvas'); pc.width = im.width; pc.height = im.height; pc.getContext('2d').drawImage(im, 0, 0); stkBase = pc; stkKeepBase = true; updateZineLivePreview(); }; im.src = f.photo; }
  if(f.tab === 'p3Sticker'){ stkMode = 'icons'; if(f.v && ['sticker', 'sheet'].includes(f.v.stkKind)){ f.v.stkN = f.v.stkKind === 'sticker' ? 1 : f.v.stkN; delete f.v.stkKind; } stkSet = f.set || 'cute'; stkIcon = f.icon; stkMix = !!f.mix; stkMixSeed = f.mix || 1; $('stkIcons').dataset.set = ''; }
  zineShowTab(f.tab, f.tab === 'p3Sticker' ? stkMode : null);
});
$('btnFavAdd').addEventListener('click', favAdd);
stkRenderPicker();

function updateZineLivePreview(force){
  /* V1.8.3: only when Sticker / Optical is open or already on the stage. The icon library loads its drawings in the
     background and its onload used to put a sticker on the stage (owner: every session started with an arrow sticker). */
  const isOpen = id => { const c = $(id); return !!(c && c.classList.contains('open')); };
  if(!force && !isOpen('tabZineCard') && !isOpen('tabOpticCard')) return;
  clearInterval(wiggleTimer);
  stkRememberPhoto(); stkSync();
  let c, long = false;
  if(activeZineSubTab === 'p3Sticker') c = buildStickerCanvas();
  else if(activeZineSubTab === 'p3Type') c = buildLabelCanvas();
  else if(activeZineSubTab === 'p3Cipher') c = buildCipherSlipCanvas();
  else { c = buildOpticArtCanvas(); long = opticLenCm() > 0; }

  sidewaysBanner = false; 
  if(stream) stopCam();
  src = {el: c, w: c.width, h: c.height, opticLong: long, mod: (long || activeZineSubTab === 'p3Optic') ? 'optic' : 'zine'};
  rot = 0;
  draw();
  if(long) $('info').textContent = 'Optical strip · '+opticLenCm()+' cm · press Print to stream it continuously';
}

[
  'lblText','lblFont','lblStyle','lblAlign','lblDir','lblSize','lblH','lblCols','lblRows',
  'cipherInput','cipherStyle',
  'opticPattern','opticOverlayText','opticTextMode','opticTextStyle','opticTextBlend',
  'opticTextX','opticTextY','opticTextZoom',
  'opticFreq','opticFreq2','opticOffX','opticOffY','opticTwist','opticWarp',
  'opticPinch','opticFolds','opticPhase','opticPoster','opticLenCm','opticFit',
  'stkUsePhoto','stkX','stkY','stkPSize','stkRot'
].forEach(id => {
  ['input', 'change'].forEach(k => $(id).addEventListener(k, () => updateZineLivePreview()));   /* never pass the event: it counted as "force" */
});
/* HD: drawn again, bigger (src/core/hd-canvas.js) */
buildStickerCanvas = hdFn(buildStickerCanvas); buildLabelCanvas = hdFn(buildLabelCanvas);
