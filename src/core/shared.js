'use strict';
/* SHARED HELPERS every part may use. Functions only: no state, nothing runs when this file loads. It loads first. The full list with examples: docs/MOD-KIT.md */
/* a button that asks for a second tap before it does something you cannot take back */
function armed(btn, label, fn){ btn.addEventListener('click', async () => { if(!btn.dataset.armed){ btn.dataset.armed = '1'; const t = btn.textContent; btn.textContent = label; setTimeout(() => { delete btn.dataset.armed; btn.textContent = t; }, 2500); return; } delete btn.dataset.armed; await fn(); }); }
/* a small round button */
function pillBtn(txt, cls){ const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (cls ? ' ' + cls : ''); b.textContent = txt; return b; }
/* printer dots {mono, w, h} -> a canvas */
function monoToCanvas(m){
  const c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
  const x = c.getContext('2d'), id = x.createImageData(m.w, m.h);
  for(let i = 0, j = 0; i < m.mono.length; i++, j += 4){ const v = m.mono[i] ? 17 : 255; id.data[j] = id.data[j+1] = id.data[j+2] = v; id.data[j+3] = 255; }
  x.putImageData(id, 0, 0); return c;
}
/* any picture, video or canvas -> a new canvas, at most maxSide on its long side */
function fitCanvas(el, maxSide){
  const w = el.videoWidth || el.naturalWidth || el.width, h = el.videoHeight || el.naturalHeight || el.height;
  const k = Math.min(1, maxSide / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(el, 0, 0, c.width, c.height); return c;
}
