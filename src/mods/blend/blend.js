
/* ================= FACE BLEND: two faces -> one (own script, errors never touch the main app) =================
   Method (standard landmark morph): MediaPipe Face Landmarker (478 pts, vendored in /vendor/mediapipe, loaded only
   when this tab is used) -> similarity-align both faces by the outer eye corners -> average shape
   P = (1-t)*A + t*B -> Delaunay triangulation of P (+ border points) -> per-triangle affine warp of A and B into P
   -> optional tone match -> cross-dissolve (whole photo, or face only with a feathered mask). */
(function(){
'use strict';
const VER = 'FaceBlend 1.0';
const MP_DIR = 'vendor/mediapipe/';
const NPTS = 468;                 /* face mesh points; 468-477 are iris points, not used */
const EYE_R = 33, EYE_L = 263;    /* outer eye corners (MediaPipe face mesh indices) */
const FB = {slots: {A: null, B: null}, lm: null, loading: null, busy: false, queued: false, last: null, outSrc: null};
const fbMsg = t => { const e = document.getElementById('fbMsg'); if(e) e.textContent = t || ''; };
const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const absUrl = p => new URL(p, document.baseURI).href;
const now = () => (performance && performance.now) ? performance.now() : Date.now();
const L = (m, k) => { try{ log('🎭 ' + m, k); }catch(_){ } };

/* ---------- geometry (pure) ---------- */
/* similarity transform mapping p1->q1, p2->q2 (no reflection). Returns {a,b,tx,ty}: x' = a x - b y + tx, y' = b x + a y + ty */
function simFrom(p1, p2, q1, q2){
  const dx = p2[0] - p1[0], dy = p2[1] - p1[1], ex = q2[0] - q1[0], ey = q2[1] - q1[1];
  const d = dx * dx + dy * dy || 1e-9;
  const a = (ex * dx + ey * dy) / d, b = (ey * dx - ex * dy) / d;
  return {a, b, tx: q1[0] - (a * p1[0] - b * p1[1]), ty: q1[1] - (b * p1[0] + a * p1[1])};
}
const simApply = (S, x, y) => [S.a * x - S.b * y + S.tx, S.b * x + S.a * y + S.ty];
function simInv(S){
  const d = S.a * S.a + S.b * S.b || 1e-9, a = S.a / d, b = -S.b / d;
  return {a, b, tx: -(a * S.tx - b * S.ty), ty: -(b * S.tx + a * S.ty)};
}
/* Bowyer-Watson Delaunay. pts = Float64Array [x0,y0,x1,y1,...]. Returns Int32Array of triangle vertex indices. */
function delaunay(pts){
  const n = pts.length / 2;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for(let i = 0; i < n; i++){ const x = pts[2 * i], y = pts[2 * i + 1]; if(x < minX) minX = x; if(y < minY) minY = y; if(x > maxX) maxX = x; if(y > maxY) maxY = y; }
  const dm = Math.max(maxX - minX, maxY - minY) || 1, mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
  const P = new Float64Array(2 * (n + 3)); P.set(pts);
  P[2 * n] = mx - 20 * dm; P[2 * n + 1] = my - dm; P[2 * n + 2] = mx; P[2 * n + 3] = my + 20 * dm; P[2 * n + 4] = mx + 20 * dm; P[2 * n + 5] = my - dm;
  const circ = (i, j, k) => {
    const ax = P[2 * i], ay = P[2 * i + 1], bx = P[2 * j], by = P[2 * j + 1], cx = P[2 * k], cy = P[2 * k + 1];
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if(Math.abs(d) < 1e-12) return {i, j, k, x: 0, y: 0, r: Infinity};
    const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
    const x = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d, y = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
    return {i, j, k, x, y, r: (ax - x) * (ax - x) + (ay - y) * (ay - y)};
  };
  let tris = [circ(n, n + 1, n + 2)];
  for(let p = 0; p < n; p++){
    const px = P[2 * p], py = P[2 * p + 1], edges = new Map(), keep = [];
    for(const t of tris){
      const dx = px - t.x, dy = py - t.y;
      if(dx * dx + dy * dy <= t.r * (1 + 1e-9)){
        for(const [u, v] of [[t.i, t.j], [t.j, t.k], [t.k, t.i]]){ const key = u < v ? u + ',' + v : v + ',' + u; edges.set(key, edges.has(key) ? null : [u, v]); }
      } else keep.push(t);
    }
    for(const e of edges.values()) if(e) keep.push(circ(e[0], e[1], p));
    tris = keep;
  }
  const out = [];
  for(const t of tris) if(t.i < n && t.j < n && t.k < n) out.push(t.i, t.j, t.k);
  return Int32Array.from(out);
}
/* affine mapping triangle (x0..y2) -> (u0..v2): returns [a,b,c,d,e,f] with u = a x + b y + c, v = d x + e y + f */
function affTri(x0, y0, x1, y1, x2, y2, u0, v0, u1, v1, u2, v2){
  const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if(Math.abs(det) < 1e-9) return null;
  const i11 = (y2 - y0) / det, i12 = -(x2 - x0) / det, i21 = -(y1 - y0) / det, i22 = (x1 - x0) / det;
  const du1 = u1 - u0, du2 = u2 - u0, dv1 = v1 - v0, dv2 = v2 - v0;
  const a = du1 * i11 + du2 * i21, b = du1 * i12 + du2 * i22, d = dv1 * i11 + dv2 * i21, e = dv1 * i12 + dv2 * i22;
  return [a, b, u0 - a * x0 - b * y0, d, e, v0 - d * x0 - e * y0];
}
/* convex hull (monotone chain) of points [x,y,...] -> array of [x,y] */
function hull(pts){
  const a = []; for(let i = 0; i < pts.length; i += 2) a.push([pts[i], pts[i + 1]]);
  a.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const lo = [], up = [];
  for(const p of a){ while(lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for(let i = a.length - 1; i >= 0; i--){ const p = a[i]; while(up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
/* separable box blur (3 passes ~ gaussian) on a Float32 mask */
function blurMask(m, w, h, r){
  if(r < 1) return m;
  const tmp = new Float32Array(m.length);
  for(let pass = 0; pass < 3; pass++){
    for(let y = 0; y < h; y++){ let s = 0; const o = y * w;
      for(let x = -r; x <= r; x++) s += m[o + Math.min(w - 1, Math.max(0, x))];
      for(let x = 0; x < w; x++){ tmp[o + x] = s / (2 * r + 1); s += m[o + Math.min(w - 1, x + r + 1)] - m[o + Math.max(0, x - r)]; } }
    for(let x = 0; x < w; x++){ let s = 0;
      for(let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for(let y = 0; y < h; y++){ m[y * w + x] = s / (2 * r + 1); s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
  }
  return m;
}

/* ---------- the blend (pure, given pixels + landmarks) ----------
   A, B: {data: Uint8ClampedArray RGBA, w, h, pts: Float64Array(468*2) in that image's pixels}
   o: {W, H, t (0..1), area: 'all'|'faceA'|'faceB', tone: bool, eyeFrac (outer-eye distance / W), eyeY (fraction of H), mesh: bool}
   returns {data, W, H, tris, mean, ms} */
function blendFaces(A, B, o){
  const t0 = now(), W = o.W, H = o.H, t = Math.min(1, Math.max(0, o.t));
  const q1 = [W * (0.5 - o.eyeFrac / 2), H * o.eyeY], q2 = [W * (0.5 + o.eyeFrac / 2), H * o.eyeY];
  const side = (S) => { /* keep image-left eye on the left so a pair never maps to a 180 degree turn */
    const r = [S.pts[2 * EYE_R], S.pts[2 * EYE_R + 1]], l = [S.pts[2 * EYE_L], S.pts[2 * EYE_L + 1]];
    return r[0] <= l[0] ? simFrom(r, l, q1, q2) : simFrom(l, r, q1, q2);
  };
  const SA = side(A), SB = side(B), IA = simInv(SA), IB = simInv(SB);
  /* border points in output space: 4 corners + 4 mids + 8 more along the edges (shared by A, B and the mean) */
  const bord = []; const K = 4;
  for(let i = 0; i < K; i++){ const f = i / K; bord.push([f * (W - 1), 0], [W - 1, f * (H - 1)], [(1 - f) * (W - 1), H - 1], [0, (1 - f) * (H - 1)]); }
  const N = NPTS + bord.length, mean = new Float64Array(2 * N), sA = new Float64Array(2 * N), sB = new Float64Array(2 * N);
  for(let i = 0; i < NPTS; i++){
    const a = simApply(SA, A.pts[2 * i], A.pts[2 * i + 1]), b = simApply(SB, B.pts[2 * i], B.pts[2 * i + 1]);
    mean[2 * i] = (1 - t) * a[0] + t * b[0]; mean[2 * i + 1] = (1 - t) * a[1] + t * b[1];
    sA[2 * i] = A.pts[2 * i]; sA[2 * i + 1] = A.pts[2 * i + 1]; sB[2 * i] = B.pts[2 * i]; sB[2 * i + 1] = B.pts[2 * i + 1];
  }
  bord.forEach((p, k) => {
    const i = NPTS + k; mean[2 * i] = p[0]; mean[2 * i + 1] = p[1];
    const a = simApply(IA, p[0], p[1]), b = simApply(IB, p[0], p[1]);
    sA[2 * i] = a[0]; sA[2 * i + 1] = a[1]; sB[2 * i] = b[0]; sB[2 * i + 1] = b[1];
  });
  const tris = delaunay(mean);
  /* warp A and B into the mean shape (bilinear, edge clamp) */
  const WA = new Float32Array(W * H * 3), WB = new Float32Array(W * H * 3), hit = new Uint8Array(W * H);
  const samp = (S, x, y, out, o3) => {
    const w = S.w, h = S.h, d = S.data;
    if(x < 0) x = 0; else if(x > w - 1) x = w - 1;
    if(y < 0) y = 0; else if(y > h - 1) y = h - 1;
    const x0 = x | 0, y0 = y | 0, x1 = x0 < w - 1 ? x0 + 1 : x0, y1 = y0 < h - 1 ? y0 + 1 : y0, fx = x - x0, fy = y - y0;
    const i00 = (y0 * w + x0) * 4, i10 = (y0 * w + x1) * 4, i01 = (y1 * w + x0) * 4, i11 = (y1 * w + x1) * 4;
    for(let c = 0; c < 3; c++){
      const top = d[i00 + c] + (d[i10 + c] - d[i00 + c]) * fx, bot = d[i01 + c] + (d[i11 + c] - d[i01 + c]) * fx;
      out[o3 + c] = top + (bot - top) * fy;
    }
  };
  for(let k = 0; k < tris.length; k += 3){
    const i = tris[k], j = tris[k + 1], l = tris[k + 2];
    const x0 = mean[2 * i], y0 = mean[2 * i + 1], x1 = mean[2 * j], y1 = mean[2 * j + 1], x2 = mean[2 * l], y2 = mean[2 * l + 1];
    const MA = affTri(x0, y0, x1, y1, x2, y2, sA[2 * i], sA[2 * i + 1], sA[2 * j], sA[2 * j + 1], sA[2 * l], sA[2 * l + 1]);
    const MB = affTri(x0, y0, x1, y1, x2, y2, sB[2 * i], sB[2 * i + 1], sB[2 * j], sB[2 * j + 1], sB[2 * l], sB[2 * l + 1]);
    if(!MA || !MB) continue;
    const bx0 = Math.max(0, Math.floor(Math.min(x0, x1, x2))), bx1 = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2)));
    const by0 = Math.max(0, Math.floor(Math.min(y0, y1, y2))), by1 = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2)));
    const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2); if(Math.abs(den) < 1e-12) continue;
    const eps = -1e-4;
    for(let y = by0; y <= by1; y++){
      const py = y + 0.5;
      for(let x = bx0; x <= bx1; x++){
        const p = y * W + x; if(hit[p]) continue;
        const px = x + 0.5;
        const w0 = ((y1 - y2) * (px - x2) + (x2 - x1) * (py - y2)) / den, w1 = ((y2 - y0) * (px - x2) + (x0 - x2) * (py - y2)) / den;
        if(w0 < eps || w1 < eps || 1 - w0 - w1 < eps) continue;
        hit[p] = 1;
        samp(A, MA[0] * px + MA[1] * py + MA[2], MA[3] * px + MA[4] * py + MA[5], WA, p * 3);
        samp(B, MB[0] * px + MB[1] * py + MB[2], MB[3] * px + MB[4] * py + MB[5], WB, p * 3);
      }
    }
  }
  /* any pixel no triangle covered (should not happen with border points): straight similarity mapping */
  for(let p = 0; p < W * H; p++) if(!hit[p]){
    const x = p % W + 0.5, y = (p / W | 0) + 0.5, a = simApply(IA, x, y), b = simApply(IB, x, y);
    samp(A, a[0], a[1], WA, p * 3); samp(B, b[0], b[1], WB, p * 3);
  }
  /* face mask from the mean landmarks (convex hull, pulled in 4 %, feathered) */
  const hl = hull(mean.subarray(0, 2 * NPTS));
  let cx = 0, cy = 0; hl.forEach(p => { cx += p[0]; cy += p[1]; }); cx /= hl.length; cy /= hl.length;
  const mask = new Float32Array(W * H);
  {
    const poly = hl.map(p => [cx + (p[0] - cx) * 0.96, cy + (p[1] - cy) * 0.96]);
    for(let y = 0; y < H; y++){
      const py = y + 0.5, xs = [];
      for(let i = 0; i < poly.length; i++){
        const p = poly[i], q = poly[(i + 1) % poly.length];
        if((p[1] <= py && q[1] > py) || (q[1] <= py && p[1] > py)) xs.push(p[0] + (py - p[1]) / (q[1] - p[1]) * (q[0] - p[0]));
      }
      xs.sort((a, b) => a - b);
      for(let k = 0; k + 1 < xs.length; k += 2){ const xa = Math.max(0, Math.ceil(xs[k] - 0.5)), xb = Math.min(W - 1, Math.floor(xs[k + 1] - 0.5)); for(let x = xa; x <= xb; x++) mask[y * W + x] = 1; }
    }
    blurMask(mask, W, H, Math.max(1, Math.round(W * 0.008 * (o.feather == null ? 3 : o.feather + 0.3))));
  }
  /* tone match inside the face: both warped images move to a common mean/std per channel */
  if(o.tone){
    const st = (img) => { const s = [0, 0, 0], s2 = [0, 0, 0]; let n = 0;
      for(let p = 0; p < W * H; p++){ if(mask[p] < 0.5) continue; n++; for(let c = 0; c < 3; c++){ const v = img[p * 3 + c]; s[c] += v; s2[c] += v * v; } }
      n = n || 1; return s.map((v, c) => { const m = v / n; return [m, Math.sqrt(Math.max(1, s2[c] / n - m * m))]; }); };
    const a = st(WA), b = st(WB), tt = o.area === 'faceA' ? 0 : o.area === 'faceB' ? 1 : t;
    for(let c = 0; c < 3; c++){
      const mT = (1 - tt) * a[c][0] + tt * b[c][0], sT = (1 - tt) * a[c][1] + tt * b[c][1];
      const ga = sT / a[c][1], gb = sT / b[c][1];
      if(o.area !== 'faceA') for(let p = 0; p < W * H; p++) WA[p * 3 + c] = (WA[p * 3 + c] - a[c][0]) * ga + mT;
      if(o.area !== 'faceB') for(let p = 0; p < W * H; p++) WB[p * 3 + c] = (WB[p * 3 + c] - b[c][0]) * gb + mT;
    }
  }
  const out = new Uint8ClampedArray(W * H * 4), q = o.q || 1;   /* q: how much bigger than SD (HD) */
  const sty = o.style || 'mix', n = o.pieces || 8, ey = (o.eyeY || .4) * H, ef = (o.eyeFrac || .31) * W, rnd = (i) => { let z = (i * 2654435761) >>> 0; z ^= z >>> 13; z = Math.imul(z, 1274126177) >>> 0; return (z & 0xffff) / 65536; };
  const soft = (v, e) => Math.max(0, Math.min(1, v / Math.max(1e-6, e) + .5)), fe = ((o.feather || 0) * 1.6 + .01) * q;   /* Dec 9: soft edges on every piece style */
  for(let p = 0; p < W * H; p++){
    const px = p % W, py = p / W | 0; let pat = 1;   /* Dec 8: creative blend styles = where B shows (0..1) */
    if(sty === 'split') pat = soft(px - W / 2, (6 + (o.feather || 0) * 3) * q);
    else if(sty === 'stripes'){ const cw = W / n, u = px / cw, f = u - Math.floor(u); pat = (Math.floor(u) % 2) ? soft(Math.min(f, 1 - f) * cw, fe) : 1 - soft(Math.min(f, 1 - f) * cw, fe); }
    else if(sty === 'checker'){ const cw = W / n, u = px / cw, v = py / cw, fu = u - Math.floor(u), fv = v - Math.floor(v), d = Math.min(fu, 1 - fu, fv, 1 - fv) * cw, on1 = (Math.floor(u) + Math.floor(v)) % 2; pat = on1 ? soft(d, fe) : 1 - soft(d, fe); }
    else if(sty === 'mosaic') pat = rnd(((px / (W / n)) | 0) * 131 + ((py / (W / n)) | 0)) < t ? 1 : 0;
    else if(sty === 'rings'){ const rw = W / n / 1.5, u = Math.hypot(px - W / 2, py - ey * 1.15) / rw, f = u - Math.floor(u), d = Math.min(f, 1 - f) * rw; pat = (Math.floor(u) % 2) ? soft(d, fe) : 1 - soft(d, fe); }
    else if(sty === 'eyes') pat = soft(ef * .42 - Math.abs(py - ey), ef * .12);
    else if(sty === 'mouth') pat = soft(ef * .45 - Math.hypot((px - W / 2) * .7, py - (ey + ef * 1.15)), ef * .12);
    let wb = sty === 'mix' ? t : sty === 'ghost' ? t * .5 : (sty === 'mosaic' ? pat : pat * (t * 2 > 1 ? 1 : t * 2));
    if(o.who === 'A' && (sty === 'eyes' || sty === 'mouth' || sty === 'ghost')) wb = 1 - wb;   /* Dec 9: pieces taken from A onto B */
    if(o.area === 'faceA') wb = wb * mask[p]; else if(o.area === 'faceB') wb = 1 - (1 - wb) * mask[p];
    const i3 = p * 3, i4 = p * 4;
    out[i4] = WA[i3] + (WB[i3] - WA[i3]) * wb; out[i4 + 1] = WA[i3 + 1] + (WB[i3 + 1] - WA[i3 + 1]) * wb; out[i4 + 2] = WA[i3 + 2] + (WB[i3 + 2] - WA[i3 + 2]) * wb; out[i4 + 3] = 255;
  }
  return {data: out, W, H, tris, mean, ms: Math.round(now() - t0)};
}

/* ---------- MediaPipe (vendored, lazy) ---------- */
function loadScript(url){
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = url; s.async = true; s.onload = res; s.onerror = () => rej(new Error('cannot load ' + url)); document.head.appendChild(s); });
}
async function ensureModel(){
  if(FB.lm) return FB.lm;
  if(FB.loading) return FB.loading;
  FB.loading = (async () => {
    const t0 = now();
    fbMsg('Loading the face model (≈19 MB, first time only)…');
    L('loading MediaPipe from ' + absUrl(MP_DIR) + ' (unverified in Bluefy)');
    if(typeof WebAssembly !== 'object') throw new Error('this browser has no WebAssembly');
    if(location.protocol === 'file:') L('opened as a local file: the model can only load over http(s) (GitHub Pages)', 'err');
    if(!window.Vision) await loadScript(absUrl(MP_DIR + 'vision_bundle.js'));
    const V = window.Vision; if(!V || !V.FaceLandmarker) throw new Error('MediaPipe script loaded but Vision.FaceLandmarker is missing');
    const files = await V.FilesetResolver.forVisionTasks(absUrl(MP_DIR + 'wasm'));
    const opts = {baseOptions: {modelAssetPath: absUrl(MP_DIR + 'face_landmarker.task'), delegate: 'CPU'}, runningMode: 'IMAGE', numFaces: 1,
      minFaceDetectionConfidence: 0.3, minFacePresenceConfidence: 0.3};
    const lm = await V.FaceLandmarker.createFromOptions(files, opts);
    L('face model ready in ' + Math.round(now() - t0) + ' ms (CPU)', 'ok');
    FB.lm = lm; return lm;
  })();
  try{ return await FB.loading; }
  catch(e){ FB.loading = null; throw e; }
}
/* landmarks in pixels of canvas c, or null if no face */
async function detect(c){
  const lm = await ensureModel(), t0 = now();
  const r = lm.detect(c);
  const f = r && r.faceLandmarks && r.faceLandmarks[0];
  L('detect ' + c.width + '×' + c.height + ': ' + (f ? f.length + ' points' : 'no face') + ' in ' + Math.round(now() - t0) + ' ms', f ? 'ok' : 'err');
  if(!f || f.length < NPTS) return null;
  const pts = new Float64Array(2 * NPTS);
  for(let i = 0; i < NPTS; i++){ pts[2 * i] = f[i].x * c.width; pts[2 * i + 1] = f[i].y * c.height; }
  return pts;
}

/* ---------- UI ---------- */
const $f = id => document.getElementById(id);
function toCanvas(img, maxSide){
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.min(1, maxSide / Math.max(iw, ih));
  const c = mkc(iw * k, ih * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c;
}
async function fileToCanvas(f){
  const url = URL.createObjectURL(f);
  try{ const im = new Image(); im.src = url; await im.decode(); return toCanvas(im, 1600); }
  finally{ setTimeout(() => URL.revokeObjectURL(url), 3000); }
}
function pickFile(capture, cb){
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if(capture) i.setAttribute('capture', capture);
  i.onchange = async () => { const f = i.files && i.files[0]; if(!f) return; try{ cb(await fileToCanvas(f)); }catch(e){ L('image load failed: ' + (e && e.message || e), 'err'); fbMsg('Could not open that image.'); } };
  i.click();
}
function thumb(slot){
  const cv = $f('fbThumb' + slot), s = FB.slots[slot], x = cv.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#ddd'; x.fillRect(0, 0, cv.width, cv.height);
  if(!s){ x.fillStyle = '#888'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(slot, cv.width / 2, cv.height / 2); return; }
  if(!s.pts){ const k = Math.max(cv.width / s.c.width, cv.height / s.c.height); x.drawImage(s.c, (cv.width - s.c.width * k) / 2, (cv.height - s.c.height * k) / 2, s.c.width * k, s.c.height * k); return; }
  /* show the face aligned the way the blend sees it, with the found points */
  const W = cv.width, H = cv.height, r = [s.pts[2 * EYE_R], s.pts[2 * EYE_R + 1]], l = [s.pts[2 * EYE_L], s.pts[2 * EYE_L + 1]];
  const q1 = [W * 0.3, H * 0.4], q2 = [W * 0.7, H * 0.4], S = r[0] <= l[0] ? simFrom(r, l, q1, q2) : simFrom(l, r, q1, q2);
  x.setTransform(S.a, S.b, -S.b, S.a, S.tx, S.ty); x.drawImage(s.c, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = '#22c55e';
  for(let i = 0; i < NPTS; i += 3){ const p = simApply(S, s.pts[2 * i], s.pts[2 * i + 1]); x.fillRect(p[0] - 0.75, p[1] - 0.75, 1.5, 1.5); }
}
function opts(){
  const shape = $f('fbShape').value, W = 768, H = shape === 'sq' ? 768 : shape === '34' ? 1024 : 960;
  const size = $f('fbSize').value, eyeFrac = size === 'close' ? 0.42 : size === 'wide' ? 0.22 : 0.31;
  return {W, H, t: +$f('fbT').value / 100, area: $f('fbArea').value, tone: $f('fbTone').checked, mesh: $f('fbMesh').checked, eyeFrac, eyeY: shape === 'sq' ? 0.42 : 0.40,
    style: $f('fbStyle').value, pieces: +$f('fbPieces').value, feather: +$f('fbFeather').value, who: FB.who || 'B'};
}
function pixels(s){ if(!s.px){ s.px = s.c.getContext('2d').getImageData(0, 0, s.c.width, s.c.height).data; } return {data: s.px, w: s.c.width, h: s.c.height, pts: s.pts}; }
function render(){
  const A = FB.slots.A, B = FB.slots.B;
  if(!(A && A.pts && B && B.pts)) return;
  if(FB.busy){ FB.queued = true; return; }
  FB.busy = true;
  requestAnimationFrame(() => {
    try{
      const o = opts(), PA = pixels(A), PB = pixels(B); let r;
      const paint = o2 => { r = blendFaces(PA, PB, o2); const k = o2.q || 1, cv = mkc(r.W, r.H), x = cv.getContext('2d'); x.putImageData(new ImageData(r.data, r.W, r.H), 0, 0);
        if(o2.mesh){ x.strokeStyle = 'rgba(34,197,94,.7)'; x.lineWidth = 0.6 * k; x.beginPath();
          for(let i = 0; i < r.tris.length; i += 3){ const a = r.tris[i], b = r.tris[i + 1], c = r.tris[i + 2];
            x.moveTo(r.mean[2 * a], r.mean[2 * a + 1]); x.lineTo(r.mean[2 * b], r.mean[2 * b + 1]); x.lineTo(r.mean[2 * c], r.mean[2 * c + 1]); x.closePath(); }
          x.stroke(); }
        return cv; };
      const cv = hdRecipe(paint(o), side => { const q = Math.min(hdScale(o.W, o.H, side), Math.sqrt(2.6e6 / (o.W * o.H))), ms = r; if(q < 1.1) return null; try{ return paint({...o, q, W: Math.round(o.W * q), H: Math.round(o.H * q)}); } finally { r = ms; } });
      FB.last = {o, ms: r.ms, tris: r.tris.length / 3};
      if(stream || slitActive) stopCam();
      src = {el: cv, w: cv.width, h: cv.height, mod: 'blend'}; FB.outSrc = src; rot = 0; mirror = false; sidewaysBanner = false;
      draw();
      fbMsg('Blend ' + Math.round(o.t * 100) + ' % B · ' + (r.tris.length / 3) + ' triangles · ' + r.ms + ' ms');
      L('blend t=' + o.t.toFixed(2) + ' area=' + o.area + ' tone=' + o.tone + ' ' + r.W + '×' + r.H + ', ' + (r.tris.length / 3) + ' tris, ' + r.ms + ' ms', 'ok');
    }catch(e){ L('blend failed: ' + (e && e.message || e), 'err'); fbMsg('Blend failed: ' + (e && e.message || e)); }
    finally{ FB.busy = false; if(FB.queued){ FB.queued = false; render(); } }
  });
}
async function setSlot(slot, c){
  if(!c) return;
  c = toCanvas(c, 1600);
  FB.slots[slot] = {c, pts: null, px: null}; thumb(slot);
  try{
    fbMsg('Finding the face in ' + slot + '…');
    const pts = await detect(c);
    if(FB.slots[slot] && FB.slots[slot].c !== c) return;   /* replaced meanwhile */
    if(!pts){ FB.slots[slot] = null; thumb(slot); fbMsg('No face found in ' + slot + '. Use a clear, front-facing, well-lit face.'); return; }
    FB.slots[slot].pts = pts; thumb(slot);
    const other = slot === 'A' ? 'B' : 'A';
    if(FB.slots[other] && FB.slots[other].pts){ render(); scrollToStage(); }
    else fbMsg('Face ' + slot + ' ready. Now add face ' + other + '.');
  }catch(e){ L('face model error: ' + (e && e.message || e), 'err'); fbMsg('Face model failed: ' + (e && e.message || e) + ' (paste the debug log)'); }
}
function stagePhoto(){
  if(!src){ fbMsg('No photo on the stage yet: load one (🖼 top bar) or take one, then tap ⬆ Stage.'); log('Face Blend: no photo on the stage yet.', 'warn'); return null; }
  if(src === FB.outSrc){ fbMsg('The stage shows the blend itself: load a real photo first.'); log('Face Blend: the stage shows the blend, load a real photo first.', 'warn'); return null; }
  try{ if(window.__beta && window.__beta.current) return window.__beta.current(1600); }catch(_){ }
  return src.el;
}
async function snapSlot(slot){
  facing = 'user';   /* Dec 9: Snap is a selfie */
  const ok = await startCam(false, false);
  if(!ok){ pickFile('user', c => setSlot(slot, c)); return; }   /* no live camera (HTTP / denied): file-input camera */
  scrollToStage();
  for(let s = 3; s > 0; s--){ if(!stream) return; setLiveCountdown('Face ' + slot + ' · ' + s); await sleep(1000); }
  setLiveCountdown(null); if(!stream) return;
  triggerFlash(); const c = grabFrameCanvas(false); stopCam();
  if(c) setSlot(slot, c);
}
function init(){
  ['A', 'B'].forEach(s => {
    $f('fbSnap' + s).addEventListener('click', () => snapSlot(s));
    $f('fbCam' + s).addEventListener('click', () => pickFile('user', c => setSlot(s, c)));
    $f('fbLib' + s).addEventListener('click', () => pickFile(null, c => setSlot(s, c)));
    thumb(s);
  });
  $f('fbSwap').addEventListener('click', () => { const a = FB.slots.A; FB.slots.A = FB.slots.B; FB.slots.B = a; thumb('A'); thumb('B'); $f('fbT').value = 100 - +$f('fbT').value; render(); });
  $f('fbClear').addEventListener('click', () => { FB.slots.A = FB.slots.B = null; thumb('A'); thumb('B'); fbMsg('Cleared.'); });
  $f('fbT').addEventListener('input', render);
  ['fbArea', 'fbTone', 'fbMesh', 'fbShape', 'fbSize'].forEach(id => $f(id).addEventListener('change', render));
  const fbVis = () => { const st = $f('fbStyle').value; $f('fbPiecesRow').hidden = !['stripes', 'checker', 'mosaic', 'rings'].includes(st); $f('fbFeatherRow').hidden = st === 'mix' || st === 'ghost'; $f('fbWhoRow').hidden = !['eyes', 'mouth', 'ghost'].includes(st); };
  $f('fbStyle').addEventListener('change', fbVis); fbVis();
  document.querySelectorAll('[data-fbwho]').forEach(b => b.addEventListener('click', () => { FB.who = b.dataset.fbwho; document.querySelectorAll('[data-fbwho]').forEach(x => x.classList.toggle('active', x === b)); render(); }));
  $f('fbStyle').addEventListener('change', render); ['fbPieces', 'fbFeather'].forEach(id => $f(id).addEventListener('input', () => { $f(id + 'V').textContent = $f(id).value; render(); }));
  /* start downloading the model as soon as the tab is opened (cached afterwards) */
  const tg = document.querySelector('[data-target="tabBlendBody"]');
  if(tg) tg.addEventListener('click', () => { if(!FB.lm && !FB.loading) ensureModel().then(() => fbMsg('Face model ready. Add face A and face B.')).catch(e => { L('face model error: ' + (e && e.message || e), 'err'); fbMsg('Face model failed: ' + (e && e.message || e)); }); });
}
try{ init(); L(VER + ' ready (model loads when the tab is opened)', 'ok'); }catch(e){ L('Face Blend failed to start: ' + (e && e.message || e), 'err'); }
/* Roll: put photos A and B back in the slots (faces are found again, no re-blend until the slider moves). */
async function restore(cA, cB){
  FB.slots.A = {c: cA, pts: null, px: null}; FB.slots.B = {c: cB, pts: null, px: null}; thumb('A'); thumb('B');
  try{
    fbMsg('Restoring A and B…');
    for(const k of ['A', 'B']){
      const s = FB.slots[k], pts = await detect(s.c);
      if(FB.slots[k] !== s) return;   /* replaced meanwhile */
      if(!pts){ FB.slots[k] = null; thumb(k); fbMsg('Could not find the face in ' + k + ' again.'); L('blend restore: no face in ' + k, 'err'); return; }
      s.pts = pts; thumb(k);
    }
    fbMsg('A and B restored from the Roll. Move the slider to blend again.');
    L('blend: A and B restored from Roll item', 'ok');
  }catch(e){ L('blend restore failed: ' + (e && e.message || e), 'err'); fbMsg('Restore failed: ' + (e && e.message || e)); }
}
window.__blend = {FB, restore, blendFaces, delaunay, simFrom, simApply, simInv, affTri, hull, ensureModel, detect, setSlot, render, EYE_R, EYE_L, NPTS};
})();
