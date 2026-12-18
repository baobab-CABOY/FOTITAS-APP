
/* ===================== Dec 9b: Photobooth compose, shapes, Live = Start, helpers ===================== */
const BOOTH9 = {frames: null, mode: 'strip3'};
/* the standard round heart (parametric), scaled into a w × h box at (x, y) */
function heartPath(x, X, Y, w, h){
  x.beginPath();
  for(let i = 0; i <= 64; i++){ const t = i / 64 * Math.PI * 2, hx = 16 * Math.pow(Math.sin(t), 3), hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const px = X + w / 2 + hx / 34 * w, py = Y + h * .44 - hy / 31 * h; i ? x.lineTo(px, py) : x.moveTo(px, py); }
  x.closePath();
}
function shapePath(x, shape, X, Y, w, h){
  if(shape === 'heart') return heartPath(x, X, Y, w, h);
  x.beginPath();
  if(shape === 'circle'){ x.ellipse(X + w / 2, Y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); return; }
  if(shape === 'arch'){ const r = w / 2; x.moveTo(X, Y + h); x.lineTo(X, Y + r); x.arc(X + r, Y + r, r, Math.PI, 0); x.lineTo(X + w, Y + h); x.closePath(); return; }
  if(shape === 'round'){ const r = Math.min(w, h) * .18; x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h); return; }
  x.rect(X, Y, w, h);
}
const SHAPE_K = {'43': .75, sq: 1, '34': 4 / 3, wide: 9 / 16, heart: .92, circle: 1, arch: 1.2, round: .75};
function coverInto(x, f, X, Y, w, h){ const k = Math.max(w / f.width, h / f.height), dw = f.width * k, dh = f.height * k; x.drawImage(f, X + (w - dw) / 2, Y + (h - dh) / 2, dw, dh); }
function star5(x, cx, cy, r){ x.beginPath(); for(let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
function bow(x, cx, cy, r){ x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx - r * 1.4, cy - r, cx - r * 1.3, cy + r * .2); x.quadraticCurveTo(cx - r * .8, cy + r * .6, cx, cy); x.quadraticCurveTo(cx + r * .8, cy + r * .6, cx + r * 1.3, cy + r * .2); x.quadraticCurveTo(cx + r * 1.4, cy - r, cx, cy); x.fill(); x.beginPath(); x.arc(cx, cy, r * .3, 0, Math.PI * 2); x.fill(); }
function daisy(x, cx, cy, r){ x.save(); x.lineWidth = 2; for(let i = 0; i < 8; i++){ const a = i * Math.PI / 4; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * .6, cy + Math.sin(a) * r * .6, r * .4, r * .18, a, 0, Math.PI * 2); x.stroke(); } x.beginPath(); x.arc(cx, cy, r * .25, 0, Math.PI * 2); x.fill(); x.restore(); }
function photoStrip9(frames, theme, shape, grid){
  const Wd = W, n = frames.length, film = theme === 'film', pol = theme === 'polaroid';
  const cols = grid ? 2 : 1, rows = Math.ceil(n / cols), side = film ? 40 : theme === 'plain' ? 14 : 26, gap = grid ? 12 : 14;
  const cw = Math.floor((Wd - side * 2 - gap * (cols - 1)) / cols), k = SHAPE_K[shape] || .75, ch = Math.round(cw * k), extra = pol ? Math.round(cw * .16) : 0;
  const top = 22, bot = 40, H = top + rows * (ch + extra) + (rows - 1) * gap + bot;
  const c = document.createElement('canvas'); c.width = Wd; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, Wd, H); x.fillStyle = '#000'; x.strokeStyle = '#000';
  if(theme === 'comic'){ for(let yy = 4; yy < H; yy += 9) for(let xx = (yy / 9 | 0) % 2 * 4.5; xx < Wd; xx += 9){ x.beginPath(); x.arc(xx, yy, 1.8, 0, Math.PI * 2); x.fill(); } }
  if(film){ x.fillRect(0, 0, 32, H); x.fillRect(Wd - 32, 0, 32, H); x.fillStyle = '#fff'; for(let yy = 10; yy < H - 14; yy += 24){ x.fillRect(9, yy, 14, 14); x.fillRect(Wd - 23, yy, 14, 14); } x.fillStyle = '#000'; }
  if(theme === 'confetti'){ let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for(let i = 0; i < 90; i++){ const px = rnd() * Wd, py = rnd() * H; x.save(); x.translate(px, py); x.rotate(rnd() * 6); if(i % 3 === 0) x.fillRect(-4, -2, 8, 4); else if(i % 3 === 1){ x.beginPath(); x.arc(0, 0, 3, 0, Math.PI * 2); x.fill(); } else star5(x, 0, 0, 5); x.restore(); } }
  frames.forEach((f, i) => {
    const r = Math.floor(i / cols), cI = i % cols, X = side + cI * (cw + gap), Y = top + r * (ch + extra + gap);
    if(pol || theme === 'comic' || theme === 'confetti'){ x.fillStyle = '#fff'; x.fillRect(X - 8, Y - 8, cw + 16, ch + extra + 16); x.fillStyle = '#000'; }
    if(pol){ x.lineWidth = 2; x.strokeRect(X - 8, Y - 8, cw + 16, ch + extra + 16); }
    x.save(); shapePath(x, shape, X, Y, cw, ch); x.clip(); coverInto(x, f, X, Y, cw, ch); x.restore();
    x.lineWidth = theme === 'comic' ? 5 : 3; shapePath(x, shape, X, Y, cw, ch); x.stroke();
    if(theme === 'bows') bow(x, X + cw / 2, Y + 2, 13);
    if(theme === 'hearts' || theme === 'stars' || theme === 'flowers'){ for(let yy = Y + 10; yy < Y + ch; yy += 28){ [side / 2, Wd - side / 2].forEach(px => { if(theme === 'hearts'){ heartPath(x, px - 9, yy - 9, 18, 18); x.fill(); } else if(theme === 'stars') star5(x, px, yy, 9); else daisy(x, px, yy, 10); }); } }
  });
  if(theme === 'classic'){ x.lineWidth = 8; x.strokeRect(4, 4, Wd - 8, H - 8); }
  const by = H - bot / 2;
  if(theme === 'hearts') for(let i = 0; i < 7; i++){ heartPath(x, Wd / 2 - 99 + i * 30, by - 9, 18, 18); x.fill(); }
  if(theme === 'stars') for(let i = 0; i < 7; i++) star5(x, Wd / 2 - 90 + i * 30, by, 9);
  if(theme === 'bows') for(let i = 0; i < 5; i++) bow(x, Wd / 2 - 80 + i * 40, by, 9);
  if(theme === 'flowers') for(let i = 0; i < 6; i++) daisy(x, Wd / 2 - 85 + i * 34, by, 11);
  return c;
}
function boothCompose(){
  const f = BOOTH9.frames; if(!f || !f.length) return;
  const grid = BOOTH9.mode === '4' || BOOTH9.mode === 'crazy';
  const c = photoStrip9(f, $('stTheme').value, $('stRatio').value, grid);
  sidewaysBanner = false; rot = 0; src = {el: c, w: c.width, h: c.height, mod: 'booth'}; draw();
}
/* live colour filter (Funny Mirror…) goes into the shot */
function grabFx(){ const c = grabFrameCanvas(false); if(!c) return c; try{ if(preFx){ const m = preFx(c); if(m) return m; } }catch(_){} return c; }
['stTheme', 'stRatio'].forEach(id => $(id).addEventListener('change', () => { if(BOOTH9.frames && src && src.mod === 'booth') boothCompose(); }));

/* Live = Start while the Photobooth or Scanline options are open (no separate Start button) */
function capOpen(){ return !$('boothPanel').hidden ? 'booth' : !$('scanPanel').hidden ? 'scan' : ''; }
function capLiveLabel(){ const k = capOpen(), b = $('btnLive'); b.classList.toggle('as-start', !!k); b.dataset.start = k === 'booth' ? '▶ START' : k === 'scan' ? (slitActive ? '■ STOP' : '▶ SCAN') : ''; }
$('btnLive').addEventListener('click', e => {
  const k = capOpen(); if(!k) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if(k === 'booth') runPhotoBooth(); else startScanOnce();
  setTimeout(capLiveLabel, 50);
}, true);
['btnBoothMenu', 'btnScanMenu'].forEach(id => $(id).addEventListener('click', () => setTimeout(capLiveLabel, 0)));
setInterval(capLiveLabel, 700);
/* opening a mod closes the Photobooth / Scanline options */
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('#tabGrid .tab-toggle, #lfGrid .tab-toggle'); if(!t) return; if(capOpen() && !slitActive){ ['scan', 'booth'].forEach(k => { $(k + 'Panel').hidden = true; }); $('btnBoothMenu').classList.remove('active'); $('btnScanMenu').classList.remove('active'); capLiveLabel(); } }, true);

/* Decoupage: opening it cuts the photo out (so it is ON, with its switch, like the other mods) */
document.querySelector('#tabCollageCard > .tab-toggle').addEventListener('click', () => setTimeout(() => { if($('tabCollageCard').classList.contains('open') && src && !src.mod && !src.pano){ try{ cutOriginal = null; cutEdits = null; cutRun(); }catch(_){} } }, 60));
/* General: live view size, filter + crop button colours */
$('panX').addEventListener('input', e => { if(!stream || src) return; e.stopImmediatePropagation(); const k = .35 + (+$('panX').value / 1000) * .65; document.documentElement.style.setProperty('--liveScale', k); }, true);
setInterval(() => {
  const live = !!stream && !src; document.body.classList.toggle('live-size', live); if(live && $('panX').disabled){ $('panX').disabled = false; $('panX').value = Math.round(((parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--liveScale')) || 1) - .35) / .65 * 1000); }
  $('btnLiveFx').classList.toggle('fx-on', !!liveFx && !viewRaw); $('btnLiveFx').classList.toggle('fx-off', !liveFx || !!viewRaw);
  $('btnCanvas').classList.toggle('crop-on', !!canvasMode);
}, 400);

