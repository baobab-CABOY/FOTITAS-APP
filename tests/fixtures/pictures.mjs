// Fixed test pictures (task 2.2), the same on every machine: integer maths only, 1 byte per dot, 1 = black.
// Shared by the old-code recorder (tests/transcript/record.js) and the engine conformance helper.

/** "photo": 384 × 320, rings, gradient, fine stripes, integer Floyd-Steinberg. Dense on purpose (heat, run-length, long jobs).
 * Moved unchanged from tests/transcript/record.js (task 1.3): changing it changes 30 recorded transcripts. */
export function photo() {
  const W = 384, H = 320, g = new Int32Array(W * H), m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = x - 192, dy = y - 150, r2 = dx * dx + dy * dy;
    let v = Math.floor(x * 255 / W); if (r2 < 110 * 110) v = ((Math.floor(Math.sqrt(r2)) >> 3) & 1) ? 40 : 215; if (y > 270) v = ((x >> 1) & 1) ? 0 : 255; g[y * W + x] = v; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, o = g[i], n = o < 128 ? 0 : 255, e = o - n; m[i] = n ? 0 : 1;
    if (x + 1 < W) g[i + 1] += e * 7 >> 4; if (y + 1 < H) { if (x) g[i + W - 1] += e * 3 >> 4; g[i + W] += e * 5 >> 4; if (x + 1 < W) g[i + W + 1] += e >> 4; } }
  return {width: W, height: H, data: m};
}
/** "card": 384 × 240: 4-dot frame, 8 grey steps as dot patterns, a full-black bar (the hottest rows). */
export function card() {
  const W = 384, H = 240, m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let b = x < 4 || x >= W - 4 || y < 4 || y >= H - 4;
    if (y >= 24 && y < 120) { const step = x * 8 / W | 0; b = b || ((x * 7 + y * 13) % 8) < step; }
    if (y >= 140 && y < 180 && x >= 32 && x < W - 32) b = true;
    if (y >= 196 && y < 220) b = b || ((x >> 3) + (y >> 3)) % 2 === 0;
    m[y * W + x] = b ? 1 : 0;
  }
  return {width: W, height: H, data: m};
}
/** "long": 384 × 3000 diagonal stripes, for long and endless prints. */
export function long() {
  const W = 384, H = 3000, m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m[y * W + x] = ((x + y) >> 4) % 3 === 0 ? 1 : 0;
  return {width: W, height: H, data: m};
}
/** @param {{data: Uint8Array}} m */
export const blackDots = m => m.data.reduce((a, v) => a + (v ? 1 : 0), 0);
