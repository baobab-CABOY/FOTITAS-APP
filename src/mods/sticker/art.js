'use strict';
/* ---------- Zine Maker: Stickers & templates (V1.3.3). Original vector drawings, black ink on white. ---------- */
function stkRR(x, a, b, w, h, r){ x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function stkStarPath(x, n, ro, ri){ x.beginPath(); for(let i = 0; i < n * 2; i++){ const r = i % 2 ? ri : ro, a = -Math.PI / 2 + i * Math.PI / n; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); }
/* each draw(x, s): origin = centre of an s × s box, fill/stroke black */
const STK_ICONS = {
  cateyes: ['Cat eyes', (x, s) => {
    const e = s * 0.15;
    for(const k of [-1, 1]){
      const cx = k * s * 0.25, cy = -s * 0.06;
      x.fillStyle = '#000'; x.beginPath(); x.ellipse(cx, cy, e, e * 1.22, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + e * 0.34, cy - e * 0.42, e * 0.34, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.arc(cx - e * 0.32, cy + e * 0.4, e * 0.15, 0, Math.PI * 2); x.fill();
    }
    x.strokeStyle = '#000'; x.lineWidth = s * 0.04; x.lineCap = 'round';
    x.beginPath(); x.arc(-s * 0.06, s * 0.2, s * 0.06, 0, Math.PI); x.stroke();
    x.beginPath(); x.arc(s * 0.06, s * 0.2, s * 0.06, 0, Math.PI); x.stroke();
    x.lineWidth = s * 0.025;
    for(const k of [-1, 1]) for(const d of [-1, 1]){ x.beginPath(); x.moveTo(k * s * 0.38, s * 0.16 + d * s * 0.02); x.lineTo(k * s * 0.48, s * 0.16 + d * s * 0.06); x.stroke(); }
  }],
  catface: ['Cat face', (x, s) => {
    x.strokeStyle = '#000'; x.lineWidth = s * 0.05; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(-s * 0.4, s * 0.05); x.lineTo(-s * 0.36, -s * 0.42); x.lineTo(-s * 0.12, -s * 0.24);
    x.quadraticCurveTo(0, -s * 0.28, s * 0.12, -s * 0.24); x.lineTo(s * 0.36, -s * 0.42); x.lineTo(s * 0.4, s * 0.05);
    x.bezierCurveTo(s * 0.4, s * 0.42, -s * 0.4, s * 0.42, -s * 0.4, s * 0.05); x.closePath(); x.stroke();
    x.save(); x.translate(0, s * 0.04); x.scale(0.7, 0.7); STK_ICONS.cateyes[1](x, s); x.restore();
  }],
  heart: ['Heart', (x, s) => {
    const k = s / 2.2; x.fillStyle = '#000'; x.beginPath(); x.moveTo(0, k * 0.75);
    x.bezierCurveTo(-k * 1.1, 0, -k, -k * 0.9, 0, -k * 0.35); x.bezierCurveTo(k, -k * 0.9, k * 1.1, 0, 0, k * 0.75); x.fill();
  }],
  star: ['Star', (x, s) => { x.fillStyle = '#000'; stkStarPath(x, 5, s * 0.46, s * 0.19); x.fill(); }],
  sparkle: ['Sparkle', (x, s) => {
    x.fillStyle = '#000'; const r = s * 0.45, q = s * 0.06;
    x.beginPath(); x.moveTo(0, -r); x.quadraticCurveTo(q, -q, r, 0); x.quadraticCurveTo(q, q, 0, r); x.quadraticCurveTo(-q, q, -r, 0); x.quadraticCurveTo(-q, -q, 0, -r); x.fill();
  }],
  sun: ['Sun', (x, s) => {
    x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, s * 0.2, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#000'; x.lineWidth = s * 0.06; x.lineCap = 'round';
    for(let i = 0; i < 8; i++){ const a = i * Math.PI / 4; x.beginPath(); x.moveTo(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3); x.lineTo(Math.cos(a) * s * 0.44, Math.sin(a) * s * 0.44); x.stroke(); }
  }],
  moon: ['Moon', (x, s) => {
    x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, s * 0.4, 0, Math.PI * 2); x.fill();
    x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(s * 0.18, -s * 0.12, s * 0.34, 0, Math.PI * 2); x.fill();
    x.globalCompositeOperation = 'source-over';
  }],
  cloud: ['Cloud', (x, s) => {
    x.fillStyle = '#000'; x.beginPath();
    for(const [a, b, r] of [[-0.24, 0.08, 0.18], [0, -0.08, 0.24], [0.25, 0.06, 0.18], [0, 0.14, 0.16]]){ x.moveTo(a * s + r * s, b * s); x.arc(a * s, b * s, r * s, 0, Math.PI * 2); }
    x.fill();
  }],
  flower: ['Flower', (x, s) => {
    x.strokeStyle = '#000'; x.lineWidth = s * 0.045;
    for(let i = 0; i < 6; i++){ x.save(); x.rotate(i * Math.PI / 3); x.beginPath(); x.ellipse(0, -s * 0.25, s * 0.11, s * 0.2, 0, 0, Math.PI * 2); x.stroke(); x.restore(); }
    x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, s * 0.1, 0, Math.PI * 2); x.fill();
  }],
  smile: ['Smiley', (x, s) => {
    x.strokeStyle = '#000'; x.fillStyle = '#000'; x.lineWidth = s * 0.05; x.lineCap = 'round';
    x.beginPath(); x.arc(0, 0, s * 0.42, 0, Math.PI * 2); x.stroke();
    for(const k of [-1, 1]){ x.beginPath(); x.ellipse(k * s * 0.14, -s * 0.1, s * 0.045, s * 0.08, 0, 0, Math.PI * 2); x.fill(); }
    x.beginPath(); x.arc(0, s * 0.02, s * 0.24, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
  }],
  paw: ['Paw', (x, s) => {
    x.fillStyle = '#000'; x.beginPath(); x.ellipse(0, s * 0.14, s * 0.2, s * 0.16, 0, 0, Math.PI * 2); x.fill();
    for(const [a, b] of [[-0.3, -0.06], [-0.11, -0.25], [0.11, -0.25], [0.3, -0.06]]){ x.beginPath(); x.ellipse(a * s, b * s, s * 0.08, s * 0.1, a * 0.8, 0, Math.PI * 2); x.fill(); }
  }],
  bolt: ['Bolt', (x, s) => {
    x.fillStyle = '#000'; x.beginPath();
    for(const [a, b] of [[0.08, -0.46], [-0.24, 0.06], [-0.02, 0.06], [-0.1, 0.46], [0.24, -0.08], [0.02, -0.08]]) x.lineTo(a * s, b * s);
    x.closePath(); x.fill();
  }],
  note: ['Music', (x, s) => {
    x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineWidth = s * 0.05;
    for(const a of [-0.2, 0.2]){ x.beginPath(); x.ellipse(a * s - s * 0.06, s * 0.28, s * 0.1, s * 0.075, -0.4, 0, Math.PI * 2); x.fill(); x.beginPath(); x.moveTo(a * s + s * 0.03, s * 0.27); x.lineTo(a * s + s * 0.03, -s * 0.3); x.stroke(); }
    x.beginPath(); x.moveTo(-s * 0.17, -s * 0.3); x.lineTo(s * 0.23, -s * 0.38); x.lineTo(s * 0.23, -s * 0.28); x.lineTo(-s * 0.17, -s * 0.2); x.closePath(); x.fill();
  }],
  crown: ['Crown', (x, s) => {
    x.fillStyle = '#000'; x.beginPath();
    for(const [a, b] of [[-0.4, 0.25], [-0.4, -0.2], [-0.2, 0.02], [0, -0.3], [0.2, 0.02], [0.4, -0.2], [0.4, 0.25]]) x.lineTo(a * s, b * s);
    x.closePath(); x.fill();
    for(const [a, b] of [[-0.4, -0.25], [0, -0.35], [0.4, -0.25]]){ x.beginPath(); x.arc(a * s, b * s, s * 0.05, 0, Math.PI * 2); x.fill(); }
  }],
  bubble: ['Speech', (x, s) => {
    x.strokeStyle = '#000'; x.lineWidth = s * 0.05; x.lineJoin = 'round';
    stkRR(x, -s * 0.44, -s * 0.34, s * 0.88, s * 0.56, s * 0.14); x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-s * 0.2, s * 0.2); x.lineTo(-s * 0.26, s * 0.42); x.lineTo(-s * 0.02, s * 0.2); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#000'; for(const a of [-0.18, 0, 0.18]){ x.beginPath(); x.arc(a * s, -s * 0.06, s * 0.045, 0, Math.PI * 2); x.fill(); }
  }],
  mix: ['🎲 Mix', null]
};
/* ---------- V1.7.3 Sticker module: Cute (32) and Useful (32) sets. Original vector drawings, black ink, origin = centre of an s × s box. ---------- */
function sk(x, s, w){ x.strokeStyle = '#000'; x.fillStyle = '#000'; x.lineWidth = s * (w || 0.05); x.lineCap = 'round'; x.lineJoin = 'round'; }
function skC(x, cx, cy, r, mode){ x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); if(mode === 'w'){ const f = x.fillStyle; x.fillStyle = '#fff'; x.fill(); x.fillStyle = f; x.stroke(); } else if(mode) x.fill(); else x.stroke(); }
function skE(x, cx, cy, rx, ry, rot, mode){ x.beginPath(); x.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2); if(mode === 'w'){ const f = x.fillStyle; x.fillStyle = '#fff'; x.fill(); x.fillStyle = f; x.stroke(); } else if(mode) x.fill(); else x.stroke(); }
function skP(x, s, pts, mode){ x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a * s, b * s) : x.moveTo(a * s, b * s)); x.closePath(); if(mode === 'w'){ const f = x.fillStyle; x.fillStyle = '#fff'; x.fill(); x.fillStyle = f; x.stroke(); } else if(mode) x.fill(); else x.stroke(); }
function skL(x, s, a, b, c, d){ x.beginPath(); x.moveTo(a * s, b * s); x.lineTo(c * s, d * s); x.stroke(); }
/* kawaii face: two dot eyes, tiny smile, optional blush */
function skFace(x, s, cy, k, blush){
  k = k || 1; const e = s * 0.035 * k;
  x.fillStyle = '#000'; skC(x, -s * 0.09 * k, s * cy, e, 1); skC(x, s * 0.09 * k, s * cy, e, 1);
  x.lineWidth = s * 0.03; x.beginPath(); x.arc(0, s * (cy + 0.02 * k), s * 0.035 * k, 0.1 * Math.PI, 0.9 * Math.PI); x.stroke();
  if(blush){ x.lineWidth = s * 0.02; for(const k2 of [-1, 1]) for(const d of [-0.02, 0.02]) skL(x, s, k2 * 0.16 * k + d - 0.01, cy + 0.05 * k, k2 * 0.16 * k + d + 0.01, cy + 0.03 * k); }
}
function skArrowUp(x, s){ sk(x, s); skP(x, s, [[0, -0.44], [0.32, -0.08], [0.12, -0.08], [0.12, 0.42], [-0.12, 0.42], [-0.12, -0.08], [-0.32, -0.08]], 1); }
const STK_NEW = {
  peace: ['Peace', (x, s) => {
    sk(x, s, 0.07); skC(x, 0, 0, s * 0.4);
    x.beginPath(); x.moveTo(0, -s * 0.4); x.lineTo(0, s * 0.4); x.moveTo(0, 0); x.lineTo(-s * 0.28, s * 0.28); x.moveTo(0, 0); x.lineTo(s * 0.28, s * 0.28); x.stroke();
  }],
  note: ['Music', (x, s) => {
    sk(x, s, 0.05);
    for(const a of [-0.2, 0.2]){ skE(x, a * s - s * 0.07, s * 0.27, s * 0.1, s * 0.075, -0.45, 1); skL(x, s, a + 0.025, 0.26, a + 0.025, -0.28 + (a > 0 ? -0.06 : 0)); }
    skP(x, s, [[-0.2, -0.31], [0.25, -0.4], [0.25, -0.29], [-0.2, -0.2]], 1);
  }],
  bubble: ['Speech', (x, s) => {
    sk(x, s, 0.05); const l = -0.43, r = 0.43, t = -0.34, b = 0.16, q = 0.14;
    x.beginPath(); x.moveTo((l + q) * s, t * s); x.lineTo((r - q) * s, t * s); x.arcTo(r * s, t * s, r * s, (t + q) * s, q * s);
    x.lineTo(r * s, (b - q) * s); x.arcTo(r * s, b * s, (r - q) * s, b * s, q * s);
    x.lineTo(-0.04 * s, b * s); x.lineTo(-0.26 * s, 0.42 * s); x.lineTo(-0.2 * s, b * s);
    x.lineTo((l + q) * s, b * s); x.arcTo(l * s, b * s, l * s, (b - q) * s, q * s); x.lineTo(l * s, (t + q) * s); x.arcTo(l * s, t * s, (l + q) * s, t * s, q * s);
    x.closePath(); x.stroke();
    for(const a of [-0.18, 0, 0.18]) skC(x, a * s, -0.09 * s, s * 0.045, 1);
  }],
  bunny: ['Bunny', (x, s) => {
    sk(x, s); skE(x, -s * 0.12, -s * 0.22, s * 0.07, s * 0.2, -0.15, 'w'); skE(x, s * 0.12, -s * 0.22, s * 0.07, s * 0.2, 0.15, 'w');
    skE(x, 0, s * 0.14, s * 0.3, s * 0.25, 0, 'w'); skFace(x, s, 0.13, 1.1, true);
  }],
  bear: ['Bear', (x, s) => {
    sk(x, s); skC(x, -s * 0.25, -s * 0.2, s * 0.11, 'w'); skC(x, s * 0.25, -s * 0.2, s * 0.11, 'w');
    skC(x, 0, s * 0.05, s * 0.33, 'w'); skE(x, 0, s * 0.15, s * 0.12, s * 0.09, 0, 'w');
    skE(x, 0, s * 0.11, s * 0.04, s * 0.03, 0, 1); skC(x, -s * 0.12, -s * 0.02, s * 0.035, 1); skC(x, s * 0.12, -s * 0.02, s * 0.035, 1);
  }],
  panda: ['Panda', (x, s) => {
    sk(x, s); skC(x, -s * 0.25, -s * 0.21, s * 0.11, 1); skC(x, s * 0.25, -s * 0.21, s * 0.11, 1);
    skC(x, 0, s * 0.05, s * 0.33, 'w');
    for(const k of [-1, 1]){ skE(x, k * s * 0.13, 0, s * 0.08, s * 0.1, k * 0.5, 1); x.fillStyle = '#fff'; skC(x, k * s * 0.12, -s * 0.01, s * 0.025, 1); x.fillStyle = '#000'; }
    skE(x, 0, s * 0.13, s * 0.04, s * 0.03, 0, 1); x.lineWidth = s * 0.03; x.beginPath(); x.arc(0, s * 0.17, s * 0.04, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
  }],
  frog: ['Frog', (x, s) => {
    sk(x, s); skC(x, -s * 0.2, -s * 0.14, s * 0.12, 'w'); skC(x, s * 0.2, -s * 0.14, s * 0.12, 'w');
    skE(x, 0, s * 0.1, s * 0.4, s * 0.25, 0, 'w'); skC(x, -s * 0.2, -s * 0.14, s * 0.12, 'w'); skC(x, s * 0.2, -s * 0.14, s * 0.12, 'w');
    skC(x, -s * 0.2, -s * 0.13, s * 0.05, 1); skC(x, s * 0.2, -s * 0.13, s * 0.05, 1);
    x.beginPath(); x.arc(0, s * 0.02, s * 0.2, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke();
  }],
  ghost: ['Ghost', (x, s) => {
    sk(x, s); x.beginPath(); x.arc(0, -s * 0.08, s * 0.3, Math.PI, 0); x.lineTo(s * 0.3, s * 0.36);
    for(let i = 0; i < 3; i++){ const a = 0.3 - i * 0.2; x.quadraticCurveTo((a - 0.05) * s, s * 0.26, (a - 0.1) * s, s * 0.36); x.quadraticCurveTo((a - 0.15) * s, s * 0.46, (a - 0.2) * s, s * 0.36); }
    x.closePath(); x.stroke(); skE(x, -s * 0.1, -s * 0.06, s * 0.035, s * 0.055, 0, 1); skE(x, s * 0.1, -s * 0.06, s * 0.035, s * 0.055, 0, 1);
    skE(x, 0, s * 0.08, s * 0.04, s * 0.05, 0);
  }],
  mushroom: ['Mushroom', (x, s) => {
    sk(x, s); stkRR(x, -s * 0.15, -s * 0.02, s * 0.3, s * 0.42, s * 0.1); x.stroke();
    x.beginPath(); x.ellipse(0, -s * 0.02, s * 0.42, s * 0.34, 0, Math.PI, 0); x.closePath(); x.fill();
    x.fillStyle = '#fff'; skC(x, -s * 0.2, -s * 0.14, s * 0.06, 1); skC(x, s * 0.05, -s * 0.24, s * 0.07, 1); skC(x, s * 0.24, -s * 0.1, s * 0.05, 1); x.fillStyle = '#000';
    skFace(x, s, 0.16, 0.8);
  }],
  strawberry: ['Strawberry', (x, s) => {
    sk(x, s); x.beginPath(); x.moveTo(0, s * 0.42); x.bezierCurveTo(-s * 0.42, s * 0.1, -s * 0.36, -s * 0.24, 0, -s * 0.2); x.bezierCurveTo(s * 0.36, -s * 0.24, s * 0.42, s * 0.1, 0, s * 0.42); x.stroke();
    for(const [a, b] of [[-0.16, -0.06], [0, -0.04], [0.16, -0.06], [-0.1, 0.08], [0.1, 0.08], [0, 0.2], [-0.2, 0.06], [0.2, 0.06]]) skE(x, a * s, b * s, s * 0.016, s * 0.03, 0, 1);
    skP(x, s, [[0, -0.2], [-0.2, -0.3], [-0.06, -0.26], [0, -0.38], [0.06, -0.26], [0.2, -0.3]], 1);
  }],
  cherries: ['Cherries', (x, s) => {
    sk(x, s); x.beginPath(); x.moveTo(-s * 0.15, s * 0.12); x.quadraticCurveTo(-s * 0.08, -s * 0.2, s * 0.06, -s * 0.36); x.moveTo(s * 0.17, s * 0.16); x.quadraticCurveTo(s * 0.12, -s * 0.12, s * 0.06, -s * 0.36); x.stroke();
    skE(x, s * 0.16, -s * 0.33, s * 0.12, s * 0.05, -0.4, 1); skC(x, -s * 0.16, s * 0.24, s * 0.15, 1); skC(x, s * 0.18, s * 0.27, s * 0.15, 1);
    x.fillStyle = '#fff'; skE(x, -s * 0.21, s * 0.19, s * 0.03, s * 0.05, 0.5, 1); skE(x, s * 0.13, s * 0.22, s * 0.03, s * 0.05, 0.5, 1);
  }],
  rainbow: ['Rainbow', (x, s) => {
    sk(x, s, 0.07); for(const r of [0.38, 0.27, 0.16]){ x.beginPath(); x.arc(0, s * 0.18, s * r, Math.PI, 0); x.stroke(); }
    x.lineWidth = s * 0.045; for(const k of [-1, 1]){ for(const [a, b, r] of [[-0.08, 0, 0.07], [0.02, -0.04, 0.08], [0.1, 0.01, 0.06]]) skC(x, k * 0.3 * s + a * s, s * 0.22 + b * s, s * r, 'w'); }
  }],
  icecream: ['Ice cream', (x, s) => {
    sk(x, s); skP(x, s, [[-0.2, 0.0], [0.2, 0.0], [0, 0.44]]);
    x.lineWidth = s * 0.025; skL(x, s, -0.12, 0.04, 0.06, 0.28); skL(x, s, 0.12, 0.04, -0.06, 0.28); x.lineWidth = s * 0.05;
    x.beginPath(); x.moveTo(-s * 0.24, 0); x.arc(0, -s * 0.12, s * 0.24, Math.PI * 0.85, Math.PI * 0.15); x.lineTo(s * 0.24, 0); x.quadraticCurveTo(s * 0.12, s * 0.08, s * 0.06, 0); x.quadraticCurveTo(-s * 0.06, s * 0.1, -s * 0.24, 0); x.fillStyle = '#fff'; x.fill(); x.stroke();
    x.fillStyle = '#000'; skC(x, s * 0.02, -s * 0.38, s * 0.05, 1); skFace(x, s, -0.12, 0.8);
  }],
  donut: ['Donut', (x, s) => {
    sk(x, s); skC(x, 0, 0, s * 0.4);
    x.beginPath(); for(let i = 0; i <= 24; i++){ const a = i * Math.PI / 12, r = s * (0.32 + (i % 2 ? 0.03 : 0)); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill();
    skC(x, 0, 0, s * 0.12, 'w'); x.strokeStyle = '#fff'; x.lineWidth = s * 0.03;
    for(let i = 0; i < 9; i++){ const a = i * 0.7, r = s * (0.2 + (i % 3) * 0.035); x.beginPath(); x.moveTo(Math.cos(a) * r, Math.sin(a) * r); x.lineTo(Math.cos(a + 0.15) * (r + s * 0.03), Math.sin(a + 0.15) * (r + s * 0.03)); x.stroke(); }
  }],
  bow: ['Bow', (x, s) => {
    sk(x, s); skP(x, s, [[0, 0], [-0.42, -0.24], [-0.42, 0.22]], 1); skP(x, s, [[0, 0], [0.42, -0.24], [0.42, 0.22]], 1);
    skP(x, s, [[-0.04, 0.04], [-0.2, 0.42], [-0.08, 0.36], [0, 0.44], [0.02, 0.06]], 1); skP(x, s, [[0.04, 0.04], [0.2, 0.42], [0.08, 0.36], [0, 0.44]], 1);
    skC(x, 0, 0, s * 0.09, 'w');
  }],
  butterfly: ['Butterfly', (x, s) => {
    sk(x, s, 0.045); skE(x, -s * 0.2, -s * 0.13, s * 0.18, s * 0.16, -0.3, 'w'); skE(x, s * 0.2, -s * 0.13, s * 0.18, s * 0.16, 0.3, 'w');
    skE(x, -s * 0.15, s * 0.16, s * 0.12, s * 0.12, 0.4, 'w'); skE(x, s * 0.15, s * 0.16, s * 0.12, s * 0.12, -0.4, 'w');
    skC(x, -s * 0.2, -s * 0.13, s * 0.06, 1); skC(x, s * 0.2, -s * 0.13, s * 0.06, 1);
    skE(x, 0, 0.02 * s, s * 0.04, s * 0.26, 0, 1); x.beginPath(); x.moveTo(0, -s * 0.22); x.quadraticCurveTo(-s * 0.06, -s * 0.36, -s * 0.13, -s * 0.4); x.moveTo(0, -s * 0.22); x.quadraticCurveTo(s * 0.06, -s * 0.36, s * 0.13, -s * 0.4); x.stroke();
  }],
  cactus: ['Cactus', (x, s) => {
    sk(x, s); skP(x, s, [[-0.2, 0.22], [0.2, 0.22], [0.15, 0.44], [-0.15, 0.44]], 'w');
    x.beginPath(); x.moveTo(-s * 0.1, s * 0.22); x.lineTo(-s * 0.1, -s * 0.28); x.arc(0, -s * 0.28, s * 0.1, Math.PI, 0); x.lineTo(s * 0.1, s * 0.22);
    x.moveTo(-s * 0.1, s * 0.02); x.lineTo(-s * 0.24, s * 0.02); x.arc(-s * 0.24, -s * 0.06, s * 0.08, Math.PI / 2, Math.PI); x.lineTo(-s * 0.32, -s * 0.14);
    x.moveTo(s * 0.1, -s * 0.06); x.lineTo(s * 0.24, -s * 0.06); x.arc(s * 0.24, -s * 0.14, s * 0.08, Math.PI / 2, 0, true); x.lineTo(s * 0.32, -s * 0.22); x.stroke();
    skFace(x, s, -0.12, 0.6);
  }],
  planet: ['Planet', (x, s) => {
    sk(x, s, 0.045); x.beginPath(); x.ellipse(0, 0, s * 0.46, s * 0.12, -0.35, Math.PI, Math.PI * 2); x.stroke();
    skC(x, 0, 0, s * 0.26, 'w'); x.beginPath(); x.ellipse(0, 0, s * 0.46, s * 0.12, -0.35, 0, Math.PI); x.stroke(); skFace(x, s, -0.04, 0.9, true);
  }],
  onigiri: ['Rice ball', (x, s) => {
    sk(x, s); x.beginPath(); x.moveTo(0, -s * 0.38); x.quadraticCurveTo(s * 0.08, -s * 0.38, s * 0.38, s * 0.24); x.quadraticCurveTo(s * 0.42, s * 0.36, s * 0.3, s * 0.36);
    x.lineTo(-s * 0.3, s * 0.36); x.quadraticCurveTo(-s * 0.42, s * 0.36, -s * 0.38, s * 0.24); x.quadraticCurveTo(-s * 0.08, -s * 0.38, 0, -s * 0.38); x.stroke();
    x.fillRect(-s * 0.14, s * 0.14, s * 0.28, s * 0.22); skFace(x, s, -0.02, 0.85, true);
  }],
  /* ----- Useful ----- */
  uUp: ['Up', (x, s) => skArrowUp(x, s)],
  uRight: ['Right', (x, s) => { x.rotate(Math.PI / 2); skArrowUp(x, s); }],
  uDown: ['Down', (x, s) => { x.rotate(Math.PI); skArrowUp(x, s); }],
  uLeft: ['Left', (x, s) => { x.rotate(-Math.PI / 2); skArrowUp(x, s); }],
  uBack: ['Turn back', (x, s) => {
    sk(x, s, 0.1); x.lineCap = 'butt'; x.beginPath(); x.moveTo(s * 0.26, s * 0.4); x.lineTo(s * 0.26, -s * 0.04); x.arc(0, -s * 0.04, s * 0.26, 0, Math.PI, true); x.lineTo(-s * 0.26, s * 0.1); x.stroke();
    skP(x, s, [[-0.44, 0.06], [-0.08, 0.06], [-0.26, 0.38]], 1);
  }],
  uWarning: ['Warning', (x, s) => {
    sk(x, s, 0.07); skP(x, s, [[0, -0.4], [0.44, 0.36], [-0.44, 0.36]]);
    stkRR(x, -s * 0.045, -s * 0.18, s * 0.09, s * 0.32, s * 0.04); x.fill(); skC(x, 0, s * 0.25, s * 0.05, 1);
  }],
  uVoltage: ['Danger', (x, s) => {
    sk(x, s, 0.07); skP(x, s, [[0, -0.42], [0.46, 0.38], [-0.46, 0.38]], 1); x.fillStyle = '#fff';
    skP(x, s, [[0.06, -0.2], [-0.12, 0.08], [0.0, 0.08], [-0.06, 0.3], [0.13, 0.0], [0.01, 0.0]], 1);
  }],
  uHot: ['Hot', (x, s) => {
    sk(x, s, 0.06); x.beginPath(); x.moveTo(-s * 0.32, s * 0.02); x.lineTo(s * 0.32, s * 0.02); x.quadraticCurveTo(s * 0.3, s * 0.4, 0, s * 0.4); x.quadraticCurveTo(-s * 0.3, s * 0.4, -s * 0.32, s * 0.02); x.fill();
    for(const a of [-0.16, 0, 0.16]){ x.beginPath(); x.moveTo(a * s, -s * 0.06); x.bezierCurveTo((a - 0.08) * s, -s * 0.16, (a + 0.08) * s, -s * 0.26, a * s, -s * 0.4); x.stroke(); }
  }],
  uFragile: ['Fragile', (x, s) => {
    sk(x, s, 0.06); x.beginPath(); x.moveTo(-s * 0.22, -s * 0.42); x.lineTo(s * 0.22, -s * 0.42); x.quadraticCurveTo(s * 0.24, s * 0.02, 0, s * 0.04); x.quadraticCurveTo(-s * 0.24, s * 0.02, -s * 0.22, -s * 0.42); x.stroke();
    skL(x, s, 0, 0.04, 0, 0.38); skL(x, s, -0.18, 0.4, 0.18, 0.4);
    x.lineWidth = s * 0.035; x.beginPath(); x.moveTo(-s * 0.04, -s * 0.42); x.lineTo(s * 0.04, -s * 0.3); x.lineTo(-s * 0.03, -s * 0.22); x.lineTo(s * 0.05, -s * 0.12); x.stroke();
  }],
  uSideUp: ['This side up', (x, s) => {
    sk(x, s, 0.07); for(const a of [-0.18, 0.18]){ skL(x, s, a, 0.24, a, -0.3); skL(x, s, a - 0.12, -0.18, a, -0.32); skL(x, s, a + 0.12, -0.18, a, -0.32); }
    skL(x, s, -0.38, 0.38, 0.38, 0.38);
  }],
  uNoTouch: ['Do not touch', (x, s) => {
    sk(x, s, 0.045); stkRR(x, -s * 0.17, -s * 0.02, s * 0.32, s * 0.3, s * 0.1); x.stroke();
    for(const [a, h] of [[-0.15, 0.26], [-0.06, 0.32], [0.03, 0.3], [0.11, 0.24]]){ stkRR(x, a * s, -h * s, s * 0.07, h * s + s * 0.04, s * 0.035); x.fillStyle = '#fff'; x.fill(); x.stroke(); }
    x.fillStyle = '#000'; x.beginPath(); x.ellipse(-s * 0.2, s * 0.06, s * 0.05, s * 0.11, 0.6, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.stroke(); x.fillStyle = '#000';
    x.lineWidth = s * 0.07; skC(x, 0, 0, s * 0.44); skL(x, s, -0.31, -0.31, 0.31, 0.31);
  }],
  uNoEntry: ['No entry', (x, s) => { sk(x, s); skC(x, 0, 0, s * 0.44, 1); x.fillStyle = '#fff'; stkRR(x, -s * 0.3, -s * 0.08, s * 0.6, s * 0.16, s * 0.03); x.fill(); }],
  uExit: ['Exit', (x, s) => {
    sk(x, s, 0.06); x.beginPath(); x.moveTo(s * 0.05, -s * 0.26); x.lineTo(s * 0.05, -s * 0.4); x.lineTo(-s * 0.38, -s * 0.4); x.lineTo(-s * 0.38, s * 0.4); x.lineTo(s * 0.05, s * 0.4); x.lineTo(s * 0.05, s * 0.26); x.stroke();
    skL(x, s, -0.16, 0, 0.3, 0); skP(x, s, [[0.44, 0], [0.24, -0.14], [0.24, 0.14]], 1);
  }],
  uRecycle: ['Recycle', (x, s) => {
    sk(x, s, 0.08); x.lineCap = 'butt';
    for(let i = 0; i < 3; i++){ x.save(); x.rotate(i * Math.PI * 2 / 3); x.beginPath(); x.arc(0, 0, s * 0.32, -Math.PI * 0.45, Math.PI * 0.05); x.stroke();
      const a = Math.PI * 0.05, cx = Math.cos(a) * s * 0.32, cy = Math.sin(a) * s * 0.32;
      x.translate(cx, cy); x.rotate(a + Math.PI / 2); skP(x, s, [[0.12, 0], [-0.04, -0.12], [-0.04, 0.12]], 1); x.restore(); }
  }],
  uTrash: ['Trash', (x, s) => {
    sk(x, s, 0.055); skL(x, s, -0.34, -0.26, 0.34, -0.26); x.beginPath(); x.moveTo(-s * 0.1, -s * 0.26); x.lineTo(-s * 0.08, -s * 0.38); x.lineTo(s * 0.08, -s * 0.38); x.lineTo(s * 0.1, -s * 0.26); x.stroke();
    skP(x, s, [[-0.26, -0.2], [0.26, -0.2], [0.21, 0.42], [-0.21, 0.42]]); for(const a of [-0.1, 0, 0.1]) skL(x, s, a, -0.1, a, 0.32);
  }],
  uWifi: ['Wi-Fi', (x, s) => { sk(x, s, 0.075); for(const r of [0.44, 0.3, 0.16]){ x.beginPath(); x.arc(0, s * 0.3, s * r, -Math.PI * 0.78, -Math.PI * 0.22); x.stroke(); } skC(x, 0, s * 0.3, s * 0.06, 1); }],
  uPlug: ['Charging', (x, s) => {
    sk(x, s, 0.06); stkRR(x, -s * 0.2, -s * 0.18, s * 0.4, s * 0.3, s * 0.06); x.fill(); x.lineWidth = s * 0.07; skL(x, s, -0.09, -0.2, -0.09, -0.4); skL(x, s, 0.09, -0.2, 0.09, -0.4);
    x.lineWidth = s * 0.06; x.beginPath(); x.moveTo(0, s * 0.12); x.quadraticCurveTo(0, s * 0.3, s * 0.2, s * 0.3); x.quadraticCurveTo(s * 0.38, s * 0.3, s * 0.38, s * 0.44); x.stroke();
  }],
  uBattery: ['Low battery', (x, s) => {
    sk(x, s, 0.055); stkRR(x, -s * 0.4, -s * 0.2, s * 0.72, s * 0.4, s * 0.06); x.stroke(); x.fillRect(s * 0.32, -s * 0.09, s * 0.08, s * 0.18);
    x.fillRect(-s * 0.32, -s * 0.12, s * 0.12, s * 0.24); x.font = 'bold ' + Math.round(s * 0.2) + 'px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('!', s * 0.05, s * 0.08);
  }],
  uPill: ['Medicine', (x, s) => {
    sk(x, s, 0.05); x.save(); x.rotate(-Math.PI / 4); stkRR(x, -s * 0.36, -s * 0.13, s * 0.72, s * 0.26, s * 0.13); x.stroke();
    x.beginPath(); x.moveTo(0, -s * 0.13); x.lineTo(-s * 0.23, -s * 0.13); x.arc(-s * 0.23, 0, s * 0.13, -Math.PI / 2, Math.PI / 2, true); x.lineTo(0, s * 0.13); x.closePath(); x.fill(); x.restore();
    skC(x, s * 0.26, s * 0.27, s * 0.12); skL(x, s, 0.18, 0.35, 0.34, 0.19);
  }],
  uSnow: ['Keep cold', (x, s) => {
    sk(x, s, 0.055); for(let i = 0; i < 3; i++){ x.save(); x.rotate(i * Math.PI / 3); skL(x, s, 0, -0.42, 0, 0.42);
      for(const k of [-1, 1]){ skL(x, s, 0, k * 0.28, -0.1, k * 0.38); skL(x, s, 0, k * 0.28, 0.1, k * 0.38); } x.restore(); }
  }],
  uFood: ['Food', (x, s) => {
    sk(x, s, 0.05); skL(x, s, -0.16, -0.4, -0.16, 0.42); for(const a of [-0.26, -0.06]) skL(x, s, a, -0.4, a, -0.18);
    x.beginPath(); x.moveTo(-s * 0.26, -s * 0.18); x.quadraticCurveTo(-s * 0.16, -s * 0.06, -s * 0.06, -s * 0.18); x.stroke();
    x.beginPath(); x.moveTo(s * 0.18, s * 0.42); x.lineTo(s * 0.18, -s * 0.4); x.quadraticCurveTo(s * 0.34, -s * 0.3, s * 0.3, s * 0.02); x.lineTo(s * 0.18, s * 0.04); x.fill(); x.stroke();
  }],
  uDrop: ['Water', (x, s) => {
    sk(x, s); x.beginPath(); x.moveTo(0, -s * 0.42); x.bezierCurveTo(s * 0.1, -s * 0.22, s * 0.32, -s * 0.02, s * 0.32, s * 0.14); x.arc(0, s * 0.14, s * 0.32, 0, Math.PI); x.bezierCurveTo(-s * 0.32, -s * 0.02, -s * 0.1, -s * 0.22, 0, -s * 0.42); x.fill();
    x.strokeStyle = '#fff'; x.lineWidth = s * 0.05; x.beginPath(); x.arc(0, s * 0.14, s * 0.2, Math.PI * 0.6, Math.PI * 0.95); x.stroke();
  }],
  uClock: ['Time', (x, s) => { sk(x, s, 0.06); skC(x, 0, 0, s * 0.42); skL(x, s, 0, 0, 0, -0.26); skL(x, s, 0, 0, 0.18, 0.1); for(let i = 0; i < 12; i++){ const a = i * Math.PI / 6; skC(x, Math.cos(a) * s * 0.34, Math.sin(a) * s * 0.34, s * 0.018, 1); } }],
  uHome: ['Home', (x, s) => {
    sk(x, s, 0.06); skP(x, s, [[0, -0.42], [0.42, -0.04], [0.3, -0.04], [0.3, 0.4], [-0.3, 0.4], [-0.3, -0.04], [-0.42, -0.04]]);
    stkRR(x, -s * 0.08, s * 0.12, s * 0.16, s * 0.28, s * 0.03); x.fill();
  }],
  uMail: ['Mail', (x, s) => { sk(x, s, 0.055); x.strokeRect(-s * 0.42, -s * 0.28, s * 0.84, s * 0.56); x.beginPath(); x.moveTo(-s * 0.42, -s * 0.28); x.lineTo(0, s * 0.06); x.lineTo(s * 0.42, -s * 0.28); x.stroke(); }],
  uPhone: ['Phone', (x, s) => { sk(x, s, 0.055); stkRR(x, -s * 0.22, -s * 0.42, s * 0.44, s * 0.84, s * 0.08); x.stroke(); skL(x, s, -0.06, -0.33, 0.06, -0.33); skC(x, 0, s * 0.32, s * 0.035, 1); x.fillRect(-s * 0.15, -s * 0.26, s * 0.3, s * 0.48); }],
  uKey: ['Key', (x, s) => {
    sk(x, s, 0.07); skC(x, -s * 0.24, 0, s * 0.16); skC(x, -s * 0.24, 0, s * 0.05, 1); skL(x, s, -0.08, 0, 0.42, 0); skL(x, s, 0.3, 0, 0.3, 0.14); skL(x, s, 0.18, 0, 0.18, 0.11);
  }],
  uLock: ['Private', (x, s) => {
    sk(x, s, 0.07); x.beginPath(); x.moveTo(-s * 0.18, -s * 0.04); x.lineTo(-s * 0.18, -s * 0.18); x.arc(0, -s * 0.18, s * 0.18, Math.PI, 0); x.lineTo(s * 0.18, -s * 0.04); x.stroke();
    stkRR(x, -s * 0.3, -s * 0.06, s * 0.6, s * 0.46, s * 0.06); x.fill(); x.fillStyle = '#fff'; skC(x, 0, s * 0.11, s * 0.06, 1); x.fillRect(-s * 0.025, s * 0.12, s * 0.05, s * 0.14);
  }],
  uCut: ['Cut here', (x, s) => {
    sk(x, s, 0.05); skC(x, -s * 0.3, -s * 0.16, s * 0.1); skC(x, -s * 0.3, s * 0.16, s * 0.1); skL(x, s, -0.22, -0.1, 0.08, 0.1); skL(x, s, -0.22, 0.1, 0.08, -0.1);
    x.setLineDash([s * 0.05, s * 0.05]); x.lineWidth = s * 0.035; skL(x, s, 0.1, 0, 0.44, 0); x.setLineDash([]);
  }],
  uCheck: ['Done', (x, s) => { sk(x, s, 0.11); x.beginPath(); x.moveTo(-s * 0.36, 0); x.lineTo(-s * 0.1, s * 0.28); x.lineTo(s * 0.38, -s * 0.3); x.stroke(); }],
  uCross: ['No', (x, s) => { sk(x, s, 0.11); skL(x, s, -0.32, -0.32, 0.32, 0.32); skL(x, s, 0.32, -0.32, -0.32, 0.32); }],
  uInfo: ['Info', (x, s) => { sk(x, s, 0.06); skC(x, 0, 0, s * 0.42); skC(x, 0, -s * 0.2, s * 0.055, 1); stkRR(x, -s * 0.045, -s * 0.08, s * 0.09, s * 0.32, s * 0.03); x.fill(); }]
};
Object.assign(STK_ICONS, STK_NEW); delete STK_ICONS.mix;
/* V1.7.3 Words set: 32 word stickers in four styles (burst, badge, speech bubble, stamp) */
const STK_WORDS = ['WOW', 'YES!', 'NO', 'OK', 'LOL', 'OMG', 'YAY!', 'BOO!', 'HI!', 'BYE', 'THX', 'XOXO', 'POW!', 'BAM!', 'ZZZ', 'SHH', 'LOVE', 'MINE', 'NEW', 'SALE', 'FREE', 'DONE', 'TO DO', 'URGENT', 'TOP', 'SOLD', 'ART', 'ZINE', 'HELLO', 'PEACE', 'CUTE', 'RAD'];
STK_WORDS.forEach((wd, i) => {
  STK_ICONS['w' + i] = [wd, (x, s) => {
    const st = i % 4, fit = (max, px) => { for(; px > 8; px--){ x.font = '900 ' + px + 'px "Arial Black", Impact, Arial, sans-serif'; if(x.measureText(wd).width <= max) break; } return px; };
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.fillStyle = '#000'; x.strokeStyle = '#000';
    if(st === 0){ x.beginPath(); for(let k = 0; k < 28; k++){ const r = s * (k % 2 ? 0.34 : 0.47), a = k * Math.PI / 14; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.fillStyle = '#fff'; fit(s * 0.6, Math.round(s * 0.26)); x.fillText(wd, 0, s * 0.01); }
    else if(st === 1){ stkRR(x, -s * 0.46, -s * 0.22, s * 0.92, s * 0.44, s * 0.1); x.fill(); x.fillStyle = '#fff'; fit(s * 0.8, Math.round(s * 0.3)); x.fillText(wd, 0, s * 0.01); }
    else if(st === 2){ x.lineWidth = s * 0.05; stkRR(x, -s * 0.44, -s * 0.3, s * 0.88, s * 0.5, s * 0.12); x.fillStyle = '#fff'; x.fill(); x.stroke(); x.beginPath(); x.moveTo(-s * 0.18, s * 0.2); x.lineTo(-s * 0.3, s * 0.42); x.lineTo(-s * 0.02, s * 0.2); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillRect(-s * 0.17, s * 0.15, s * 0.14, s * 0.04); x.fillStyle = '#000'; fit(s * 0.76, Math.round(s * 0.26)); x.fillText(wd, 0, -s * 0.05); }
    else { x.lineWidth = s * 0.05; x.beginPath(); x.arc(0, 0, s * 0.44, 0, Math.PI * 2); x.stroke(); x.lineWidth = s * 0.02; x.beginPath(); x.arc(0, 0, s * 0.37, 0, Math.PI * 2); x.stroke(); fit(s * 0.6, Math.round(s * 0.24)); x.fillText(wd, 0, s * 0.01); for(const k of [-1, 1]){ x.beginPath(); x.arc(k * s * 0.3, -s * 0.0, s * 0.018, 0, 7); } }
  }];
});
const STK_SETS = {
  cute: ['cateyes', 'catface', 'heart', 'star', 'sparkle', 'peace', 'smile', 'flower', 'sun', 'moon', 'cloud', 'rainbow', 'bunny', 'bear', 'panda', 'frog',
         'ghost', 'paw', 'mushroom', 'cactus', 'strawberry', 'cherries', 'icecream', 'donut', 'onigiri', 'bow', 'butterfly', 'planet', 'note', 'bubble', 'crown', 'bolt'],
  words: STK_WORDS.map((_, i) => 'w' + i),
  useful: ['uUp', 'uRight', 'uDown', 'uLeft', 'uBack', 'uWarning', 'uVoltage', 'uHot', 'uFragile', 'uSideUp', 'uNoTouch', 'uNoEntry', 'uExit', 'uRecycle', 'uTrash', 'uWifi',
           'uPlug', 'uBattery', 'uPill', 'uSnow', 'uFood', 'uDrop', 'uClock', 'uHome', 'uMail', 'uPhone', 'uKey', 'uLock', 'uCut', 'uCheck', 'uCross', 'uInfo']
};

let stkIcon = 'uUp', stkBase = null;
function stkIconCanvas(key, size){
  const c = document.createElement('canvas'); c.width = c.height = Math.max(8, Math.round(size));
  const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2);
  if(!STK_ICONS[key]){ if(String(key).startsWith('tb:') && typeof alLoad === 'function') alLoad().then(() => { const it = (AL.data || []).find(i => 'tb:' + i.k === key); if(it) tbEnsure(it); }).catch(() => {}); return c; }
  STK_ICONS[key][1](x, c.width); return c;
}
/* white halo around a black drawing, so a sticker stays readable on a photo */
function stkHalo(ic, pad){
  const o = document.createElement('canvas'); o.width = ic.width + pad * 2; o.height = ic.height + pad * 2;
  const sil = document.createElement('canvas'); sil.width = ic.width; sil.height = ic.height;
  const sx = sil.getContext('2d'); sx.drawImage(ic, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#fff'; sx.fillRect(0, 0, sil.width, sil.height);
  const x = o.getContext('2d');
  for(let a = 0; a < 16; a++){ const t = a * Math.PI / 8; x.drawImage(sil, pad + Math.cos(t) * pad, pad + Math.sin(t) * pad); }
  x.drawImage(ic, pad, pad); return o;
}
function stkFrame(x, w, h, kind){
  x.save(); x.fillStyle = '#000'; x.strokeStyle = '#000';
  if(kind === 'line'){ x.lineWidth = 3; x.strokeRect(6, 6, w - 12, h - 12); }
  else if(kind === 'double'){ x.lineWidth = 4; x.strokeRect(5, 5, w - 10, h - 10); x.lineWidth = 1.5; x.strokeRect(13, 13, w - 26, h - 26); }
  else if(kind === 'rounded'){ x.lineWidth = 4; stkRR(x, 6, 6, w - 12, h - 12, 26); x.stroke(); }
  else if(kind === 'dashed'){ x.lineWidth = 3; x.setLineDash([10, 7]); x.strokeRect(6, 6, w - 12, h - 12); x.setLineDash([]); x.font = '16px sans-serif'; x.fillStyle = '#fff'; x.fillRect(16, 0, 22, 14); x.fillStyle = '#000'; x.fillText('✂', 18, 13); }
  else if(kind === 'scallop'){
    const r = 8, st = 16;
    for(let a = r; a < w; a += st){ x.beginPath(); x.arc(a, r, r, 0, Math.PI * 2); x.arc(a, h - r, r, 0, Math.PI * 2); x.fill(); }
    for(let b = r; b < h; b += st){ x.beginPath(); x.arc(r, b, r, 0, Math.PI * 2); x.arc(w - r, b, r, 0, Math.PI * 2); x.fill(); }
  }
  else if(kind === 'dots'){ for(let a = 10; a < w - 4; a += 14){ x.beginPath(); x.arc(a, 8, 3, 0, Math.PI * 2); x.arc(a, h - 8, 3, 0, Math.PI * 2); x.fill(); } for(let b = 22; b < h - 14; b += 14){ x.beginPath(); x.arc(8, b, 3, 0, Math.PI * 2); x.arc(w - 8, b, 3, 0, Math.PI * 2); x.fill(); } }
  else if(kind === 'hearts' || kind === 'stars' || kind === 'cats'){
    const ic = stkIconCanvas(kind === 'hearts' ? 'heart' : kind === 'stars' ? 'star' : 'catface', 22);
    for(let a = 2; a < w - 20; a += 26){ x.drawImage(ic, a, 2); x.drawImage(ic, a, h - 24); }
    for(let b = 28; b < h - 46; b += 26){ x.drawImage(ic, 2, b); x.drawImage(ic, w - 24, b); }
  }
  else if(kind === 'film'){
    x.fillRect(0, 0, 24, h); x.fillRect(w - 24, 0, 24, h); x.fillStyle = '#fff';
    for(let b = 8; b < h - 10; b += 22){ stkRR(x, 7, b, 10, 12, 2); x.fill(); stkRR(x, w - 17, b, 10, 12, 2); x.fill(); }
  }
  else if(kind === 'stamp'){
    x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14); x.fillRect(0, 0, 14, h); x.fillRect(w - 14, 0, 14, h);
    x.fillStyle = '#fff';
    for(let a = 8; a < w; a += 16){ x.beginPath(); x.arc(a, 0, 5, 0, Math.PI * 2); x.arc(a, h, 5, 0, Math.PI * 2); x.fill(); }
    for(let b = 8; b < h; b += 16){ x.beginPath(); x.arc(0, b, 5, 0, Math.PI * 2); x.arc(w, b, 5, 0, Math.PI * 2); x.fill(); }
  }
  x.restore();
}
/* HD: drawn again, bigger (src/core/hd-canvas.js) */
stkIconCanvas = hdFn(stkIconCanvas);
