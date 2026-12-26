/* ---------------- BANNER: a long sideways message, outline or filled, icons along it ---------------- */
const BN_ICONS = {none: [], stars: ['star', 'sparkle'], hearts: ['heart'], flowers: ['flower', 'sun'], cute: ['catface', 'bunny', 'bear', 'frog', 'ghost'], party: ['k_balloon', 'k_gift', 'k_party', 'k_cake'], arrows: ['uRight'], mine: null};
function buildBanner(flat){
  const text = ($d('bnText').value || 'FOTITAS').replace(/\s+/g, ' ').trim() || ' ';
  const style = $d('bnStyle').value, place = $d('bnPlace').value, set = $d('bnIcons').value, H = W;   /* the strip is W tall before turning */
  const fill = +$d('bnSize').value / 100, edge = place === 'edges' || place === 'both' ? Math.round(H * .16) : 0, th = Math.round((H - edge * 2) * fill);
  const meas = document.createElement('canvas').getContext('2d'); meas.font = fontCss($d('bnFont').value, th, true);
  const keys = set === 'mine' ? [stkIcon] : (BN_ICONS[set] || []), gap = Math.round(th * .35), words = text.split(' ');
  const between = keys.length && (place === 'between' || place === 'both'), isz = Math.round(th * .7);
  let L = 40; words.forEach((w, i) => { L += meas.measureText(w).width + (i < words.length - 1 ? (between ? isz + gap * 2 : meas.measureText(' ').width) : 0); }); L += 40;
  const strip = document.createElement('canvas'); strip.width = Math.ceil(L); strip.height = H;
  const x = strip.getContext('2d'), inv = style === 'inverse';
  x.fillStyle = inv ? '#000' : '#fff'; x.fillRect(0, 0, strip.width, H);
  x.font = meas.font; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const ink = inv ? '#fff' : '#000', cy = H / 2; let cx = 40, ki = 0;
  const icon = (k, px, py, s) => { if(!k) return; let ic = stkIconCanvas(k, s); if(inv){ const t = document.createElement('canvas'); t.width = ic.width; t.height = ic.height; const tx = t.getContext('2d'); tx.drawImage(ic, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = '#fff'; tx.fillRect(0, 0, t.width, t.height); ic = t; } x.drawImage(ic, px - s / 2, py - s / 2); };
  words.forEach((w, i) => {
    const ww = x.measureText(w).width;
    if(style === 'outline' || style === 'double'){ x.lineWidth = Math.max(2, th * (style === 'double' ? .09 : .06)); x.strokeStyle = ink; x.strokeText(w, cx, cy); if(style === 'double'){ x.fillStyle = inv ? '#000' : '#fff'; x.fillText(w, cx, cy); x.lineWidth = Math.max(1, th * .025); x.strokeText(w, cx, cy); } }
    else if(style === 'shadow'){ x.fillStyle = ink; x.fillText(w, cx + th * .06, cy + th * .06); x.fillStyle = inv ? '#000' : '#fff'; x.fillText(w, cx, cy); x.lineWidth = Math.max(1.5, th * .03); x.strokeStyle = ink; x.strokeText(w, cx, cy); }
    else { x.fillStyle = ink; x.fillText(w, cx, cy); }
    cx += ww;
    if(i < words.length - 1){ if(between){ icon(keys[ki++ % keys.length], cx + gap + isz / 2, cy, isz); cx += isz + gap * 2; } else cx += x.measureText(' ').width; }
  });
  if(edge && keys.length){ const es = Math.round(edge * .8); for(let p = es; p < strip.width - es / 2; p += es * 1.5){ icon(keys[ki % keys.length], p, edge / 2, es); icon(keys[(ki + 1) % keys.length], p + es * .75, H - edge / 2, es); ki++; } }
  if($d('bnBorder').checked){ x.strokeStyle = ink; x.lineWidth = 4; x.strokeRect(6, 6, strip.width - 12, H - 12); }
  if(flat) return strip;   /* Dec 9b: the stage shows it sideways (as you read it); the print turns it */
  const c = document.createElement('canvas'); c.width = H; c.height = strip.width; const cx2 = c.getContext('2d');
  cx2.translate(H, 0); cx2.rotate(Math.PI / 2); cx2.drawImage(strip, 0, 0); return c;
}
const bnApply = () => { if(!$d('tabBannerCard') || $d('tabBannerBody').hidden) return; const c = buildBanner(true);
  try{ if(stream) stopCam(); }catch(_){}
  rot = 0; mirror = false; currentZoom = 100; cropCx = .5; cropCy = .5; src = {el: c, w: c.width, h: c.height, mod: 'banner'}; sidewaysBanner = true; draw(); try{ updTabDots(); }catch(_){}
  const cm = c.width / 8 / 10, inv = $d('bnStyle').value === 'inverse';
  $d('bnInfo').innerHTML = '≈ ' + Math.round(cm) + ' cm long' + (inv ? '<br><b class="bn-warn">⚠ White on black is almost all black: the head gets very hot on long banners. Print in parts or with pauses, and let the printer cool down.</b>' : ''); };
/* HD: drawn again, bigger (src/core/hd-canvas.js) */
buildBanner = hdFn(buildBanner);
