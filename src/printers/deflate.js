'use strict';
/* Two small compressors some printers require. No library: both are written from the public formats (RFC 1950 / 1951, LZMA specification). */
{
  /* zlib stream with a 1 KB window (header 28 15): label printers only keep 1 KB, so the browser's own 32 KB compressor cannot be used */
  function zlib10(d){
    const out = [0x28, 0x15]; let bits = 0, n = 0;
    const put = (v, k) => { bits |= v << n; n += k; while(n >= 8){ out.push(bits & 255); bits >>>= 8; n -= 8; } };
    const code = (v, k) => { let r = 0; for(let i = 0; i < k; i++) r |= ((v >> i) & 1) << (k - 1 - i); put(r, k); };   /* Huffman codes go high bit first */
    const lit = v => v < 144 ? code(48 + v, 8) : v < 256 ? code(256 + v, 9) : v < 280 ? code(v - 256, 7) : code(v - 88, 8);
    const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8];
    put(1, 1); put(1, 2);   /* one final block, fixed codes */
    const head = new Int32Array(4096).fill(-1), prev = new Int32Array(d.length), WIN = 760, key = i => ((d[i] << 4) ^ (d[i + 1] << 2) ^ d[i + 2] * 33) & 4095, seen = i => { if(i + 2 < d.length){ const k = key(i); prev[i] = head[k]; head[k] = i; } };
    for(let i = 0; i < d.length;){
      let best = 0, dist = 0;
      if(i + 2 < d.length) for(let j = head[key(i)], t = 24; j >= 0 && i - j <= WIN && t--; j = prev[j]){ let l = 0; while(l < 258 && i + l < d.length && d[j + l] === d[i + l]) l++; if(l > best){ best = l; dist = i - j; if(l === 258) break; } }
      if(best < 3){ lit(d[i]); seen(i); i++; continue; }
      let a = LB.length - 1; while(LB[a] > best) a--; lit(257 + a); put(best - LB[a], LX[a]);
      let b = DB.length - 1; while(DB[b] > dist) b--; code(b, 5); put(dist - DB[b], DX[b]);
      for(const e = i + best; i < e; i++) seen(i);
    }
    lit(256); if(n) put(0, 8 - n);
    let s1 = 1, s2 = 0; for(let i = 0; i < d.length; i++){ s1 = (s1 + d[i]) % 65521; s2 = (s2 + s1) % 65521; }
    out.push(s2 >> 8, s2 & 255, s1 >> 8, s1 & 255); return Uint8Array.from(out);
  }

  /* LZMA "alone" stream, literals only (lc 3, lp 0, pb 2, 8 KB dictionary, size in the header): bigger than a real LZMA, but every decoder reads it */
  function lzmaLiterals(d){
    const out = [0x5D, 0, 0x20, 0, 0, d.length & 255, (d.length >> 8) & 255, (d.length >> 16) & 255, 0, 0, 0, 0, 0];
    let low = 0, range = 0xFFFFFFFF, cache = 0, pending = 1;
    const shift = () => { if(low < 0xFF000000 || low > 0xFFFFFFFF){ const carry = low > 0xFFFFFFFF ? 1 : 0; let c = cache; do{ out.push((c + carry) & 255); c = 255; }while(--pending); cache = Math.floor(low / 0x1000000) & 255; } pending++; low = (low % 0x1000000) * 256; };
    const bit = (p, i, b) => { const bound = (range >>> 11) * p[i]; if(!b){ range = bound; p[i] += (2048 - p[i]) >> 5; } else { low += bound; range -= bound; p[i] -= p[i] >> 5; } while(range < 0x1000000){ range = (range * 256) >>> 0; shift(); } };
    const match = new Uint16Array(4).fill(1024), lits = new Uint16Array(8 * 768).fill(1024); let last = 0;
    for(let i = 0; i < d.length; i++){ bit(match, i & 3, 0); const p = lits.subarray((last >> 5) * 768, (last >> 5) * 768 + 768); let m = 1; for(let k = 7; k >= 0; k--){ const b = (d[i] >> k) & 1; bit(p, m, b); m = (m << 1) | b; } last = d[i]; }
    for(let i = 0; i < 5; i++) shift();
    return Uint8Array.from(out);
  }

  /* LZO1X stream made of one literal run */
  function lzoLiterals(d){
    const n = d.length, out = []; if(n <= 238) out.push(n + 17); else { out.push(0); let r = n - 18; while(r > 255){ out.push(0); r -= 255; } out.push(r); }
    const o = new Uint8Array(out.length + n + 3); o.set(out); o.set(d, out.length); o.set([0x11, 0, 0], out.length + n); return o;
  }
  Object.assign(V2, {zlib10, lzmaLiterals, lzoLiterals});
}
