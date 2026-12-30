# Self-hosted MediaPipe assets

These files are served locally so the Passport Photo Maker's optional face
alignment and background replacement features do not call a third-party CDN at
runtime and keep working offline after the assets are cached.

- `wasm/vision_wasm_internal.js`, `wasm/vision_wasm_internal.wasm`: from the
  `@mediapipe/tasks-vision` npm package.
- `models/face_landmarker.task`: MediaPipe Face Landmarker (float16, v1),
  originally published by Google at
  `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`
- `models/selfie_segmenter.tflite`: MediaPipe Selfie Segmenter (float16),
  originally published by Google at
  `https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite`
- License: Apache 2.0, see `LICENSE-mediapipe.txt`.
