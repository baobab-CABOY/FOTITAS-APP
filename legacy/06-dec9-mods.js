
/* ---------- Dec 9: real, scannable codes (QR, Code 128, EAN-13, UPC-A) ---------- */
const FQR = (() => {
  const ECC = {L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28], M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26]};
  const NB = {L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8], M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16]};
  const FB = {L: 1, M: 0};
  const raw = v => { let r = (16 * v + 128) * v + 64; if(v >= 2){ const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if(v >= 7) r -= 36; } return r; };
  const dataCw = (v, e) => Math.floor(raw(v) / 8) - ECC[e][v] * NB[e][v];
  const gmul = (x, y) => { let z = 0; for(let i = 7; i >= 0; i--){ z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; };
  const rsDiv = d => { const r = new Array(d).fill(0); r[d - 1] = 1; let root = 1; for(let i = 0; i < d; i++){ for(let j = 0; j < r.length; j++){ r[j] = gmul(r[j], root); if(j + 1 < r.length) r[j] ^= r[j + 1]; } root = gmul(root, 2); } return r; };
  const rsRem = (data, div) => { const r = div.map(() => 0); for(const b of data){ const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => r[i] ^= gmul(c, f)); } return r; };
  const bit = (x, i) => ((x >>> i) & 1) !== 0;
  function make(text, ecl){
    ecl = ecl || 'M';
    const bytes = Array.from(new TextEncoder().encode(String(text)));
    let ver = 1; for(; ver <= 20; ver++){ const cap = dataCw(ver, ecl) * 8, need = 4 + (ver <= 9 ? 8 : 16) + bytes.length * 8; if(need <= cap) break; }
    if(ver > 20) throw new Error('Too long for a QR code here (max ~600 characters).');
    const bb = []; const app = (v, n) => { for(let i = n - 1; i >= 0; i--) bb.push((v >>> i) & 1); };
    app(4, 4); app(bytes.length, ver <= 9 ? 8 : 16); bytes.forEach(b => app(b, 8));
    const cap = dataCw(ver, ecl) * 8; app(0, Math.min(4, cap - bb.length)); app(0, (8 - bb.length % 8) % 8);
    for(let p = 0xEC; bb.length < cap; p ^= 0xEC ^ 0x11) app(p, 8);
    const data = []; for(let i = 0; i < bb.length; i += 8){ let v = 0; for(let j = 0; j < 8; j++) v = (v << 1) | bb[i + j]; data.push(v); }
    /* ECC + interleave */
    const nb = NB[ecl][ver], el = ECC[ecl][ver], rc = Math.floor(raw(ver) / 8), ns = nb - rc % nb, sl = Math.floor(rc / nb), div = rsDiv(el), blocks = [];
    for(let i = 0, k = 0; i < nb; i++){ const d = data.slice(k, k + sl - el + (i < ns ? 0 : 1)); k += d.length; const e = rsRem(d, div); if(i < ns) d.push(0); blocks.push(d.concat(e)); }
    const cw = []; for(let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if(i !== sl - el || j >= ns) cw.push(b[i]); });
    /* modules */
    const size = ver * 4 + 17, M = [...Array(size)].map(() => new Array(size).fill(false)), F = [...Array(size)].map(() => new Array(size).fill(false));
    const set = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
    for(let i = 0; i < size; i++){ set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (x, y) => { for(let dy = -4; dy <= 4; dy++) for(let dx = -4; dx <= 4; dx++){ const d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy; if(xx >= 0 && xx < size && yy >= 0 && yy < size) set(xx, yy, d !== 2 && d !== 4); } };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const al = []; if(ver > 1){ const n = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2; al.push(6); for(let pos = ver * 4 + 10; al.length < n; pos -= step) al.splice(1, 0, pos); }
    al.forEach((a, i) => al.forEach((b, j) => { if((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return; for(let dy = -2; dy <= 2; dy++) for(let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const fmt = mask => { const d = FB[ecl] << 3 | mask; let r = d; for(let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const bits = (d << 10 | r) ^ 0x5412;
      for(let i = 0; i <= 5; i++) set(8, i, bit(bits, i)); set(8, 7, bit(bits, 6)); set(8, 8, bit(bits, 7)); set(7, 8, bit(bits, 8));
      for(let i = 9; i < 15; i++) set(14 - i, 8, bit(bits, i)); for(let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(bits, i)); for(let i = 8; i < 15; i++) set(8, size - 15 + i, bit(bits, i)); set(8, size - 8, true); };
    fmt(0);
    if(ver >= 7){ let r = ver; for(let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const bits = ver << 12 | r; for(let i = 0; i < 18; i++){ const b = bit(bits, i), a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, b); set(c, a, b); } }
    let i = 0;
    for(let right = size - 1; right >= 1; right -= 2){ if(right === 6) right = 5;
      for(let v = 0; v < size; v++) for(let j = 0; j < 2; j++){ const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - v : v; if(!F[y][x] && i < cw.length * 8){ M[y][x] = bit(cw[i >>> 3], 7 - (i & 7)); i++; } } }
    const inv = (m, x, y) => [(x + y) % 2 === 0, y % 2 === 0, x % 3 === 0, (x + y) % 3 === 0, (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, x * y % 2 + x * y % 3 === 0, (x * y % 2 + x * y % 3) % 2 === 0, ((x + y) % 2 + x * y % 3) % 2 === 0][m];
    const mask = m => { for(let y = 0; y < size; y++) for(let x = 0; x < size; x++) if(!F[y][x] && inv(m, x, y)) M[y][x] = !M[y][x]; };
    const penalty = () => { let p = 0, dark = 0;
      for(let k = 0; k < 2; k++) for(let a = 0; a < size; a++){ let run = 0, prev = null, line = ''; for(let b = 0; b < size; b++){ const c = k ? M[b][a] : M[a][b]; line += c ? '1' : '0'; if(c === prev) run++; else { if(run >= 5) p += run - 2; run = 1; prev = c; } } if(run >= 5) p += run - 2;
        p += 40 * ((line.match(/(?=10111010000|00001011101)/g) || []).length); }
      for(let y = 0; y < size - 1; y++) for(let x = 0; x < size - 1; x++){ const c = M[y][x]; if(c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
      M.forEach(r => r.forEach(c => dark += c)); const k = Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1; return p + Math.max(0, k) * 10; };
    let best = 0, bp = Infinity; for(let m = 0; m < 8; m++){ mask(m); fmt(m); const pp = penalty(); if(pp < bp){ bp = pp; best = m; } mask(m); }
    mask(best); fmt(best);
    return {size, ver, get: (x, y) => x >= 0 && y >= 0 && x < size && y < size && M[y][x]};
  }
  return {make};
})();
const FBAR = (() => {
  const C128 = ['212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213', '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132', '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211', '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313', '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331', '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111', '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214', '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111', '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141', '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141', '114131', '311141', '411131', '211412', '211214', '211232', '2331112'];
  /* -> array of module widths, bar first */
  function code128(t){
    const s = String(t).replace(/[^\x20-\x7e]/g, '?'); if(!s) throw new Error('Type something to encode.');
    const v = [104]; for(const ch of s) v.push(ch.charCodeAt(0) - 32);
    let sum = 104; v.slice(1).forEach((c, i) => sum += c * (i + 1)); v.push(sum % 103); v.push(106);
    return {w: v.map(c => C128[c]).join('').split('').map(Number), text: s};
  }
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const R = L.map(p => p.replace(/./g, b => b === '1' ? '0' : '1')), G = R.map(p => p.split('').reverse().join(''));
  const PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  function ean13(t){
    let d = String(t).replace(/\D/g, ''); if(d.length === 13) d = d.slice(0, 12); if(d.length !== 12) throw new Error('EAN-13 needs 12 digits (the 13th is added).');
    let s = 0; for(let i = 0; i < 12; i++) s += +d[i] * (i % 2 ? 3 : 1); d += (10 - s % 10) % 10;
    let bits = '101'; const p = PAR[+d[0]];
    for(let i = 1; i <= 6; i++) bits += (p[i - 1] === 'L' ? L : G)[+d[i]];
    bits += '01010'; for(let i = 7; i <= 12; i++) bits += R[+d[i]]; bits += '101';
    return {bits, text: d};
  }
  function upca(t){ let d = String(t).replace(/\D/g, ''); if(d.length === 12) d = d.slice(0, 11); if(d.length !== 11) throw new Error('UPC-A needs 11 digits (the 12th is added).'); const r = ean13('0' + d); return {bits: r.bits, text: r.text.slice(1)}; }
  /* draw into ctx at (x,y) inside box w × h; returns false on error */
  function draw(x, kind, t, bx, by, bw, bh, caption){
    let bits = '';
    const r = kind === 'ean13' ? ean13(t) : kind === 'upca' ? upca(t) : code128(t);
    if(r.bits) bits = r.bits; else r.w.forEach((n, i) => bits += (i % 2 ? '0' : '1').repeat(n));
    const quiet = 10, mod = Math.max(1, Math.floor(bw / (bits.length + quiet * 2))), total = bits.length * mod, ox = bx + Math.floor((bw - total) / 2);
    const capH = caption ? Math.max(12, Math.min(26, Math.round(bh * .18))) : 0, barH = bh - capH - (caption ? 4 : 0);
    x.fillStyle = '#000'; for(let i = 0; i < bits.length; i++) if(bits[i] === '1') x.fillRect(ox + i * mod, by, mod, barH);
    if(caption){ x.font = 'bold ' + capH + 'px "Space Mono","Courier New",monospace'; x.textAlign = 'center'; x.textBaseline = 'top'; x.fillText(r.text, bx + bw / 2, by + barH + 4, bw); }
    return r;
  }
  return {code128, ean13, upca, draw};
})();
function fqrDraw(x, text, bx, by, sz){
  const q = FQR.make(text), n = q.size + 8, m = Math.max(1, Math.floor(sz / n)), off = Math.floor((sz - m * n) / 2) + 4 * m;
  x.fillStyle = '#fff'; x.fillRect(bx, by, sz, sz); x.fillStyle = '#000';
  for(let yy = 0; yy < q.size; yy++) for(let xx = 0; xx < q.size; xx++) if(q.get(xx, yy)) x.fillRect(bx + off + xx * m, by + off + yy * m, m, m);
  return q;
}

/* ===================== Dec 9 new mods: Banner, Useful, Fonts, Paper & labels, First print =====================
   All five render a canvas and hand it to the stage as src {mod: 'banner' | 'useful' | 'label' | 'fonts'}: the Look,
   the print pipeline and the ON switch (MOD_ON) work for them like for every other mod. */
(() => {
const $d = id => document.getElementById(id);
const FONT_LIST = [['mono', 'Mono'], ['implabel', 'Impact Label (real)'], ['implabelrev', 'Impact Label reversed (real)'], ['typewriter', 'Typewriter (worn, real)'], ['courier', 'Typewriter (clean)'], ['cutive', 'Typewriter (old office)'], ['dynamo', 'Dymo label (embossed)'], ['zmarker', 'Zine marker'], ['scrawl', 'Zine scrawl'], ['scribble', 'Zine handwriting'], ['bangers', 'Zine comic'], ['graffiti', 'Graffiti'], ['glitch', 'Glitch'], ['impact', 'Impact'], ['sans', 'Clean sans'], ['avenir', 'Avenir'], ['futura', 'Futura'], ['round', 'Rounded'], ['serif', 'Serif'], ['georgia', 'Serif italic'], ['didot', 'Didot'], ['copper', 'Copperplate'], ['rockwell', 'Rockwell'],
  ['marker', 'Marker'], ['hand', 'Handwritten'], ['note', 'Noteworthy'], ['script', 'Script'], ['chalk', 'Chalkboard'], ['comic', 'Comic'], ['party', 'Party'], ['papyrus', 'Papyrus'], ['stencil', 'Stencil'], ['steno', 'Stenographer (OCR)'], ['symbols', 'Symbols']];
let FONT_ON = null; try{ FONT_ON = JSON.parse(localStorage.getItem('fotitasFontsOn') || 'null'); }catch(_){}
/* V1.8.2: a curated set by default (owner: switch off the boring ones and the look-alikes); the new real fonts join saved lists once */
{ const NEW = ['typewriter', 'courier', 'cutive', 'dynamo', 'zmarker', 'scrawl', 'scribble', 'bangers', 'graffiti', 'glitch'];
  let done = false; try{ done = localStorage.getItem('fotitasFonts182') === '1'; }catch(_){}
  if(!done){ if(!FONT_ON) FONT_ON = ['mono', ...NEW, 'impact', 'sans', 'serif', 'script', 'stencil', 'symbols']; else NEW.forEach(k => { if(!FONT_ON.includes(k)) FONT_ON.push(k); });
    try{ localStorage.setItem('fotitasFontsOn', JSON.stringify(FONT_ON)); localStorage.setItem('fotitasFonts182', '1'); }catch(_){} } }
if(document.fonts && document.fonts.load) setTimeout(() => { Promise.all(['FT Impact Label', 'FT Impact Label Reversed', 'FT Special Elite', 'FT Courier Prime', 'FT Cutive Mono', 'FT Permanent Marker', 'FT Rock Salt', 'FT Bangers', 'FT Rubik Glitch', 'FT Sedgwick', 'FT Reenie Beanie'].map(f => document.fonts.load('20px "' + f + '"').catch(() => {})).concat(document.fonts.load('700 20px "FT Saira XC"').catch(() => {}))).then(() => { try{ if(src) draw(); }catch(_){} }); }, 500);
{ let d4 = false; try{ d4 = localStorage.getItem('fotitasFonts184') === '1'; }catch(_){} if(!d4 && FONT_ON){ ['implabel', 'implabelrev'].forEach(k => { if(!FONT_ON.includes(k)) FONT_ON.push(k); }); try{ localStorage.setItem('fotitasFontsOn', JSON.stringify(FONT_ON)); localStorage.setItem('fotitasFonts184', '1'); }catch(_){} } }
const fontActive = k => !FONT_ON || FONT_ON.includes(k) || k === 'mono';
window.fontFam9 = k => { const t = LBL_FONTS[k]; return t ? t.replace(/^.*\{s\}px\s*/, '') : ''; };
const FONT_SELECTS = ['lblFont', 'frameFont', 'bnFont', 'unFont', 'ppFont', 'fnGlobal', 'z8Font', 'hkFont'];
const fontCss = (key, px, boldOverride) => { const f = (LBL_FONTS[key] || LBL_FONTS.mono).replace('{s}', Math.max(4, Math.round(px))); return boldOverride && !/bold/.test(f) ? 'bold ' + f : f; };
function toStage(c, mod){
  try{ if(stream) stopCam(); }catch(_){}
  sidewaysBanner = false; rot = 0; mirror = false;
  src = {el: c, w: c.width, h: c.height, mod}; draw(); try{ updTabDots(); }catch(_){}
}
/* V1.8.4: rebuilding the Sticker font list made Chrome scroll the page down (owner report); keep the page where it is */
const keepScroll = fn => { const y = window.scrollY; fn(); const t0 = Date.now(); const back = () => { if(Math.abs(window.scrollY - y) > 2) window.scrollTo({top: y, behavior: 'instant'}); if(Date.now() - t0 < 700) requestAnimationFrame(back); }; requestAnimationFrame(back); };
const fontOpts = sel => keepScroll(() => fontOpts0(sel));
const fontOpts0 = sel => { const s = $d(sel); if(!s) return; const cur = s.value; s.innerHTML = ''; [...FONTS_MINE.map(f => [f.key, '★ ' + f.name]), ...FONT_LIST].filter(([k]) => fontActive(k) || k === cur).forEach(([k, n]) => { const o = document.createElement('option'); o.value = k; o.textContent = n; s.appendChild(o); }); s.value = [...s.options].some(o => o.value === cur) ? cur : (FONT_GLOBAL || 'mono'); };

/* ---------------- FONTS: one font for every mod, your own .ttf / .otf ---------------- */
let FONTS_MINE = [], FONT_GLOBAL = '';
try{ FONT_GLOBAL = localStorage.getItem('fotitasFont') || ''; }catch(_){}
const fdb = () => new Promise((res, rej) => { const r = indexedDB.open('fotitasFonts', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function fdbAll(){ try{ const db = await fdb(); return await new Promise(res => { const out = [], q = db.transaction('f').objectStore('f').openCursor(); q.onsuccess = () => { const c = q.result; if(c){ out.push(c.value); c.continue(); } else res(out); }; q.onerror = () => res(out); }); }catch(_){ return []; } }
async function fdbPut(v){ try{ const db = await fdb(); await new Promise(res => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put(v, v.key); t.oncomplete = res; t.onerror = res; }); }catch(_){} }
async function fdbDel(k){ try{ const db = await fdb(); await new Promise(res => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').delete(k); t.oncomplete = res; t.onerror = res; }); }catch(_){} }
async function fontAdd(rec){
  const fam = 'FotiUser_' + rec.key.replace(/\W/g, '');
  const ff = new FontFace(fam, rec.buf); await ff.load(); document.fonts.add(ff);
  LBL_FONTS[rec.key] = '{s}px "' + fam + '",sans-serif';
  if(!FONTS_MINE.some(f => f.key === rec.key)) FONTS_MINE.push({key: rec.key, name: rec.name});
}
function fnPreview(){
  if(!$d('tabFontCard') || !$d('tabFontCard').classList.contains('open')) return;
  const k = $d('fnGlobal').value, t = $d('fnSample').value || 'Be bold, italicize!', c = document.createElement('canvas'); c.width = W; const x = c.getContext('2d');
  let s = 64; for(; s > 12; s -= 2){ x.font = fontCss(k, s); if(wrapCanvasText(x, t, W - 32).length * s * 1.2 <= 260) break; }
  const lines = wrapCanvasText(x, t, W - 32); c.height = Math.max(120, Math.round(lines.length * s * 1.25 + 60)); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#000'; x.font = fontCss(k, s); x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i) => x.fillText(l, W / 2, 30 + s * .6 + i * s * 1.25)); x.font = '11px "Space Mono",monospace'; x.fillText(($d('fnGlobal').selectedOptions[0] || {}).textContent || k, W / 2, c.height - 14);
  toStage(c, 'fonts');
}
function fontsRefresh(){
  FONT_SELECTS.forEach(fontOpts);
  const A = $d('fnAll'); if(A){ A.innerHTML = ''; [...FONTS_MINE.map(f => [f.key, '★ ' + f.name]), ...FONT_LIST].forEach(([k, n]) => { const r = document.createElement('label'); r.className = 'fn-item'; r.innerHTML = '<span></span><span class="cute-sw"><input type="checkbox"><i></i></span>'; r.firstChild.textContent = n; r.firstChild.style.font = fontCss(k, 18); const cb = r.querySelector('input'); cb.checked = fontActive(k); cb.disabled = k === 'mono';
    cb.addEventListener('change', () => { const all = [...FONT_LIST, ...FONTS_MINE.map(f => [f.key])].map(a => a[0]); FONT_ON = (FONT_ON || all).filter(x => x !== k); if(cb.checked) FONT_ON.push(k); try{ localStorage.setItem('fotitasFontsOn', JSON.stringify(FONT_ON)); }catch(_){} FONT_SELECTS.forEach(fontOpts); }); A.appendChild(r); }); }
  const l = $d('fnMine'); if(!l) return; l.innerHTML = '';
  FONTS_MINE.forEach(f => { const r = document.createElement('div'); r.className = 'fn-item'; r.innerHTML = '<span></span><button type="button" class="pill" title="Remove">✕</button>'; r.firstChild.textContent = f.name; r.firstChild.style.font = fontCss(f.key, 18);
    r.lastChild.addEventListener('click', async () => { await fdbDel(f.key); FONTS_MINE = FONTS_MINE.filter(x => x !== f); delete LBL_FONTS[f.key]; if(FONT_GLOBAL === f.key) fontGlobalSet('mono'); fontsRefresh(); }); l.appendChild(r); });
  $d('fnNone').hidden = FONTS_MINE.length > 0;
}
function fontGlobalSet(k){
  FONT_GLOBAL = k; try{ localStorage.setItem('fotitasFont', k); }catch(_){}
  ['lblFont', 'frameFont', 'bnFont', 'unFont', 'ppFont', 'fnGlobal', 'z8Font'].forEach(id => { const s = $d(id); if(s && [...s.options].some(o => o.value === k)){ s.value = k; s.dispatchEvent(new Event('change', {bubbles: true})); } });
}
function fontTestPage(){
  const all = [...FONT_LIST, ...FONTS_MINE.map(f => [f.key, f.name])].filter(([k]) => fontActive(k)), rowH = 58, c = document.createElement('canvas'); c.width = W; c.height = 40 + all.length * rowH + 20;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#000'; x.textBaseline = 'top';
  x.font = 'bold 18px "Space Mono",monospace'; x.fillText('FONT TEST · ' + new Date().toISOString().slice(0, 10), 10, 10);
  all.forEach(([k, n], i) => { const y = 40 + i * rowH; x.fillRect(10, y - 4, W - 20, 1); x.font = '11px "Space Mono",monospace'; x.fillText(n + (k === FONT_GLOBAL ? '  ★ used everywhere' : ''), 10, y);
    x.font = fontCss(k, 26); x.fillText(($d('fnSample').value || 'Aa Bb Gg 123 !? ♥').slice(0, 60), 10, y + 16, W - 20); });   /* V1.8.2: your own words */
  toStage(c, 'fonts');
}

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

/* ---------------- USEFUL: Quick Note + templates (to-do, shopping, habits, week, thought of the day…) ---------------- */
const UN_THOUGHTS = ['Small steps still count.', 'Drink some water. Then begin.', 'Make it before you make it perfect.', 'Be kind to your future self.', 'One thing at a time.', 'Rest is part of the work.',
  'Today is a good day to print something.', 'Look up: the sky is free.', 'Ask a question you are scared to ask.', 'Done is a lovely word.', 'You are allowed to start again.', 'Notice three nice things today.'];
const UN_DEFAULT = {note: ['', ''], todo: ['To do', 'Call grandma\nBuy stamps\nWater the plants'], shop: ['Shopping', 'Bread\nMilk\nApples\nCoffee'], habit: ['Habits', 'Water 💧\nWalk\nRead\nSleep early'],
  week: ['This week', ''], thought: ['Thought of the day', ''], lined: ['Notes', ''], dots: ['', ''], cal: ['', ''], ticket: ['ADMIT ONE', ''], tag: ['', '']};
function unFont(px, b){ return fontCss($d('unFont').value, px, b); }
function buildUseful(){
  const tpl = $d('unTpl').value, head = $d('unHead').value.trim(), body = $d('unBody').value, emoji = $d('unEmoji').value.trim(), withDate = $d('unDate').checked, sz = +$d('unSize').value, n = +$d('unRows').value;
  const OLD = {lined: 'lined', dots: 'dots', cal: 'cal', ticket: 'ticket', tag: 'tag'};
  if(OLD[tpl]){ stkOvr = {kind: OLD[tpl], frame: $d('unFrame').value, text: head, n}; try{ return buildStickerCanvas(); } finally { stkOvr = null; } }
  const items = body.split('\n').map(s => s.trim()).filter(Boolean), pad = 16, c = document.createElement('canvas'); c.width = W; c.height = 2400;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#000'; x.strokeStyle = '#000'; x.textBaseline = 'alphabetic';
  let y = pad;
  const hs = Math.round(sz * 1.25);
  if(head || emoji){ x.font = unFont(hs, true); x.textAlign = 'left'; let tx = pad; if(emoji){ x.fillText(emoji, tx, y + hs); tx += x.measureText(emoji).width + 8; } x.fillText(head, tx, y + hs, W - tx - pad); y += hs + 10; }
  if(withDate){ x.font = unFont(Math.round(sz * .6)); x.textAlign = 'left'; x.fillText(new Date().toLocaleDateString(undefined, {weekday: 'long', day: 'numeric', month: 'long'}), pad, y + sz * .6); y += sz * .6 + 8; }
  if(head || emoji || withDate){ x.fillRect(pad, y, W - pad * 2, 3); y += 14; }
  const lh = Math.round(sz * 1.5);
  if(tpl === 'todo' || tpl === 'shop' || tpl === 'note'){
    const rows = Math.max(items.length, tpl === 'note' ? 0 : n);
    if(tpl === 'note'){ x.font = unFont(sz); x.textAlign = 'left'; body.split('\n').forEach(line => { (line ? wrapCanvasText(x, line, W - pad * 2) : ['']).forEach(l => { x.fillText(l, pad, y + sz); y += lh; }); }); if(!body.trim()) for(let i = 0; i < n; i++){ x.fillRect(pad, y + lh - 4, W - pad * 2, 1.5); y += lh; } }
    else for(let i = 0; i < rows; i++){ const b = Math.round(sz * .8); x.lineWidth = 2.5; x.strokeRect(pad + 2, y + (lh - b) / 2, b, b); x.font = unFont(sz); x.textAlign = 'left';
      if(items[i]) x.fillText(items[i], pad + b + 12, y + lh / 2 + sz * .35, W - pad * 2 - b - (tpl === 'shop' ? 60 : 14)); else x.fillRect(pad + b + 12, y + lh - 6, W - pad * 2 - b - 12, 1.5);
      if(tpl === 'shop'){ x.fillRect(W - pad - 44, y + lh - 6, 44, 1.5); } y += lh; }
  } else if(tpl === 'habit'){
    const rows = Math.max(items.length, n), days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'], nameW = Math.round(W * .38), cw = Math.floor((W - pad * 2 - nameW) / 7);
    x.font = unFont(Math.round(sz * .7), true); x.textAlign = 'center'; days.forEach((d, i) => x.fillText(d, pad + nameW + cw * i + cw / 2, y + sz * .7)); y += sz * .7 + 8;
    for(let r = 0; r < rows; r++){ x.font = unFont(Math.round(sz * .8)); x.textAlign = 'left'; x.fillText(items[r] || '', pad, y + lh / 2 + sz * .3, nameW - 8); if(!items[r]) x.fillRect(pad, y + lh - 6, nameW - 10, 1.5);
      x.lineWidth = 2; for(let i = 0; i < 7; i++){ const b = Math.min(cw - 6, lh - 8); x.beginPath(); x.arc(pad + nameW + cw * i + cw / 2, y + lh / 2, b / 2, 0, Math.PI * 2); x.stroke(); } y += lh; }
  } else if(tpl === 'week'){
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], bh = Math.max(lh * 1.6, n * 10 + 40);
    days.forEach((d, i) => { x.lineWidth = 2; x.strokeRect(pad, y, W - pad * 2, bh - 6); x.font = unFont(Math.round(sz * .75), true); x.textAlign = 'left'; x.fillText(d.toUpperCase(), pad + 8, y + sz * .75 + 6);
      if(items[i]){ x.font = unFont(Math.round(sz * .7)); x.fillText(items[i], pad + 8, y + sz * .75 + 12 + sz * .7, W - pad * 2 - 16); } y += bh; });
  } else if(tpl === 'thought'){
    const t = body.trim() || UN_THOUGHTS[Math.floor(Math.random() * UN_THOUGHTS.length)], bs = Math.round(sz * 1.3); x.font = unFont(bs, true); x.textAlign = 'center';
    y += 10; x.font = unFont(bs * 2.2); x.fillText('“', W / 2, y + bs * 1.4); y += bs * 1.6; x.font = unFont(bs, true);
    wrapCanvasText(x, t, W - pad * 3).forEach(l => { x.fillText(l, W / 2, y + bs); y += bs * 1.35; }); y += 10; x.fillRect(W / 2 - 30, y, 60, 3); y += 14;
  }
  const out = document.createElement('canvas'); out.width = W; out.height = Math.max(60, Math.ceil(y + pad)); out.getContext('2d').drawImage(c, 0, 0);
  const fr = $d('unFrame').value; if(fr && fr !== 'none') try{ const o2 = document.createElement('canvas'), p2 = stkPad(fr); o2.width = W; o2.height = out.height + p2 * 2; const ox = o2.getContext('2d'); ox.fillStyle = '#fff'; ox.fillRect(0, 0, W, o2.height); ox.drawImage(out, p2, p2, W - p2 * 2, out.height * (W - p2 * 2) / W); stkFrame(ox, W, o2.height, fr); return o2; }catch(_){}
  return out;
}
const unApply = () => { if(!$d('tabUsefulCard') || $d('tabUsefulBody').hidden) return; toStage(buildUseful(), 'useful'); };
function unTplSet(){
  const t = $d('unTpl').value, d = UN_DEFAULT[t] || ['', ''];
  $d('unHead').value = d[0]; $d('unBody').value = d[1];
  const old = ['lined', 'dots', 'cal', 'ticket', 'tag'].includes(t);
  $d('unBodyRow').hidden = old || t === 'dots'; $d('unEmojiRow').hidden = old; $d('unDateRow').hidden = old; $d('unSizeRow').hidden = old; $d('unFontRow').hidden = false;
  $d('unBody').placeholder = t === 'thought' ? 'Your thought (empty = a surprise)' : t === 'week' ? 'One line per day (optional)' : t === 'note' ? 'Write anything…' : 'One item per line';
  $d('unRowsRow').hidden = t === 'thought' || t === 'cal' || t === 'ticket' || t === 'tag';
}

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

/* ---------------- FIRST PRINT: find the printer, print a test, done ---------------- */
function wzTest(){
  const c = document.createElement('canvas'); c.width = W; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, 300); x.fillStyle = '#000';
  x.font = 'bold 34px "Space Mono",monospace'; x.textAlign = 'center'; x.fillText('HELLO!', W / 2, 50);
  x.font = '14px "Space Mono",monospace'; x.fillText('FOTITAS first print · ' + new Date().toLocaleDateString(), W / 2, 76);
  for(let i = 0; i < 8; i++){ const g = Math.round(i * 255 / 7); x.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; x.fillRect(16 + i * 44, 96, 44, 50); }
  x.fillStyle = '#000'; for(let i = 0; i < W; i += 8) x.fillRect(i, 160, 4, 20); x.strokeRect(8.5, 190.5, W - 17, 96);
  x.font = 'bold 13px "Space Mono",monospace'; x.fillText('grey steps · lines · box edge', W / 2, 214); x.fillText('All 8 steps different? Box edges on paper?', W / 2, 240); x.fillText('Then your printer is ready ♥', W / 2, 266);
  return c;
}

/* ---------------- sticker packs + your own PNG stickers ---------------- */
const EMO = (label, ch) => [label, (x, s) => { x.font = Math.round(s * .82) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000'; x.fillText(ch, 0, s * .04); }];
const PACKS = {
  kawaii: [['Mochi cat', '🐱'], ['Dango', '🍡'], ['Sakura', '🌸'], ['Strawberry', '🍓'], ['Cupcake', '🧁'], ['Bunny', '🐰'], ['Ribbon', '🎀'], ['Star', '⭐'], ['Onigiri', '🍙'], ['Panda', '🐼'], ['Boba', '🧋'], ['Chick', '🐥']],
  birthday: [['Cake', '🎂'], ['Balloon', '🎈'], ['Gift', '🎁'], ['Party', '🎉'], ['Party face', '🥳'], ['Candle', '🕯️'], ['Slice', '🍰'], ['Confetti', '🎊'], ['Crown', '👑'], ['Hat', '🎩']],
  school: [['Pencil', '✏️'], ['Books', '📚'], ['Ruler', '📐'], ['Backpack', '🎒'], ['Crayon', '🖍️'], ['Apple', '🍎'], ['Microscope', '🔬'], ['Globe', '🌍'], ['Calculator', '🧮'], ['A+', '🅰️'], ['Bell', '🔔'], ['Bus', '🚌']],
  plants: [['Sprout', '🌱'], ['Cactus', '🌵'], ['Herb', '🌿'], ['Clover', '🍀'], ['Tulip', '🌷'], ['Pot plant', '🪴'], ['Sunflower', '🌻'], ['Leaf', '🍃'], ['Mushroom', '🍄'], ['Tree', '🌳'], ['Maple', '🍁'], ['Rose', '🌹']],
  retro: [['Tape', '📼'], ['Radio', '📻'], ['Phone', '☎️'], ['Floppy', '💾'], ['Joystick', '🕹️'], ['TV', '📺'], ['Film', '🎞️'], ['Peace', '✌️'], ['Camera', '📷'], ['Disco', '🪩'], ['Roller', '🛼'], ['Vinyl', '💿']]
};
const BUB = {
  bRound: ['Speech', (x, s) => { const r = s * .42; x.lineWidth = s * .05; x.strokeStyle = '#000'; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, -s * .06, r, r * .72, 0, 0, Math.PI * 2); x.fill(); x.stroke(); x.beginPath(); x.moveTo(-r * .35, r * .5); x.lineTo(-r * .7, r * 1.05); x.lineTo(-r * .02, r * .6); x.fill(); x.stroke(); x.fillRect(-r * .3, r * .48, r * .3, s * .06); }],
  bThink: ['Thought', (x, s) => { const r = s * .36; x.lineWidth = s * .045; x.strokeStyle = '#000'; x.fillStyle = '#fff'; for(let a = 0; a < 8; a++){ const t = a * Math.PI / 4; x.beginPath(); x.arc(Math.cos(t) * r * .8, Math.sin(t) * r * .5 - s * .08, r * .38, 0, Math.PI * 2); x.fill(); x.stroke(); } x.beginPath(); x.ellipse(0, -s * .08, r * .85, r * .55, 0, 0, Math.PI * 2); x.fill(); [[.25, .62, .08], [.1, .78, .05]].forEach(([a, b, c]) => { x.beginPath(); x.arc(-s * a, s * (b - .3), s * c, 0, Math.PI * 2); x.fill(); x.stroke(); }); }],
  bShout: ['Shout', (x, s) => { x.lineWidth = s * .045; x.strokeStyle = '#000'; x.fillStyle = '#fff'; x.beginPath(); for(let i = 0; i < 24; i++){ const t = i * Math.PI / 12, r = (i % 2 ? .3 : .46) * s; x.lineTo(Math.cos(t) * r, Math.sin(t) * r * .8); } x.closePath(); x.fill(); x.stroke(); }],
  bBox: ['Caption box', (x, s) => { x.lineWidth = s * .05; x.strokeStyle = '#000'; x.fillStyle = '#fff'; x.fillRect(-s * .44, -s * .3, s * .88, s * .5); x.strokeRect(-s * .44, -s * .3, s * .88, s * .5); x.beginPath(); x.moveTo(s * .1, s * .2); x.lineTo(s * .22, s * .42); x.lineTo(s * .28, s * .2); x.fill(); x.stroke(); }],
  bWhisper: ['Whisper', (x, s) => { x.lineWidth = s * .04; x.setLineDash([s * .07, s * .05]); x.strokeStyle = '#000'; x.beginPath(); x.ellipse(0, -s * .06, s * .42, s * .3, 0, 0, Math.PI * 2); x.stroke(); x.setLineDash([]); }],
  brdWave: ['Wavy border', (x, s) => { x.lineWidth = s * .05; x.strokeStyle = '#000'; x.beginPath(); for(let i = -s * .46; i <= s * .46; i += 2) x.lineTo(i, Math.sin(i / s * 18) * s * .06); x.stroke(); }],
  brdDots: ['Dotted border', (x, s) => { x.strokeStyle = '#000'; x.lineCap = 'round'; x.lineWidth = s * .09; for(let i = -4; i <= 4; i++){ x.beginPath(); x.moveTo(i * s * .11, 0); x.lineTo(i * s * .11 + .01, 0); x.stroke(); } }],
  brdZig: ['Zigzag border', (x, s) => { x.lineWidth = s * .05; x.strokeStyle = '#000'; x.beginPath(); for(let i = 0; i <= 10; i++) x.lineTo(-s * .45 + i * s * .09, i % 2 ? -s * .07 : s * .07); x.stroke(); }],
  brdLaurel: ['Laurel', (x, s) => { x.fillStyle = '#000'; for(const k of [-1, 1]) for(let i = 0; i < 6; i++){ const t = Math.PI * (.55 + i * .07); x.save(); x.translate(k * Math.cos(t) * s * .34, Math.sin(t) * s * .34 - s * .1); x.rotate(k * (t - Math.PI / 2)); x.lineCap = 'round'; x.strokeStyle = '#000'; x.lineWidth = s * .09; x.beginPath(); x.moveTo(0, -s * .06); x.lineTo(0, s * .06); x.stroke(); x.restore(); } }]
};
Object.entries(PACKS).forEach(([set, list]) => { STK_SETS[set] = list.map((l, i) => { const k = 'p_' + set + i; STK_ICONS[k] = EMO(l[0], l[1]); return k; }); });
STK_ICONS.k_balloon = EMO('Balloon', '🎈'); STK_ICONS.k_gift = EMO('Gift', '🎁'); STK_ICONS.k_party = EMO('Party', '🎉'); STK_ICONS.k_cake = EMO('Cake', '🎂');
Object.entries(BUB).forEach(([k, v]) => STK_ICONS[k] = v); STK_SETS.bubbles = Object.keys(BUB);
let MINE = []; try{ MINE = JSON.parse(localStorage.getItem('fotitasMyStickers') || '[]') || []; }catch(_){}
const mineImgs = {};
function mineSync(){
  STK_SETS.mine = MINE.map((m, i) => { const k = 'my_' + m.id; if(!mineImgs[k]){ const im = new Image(); im.onload = () => { if(stkSet === 'mine') stkRenderPicker(); }; im.src = m.url; mineImgs[k] = im; }
    STK_ICONS[k] = [m.name || 'Mine ' + (i + 1), (x, s) => { const im = mineImgs[k]; if(!im || !im.complete || !im.width) return; const f = Math.min(s / im.width, s / im.height) * .92; x.drawImage(im, -im.width * f / 2, -im.height * f / 2, im.width * f, im.height * f); }]; return k; });
}
mineSync();
{ const sets = $d('stkSets'); if(sets){ [['kawaii', '🍡 Kawaii'], ['birthday', '🎂 Birthday'], ['school', '✏️ School'], ['plants', '🌱 Plants'], ['retro', '📼 Retro'], ['bubbles', '💬 Bubbles & borders'], ['mine', '📁 Mine']].forEach(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.set = k; b.textContent = t; sets.appendChild(b); }); }
  const row = $d('stkMix') && $d('stkMix').parentNode; if(row){ const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.id = 'stkPng'; b.textContent = '＋ My PNG'; b.title = 'Add your own sticker (PNG with a transparent background works best)'; row.appendChild(b);
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/png,image/*'; f.multiple = true; f.hidden = true; f.id = 'fStkPng'; row.appendChild(f);
    b.addEventListener('click', () => f.click());
    f.addEventListener('change', async () => { for(const file of [...f.files]){ const url = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); }); const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
        const k = Math.min(1, 320 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        MINE.push({id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: file.name.replace(/\.\w+$/, '').slice(0, 20), url: c.toDataURL('image/png')}); }
      MINE = MINE.slice(-40); try{ localStorage.setItem('fotitasMyStickers', JSON.stringify(MINE)); }catch(_){ log('My stickers: this device is out of space.', 'err'); }
      mineSync(); stkSet = 'mine'; stkIcon = STK_SETS.mine[STK_SETS.mine.length - 1] || stkIcon; f.value = ''; zineShowTab('p3Sticker', 'icons'); stkRenderPicker(); updateZineLivePreview(); }); }
}

/* ---------------- wiring ---------------- */
function wire(){
  const deb = fn => { let t = 0; return () => { clearTimeout(t); t = setTimeout(fn, 120); }; };
  const on2 = (ids, fn) => ids.forEach(id => { const e = $d(id); if(e){ e.addEventListener('input', fn); e.addEventListener('change', fn); } });
  const bn = deb(bnApply); on2(['bnText', 'bnFont', 'bnStyle', 'bnPlace', 'bnIcons', 'bnSize', 'bnBorder'], bn);
  const un = deb(unApply); on2(['unHead', 'unBody', 'unEmoji', 'unDate', 'unSize', 'unRows', 'unFont', 'unFrame'], un);
  $d('unTpl').addEventListener('change', () => { unTplSet(); unApply(); });
  $d('unShuffle').addEventListener('click', () => { if($d('unTpl').value !== 'thought'){ $d('unTpl').value = 'thought'; unTplSet(); } $d('unBody').value = UN_THOUGHTS[Math.floor(Math.random() * UN_THOUGHTS.length)]; unApply(); });
  const pp = deb(ppApply); on2(['ppText', 'ppText2', 'ppKind', 'ppCap', 'ppRot', 'ppCopies', 'ppGap', 'ppW', 'ppH', 'ppFont', 'ppCut', 'ppEdge'], () => { ppSync(); pp(); });
  if($d('ppPreset')) $d('ppPreset').addEventListener('change', () => { ppSync(); ppApply(); });   /* V1.8.2: the old Paper panel is gone */
  ['bnSize', 'unSize', 'unRows', 'ppCopies', 'ppGap'].forEach(id => { const e = $d(id), v = $d(id + 'V'); if(e && v){ const f = () => v.textContent = e.value + (id === 'bnSize' ? '%' : id === 'ppGap' ? ' mm' : ''); e.addEventListener('input', f); f(); } });
  [['tabBannerCard', bnApply], ['tabUsefulCard', unApply], ['tabPaperCard', ppApply]].forEach(([id, fn]) => { const t = document.querySelector('#' + id + ' > .tab-toggle'); if(t) t.addEventListener('click', () => setTimeout(() => { if($d(id).classList.contains('open') && !(src && src.mod === MOD_KIND[id])) fn(); }, 30)); });
  $d('fnGlobal').addEventListener('change', () => { if(FONT_GLOBAL !== $d('fnGlobal').value) fontGlobalSet($d('fnGlobal').value); });
  $d('fnImport').addEventListener('click', () => $d('fFont').click());
  $d('fFont').addEventListener('change', async () => { let added = '';   /* V1.8.4: a new font is switched on and used at once */
    for(const file of [...$d('fFont').files]){
      try{ const buf = await file.arrayBuffer(), rec = {key: 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: file.name.replace(/\.\w+$/, '').slice(0, 28), buf};
        await fontAdd(rec); await fdbPut(rec); if(FONT_ON && !FONT_ON.includes(rec.key)){ FONT_ON.push(rec.key); try{ localStorage.setItem('fotitasFontsOn', JSON.stringify(FONT_ON)); }catch(_){} } added = rec.key; log('🔤 Font added: ' + rec.name, 'ok'); }
      catch(e){ log('Font: could not read ' + file.name + ' (' + errStr(e) + '). Use .ttf, .otf, .woff or .woff2.', 'err'); }
    }
    $d('fFont').value = ''; fontsRefresh(); if(added){ fontGlobalSet(added); setTimeout(fnPreview, 30); }
  });
  $d('fnTest').addEventListener('click', fontTestPage);
  $d('fnSample').addEventListener('input', fnPreview); $d('fnGlobal').addEventListener('change', () => setTimeout(fnPreview, 30));
  document.querySelector('#tabFontCard > .tab-toggle').addEventListener('click', () => setTimeout(fnPreview, 40));
  unTplSet(); try{ if($d('ppPreset')) ppSync(); }catch(_){}
}
const MOD_KIND = {tabBannerCard: 'banner', tabUsefulCard: 'useful', tabPaperCard: 'label'};
FONT_SELECTS.forEach(fontOpts);
fdbAll().then(async list => { for(const r of list){ try{ await fontAdd(r); }catch(_){} } fontsRefresh(); if(FONT_GLOBAL && FONT_GLOBAL !== 'mono') fontGlobalSet(FONT_GLOBAL); });
try{ wire(); }catch(e){ log('Dec 9 mods: ' + errStr(e), 'err'); }
window.__dec9 = {buildBanner, buildUseful, buildPaper, fontTestPage, wzTest, FQR, FBAR, PACKS};
})();

