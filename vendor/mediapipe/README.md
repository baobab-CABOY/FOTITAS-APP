# Vendored MediaPipe (Face Blend tab)

These files are served from our own GitHub Pages site, so the app uses no CDN. They load only when the 🎭 Face Blend tab is opened. Everything else in the app never touches them.

| File | Bytes | Source | sha256 |
|---|---|---|---|
| `vision_bundle.js` | 156016 | npm `@mediapipe/tasks-vision@1.2.3` (Google, Apache-2.0); IIFE build that defines `window.Vision` | `9c2d4373d0f50dfcc91b07b6a884a74c42e163e067757b40fcf24b0edf800f3d` |
| `wasm/vision_wasm_internal.js` | 336624 | same package | `2aa5fd3fdd3d8208cd7587df0bb19fb6925c4ea16a76dd025aedc1f64d6a6309` |
| `wasm/vision_wasm_internal.wasm` | 14665716 | same package | `225bc06c0f51a9cf31fea0e9e0b0243e9e01fb5ef332cc1a7fa6656dbdfdaabf` |
| `face_landmarker.task` | 3758596 | Google Face Landmarker, float16 v1 | `64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff` |

**Model provenance:** Google's own download host (`storage.googleapis.com/mediapipe-models/...`) was blocked from the build machine. The model was taken instead from the npm package `ptmaker-vision-models@1.0.0`, which describes itself as an unmodified re-host of the official MediaPipe models (Apache-2.0, licence copied here as `LICENSE-models.txt`).

The file looks like the official one, but that is not proven:
- Its size is exactly the published size (3,758,596 B).
- It contains the official four parts dated 2023-05-03: `face_detector.tflite`, `face_landmarks_detector.tflite`, `face_blendshapes.tflite` and `geometry_pipeline_metadata_landmarks.binarypb`.

To be certain, download it from Google on a Mac and compare checksums:

```
curl -LO https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task
shasum -a 256 face_landmarker.task
```

If the hash differs, replace the file with Google's copy.

To update MediaPipe:
1. Run `npm pack @mediapipe/tasks-vision`.
2. Copy `vision_bundle.js` and `wasm/vision_wasm_internal.*` into this folder.
3. Update this table.
4. Run `python3 tests/t13_faceblend.py`.
