'use strict';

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

