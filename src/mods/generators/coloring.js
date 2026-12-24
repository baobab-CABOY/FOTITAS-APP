/* 1. 🖍 Colouring page: photo → clean outlines to colour in (therapeutic, kids) */
defineGen({id: 'coloring', icon: '🖍', name: 'Colouring page', desc: 'Turn a photo into outlines to colour in', photo: true,
  controls: [{k: 'detail', t: 'range', l: 'Detail', min: 1, max: 10, v: 5}, {k: 'thick', t: 'range', l: 'Line thickness', min: 1, max: 4, v: 2}, {k: 'clean', t: 'range', l: 'Clean small bits', min: 0, max: 6, v: 2}],
  render(o, ph){ if(!ph){ log('Colouring page: take or open a photo first.', 'warn'); return null; }
    const W = 384, H = Math.round(W * ph.height / ph.width), c = genCv(W, H), x = c.getContext('2d'); x.drawImage(ph, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data;
    const g = new Float32Array(W * H); for(let i = 0; i < g.length; i++) g[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2];
    const blur = (a, r) => { const t = new Float32Array(a.length), o = new Float32Array(a.length); for(let y = 0; y < H; y++){ let s = 0; for(let xx = -r; xx <= r; xx++) s += a[y * W + Math.min(W - 1, Math.max(0, xx))];
        for(let xx = 0; xx < W; xx++){ t[y * W + xx] = s / (2 * r + 1); s += a[y * W + Math.min(W - 1, xx + r + 1)] - a[y * W + Math.max(0, xx - r)]; } }
      for(let xx = 0; xx < W; xx++){ let s = 0; for(let y = -r; y <= r; y++) s += t[Math.min(H - 1, Math.max(0, y)) * W + xx]; for(let y = 0; y < H; y++){ o[y * W + xx] = s / (2 * r + 1); s += t[Math.min(H - 1, y + r + 1) * W + xx] - t[Math.max(0, y - r) * W + xx]; } } return o; };
    const r1 = Math.max(1, 6 - Math.round(o.detail / 2)), a = blur(g, r1), b = blur(g, r1 * 2 + 1), k = 2 + (10 - o.detail) * .8;
    let m = new Uint8Array(W * H); for(let i = 0; i < m.length; i++) m[i] = (b[i] - a[i]) > k ? 1 : 0;
    for(let it = 0; it < o.clean; it++){ const n = new Uint8Array(m); for(let y = 1; y < H - 1; y++) for(let xx = 1; xx < W - 1; xx++){ const i = y * W + xx; if(!m[i]) continue; let s = 0; for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++) s += m[i + dy * W + dx]; if(s < 3) n[i] = 0; } m = n; }
    for(let it = 1; it < o.thick; it++){ const n = new Uint8Array(m); for(let y = 1; y < H - 1; y++) for(let xx = 1; xx < W - 1; xx++){ const i = y * W + xx; if(m[i - 1] || m[i + 1] || m[i - W] || m[i + W]) n[i] = 1; } m = n; }
    const id = x.createImageData(W, H); for(let i = 0; i < m.length; i++){ const v = m[i] ? 0 : 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; } x.putImageData(id, 0, 0);
    x.lineWidth = 3; x.strokeRect(1.5, 1.5, W - 3, H - 3); return c; }});

