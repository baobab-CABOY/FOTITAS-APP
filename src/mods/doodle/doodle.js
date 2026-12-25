'use strict';
/* ---------- Doodle 2: draw on the main picture (overlay on the stage) ---------- */
const DP2 = {undo: [], redo: [], tool: 'pen', drawing: false, pts: [], start: null, base: null};
const DP_TOOLS = [['pen', '🖊 Ink'], ['pencil', '✏️ Pencil'], ['marker', '🖍 Marker'], ['spray', '💨 Spray'], ['white', '⚪ White'], ['eraser', '🧽 Eraser']];
function dpOverlay(){
  let ov = $('dpStage'); if(ov) return ov;
  ov = hdWatch(document.createElement('canvas'), true); ov.id = 'dpStage'; ov.className = 'dp-stage'; $('paperSheet').appendChild(ov); dpWire2(ov); return ov;
}
function dpShow(on){
  const ov = dpOverlay(), v = $('view');
  if(!on){ if(!ov.hidden && !DP2.noKeep) dpKeep(ov); DP2.noKeep = false; ov.hidden = true; document.body.classList.remove('doodling'); try{ undoSync(); }catch(_){} dpZoom(1); const zs = $('zoomSlider'); if(zs){ zs.value = 100; } return; }
  if(!src){ const c = mk(384, +$('dpH').value); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); src = {el: c, w: c.width, h: c.height}; rot = 0; mirror = false; draw(); }
  STK.boardAway();   /* Pixel Art's own board would hide the paper */
  let layer = null;
  if(!document.body.classList.contains('doodling')){ if(src && src.doodled && src.base){ layer = src.dpLayer || null; STK.pop('doodle'); DP2.base = src.base; src = src.base; src.keepView = true; draw(); } else DP2.base = src; }
  ov.width = v.width; ov.height = v.height; ov.hidden = false; document.body.classList.add('doodling'); DP2.undo = []; DP2.redo = [];
  if(layer){ ov.getContext('2d').drawImage(layer, 0, 0, ov.width, ov.height); }   /* V1.8.2: carry on where you left off */
  try{ undoSync(); }catch(_){}
  dpSync(); scrollToStage();
}
/* V1.8.1: while doodling the side slider only magnifies the view (it used to crop and re-render: blurry, overlay out of place) */
function dpZoom(z){ const ps = $('paperSheet'); if(!ps) return; z = Math.max(1, +z || 1); ps.style.transformOrigin = '50% 0'; ps.style.transform = z > 1.001 ? 'scale(' + z + ')' : ''; const host = ps.parentElement; if(host) host.classList.toggle('dp-zoomed', z > 1.001); const zv = $('zoomVal'); if(zv) zv.textContent = Math.round(z * 100) + '%'; }
window.DP2 = DP2; window.dpShow = dpShow; window.dpZoom = dpZoom; window.DP2_noKeep = () => { DP2.noKeep = true; };
window.addEventListener('input', e => { if(e.target && e.target.id === 'zoomSlider' && document.body.classList.contains('doodling')){ e.stopImmediatePropagation(); dpZoom(+e.target.value / 100); } }, true);
function dpSync(){ const ov = $('dpStage'), v = $('view'); if(!ov || ov.hidden) return; ov.style.left = v.offsetLeft + 'px'; ov.style.top = v.offsetTop + 'px'; ov.style.width = v.offsetWidth + 'px'; ov.style.height = v.offsetHeight + 'px';
  { const k = v.offsetWidth / Math.max(1, v.width), g = (+$('dpGs').value || 16) * k; ov.style.backgroundSize = g + 'px ' + g + 'px'; ov.style.backgroundPosition = ((+$('dpGx').value || 0) % (+$('dpGs').value || 16)) * k + 'px ' + ((+$('dpGy').value || 0) % (+$('dpGs').value || 16)) * k + 'px'; }
  if(ov.width !== v.width || ov.height !== v.height){ const t = hdDraw(() => { const q = mk(ov.width, ov.height); q.getContext('2d').drawImage(ov, 0, 0); return q; }); ov.width = v.width; ov.height = v.height; ov.getContext('2d').drawImage(t, 0, 0, ov.width, ov.height); } }
window.addEventListener('resize', () => { try{ dpSync(); }catch(_){} }); setInterval(() => { try{ dpSync(); }catch(_){} }, 700);
function dpPt(ov, e){ const r = ov.getBoundingClientRect(); let px = (e.clientX - r.left) * ov.width / r.width, py = (e.clientY - r.top) * ov.height / r.height;
  if($('dpGuide').value === 'grid'){ const g = +$('dpGs').value || 16, gx = (+$('dpGx').value || 0) % g, gy = (+$('dpGy').value || 0) % g; px = Math.round((px - gx) / g) * g + gx; py = Math.round((py - gy) / g) * g + gy; } return [px, py]; }   /* V1.8.2: snaps to exactly the drawn grid */
function dpDot(x, p, sz){ const t = DP2.tool;
  if(t === 'spray'){ for(let i = 0; i < sz * 2; i++){ const a = Math.random() * 6.283, r = Math.random() * sz * 1.6; x.fillRect(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, 1.2, 1.2); } return; }
  if(t === 'pencil'){ for(let i = 0; i < sz * 1.5; i++){ if(Math.random() < .55) x.fillRect(p[0] + (Math.random() - .5) * sz, p[1] + (Math.random() - .5) * sz, 1, 1); } return; }
  if(t === 'marker'){ x.fillRect(p[0] - sz, p[1] - sz * .45, sz * 2, sz * .9); return; }
  x.beginPath(); x.arc(p[0], p[1], (t === 'eraser' ? sz * 1.6 : sz / 2), 0, 6.283); x.fill(); }
function dpSeg(ov, a, b){
  const x = ov.getContext('2d'), sz = +$('dpSize').value, t = DP2.tool; x.globalCompositeOperation = t === 'eraser' ? 'destination-out' : 'source-over'; x.fillStyle = t === 'white' ? '#fff' : '#000';
  const pts = [[a, b]], g = $('dpGuide').value, W = ov.width, H = ov.height;
  if(g === 'sym' || g === 'quad') pts.push([[W - a[0], a[1]], [W - b[0], b[1]]]);
  if(g === 'quad'){ pts.push([[a[0], H - a[1]], [b[0], H - b[1]]]); pts.push([[W - a[0], H - a[1]], [W - b[0], H - b[1]]]); }
  pts.forEach(([p, q]) => { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / Math.max(1, sz / 4))); for(let i = 0; i <= n; i++) dpDot(x, [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n], sz); });
  x.globalCompositeOperation = 'source-over';
}
function dpWire2(ov){
  ov.addEventListener('pointerdown', e => { e.preventDefault(); ov.setPointerCapture(e.pointerId); const x = ov.getContext('2d'); DP2.undo.push(x.getImageData(0, 0, ov.width, ov.height)); if(DP2.undo.length > 30) DP2.undo.shift(); DP2.redo = [];
    DP2.drawing = true; DP2.start = dpPt(ov, e); DP2.last = DP2.start; DP2.sm = DP2.start; DP2.lz = DP2.start; DP2.base = DP2.undo[DP2.undo.length - 1]; dpSeg(ov, DP2.start, DP2.start); });
  ov.addEventListener('pointermove', e => { if(!DP2.drawing) return; e.preventDefault(); const p = dpPt(ov, e);
    if($('dpGuide').value === 'line'){ ov.getContext('2d').putImageData(DP2.base, 0, 0); dpSeg(ov, DP2.start, p); return; }
    let tp = p; const R = (+$('dpStab').value || 0) * ov.width / 384; if(R > 0){ DP2.lz = DP2.lz || DP2.sm; const dx = p[0] - DP2.lz[0], dy = p[1] - DP2.lz[1], d = Math.hypot(dx, dy); if(d <= R) return; DP2.lz = [DP2.lz[0] + dx * (1 - R / d), DP2.lz[1] + dy * (1 - R / d)]; tp = DP2.lz; }   /* V1.8.2 stabilizer: the brush follows on a string */
    const s = +$('dpSmooth').value, k = 1 / (1 + s), q = [DP2.sm[0] + (tp[0] - DP2.sm[0]) * k, DP2.sm[1] + (tp[1] - DP2.sm[1]) * k]; dpSeg(ov, DP2.sm, q); DP2.sm = q; });
  const end = () => { DP2.drawing = false; }; ov.addEventListener('pointerup', end); ov.addEventListener('pointercancel', end);
}
/* V1.8.2: leaving Doodle bakes the strokes into the picture and keeps the layer, so reopening lets you edit them */
function dpKeep(ov){ const x = ov.getContext('2d'); let ink = false; try{ const d = x.getImageData(0, 0, ov.width, ov.height).data; for(let i = 3; i < d.length; i += 16) if(d[i]){ ink = true; break; } }catch(_){}
  if(!ink) return; const layer = hdDraw(() => { const q = mk(ov.width, ov.height); q.getContext('2d').drawImage(ov, 0, 0); return q; }); const base = DP2.base; dpBake(); if(src && src.doodled){ src.base = base || src.base; src.dpLayer = layer; const t = STK.list[STK.list.length - 1]; if(t && t.id === 'doodle') t.layer = layer; } }
function dpBake(){
  const ov = $('dpStage'); if(!ov || ov.hidden) return;
  const steps = STK.list.length > 0, base = steps ? STK.result(1600) : (src && src.mod === 'beta') ? src.el : current(1600);   /* steps: with everything that is on, Sketch too */ if(!base){ return; } STK.took = {id: 'doodle', el: base, f: steps && STK.frame ? {...STK.frame} : null}; $('betaMod').value = 'doodle';
  const c = hdDraw(() => { const q = mk(base.width, base.height), x = q.getContext('2d'); x.drawImage(base, 0, 0); x.drawImage(ov, 0, 0, q.width, q.height); return q; });
  ov.getContext('2d').clearRect(0, 0, ov.width, ov.height); DP2.undo = []; send(c, 'Doodle'); if(src && src.el === c || (src && src.w === c.width && src.h === c.height)){ src.doodled = true; src.base = DP2.base || null; }
}

