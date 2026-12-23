/* RONGTA R22 / R22A / R22B: own language (packets A3 1E 1C, a handshake, Huffman-packed picture). Plain script, needs core.js.
   Facts from typedrat/rongta (no licence: facts only, none of its code), which compared them with Rongta's own library and printed on a real R22
   over CLASSIC Bluetooth (2026-09-18). That the same packets work over Bluetooth LE is our guess: the owner's R22A shows FF00 + FF03 credits and the
   49535343 serial service (log 2026-12-23), so both are tried and the log says which one answered. Not printed by FOTITAS yet. */
{
  const {B, cat, txt, le, PAIR} = V2;

  /* ---- packets ---- A3 1E 1C 00 | length+5 LE | type·kind class sub | length LE | data | crc LE (from the type byte on) */
  const crc = d => { let c = ~0x76953521; for(const b of d){ c ^= b; for(let i = 0; i < 8; i++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; } return ~c >>> 0; };
  const pack = (cls, sub, data, head = 0x11) => { const d = data || B(), body = cat(B(head, cls, sub, le(d.length)), d), c = crc(body); return cat(B(0xA3, 0x1E, 0x1C, 0, le(body.length)), body, B(c & 255, (c >> 8) & 255, (c >> 16) & 255, c >>> 24)); };
  /* the answers come in pieces: give back every whole packet, keep the rest */
  function unpack(st, b){
    const out = []; let a = cat(st.buf || B(), b);
    for(;;){
      let i = 0; while(i < a.length && !(a[i] === 0xA3 && (i + 1 >= a.length || a[i + 1] === 0x1E) && (i + 2 >= a.length || a[i + 2] === 0x1C))) i++;
      a = a.subarray(i); if(a.length < 6) break;
      const n = a[4] | (a[5] << 8); if(n < 5 || n > 2050){ a = a.subarray(1); continue; }
      if(a.length < n + 10) break;
      const body = a.subarray(6, 6 + n), c = crc(body), q = 6 + n;
      if((a[q] | (a[q + 1] << 8) | (a[q + 2] << 16) | (a[q + 3] << 24)) >>> 0 !== c){ a = a.subarray(1); continue; }
      out.push(a.slice(0, n + 10)); a = a.subarray(n + 10);
    }
    st.buf = a.slice(); return out;
  }
  const dataOf = f => f.subarray(11, f.length - 4);
  const tlv = d => { const o = {}; for(let i = 0; i + 3 <= d.length;){ const n = d[i + 1] | (d[i + 2] << 8); let v = 0; for(let k = Math.min(n, 4) - 1; k >= 0; k--) v = v * 256 + (d[i + 3 + k] || 0); o[d[i]] = v; i += 3 + n; } return o; };

  /* ---- handshake ---- the browser has no MD5, so a small one (RFC 1321) */
  function md5(d){
    const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21], n = d.length, w = new Uint8Array(((n + 72) >> 6) << 6), v = new DataView(w.buffer); w.set(d); w[n] = 128; v.setUint32(w.length - 8, n * 8, true);
    let h = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476];
    for(let o = 0; o < w.length; o += 64){ let [a, b, c, e] = h;
      for(let i = 0; i < 64; i++){ const r = i >> 4, f = [(b & c) | (~b & e), (e & b) | (~e & c), b ^ c ^ e, c ^ (b | ~e)][r], g = [i, 5 * i + 1, 3 * i + 5, 7 * i][r] & 15, s = S[r * 4 + (i & 3)];
        const t = (a + f + Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) + v.getUint32(o + g * 4, true)) | 0; a = e; e = c; c = b; b = (b + ((t << s) | (t >>> (32 - s)))) | 0; }
      h = [h[0] + a, h[1] + b, h[2] + c, h[3] + e].map(x => x | 0); }
    const out = new Uint8Array(16), q = new DataView(out.buffer); h.forEach((x, i) => q.setInt32(i * 4, x, true)); return out;
  }
  const proof = serial => txt(Array.from(md5(cat(serial, txt('D932A43C3084B1D3'))).subarray(4, 12), x => x.toString(16).padStart(2, '0')).join(''));

  /* ---- picture ---- Huffman; the tree travels as node names, once "parent first" and once "left to right" */
  function tree(d){
    const f = new Uint32Array(256); for(const b of d) f[b]++;
    const N = []; f.forEach((n, i) => { if(n) N.push({name: i, n}); });
    if(N.length === 1) N.push({name: N[0].name < 128 ? N[0].name + 1 : N[0].name - 1, n: 1});
    const open = N.slice(), least = () => { let k = 0; for(let i = 1; i < open.length; i++) if(open[i].n < open[k].n) k = i; return open.splice(k, 1)[0]; };   /* equal counts: the oldest node first, as the printer's own library does */
    for(let name = 256; open.length > 1; name++){ const l = least(), r = least(), p = {name, n: l.n + r.n, l, r}; N.push(p); open.push(p); }
    const code = [], pre = [], mid = [];
    (function walk(p, bits){ pre.push(...le(p.name)); if(p.l) walk(p.l, bits + '0'); else code[p.name] = bits; mid.push(...le(p.name)); if(p.r) walk(p.r, bits + '1'); })(open[0], '');
    return {code, bytes: B(pre, mid)};
  }
  function image(d, rb, room){
    const out = [pack(5, 0x0B)];
    for(let at = 0; at < d.length;){
      let n = d.length - at, t; for(;;){ t = tree(d.subarray(at, at + n)); if(t.bytes.length < room - 25) break; n = Math.floor(n / 2 / rb) * rb; if(!n) throw new Error('R22: picture row too complex'); }
      out.push(pack(5, 0x0E, t.bytes));
      let hint = Math.floor((room - 36) / rb); if(hint <= 11) hint = rb * rb * 10;
      const limit = Math.min(hint, n) * 8 - 8, cuts = [0]; let bits = '', from = 0;
      for(let y = 0; y < n; y += rb){ let r = ''; for(let x = 0; x < rb; x++) r += t.code[d[at + y + x]]; if(bits.length > from && bits.length - from + r.length >= limit){ from = bits.length; cuts.push(from); } bits += r; }   /* whole rows only */
      cuts.push(bits.length);
      for(let i = 0; i + 1 < cuts.length; i++){ const a = cuts[i], z = cuts[i + 1], m = Math.ceil((z - a) / 8), p = new Uint8Array(m); for(let k = 0; k < m; k++) p[k] = parseInt(bits.substr(a + k * 8, 8).padEnd(8, '0'), 2);
        out.push(pack(5, 0x0D, cat(B(le(i), le(m + 8), 0x11, le(rb), 0, 0, 0, 0, m * 8 - (z - a)), p), 0x10)); }
      at += n;
    }
    out.push(pack(5, 0x0C)); if(out.some(f => f.length > room)) throw new Error('R22: packet larger than the printer takes'); return out;
  }

  /* ---- the driver ---- */
  const FAULT = {0: 'cover open', 1: 'no paper', 2: 'paper jam', 3: 'too hot, let it cool down', 4: 'print head not found', 5: 'voltage too high', 6: 'low battery', 11: 'label size not learned'}, HEAD = 384, ROOM = 2050;
  const is = (...c) => f => c.some(([a, b]) => f.length > 14 && f[7] === a && f[8] === b);
  const status = m => { const s = m.status || 0, k = Object.keys(FAULT).find(i => s & (1 << i)); return {busy: !!(s & 128), fault: k === undefined ? null : FAULT[k]}; };
  V2.add({id: 'rongta', label: 'Rongta R22 / R22A labels', short: 'Rongta R22', labels: true, pairs: [PAIR.ff00, PAIR.issc, PAIR.spp], bulk: PAIR.issc.slice(0, 2), flow: {credits: true}, send: {size: 180, gap: 10}, maxRows: 4000,
    note: 'own language of the R22; printed by others over Classic Bluetooth, new over Bluetooth LE',
    models: [{label: 'Rongta R22 / R22A / R22B (48 mm)', w: HEAD, v2: ['R22', 'R22A', 'R22B'], ev: 'reported', note: 'from typedrat/rongta (R22)'}],
    async talk(c, s){
      const m = c.k.mem, way = () => ({bulk: !!m.second}), put = (a, b, d) => c.send(pack(a, b, d), Object.assign({end: true}, way()));
      const answer = async (list, ms) => { const f = await c.wait(is(...list), ms); if(f && !c.dry && f[6] === 0x22) c.fail('The R22 refused a command (' + f[7] + '/' + f[8] + ')'); return f; };
      if(!m.ready){
        await c.pause(500); let id = null, info = null;
        for(const second of [false, true]){   /* FF00 first, then the other serial channel */
          if(second && !getC(...PAIR.issc)) break;
          m.second = second; c.k.inbox = []; if(second) c.k.seen = false;   /* FF03 counts the writes on FF00 only */
          await c.send(cat(pack(1, 1), pack(1, 6)), Object.assign({end: true}, way()));
          id = await answer([[1, 6]], 2500); info = id && await answer([[1, 1]], 1500); if(id && info) break; if(c.dry) break;
        }
        if(!id || !info) c.fail('The R22 did not answer. Switch it off and on, connect again, and send the log');
        const p = c.dry ? {} : tlv(dataOf(info)), nonce = Array.from(crypto.getRandomValues(new Uint8Array(8)), x => x.toString(16).padStart(2, '0')).join('');
        c.say('answered on ' + (m.second ? 'the serial channel' : 'FF00') + ', protocol ' + p[1] + ', takes ' + p[3] + ' bytes'); m.room = Math.min(p[3] || ROOM, 4096);
        await c.send(cat(pack(1, 2, proof(c.dry ? B() : dataOf(id))), pack(1, 0x17, cat(B(1, le(16)), txt(nonce))), pack(1, 3), pack(1, 4), pack(1, 0x0E)), Object.assign({end: true}, way()));
        if(!await answer([[1, 2]], 3000)) c.fail('The R22 did not accept the handshake');
        const md = await answer([[1, 4]], 2000), w = md && !c.dry ? tlv(dataOf(md))[4] : HEAD; if(w && w !== HEAD) c.fail('This Rongta has a ' + w + '-dot head, the driver expects ' + HEAD);
        m.ready = true; c.say('handshake accepted');
      }
      const ask = async () => { c.k.inbox = c.k.inbox.filter(f => !is([1, 0x13])(f)); await put(1, 0x13); return answer([[1, 0x13]], 1500); };
      const check = () => { const f = status(m).fault; if(f){ m.status = 0; c.fail('Printer: ' + f); } };
      if(!await ask()) c.say('no status answer, printing anyway');
      for(const t0 = performance.now(); !c.dry && status(m).busy && !c.stopped() && performance.now() - t0 < 20000;){ await c.pause(500); await ask(); }   /* still busy with the last print */
      check(); if(c.stopped()) return; if(!c.dry && status(m).busy) c.fail('The printer is still busy');
      for(const [a, b, d] of [[1, 0x1E, [1]], [5, 0x29, [0]], [5, 4, [3, 8, [0, 4, 8, 12, 15][c.level - 1]]]]){ await put(a, b, B(d)); await c.pause(100); }
      m.printing = false;
      /* one unbroken stream: pauses between the packets lost the picture on a real R22 */
      const frames = image(regPack(s.m, s.w, 0, s.h, false), s.w >> 3, m.room), all = cat(frames), n = await c.send(all, Object.assign({stop: true, gap: 0}, way()));
      if(!c.dry && n < all.length){ let z = 0; for(const f of frames){ z += f.length; if(z >= n) break; } await c.send(cat(all.subarray(n, z), z < all.length ? frames[frames.length - 1] : B()), Object.assign({end: true}, way())); return; }   /* Stop: finish the packet, then close the picture */
      if(c.dry) return;
      const limit = 12000 + s.h * 15; let seen = false;
      for(const t0 = performance.now(); performance.now() - t0 < limit && !c.stopped();){ await c.pause(400); c.alive(); await ask(); check(); seen = seen || m.printing; if(seen && !status(m).busy) break; if(!seen && performance.now() - t0 > 12000) break; }   /* "idle" before "printing" only means it has not started */
      c.say(seen ? (status(m).busy ? 'still printing' : 'the printer says it printed') : 'the printer never said it was printing');
    }});
  const rx = REG.rongta.rx, st = {}; let from = '', link = null; const before = onNotify;
  onNotify = function(id, dv){ from = id; before(id, dv); };
  REG.rongta.rx = b => {
    if(link !== gatt){ link = gatt; st.buf = null; }
    const id = from; from = ''; if(id === 'ff03'){ if(!V2.memory().second) rx(b); return; }   /* the serial channel does not go through onNotify: a name left over from before must not count */
    const m = V2.memory(); for(const f of unpack(st, b)){ if(is([1, 0x13], [1, 0x12])(f) && f[6] !== 0x22){ m.status = tlv(dataOf(f))[1] || 0; if(m.status & 128) m.printing = true; } rx(f); }
  };
  V2.rongta = {pack, unpack, proof, image, md5};
}
