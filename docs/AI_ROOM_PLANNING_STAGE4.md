# Stage 4A — Real AI room analysis (not a scripted chatbot)

**Status:** Genuine trained neural inference integrated and verified running in a browser on 26 October 2026. Object-recognition performance remains unbenchmarked and needs representative test photos.

**Live preview:** `https://adido-aquarium-stage4a-preview.adidogroup.workers.dev/`.

## Architecture (what is AI versus ordinary code)

1. **Pretrained vision model — genuine machine learning:** `@tensorflow-models/coco-ssd@2.2.3`, MobileNet V2 Lite base, executing with TensorFlow.js in the user's browser. The pretrained convolutional model infers visible objects (e.g. chairs, couches, tables, TVs, people, plants) and returns bounding boxes with confidence scores. Model weights are *downloaded* on first analysis. This is **not** a custom-trained model.
2. **Interpretation and spatial reasoning — deterministic algorithms:** Camera-frame relative bounding boxes are normalised and confidence-filtered. The placement scoring engine evaluates eight photo-relative candidate locations, penalises occlusion and intersects rectangular areas with detected furniture, then ranks three compositions.
3. **Interactive experience — real design integration:** The current 3D aquarium renderer supplies the user's aquarium preview, which can be repositioned and rescaled as an overlay on the user's room photograph; optional export creates a PNG concept.
4. **Transparent outputs:** The UI distinguishes model detection confidence from a placement suggestion; it never calls the latter a safety score or calibrated fit.

## Privacy and operational concerns

- **No upload of the room photo to the Adido server.** The app uses `createImageBitmap(File)` and HTML Canvas locally. Inputs are passed to the ML inference running inside the browser.
- The browser does contact remote sources to obtain JavaScript/model weights. These requests are **not** photo-pixel uploads.
- No client photo, detection output, name or room image is saved in GitHub, Cloudflare Workers, localStorage, or sent by the quote button.
- Image file types: JPEG, PNG, WebP; file <=8 MB; decode downscaled to max 1180px; model input downscaled to max 640px.
- Change photo replaces previous object URL. Photo resource URL revoked when the planner is disposed. Export only occurs after a user presses Save.
- Low-memory devices may not support neural inference; model download can consume bandwidth and take time; model errors must be shown honestly.
- Pretrained model licence: TensorFlow Coco-SSD under **Apache-2.0**. Verify model and component licence records for future production usage.
- Security: Self-contained on-device analysis is chosen rather than exposing a secret Cloudflare Workers AI token. No personal API key is required.
- This is **not a room measurement system**: Cannot detect outlets, sunlight conditions, wall strength, floor load capacity, actual free space, hidden fixtures, or exact scale.

## What Stage 4A does not claim

- We did not train, fine-tune or evaluate a proprietary neural network on aquarium installations.
- We did not implement depth prediction, semantic room segmentation, ARCore/ARKit world anchoring or 3D camera reconstruction in 4A.
- We did not establish calibrated dimensions from a single photo.
- The aquarium overlay is a **concept mock-up**, not physically accurate AR.

## Actual browser inference QA (2026-10-26)

With a locally supplied synthetic image, TensorFlow.js loaded and executed the pretrained model using the **WebGL backend**, returning 0 recognised objects in **9.2 seconds** and producing three valid candidate overlays. A public real-room test photo also returned 0 objects above the then 0.38 threshold in **17.3 seconds**; this demonstrates a limitation, not a successful furniture-recognition benchmark. We subsequently adjusted the minimum output confidence to 0.27 and inference cutoff to 0.22 to improve recall, without claiming verified precision or recall improvements. **After that adjustment, a real cat photograph test produced one correctly named cat detection on the WebGL backend in 7.7 seconds** and three object-aware candidate overlays. The earlier furniture-heavy interior sample still requires stronger evaluation; the cat test is a smoke test, not an accuracy benchmark. These measurements are from an automated browser, not a user's phone, and are not scientific performance benchmarks.

## Stage 4B — next “Continue”

1. Opt-in on-device **monocular depth estimation** with Depth Anything V2 Small via Transformers.js, adaptive WASM/WebGPU with memory and download protections. Verify model weight licence (Apache-2.0) and model compatibility.
2. Estimate **relative**, not metric, room depth; add depth-map visualisation and low-confidence handling. No promises of floor/wall labels without trained room segmentation.
3. Fuse furniture detection and relative depth with plane/line estimation to generate stronger placement candidate ranking, explicitly recording model outputs and uncertainty.
4. Benchmark on diverse photographs (living rooms, offices, low light, Ghanaian interiors): mean average precision of furniture bounding boxes on a labelled subset, candidate occlusion rate, client runtime and memory measurements, simple usability feedback. No invented benchmarks.
5. Consider true AR world anchoring only when device capabilities and safety constraints permit. Real structural feasibility always requires on-site measurement and professional review.

## Job-portfolio wording

Accurate:
> Built an interactive Three.js aquarium configurator and a privacy-preserving, browser-based computer vision feature using pretrained TensorFlow.js COCO-SSD object detection. Implemented confidence-filtered detection, geometry-based candidate ranking, drag-and-drop photo compositing, and graceful CPU/WebGL fallback.

Not accurate:
> Invented a new AI model that guarantees aquarium placement or automatically reconstructs a room in real-world dimensions.
