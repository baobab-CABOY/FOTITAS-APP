'use strict';
/* FRAME: the border, the text and the date around the finished picture. Drawn last, in SD and HD (targetW). Moved out of legacy/ on 2026-12-25. The controls are in src/mods/frame/. */
function getStampText(){
  const opt = $('stampOpt').value;
  const cap = $('caption').value.trim();
  const own = opt === 'custom' && $('stampDate') && /^\d{4}-\d\d-\d\d$/.test($('stampDate').value) ? $('stampDate').value.split('-').map(Number) : null;
  const d = own ? new Date(own[0], own[1] - 1, own[2]) : new Date();
  const yyyy = d.getFullYear(), mm = String(d.getMonth()+1).padStart(2,'0'), dd = String(d.getDate()).padStart(2,'0');
  const hh = String(d.getHours()).padStart(2,'0'), mi = String(d.getMinutes()).padStart(2,'0');
  if(opt === 'date' || opt === 'custom') return cap ? `${cap} · ${yyyy}.${mm}.${dd}` : `${yyyy}.${mm}.${dd}`;
  if(opt === 'datetime') return cap ? `${cap} · ${yyyy}.${mm}.${dd} ${hh}:${mi}` : `${yyyy}.${mm}.${dd} ${hh}:${mi}`;
  if(opt === 'sign') return cap;
  return '';
}

function drawFrameDeco(x, f, W2, H2, px, py, iw, ih, T, S){
  if(f.startsWith('kid')){ x.save(); x.strokeStyle = '#000'; x.fillStyle = '#000'; x.lineWidth = Math.max(3, T);
    x.strokeRect(px - T / 2, py - T / 2, iw + T, ih + T);
    const r = 15 * S, along = (fn) => { const st = r * 2.6; let k = 0; for(let a = r + 4 * S; a < W2 - r; a += st){ fn(a, r + 5 * S, k++); fn(W2 - a, H2 - r - 5 * S, k++); } for(let b = r * 3.6; b < H2 - r * 3; b += st){ fn(r + 5 * S, b, k++); fn(W2 - r - 5 * S, H2 - b, k++); } };
    if(f === 'kidFaces') along((a, b, k) => kidFace(x, a, b, r, k));
    else if(f === 'kidMonsters') along((a, b, k) => { x.save(); x.lineWidth = Math.max(2, r * .14); x.fillStyle = '#000'; x.beginPath(); x.moveTo(a - r, b + r * .8); x.quadraticCurveTo(a - r, b - r * 1.1, a, b - r); x.quadraticCurveTo(a + r, b - r * 1.1, a + r, b + r * .8); for(let t = 0; t < 4; t++) x.lineTo(a + r - (t + .5) * r / 2, b + (t % 2 ? r * .8 : r * .45)); x.closePath(); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(a + (k % 2 ? 0 : -r * .3), b - r * .25, r * .28, 0, 7); if(!(k % 2)) x.arc(a + r * .3, b - r * .25, r * .28, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(a, b - r * .2, r * .1, 0, 7); x.fill(); x.restore(); });
    else if(f === 'kidClouds'){ x.lineWidth = Math.max(2, T * .7); const R0 = 14 * S; x.beginPath(); for(let a = R0; a < W2; a += R0 * 1.6){ x.moveTo(a + R0, R0 * 1.1); x.arc(a, R0 * 1.1, R0, 0, Math.PI, true); x.moveTo(a + R0, H2 - R0 * 1.1); x.arc(a, H2 - R0 * 1.1, R0, 0, Math.PI); } for(let b = R0 * 2.6; b < H2 - R0 * 2; b += R0 * 1.6){ x.moveTo(R0 * 1.1, b - R0); x.arc(R0 * 1.1, b, R0, -Math.PI / 2, Math.PI / 2, true); x.moveTo(W2 - R0 * 1.1, b - R0); x.arc(W2 - R0 * 1.1, b, R0, -Math.PI / 2, Math.PI / 2); } x.stroke();
      kidFace(x, W2 - 30 * S, 30 * S, 18 * S, 1); }
    else if(f === 'kidCrown'){ const cw = 120 * S, cx0 = W2 / 2, top = 4 * S, h = 30 * S; x.beginPath(); x.moveTo(cx0 - cw / 2, top + h); for(let k = 0; k <= 4; k++) x.lineTo(cx0 - cw / 2 + k * cw / 4, top + (k % 2 ? h * .35 : 0)); x.lineTo(cx0 + cw / 2, top + h); x.closePath(); x.fill();
      for(let k = 0; k < 14; k++){ const a = (k * 97) % (W2 - 30 * S) + 15 * S, b = k % 2 ? H2 - 14 * S : (k % 3 ? 16 * S : H2 / 2); if(Math.abs(a - cx0) < cw / 2 + 10 * S && b < 50 * S) continue; x.save(); x.translate(a, b); x.beginPath(); for(let i = 0; i < 10; i++){ const ang = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 4 * S : 10 * S; x.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } x.fill(); x.restore(); } }
    else if(f === 'kidBubbles'){ x.lineWidth = Math.max(2, T * .6); for(let k = 0; k < 26; k++){ const t = k / 26, per = 2 * (W2 + H2); let d = t * per, a, b; if(d < W2){ a = d; b = 14 * S; } else if((d -= W2) < H2){ a = W2 - 14 * S; b = d; } else if((d -= H2) < W2){ a = W2 - d; b = H2 - 14 * S; } else { a = 14 * S; b = H2 - (d - W2); }
        x.beginPath(); x.arc(a, b, (5 + (k * 7) % 9) * S, 0, 7); x.stroke(); }
      x.save(); x.font = '900 ' + Math.round(22 * S) + 'px Impact,"Arial Black",sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.lineWidth = 5 * S; x.strokeText('WOW!', W2 - 46 * S, 34 * S); x.fillStyle = '#000'; x.fillText('WOW!', W2 - 46 * S, 34 * S); x.restore(); }
    x.restore(); return; }
  x.save(); x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineWidth = T; x.lineJoin = 'round';
  const box = (i) => x.strokeRect(i + T / 2, i + T / 2, W2 - 2 * i - T, H2 - 2 * i - T);
  if(f === 'simple') box(Math.round(4 * S));
  else if(f === 'thick'){ x.lineWidth = T * 2; x.strokeRect(T, T, W2 - 2 * T, H2 - 2 * T); }
  else if(f === 'rounded'){ x.beginPath(); const r = 24 * S; x.roundRect ? x.roundRect(T / 2 + 3 * S, T / 2 + 3 * S, W2 - T - 6 * S, H2 - T - 6 * S, r) : x.rect(T / 2, T / 2, W2 - T, H2 - T); x.stroke(); }
  else if(f === 'double'){ box(Math.round(3 * S)); x.lineWidth = Math.max(1, T / 2); box(Math.round(3 * S) + T * 2 + 2); }
  else if(f === 'dots'){ const st = Math.max(6, T * 2.4); for(let a = st / 2; a < W2; a += st){ x.beginPath(); x.arc(a, st / 2 + 2, T * 0.7, 0, 7); x.arc(a, H2 - st / 2 - 2, T * 0.7, 0, 7); x.fill(); } for(let b = st * 1.5; b < H2 - st; b += st){ x.beginPath(); x.arc(st / 2 + 2, b, T * 0.7, 0, 7); x.arc(W2 - st / 2 - 2, b, T * 0.7, 0, 7); x.fill(); } }
  else if(f === 'stamp'){ const r = 6 * S, st = r * 3; x.beginPath(); x.rect(0, 0, W2, H2); x.rect(r * 1.6, r * 1.6, W2 - r * 3.2, H2 - r * 3.2); x.fill('evenodd');
    x.globalCompositeOperation = 'destination-out'; for(let a = st / 2; a < W2; a += st){ x.beginPath(); x.arc(a, 0, r, 0, 7); x.arc(a, H2, r, 0, 7); x.fill(); } for(let b = st / 2; b < H2; b += st){ x.beginPath(); x.arc(0, b, r, 0, 7); x.arc(W2, b, r, 0, 7); x.fill(); }
    x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, W2, H2); x.globalCompositeOperation = 'source-over'; x.lineWidth = Math.max(1, T / 3); x.strokeRect(px - 4 * S, py - 4 * S, iw + 8 * S, ih + 8 * S); }
  else if(f === 'receipt'){ const z = 9 * S; x.fillStyle = '#000'; x.beginPath(); x.moveTo(0, 0); for(let a = 0; a <= W2; a += z * 2){ x.lineTo(a + z, z); x.lineTo(a + z * 2, 0); } x.closePath(); x.fill();
    x.beginPath(); x.moveTo(0, H2); for(let a = 0; a <= W2; a += z * 2){ x.lineTo(a + z, H2 - z); x.lineTo(a + z * 2, H2); } x.closePath(); x.fill();
    x.setLineDash([5 * S, 4 * S]); x.lineWidth = Math.max(1, 1.5 * S); x.beginPath(); x.moveTo(8 * S, py + ih + 6 * S); x.lineTo(W2 - 8 * S, py + ih + 6 * S); x.stroke(); x.setLineDash([]); }
  else if(f === 'comic'){ x.lineWidth = Math.max(2, T); x.strokeRect(px, py, iw, ih); x.fillRect(px + iw, py + T * 1.2, T * 1.4, ih); x.fillRect(px + T * 1.2, py + ih, iw + T * 0.2, T * 1.4); }
  else if(f === 'heart'){ heartPath(x, px - T / 2, py - T / 2, iw + T, ih + T); x.stroke(); }
  else if(f === 'circle'){ x.beginPath(); x.ellipse(px + iw / 2, py + ih / 2, iw / 2 + T / 2, ih / 2 + T / 2, 0, 0, 7); x.stroke(); }
  else if(f === 'hearts' || f === 'stars'){ const sz = 22 * S, st = sz * 1.35;
    const draw = (cx, cy) => { x.save(); x.translate(cx, cy); const k = sz / 40;
      if(f === 'hearts'){ x.beginPath(); x.moveTo(0, 12 * k); x.bezierCurveTo(-24 * k, -6 * k, -12 * k, -22 * k, 0, -10 * k); x.bezierCurveTo(12 * k, -22 * k, 24 * k, -6 * k, 0, 12 * k); x.fill(); }
      else { x.beginPath(); for(let i = 0; i < 10; i++){ const r = i % 2 ? 7 * k : 17 * k, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); }
      x.restore(); };
    for(let a = st / 2; a < W2; a += st){ draw(a, sz * 0.6); draw(a, H2 - sz * 0.6); } for(let b = st * 1.2; b < H2 - st * 0.8; b += st){ draw(sz * 0.6, b); draw(W2 - sz * 0.6, b); } }
  else if(f === 'tape'){ const tw = 70 * S, th = 22 * S;
    [[px, py, -0.6], [px + iw, py, 0.6], [px, py + ih, 0.6], [px + iw, py + ih, -0.6]].forEach(([cx, cy, a]) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = '#fff'; x.fillRect(-tw / 2, -th / 2, tw, th); x.lineWidth = Math.max(1, 1.5 * S); x.strokeRect(-tw / 2, -th / 2, tw, th);
      x.fillStyle = '#000'; for(let i = -tw / 2 + 6 * S; i < tw / 2; i += 9 * S) x.fillRect(i, -th / 2 + 3 * S, 3 * S, th - 6 * S); x.restore(); }); }
  else if(f === 'torn'){ let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280; const j = 7 * S;
    x.fillStyle = '#fff'; const edge = (ax, ay, bx, by, nx, ny) => { x.beginPath(); x.moveTo(ax - nx * j * 3, ay - ny * j * 3); const n = Math.max(8, Math.round(Math.hypot(bx - ax, by - ay) / (6 * S)));
      for(let i = 0; i <= n; i++){ const t = i / n, d = rnd() * j; x.lineTo(ax + (bx - ax) * t + nx * d, ay + (by - ay) * t + ny * d); } x.lineTo(bx - nx * j * 3, by - ny * j * 3); x.closePath(); x.fill(); };
    edge(px, py, px + iw, py, 0, 1); edge(px, py + ih, px + iw, py + ih, 0, -1); edge(px, py, px, py + ih, 1, 0); edge(px + iw, py, px + iw, py + ih, -1, 0);
    x.lineWidth = Math.max(1, T / 3); x.strokeRect(T / 2, T / 2, W2 - T, H2 - T); }
  x.restore();
}
function composeWithFrame(photoMono, pw, ph, targetW, photoCv){   /* photoCv: colour photo (Off look) → returns {canvas} */
  targetW = targetW || W;
  const frame = $('frame').value;
  const stamp = getStampText();
  const cap = $('caption').value.trim();
  const scaleFactor = targetW / W;

  let padTop = 0, padSide = 0, padBot = 0, txL = 0, txR = 0;   /* txL / txR: room for text on that side only (2026-12-25: it used to be left free on both sides) */
  const words = !!(cap || stamp);
  const tsz = Math.max(8, +(($('frameSize') || {}).value || 13));   /* V1.7.3 text size; the text strip grows with it */
  const place = ($('framePos') || {}).value, tTop0 = place === 'top', tSide = words && ['left', 'right', 'sides'].includes(place), taS = Math.max(26, Math.round(tsz * 2));   /* V1.8.1: text on the sides */
  if(frame === 'polaroid'){ padTop = 18; padSide = 18; padBot = Math.max(54, Math.round(tsz * 2.6)); if(tSide) padBot = 18; else if(tTop0 && words) [padTop, padBot] = [padBot, 18]; }
  else if(frame === 'ticket'){ padTop = 26; padSide = 22; padBot = Math.max(40, Math.round(tsz * 2.2 + 12)); if(tSide) padBot = 26; else if(tTop0 && words) [padTop, padBot] = [padBot, 26]; }
  else if(frame === 'film'){ padTop = 14; padSide = 32; padBot = Math.max(28, Math.round(tsz * 1.9)); if(tSide) padBot = 14; else if(tTop0 && words) [padTop, padBot] = [padBot, 14]; }
  else if(stamp || cap){ const ta = Math.max(26, Math.round(tsz * 2)); if(tSide); else if(tTop0) padTop = ta; else padBot = ta; }   /* Dec 9b: text gets its own strip (never on the picture), above or below, date or not */
  /* V1.7.3 more frames: one margin around the photo, text strip below or above */
  const NEWF = ['simple', 'thick', 'rounded', 'double', 'dots', 'stamp', 'receipt', 'comic', 'circle', 'heart', 'hearts', 'stars', 'tape', 'torn', 'kidFaces', 'kidMonsters', 'kidClouds', 'kidCrown', 'kidBubbles'];
  const thick = Math.max(1, +(($('frameThick') || {}).value || 6)), isNew = NEWF.includes(frame), tTop = tTop0;
  if(isNew){
    const deco = {hearts: 30, stars: 30, stamp: 22, receipt: 18, tape: 22, torn: 18, comic: 14, circle: 16, heart: 16, kidFaces: 40, kidMonsters: 40, kidClouds: 34, kidCrown: 40, kidBubbles: 36}[frame] || 0;
    const m = Math.max(deco, thick * 2 + 8);
    padSide = m; padTop = m; padBot = m + (frame === 'comic' ? thick : 0);
    if(cap || stamp){ const ta = Math.round(tsz * 2.2); if(tSide); else if(tTop) padTop += ta; else padBot += ta; }
    padSide = padSide; /* scaled below */
  }

  padTop = Math.round(padTop * scaleFactor);
  if(tSide){ if(place !== 'right') txL = taS; if(place !== 'left') txR = taS; }
  txL = Math.round(txL * scaleFactor); txR = Math.round(txR * scaleFactor);
  padSide = Math.round(padSide * scaleFactor);
  padBot = Math.round(padBot * scaleFactor);

  const outW = targetW;
  const innerW = Math.max(16, outW - padSide * 2 - txL - txR), left = padSide + txL;
  const innerH = Math.round(ph * (innerW / pw));
  const outH = Math.min(Math.round(PRINT_MAX_ROWS * Math.max(1, scaleFactor)), padTop + innerH + padBot);   /* HD export scales the cap too; print (scale 1) unchanged */

  const fc = document.createElement('canvas');
  fc.width = outW; fc.height = outH;
  const ctx = fc.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, outW, outH);

  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';

  if(frame === 'film'){
    ctx.fillRect(0, 0, outW, outH);
    ctx.fillStyle = '#fff';
    const stepY = Math.max(12, Math.round(26 * scaleFactor));
    for(let y = Math.round(10 * scaleFactor); y < outH - Math.round(12 * scaleFactor); y += stepY){
      ctx.fillRect(Math.round(8 * scaleFactor), y, Math.round(14 * scaleFactor), Math.round(16 * scaleFactor));
      ctx.fillRect(outW - Math.round(22 * scaleFactor), y, Math.round(14 * scaleFactor), Math.round(16 * scaleFactor));
    }
  }

  if(frame === 'ticket'){
    ctx.lineWidth = Math.max(2, 2 * scaleFactor);
    ctx.strokeRect(10 * scaleFactor, 10 * scaleFactor, outW - 20 * scaleFactor, outH - 20 * scaleFactor);
    const tearY = tTop0 && words && !tSide ? padTop - 8 * scaleFactor : outH - padBot + 8 * scaleFactor;
    ctx.setLineDash([4 * scaleFactor, 4 * scaleFactor]);
    ctx.beginPath(); ctx.moveTo(18 * scaleFactor, tearY); ctx.lineTo(outW - 18 * scaleFactor, tearY); ctx.stroke();
    ctx.setLineDash([]);
  }

  if(frame === 'polaroid'){
    /* thick black outline so the card stands out from the white paper, plus a thin line around the photo */
    const lw = Math.max(5, Math.round(6 * scaleFactor));
    ctx.lineWidth = lw; ctx.strokeRect(lw / 2, lw / 2, outW - lw, outH - lw);
    ctx.lineWidth = Math.max(2, Math.round(2 * scaleFactor));
    ctx.strokeRect(left - ctx.lineWidth, padTop - ctx.lineWidth, innerW + ctx.lineWidth * 2, innerH + ctx.lineWidth * 2);
  }

  const T = Math.max(1, Math.round(thick * scaleFactor)), S = scaleFactor;
  if(frame === 'heart'){ ctx.save(); heartPath(ctx, left, padTop, innerW, innerH); ctx.clip(); }
  if(frame === 'circle'){ ctx.save(); ctx.beginPath(); ctx.ellipse(left + innerW / 2, padTop + innerH / 2, innerW / 2, innerH / 2, 0, 0, Math.PI * 2); ctx.clip(); }
  if(frame === 'rounded'){ ctx.save(); const r = Math.min(innerW, innerH) * 0.12; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(left, padTop, innerW, innerH, r) : ctx.rect(left, padTop, innerW, innerH); ctx.clip(); }
  if(photoCv){
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photoCv, left, padTop, innerW, innerH);
  } else {
    const pc = document.createElement('canvas'); pc.width = pw; pc.height = ph;
    const pid = pc.getContext('2d').createImageData(pw, ph);
    for(let i = 0, j = 0; i < photoMono.length; i++, j += 4){
      const v = photoMono[i] ? 0 : 255;
      pid.data[j] = pid.data[j+1] = pid.data[j+2] = v; pid.data[j+3] = 255;
    }
    pc.getContext('2d').putImageData(pid, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pc, left, padTop, innerW, innerH);
  }
  if(frame === 'circle' || frame === 'rounded' || frame === 'heart') ctx.restore();
  if(isNew) drawFrameDeco(ctx, frame, outW, outH, left, padTop, innerW, innerH, T, S);

  const displayLabel = stamp || cap || '';
  if(displayLabel && tSide){
    ctx.fillStyle = frame === 'film' ? '#fff' : '#000'; const fk = ($('frameFont') || {}).value || 'mono', px = Math.max(8, Math.round(tsz * scaleFactor));
    ctx.font = (typeof LBL_FONTS !== 'undefined' && fk !== 'mono' && LBL_FONTS[fk]) ? LBL_FONTS[fk].replace('{s}', px) : 'bold ' + px + 'px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const pos = $('framePos').value, len = innerH - 8 * scaleFactor;
    const side = (x, a) => { ctx.save(); ctx.translate(x, padTop + innerH / 2); ctx.rotate(a); ctx.fillText(displayLabel, 0, 0, len); ctx.restore(); };
    if(pos === 'left' || pos === 'sides') side(left - txL / 2, -Math.PI / 2);
    if(pos === 'right' || pos === 'sides') side(left + innerW + txR / 2, Math.PI / 2);
  }
  else if(displayLabel){
    ctx.fillStyle = frame === 'film' ? '#fff' : '#000';
    const fk = ($('frameFont') || {}).value || 'mono', px = Math.max(8, Math.round(tsz * scaleFactor));
    ctx.font = (typeof LBL_FONTS !== 'undefined' && fk !== 'mono' && LBL_FONTS[fk]) ? LBL_FONTS[fk].replace('{s}', px) : 'bold ' + px + 'px monospace';
    const al = ($('frameAlign') || {}).value || 'center';
    /* V1.7.3: vertically centred in the frame's text area (was 12 px above the bottom edge = too low) */
    let top = outH - padBot, bot = outH;
    if(tTop0 && ['ticket', 'polaroid', 'film'].includes(frame)){ top = frame === 'film' ? 0 : 8 * scaleFactor; bot = padTop - (frame === 'ticket' ? 10 : 0) * scaleFactor; }
    else if(frame === 'ticket'){ top = outH - padBot + 8 * scaleFactor; bot = outH - 10 * scaleFactor; }
    else if(frame === 'polaroid'){ bot = outH - Math.max(5, Math.round(6 * scaleFactor)); }
    else if(isNew){ if(tTop){ top = padTop - Math.round(tsz * 2.2 * S); bot = padTop - Math.round(4 * S); }   /* next to the picture, not in the decoration */ else { top = padTop + innerH + Math.round(4 * S); bot = outH - Math.round(Math.min(padSide, 30 * S) * 0.6); } }
    else if(frame !== 'film' && tTop){ top = 0; bot = padTop; }
    ctx.textBaseline = 'middle'; ctx.textAlign = frame === 'none' && !padBot && !padTop ? 'right' : al;
    const m = (frame === 'film' ? 34 : frame === 'none' ? 10 : 24) * scaleFactor;
    const tx = ctx.textAlign === 'left' ? m : ctx.textAlign === 'right' ? outW - m : outW / 2;
    if(frame === 'none' && !padBot && !padTop){ ctx.textBaseline = 'alphabetic'; ctx.fillText(displayLabel, outW - 10 * scaleFactor, outH - 8 * scaleFactor, outW - 20 * scaleFactor); }
    else ctx.fillText(displayLabel, tx, (top + bot) / 2, outW - m * 2);
  }
  if(photoCv) return {canvas: fc};

  const outId = ctx.getImageData(0, 0, outW, outH).data;
  const outMono = new Uint8Array(outW * outH);
  const inv = $('invert').checked;
  for(let i = 0; i < outMono.length; i++){
    const black = outId[i*4] < 128 ? 1 : 0;
    outMono[i] = inv ? (black ^ 1) : black;
  }
  return {mono: outMono, w: outW, h: outH};
}
