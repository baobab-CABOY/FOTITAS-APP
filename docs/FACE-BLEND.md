# Face Blend tab (🎭)

Added in **V1.4 BETA** (2026-11-29), Roll support in **V1.4.1**. It is tested in headless desktop Chrome only. It has **not** been tested in Bluefy on the iPhone yet.

## What it does
You give it photo A and photo B, each containing one face. It finds both faces automatically and outputs one face shaped and coloured between them. The **A ← mix → B** slider runs from 0 % (A) to 100 % (B) and updates live. The result goes to the stage as a normal photo (`src.mod = 'blend'`), so Look, Print, Save and Roll all work on it.

## Method (standard landmark morph)
This is how CMU 15-463, Berkeley CS194-26 and LearnOpenCV's "average face" do it.

1. **Landmarks:** MediaPipe Face Landmarker returns 478 points. We use mesh points 0–467; 468–477 are the iris points and are not needed.
2. **Align:** a similarity transform (rotate, scale and move, no mirroring) puts the outer eye corners (mesh 33 and 263) on a level line. The line is at 40 % height (42 % for square), and the distance between the corners is 31 % of the width (Head framing), 42 % (Close-up) or 22 % (Head & shoulders). Both eyes are ordered left to right first, so a face can never be turned 180°.
3. **Average shape:** `P = (1−t)·A + t·B` for every point, plus 16 fixed points around the image edge.
4. **Warp:** Bowyer–Watson Delaunay triangulation of `P` (≈950 triangles). Every output pixel is mapped to source A and source B through its triangle's affine transform. The output is sampled once from the original photo with bilinear filtering, so there is no double resampling.
5. **Tone match** (checkbox, on by default): inside the face, each colour channel of both warped faces is moved to a common mean and contrast (A's for "face only A", B's for "face only B", otherwise the t-mix). This stops a patchy face after dithering.
6. **Mix:**
   - *Whole photo:* cross-dissolve of everything, so hair and background blend too.
   - *Face only · A's (or B's) hair & background:* only the face is mixed, inside a feathered mask (convex hull of the mean points, pulled in 4 %, blurred about 2.5 % of the width). The rest of the image is A (or B), warped to the new face shape so the edges line up.

Output is 768 px wide: 4:5 = 768×960 (default), 3:4 = 768×1024, square = 768×768. The normal pipeline then resizes it to 384 px for printing.

## UI (`#tabBlendCard`, dot `dotBlend`)
- Per slot (A, B):
  - **📷 Snap:** live camera with a 3 s timer. If the live camera isn't available (plain HTTP, permission denied), it opens the file-input camera instead.
  - **📸:** phone camera app (file input with `capture="user"`).
  - **🖼:** photo library.
  - **＋:** the photo on the stage.
- Each thumbnail shows the face aligned the way the blend sees it, with green dots on every 3rd found point. A bad detection is visible here.
- Controls: `fbT` mix slider, `fbArea` (all / faceA / faceB), `fbSize` (close / normal / wide), `fbShape` (45 / 34 / sq), `fbTone`, `fbMesh` (draws the triangles on the result, for debugging; turn it off before printing), Swap A/B, Clear.
- Status line `fbMsg`. Debug log lines start with 🎭: model load time, detect time and point count per photo, and blend time and triangle count.

## Code
- Own script block `<script id="blendScript">` (like the BETA lab). Errors are logged and never break the main app. It is exposed as `window.__blend` with the pure functions `blendFaces`, `delaunay`, `simFrom`, `affTri` and `hull` for tests.
- The model files are in `vendor/mediapipe/`, about 19 MB, served by GitHub Pages, no CDN. Provenance and checksums are in `vendor/mediapipe/README.md`. They are loaded with a classic `<script>` (`vision_bundle.js` defines `window.Vision`), not an ES module import. This avoids a known silent WASM path failure some people report with dynamic imports. The download starts when the tab is first opened, and the browser caches it afterwards.
- The model runs on the **CPU delegate** in IMAGE mode, with `numFaces: 1` and detection and presence confidence 0.3.
- Roll (V1.4.1): a blend item stores photos A and B (as `mods.fbA/fbB`, so they also go through Export/Import) plus the slider and options (in the saved form). Loading the item re-finds the faces in A and B (about 0.1-0.3 s each on desktop) and does not re-blend until you move a control. Points are not stored, only the photos.

## Measured (headless Chrome, Linux desktop)
- Model ready: ≈0.4 s from local server.
- Detect: 30–260 ms per photo; the first call is slowest.
- Blend: 160–320 ms at 768×960.

The iPhone may be slower. **Unknown until tested.**

## Limits / unverified
- **Bluefy:** WASM, about 19 MB download and memory, and the time to the first result are all **unverified** on iPhone. If the model fails, the 🎭 lines in the debug log say where.
- It does not work when `index.html` is opened as a local file (`file://`). Use the GitHub Pages URL.
- One face per photo; if there are several, the first one found is used. Side profiles and small or far faces often give "no face found" (as with the test cameraman photo).
- Teeth, glasses and hair that differ a lot between A and B show as ghosting. That is normal for this method.
- Very different head tilts work, because the alignment straightens them. Very different head turns (one face in 3/4 view) warp badly.

## Tests
`python3 tests/t13_faceblend.py` runs real headless Chrome with the vendored model. It needs `playwright` and `scikit-image`. It checks:
- the model loads from `vendor/`;
- 468 points are found;
- a coffee cup gives no face;
- the blend appears on the stage and the tab dot turns on;
- t=0 and t=100 differ;
- t=50 is a real warp, not a cross-fade;
- face-only keeps A's background;
- the blend takes under 1 s;
- Roll: a saved blend keeps A, B and the slider, also through export, import and load;
- there are no page errors.

Result 2026-11-29: **all 13 OK** (V1.4.1 adds the three Roll checks). `tests/t4.js` still passes 48/48.

## Research behind the choice
Three approaches were compared. Option 1 was chosen because the user asked for automatic and built into the app.

1. **Auto landmarks (MediaPipe) + triangle warp** (chosen).
2. Manual tap points (about 15 per face) + triangle warp, no library.
3. Beier–Neely feature-line field morph (Beier & Neely 1992), no library, slower: every pixel is checked against every line.

Optional later: a Poisson seamless clone (Pérez et al. 2003) for a cleaner "face swap" edge in the face-only modes.
