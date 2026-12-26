/* ---------------- PAPER: label presets (less waste), real QR + barcodes, rotation ---------------- */
const PP = {roll: [48, 0, 'Roll 58 mm (continuous)'], l4030: [40, 30, 'Label 40 × 30 mm'], l5030: [50, 30, 'Label 50 × 30 mm'], l5080: [50, 80, 'Label 50 × 80 mm'], l3020: [30, 20, 'Label 30 × 20 mm'],
  l4060: [40, 60, 'Label 40 × 60 mm (B1)'], l5040: [50, 40, 'Label 50 × 40 mm (B1)'], t15: [12, 0, 'Tape 15 mm (text along)'], custom: [0, 0, 'Custom size']};
function ppSize(){ const k = $d('ppPreset').value, p = PP[k] || PP.roll; let w = p[0], h = p[1]; if(k === 'custom'){ w = +$d('ppW').value || 40; h = +$d('ppH').value || 30; } return {k, w: Math.min(w, W / 8), h}; }
function ppOne(wd, hd){
  const kind = $d('ppKind').value, txt = $d('ppText').value || 'FOTITAS', cap = $d('ppCap').checked, rotq = +$d('ppRot').value, turned = rotq % 180 !== 0;
  const cw = turned ? hd : wd, ch = turned ? wd : hd, c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#000';
  const m = Math.max(4, Math.round(Math.min(cw, ch) * .06));
  try{
    if(kind === 'text'){ const lines = txt.split('\n'); let s = Math.round(ch * .7); for(; s > 6; s--){ x.font = fontCss($d('ppFont').value, s, true); if(Math.max(...lines.map(l => x.measureText(l).width)) <= cw - m * 2 && lines.length * s * 1.15 <= ch - m * 2) break; }
      x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach((l, i) => x.fillText(l, cw / 2, ch / 2 + (i - (lines.length - 1) / 2) * s * 1.15)); }
    else if(kind === 'qr' || kind === 'qrtext'){ const side = kind === 'qrtext' && cw > ch * 1.3 ? ch - m * 2 : Math.min(cw, ch) - m * 2 - (cap && kind === 'qr' ? 18 : 0);
      const qx = kind === 'qrtext' && cw > ch * 1.3 ? m : (cw - side) / 2; fqrDraw(x, txt, Math.round(qx), m, Math.round(side));
      if(kind === 'qrtext' && cw > ch * 1.3){ const tw = cw - side - m * 3, lines = ($d('ppText2').value || txt).split('\n'); let s = Math.round(ch * .3); for(; s > 6; s--){ x.font = fontCss($d('ppFont').value, s, true); if(Math.max(...lines.map(l => x.measureText(l).width)) <= tw && lines.length * s * 1.15 <= ch - m * 2) break; }
        x.fillStyle = '#000'; x.textAlign = 'left'; x.textBaseline = 'middle'; lines.forEach((l, i) => x.fillText(l, side + m * 2, ch / 2 + (i - (lines.length - 1) / 2) * s * 1.15)); }
      else if(cap){ x.fillStyle = '#000'; x.font = 'bold 14px "Space Mono",monospace'; x.textAlign = 'center'; x.textBaseline = 'bottom'; x.fillText(txt.slice(0, 40), cw / 2, ch - 3, cw - 6); } }
    else FBAR.draw(x, kind, txt, m, m, cw - m * 2, ch - m * 2, cap);
    $d('ppErr').textContent = '';
  }catch(e){ $d('ppErr').textContent = '⚠ ' + (e.message || e); }
  if(!turned && rotq === 0) return c;
  const o = document.createElement('canvas'); o.width = wd; o.height = hd; const ox = o.getContext('2d'); ox.translate(wd / 2, hd / 2); ox.rotate(rotq * Math.PI / 180); ox.drawImage(c, -cw / 2, -ch / 2); return o;
}
function buildPaper(){
  const S = ppSize(), copies = +$d('ppCopies').value, gap = $d('ppPreset').value === 'roll' ? 0 : Math.round((+$d('ppGap').value || 0) * 8);
  const wd = Math.round(S.w * 8), roll = !S.h, tape = S.k === 't15';
  if(tape){   /* tape: the text runs along it; height = text length */
    const meas = document.createElement('canvas').getContext('2d'), txt = ($d('ppText').value || 'FOTITAS').replace(/\n/g, ' '), th = Math.round(wd * .8); meas.font = fontCss($d('ppFont').value, th, true);
    const L = Math.ceil(meas.measureText(txt).width + 32), s = document.createElement('canvas'); s.width = L; s.height = wd; const sx = s.getContext('2d'); sx.fillStyle = '#fff'; sx.fillRect(0, 0, L, wd); sx.fillStyle = '#000'; sx.font = meas.font; sx.textBaseline = 'middle'; sx.fillText(txt, 16, wd / 2);
    const one = document.createElement('canvas'); one.width = wd; one.height = L; const ox = one.getContext('2d'); ox.translate(wd, 0); ox.rotate(Math.PI / 2); ox.drawImage(s, 0, 0);
    return ppSheet(one, copies, 24);
  }
  const hd = roll ? Math.round(wd * ($d('ppKind').value === 'text' ? .35 : 1)) : Math.round(S.h * 8);
  return ppSheet(ppOne(wd, hd), copies, gap, !roll);
}
function ppSheet(one, copies, gap, cutMarks){
  const c = document.createElement('canvas'); c.width = W; c.height = copies * one.height + (copies - 1) * gap + (cutMarks ? 0 : 0);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); const ox = Math.round((W - one.width) / 2);
  for(let i = 0; i < copies; i++){ const y = i * (one.height + gap); x.drawImage(one, ox, y); if($d('ppCut').checked && i < copies - 1){ x.fillStyle = '#000'; for(let k = 0; k < W; k += 12) x.fillRect(k, y + one.height + Math.floor(gap / 2), 6, 1); } }
  if($d('ppEdge').checked){ x.strokeStyle = '#000'; x.lineWidth = 1; for(let i = 0; i < copies; i++) x.strokeRect(ox + .5, i * (one.height + gap) + .5, one.width - 1, one.height - 1); }
  return c;
}
const ppApply = () => { return; if(!$d('tabPaperCard') || $d('tabPaperBody').hidden) return;   /* V1.8.2: the QR / text maker left this mod (QR stays in Sticker → QR) */ const c = buildPaper(); toStage(c, 'label'); const S = ppSize(); $d('ppInfo').textContent = (S.h ? S.w + ' × ' + S.h + ' mm' : S.w + ' mm wide') + ' · ' + (c.height / 8).toFixed(0) + ' mm of paper'; };
function ppSync(){ const k = $d('ppPreset').value, kd = $d('ppKind').value; $d('ppCustom').hidden = k !== 'custom'; $d('ppGapRow').hidden = k === 'roll' || k === 't15'; $d('ppText2Row').hidden = kd !== 'qrtext';
  $d('ppKindRow').hidden = k === 't15'; $d('ppRotRow').hidden = k === 't15';
  $d('ppText').placeholder = kd === 'ean13' ? '12 digits' : kd === 'upca' ? '11 digits' : kd === 'text' ? 'Your label text' : 'Link or text'; }

