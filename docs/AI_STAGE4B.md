# Stage 4B — Relative-Depth AI and Evidence-Based Spatial Fusion

**Implementation date:** 26 October 2026  
**Repository:** `matetcho-steven/adido-aquarium-studio`  
**Status:** Dual pretrained models and a real browser-executed depth pipeline verified on 26 October 2026; quantitative production accuracy and physical-device QA remain pending.  
**Experience:** Privacy-preserving, browser-based 3D aquarium studio for Adido Group.

## What is genuinely learned

Two independently pretrained neural networks:

1. **COCO-SSD / MobileNet V2 Lite** (TensorFlow.js, Stage 4A): image-object bounding boxes, class labels and model confidence for common furniture, people, pets and other COCO categories.
2. **Depth Anything V2 Small** (`onnx-community/depth-anything-v2-small` via Transformers.js v3.8.1, Stage 4B): a dense *relative* depth field per photograph. Model licensed Apache-2.0 (see https://huggingface.co/onnx-community/depth-anything-v2-small). It is **not** custom-trained by AQUAFORM.

Depth models are optional and only loaded after a user authorises a significant model download. The runtime loads a pinned official browser distribution from jsDelivr, while ONNX weights are **streamed to the browser via an allowlisted same-origin Adido Group Cloudflare Worker proxy** (\`deploy/cloudflare/model-proxy.js\`), which fetches public assets from Hugging Face; GPU preference has CPU/WASM fallback logic. This external model/runtime dependency may fail with blocked access, poor connectivity, older devices or insufficient RAM. No photo pixels are sent to Adido servers for either model.

## Original algorithms (auditable code, not AI model claims)

- `depthInference.ts`: lazy ONNX depth pipeline; percentile-robust normalization of real-valued model output (5th–95th percentiles), invalid pixel guards, explicit constant-map detection.
- `depthFusion.ts`: bilinear depth-map sampling; within-region median, IQR and pixel-gradient discontinuity; derived **visual consistency index**, with caveats that it is *not* a calibrated probability, a safety score, a segmentation mask, or structural support.
- `placement.ts`: interpretable furniture-overlap penalization with **bounded** depth adjustment (±12 index units), ensuring depth estimates cannot overpower high-confidence detected obstructions.
- `RoomPlanner.ts`: explicit consent, heavy-download explanation, learned inference status, photo/depth heatmap switch, optional photo-free JSON report with coarse detection metadata (which can still reveal spatial information), and non-metric 3D aquarium photo mock-up.
- `evaluation.ts`: label-dependent computer-vision precision/recall at IoU ≥0.5, pairwise relative-depth ordering, and candidate-occlusion sampling metrics. Synthetic tests are *not* evidence of real-world accuracy.

## Accuracy and safety limits

**Not measured from a single photograph:** absolute centimetres/metres, floor load, load-bearing walls, installation space, access, wiring, outlet positions, actual aquarium manufacturing size, true photogrammetric camera pose, or guaranteed fitness of any proposed placement.

Photo-relative depth order and an apparent smooth image region do **not** demonstrate structural feasibility or a safe, empty room area. Large mirrors, shiny glass, dim interiors and patterned surfaces can produce incorrect depth estimates. The visual aquarium mock-up is not real-world AR or physical simulation.

**Accuracy benchmarks are pending human-annotated, consented/lawfully reusable test images.** Do not quote accuracy, precision, recall, depth MAE, or production readiness without actual evidence. Unit tests cover algorithms, not neural-network recognition quality.

## End-to-end browser smoke-test evidence (26 October 2026)

- On the Stage 4B Cloudflare preview, a generated 512×340 test interior produced a real **512×340 relative depth tensor** with the quantized Depth Anything V2 model running on WASM; elapsed inference time reported **11.4 seconds**. The UI displayed a heatmap and three spatial-composition choices.
- On a real Pexels interior photograph (Pexels photo ID **276724**), the dual-model pipeline completed: COCO-SSD reported **one chair**; Depth Anything V2 produced a **512×288** relative depth field; the browser reported **25.1 seconds** for depth loading/inference and generated three fused visual candidates. These are **single-session smoke tests**, not accuracy/latency benchmarks and do not establish which suggested placement is safe.
- The initial headless test could not reach Hugging Face directly from the browser; public ONNX model assets were successfully streamed through the allowlisted same-origin Cloudflare Worker and tested there. The app never sent the room photo to this proxy.
- GPU mode and real Android device performance remain unverified. The tests used browser automation, and should not be presented as Android benchmarks.

## Reproducible evaluation protocol

Collect a consented, anonymised holdout set from *uninstalled* living rooms, offices and retail interiors with varied lighting and low-cost mobile devices. For each, record:

- Bounding boxes and categorical labels for furniture, hand-labelled independently.
- Several human-annotated nearer/farther pixel pairs, and which sign of the model output corresponds to proximity based on a **separate calibration set**.
- Human-selected unacceptable overlay zones (e.g., over furniture, people, windows); avoid treating 2D polygons as true physical clearances.
- Browser type, opt-in model cold-start vs warm-start runtime, approximate download size, memory errors and whether WebGPU or WASM succeeds.
- False-detection logs, false positive/negative labels, and retained unknown/uncertain outcomes.

Metrics should be calculated on images that were **not** used to tune the thresholds or ranking penalties. `src/ai/evaluation.ts` provides auditable pure functions, while model download and GPU behaviour require real browser testing.

## In-scope for Stage 4B deliverable

- [x] Opt-in pretrained monocular depth inference implementation.
- [x] Robust normalized depth-field calculations and heatmap visualisation.
- [x] Bounded fusion with Stage 4A detected objects and explainable suggestions.
- [x] Browser UI including model opt-in, operation status, photo/heatmap switching.
- [x] Photo-free (not anonymity guaranteed) local analysis report.
- [x] Unit-tested annotation/evaluation functions.
- [ ] Real-world accuracy/latency benchmarks across an annotated dataset.
- [ ] Physical Android/desktop inference reliability and memory testing.
- [ ] True metric placement or safety estimates (requires new capture workflow and professional assessment, not a single photograph).

## Portfolio-ready description, once runtime QA passes

> Built a privacy-preserving Three.js aquarium configurator with two pretrained on-device vision models: TensorFlow.js COCO-SSD object detection and Depth Anything V2 monocular relative-depth estimation via Transformers.js/ONNX. Developed confidence-aware geometric fusion, explainable placement ranking, depth-map visualization, and a reproducible evaluation harness.

Do **not** say that we trained our own depth model, achieved measured accuracy, performed certified engineering analysis, or guaranteed aquarium fit.
