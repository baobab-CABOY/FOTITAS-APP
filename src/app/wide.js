/* WIDE ROLL PRINTS (owner print, 2026-12-23): the app draws every picture 384 dots (48 mm) wide; the Phomemo M221 has a 576-dot head.
   On a continuous roll the picture is drawn again for the paper, from the photo (dots are never stretched): roll width minus 4 mm, so ink stays on the paper.
   Safe by comparison: the same recipe is first run at 384 dots and must give exactly the picture on screen. If not (strips, live effects, fine dither, Roll reprints), it prints 48 mm wide as before.
   dx = where the paper really sits under the head, in dots (minus = left), measured on ONE printer (Q218E35M0690033): unverified on others.
   Labels, the M110 and every other printer are unchanged. Commands are unchanged: the driver still sends 576-dot rows. */
MODEL_BY_ID.ph_m221.wide = {dx: -10};
{
  const drawAt = w => { const R = cropRect(), side = sidewaysBanner, across = side ? R.h : R.w, along = side ? R.w : R.h, h = Math.max(8, Math.round(along * w / across)), byp = !!src.bypass;
    if(h > PRINT_MAX_ROWS) return null;
    const m = ditherGrayToMono(computeGrayForSize(w, h, R), w, h, byp ? 'soft' : $('mode').value, byp ? 128 : +$('th').value, byp ? 0 : +$('sf').value, 0, 1);
    return composeWithFrame(m, w, h, w); };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  /* the print on screen, wider; null = keep 384 */
  function wider(mono, w, md){
    const W1 = Math.min(md.w - 2 * Math.abs(md.wide.dx), ((LBL.rollW || 58) - 4) * 8) & ~7;
    if(W1 <= w || !src || !last || last.mono !== mono || last.labelFit || betaFx || src.opticLong || selectedStrips > 1) return null;
    try{ const a = drawAt(w); if(!a || !a.mono || !same(a.mono, mono)) return null; const b = drawAt(W1); return b && b.mono && b.w === W1 ? b : null; }catch(_){ return null; }
  }
  const base = REG.m110.print;
  REG.m110.print = function(mono, w, h, jobId){
    const md = modelOf('m110');
    if(!md || !md.wide || labelMedia() !== 'continuous') return base.call(this, mono, w, h, jobId);
    const p = wider(mono, w, md) || {mono, w, h}, W = md.w, o = new Uint8Array(W * p.h), x0 = ((W - p.w) >> 1) + ($('rot180').checked ? -md.wide.dx : md.wide.dx);
    for(let y = 0; y < p.h; y++) o.set(p.mono.subarray(y * p.w, (y + 1) * p.w), y * W + x0);
    log('Roll ' + (LBL.rollW || 58) + ' mm: picture ' + p.w / 8 + ' mm wide, moved ' + md.wide.dx / 8 + ' mm', 'ok');
    return base.call(this, o, W, p.h, jobId);
  };
}
