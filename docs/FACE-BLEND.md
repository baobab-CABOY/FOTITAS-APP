# FOTITAS: Face Blend tab (research + plan)

Last updated 2026-11-29. Status: **research only, no code yet.** Nothing here is tested on the phone.

## Goal
New main-app tab **Face Blend**: take photo A and photo B (camera or library), output one face that is a mix of both, with a slider (0 = all A, 100 = all B, default 50). The result enters the normal pipeline (`src = {el,w,h,mod:'blend'}`), so the 384 px adjust, dither, print, save and Roll work unchanged.

Note: the BETA lab already has a `morph` module (photo A + "Morph B"). Check what it does before building, so the two don't overlap. It may be simpler to promote and upgrade it.

## How it works (the standard method)
Every serious face blend (course projects at CMU and Berkeley, the LearnOpenCV "average face" tutorial, the morphing literature) uses the same 5 steps:

1. **Landmarks**: the same set of points on both faces, in the same order (eye corners, nose, mouth corners, chin, jaw line…).
2. **Align**: a similarity transform (rotate, scale, move) that puts both pairs of eye corners at fixed spots, e.g. (0.3·W, H/3) and (0.7·W, H/3).
3. **Average shape**: `P = (1−t)·PA + t·PB` for each point, plus fixed points on the image border (corners and edge midpoints) so the whole frame is covered.
4. **Warp**: Delaunay-triangulate `P`. For each triangle, compute the affine map from A's triangle to the average one, and the same for B. Warp both images into the average shape.
5. **Cross-dissolve**: `out = (1−t)·A' + t·B'`.

Simple cross-fading without steps 1–4 gives a ghost with double eyes and mouths. The warp is what makes it look like one face.

Thermal-print extras (our own choices, not from the sources):
- Before step 5, match B's gray mean and contrast to A's in the face area, so the blend doesn't come out blotchy after dithering.
- Do the work at about 768 px, then hand off to the normal 384 px pipeline.

## Three options

### Option 1: Auto landmarks (MediaPipe Face Landmarker) + triangle warp
- **What:** Google MediaPipe `@mediapipe/tasks-vision` finds 478 3D face points on each photo, with no taps. Then do steps 2–5. MediaPipe's own face-mesh triangles can replace Delaunay inside the face. Delaunay is still needed for the border and background.
- **Pros:** best quality, automatic, also gives head angle.
- **Cons:**
  - **External library.** This breaks the "no libraries" rule, so it needs your OK.
  - Big download: about 11.7 MB of WASM plus a 3.7 MB model (≈15.5 MB, according to a forum report). Loading from a CDN means it doesn't work offline or on the ESP32 AP.
  - People report silent WASM loading failures with some CDN path forms.
- **Bluefy:** **unverified.** Bluefy is a WebKit browser. WASM should work there, but MediaPipe has open iOS Safari bugs (for example in the Image Segmenter). Use the CPU delegate first and treat GPU as unverified.
- **Landmark indices:** commonly cited outer eye corners are 33 and 263. **Unverified**; confirm with an overlay on the phone.

### Option 2: Manual tap points + triangle warp (no library)
- **What:** on each photo you tap about 15 points in a fixed order, guided by a small diagram: 2 eye corners ×2 eyes, nose tip, 2 nostrils, 2 mouth corners, upper and lower lip, chin, 2 jaw points, 2 temples. Points can be dragged to fix them. Then do steps 2–5 in vanilla JS: Bowyer–Watson Delaunay (~80 lines) and a per-triangle affine warp with bilinear sampling.
- **Pros:**
  - Fits the project rules: single file, offline, also works on the ESP32 later.
  - Small code, roughly 300–400 lines.
  - Works on any face, including drawings, pets and masks.
- **Cons:**
  - About 30 taps per blend.
  - Quality depends on how carefully you tap. Fewer points means visible bends at the jaw and hair.
- **Bluefy:** canvas and touch only, nothing risky.

### Option 3: Feature lines (Beier–Neely field morph, no library)
- **What:** instead of points, you drag about 6–10 line pairs (each eyebrow, eye line, nose bridge, mouth, jaw left and right). Each pixel is mapped using every line, weighted by length and distance: `w = (len^p / (a + dist))^b`. Average the lines, warp both images, then cross-dissolve.
- **Pros:**
  - Smooth warp with no triangle seams.
  - Needs fewer inputs than points, roughly half as many line pairs as point pairs.
  - No library.
- **Cons:**
  - Slower, because every pixel looks at every line: 768² × 10 lines ≈ 6 M operations per image. That should be fine on an iPhone, but it is **unverified**.
  - Odd folds can appear when lines cross.
  - Dragging lines is a bit harder on a phone than tapping points.

### Optional finisher for any option: Poisson seamless clone
Blend only the face region, then put it back into photo A's head and background with Poisson image editing (Pérez et al. 2003). The gradients come from the blended face and the edges are fixed to A, so you get no visible seam. In vanilla JS it can be solved with Gauss-Seidel iterations on the masked region, which is cheap at 384–768 px. Use this for a "face swap" style instead of a "whole-photo morph" style.

## Recommendation
Build **Option 2** first, because it follows the project rules and works offline. Write it so the landmark source can be swapped (`getLandmarks(img) → [[x,y]…]`), so **Option 1** can drop in later as an "Auto" button if you approve the library. Leave Option 3 and Poisson for later.

## Proposed UI (Option 2)
Tab **Face Blend** (`#tabBlendCard`, dot `dotBlend`):
- Row: `A: Camera | Library`, `B: Camera | Library` (the file-input fallback is always there).
- Tap stage: the photo with numbered point guide, "Undo point" and "Reset". It shows the next point to tap.
- `blendT` slider 0–100 (default 50), `blendTone` (match tone on/off), `blendMode` (whole photo / face only. Face only needs Poisson, later).
- "Show mesh" toggle (debug overlay of the triangles).
- Output goes to `src` with `mod:'blend'`. The Roll stores A, B, both point sets and `t`.
- Debug log: points count, triangle count, warp time in ms.

## Test plan (once built)
1. Load A and B from the library, tap all points, check the mesh overlay matches both faces.
2. Move the slider 0 → 50 → 100: at 0 and 100 the output should look like the original A and B.
3. Print a 50 % blend on the M02X; check the dither looks even across the face.
4. Repeat with live camera A + B (HTTPS).
5. Roll: save, reload the item, check points and slider come back.

## Sources
- Berkeley CS194-26 and CMU 15-463 face-morphing projects (correspondences → Delaunay on the average points → per-triangle affine → cross-dissolve).
- LearnOpenCV, "Average face" (eye-corner similarity alignment, border points, triangle warp).
- Google MediaPipe Face Landmarker web guide (478 landmarks, `@mediapipe/tasks-vision`, IMAGE / VIDEO modes, CPU/GPU delegate).
- Three.js forum thread on MediaPipe download size on mobile (~15.5 MB).
- DEV article on MediaPipe silent WASM load failures from some CDN paths.
- MediaPipe GitHub issue #6142 (iOS Safari bug, Image Segmenter).
- Beier & Neely 1992, "Feature-based image metamorphosis" (line-pair weighting).
- Pérez, Gangnet, Blake 2003, "Poisson image editing" (seamless cloning).
