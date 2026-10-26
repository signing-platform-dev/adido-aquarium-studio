# AQUAFORM — Single Source of Truth

**Project:** `matetcho-steven/adido-aquarium-studio`  
**Customer experience:** An immersive professional aquarium configurator, **not** a children's game.  
**Hosting:** Adido Group infrastructure (Cloudflare); do not introduce a new Vercel dependency.  
**Approval rule:** The user says **“Continue”** to explicitly move to the *next numbered stage*. Do not skip stages or switch projects.

## Stage 1 — Repository and interactive foundation
Status: **COMPLETE — source checks, tests and production bundle succeeded in GitHub Actions on 2026-10-26.**

- [x] Confirm private repository and access.
- [x] Choose Three.js + TypeScript + Vite.
- [x] Define reusable catalogue and versioned, validated design data.
- [x] Establish core Three.js tank scene and interaction controls.
- [x] Support a basic mobile-friendly editing workflow.
- [x] Persist designs locally and support undo/redo.
- [x] Add baseline model tests and basic CI configuration.
- [x] TypeScript check, design-model tests and Vite production build verified in GitHub Actions ([successful Stage 1 run](https://github.com/matetcho-steven/adido-aquarium-studio/actions/runs/40314514919)).
- [ ] Final manual QA on physical Android and desktop browsers; track during Stage 2 UI/visual QA.

**Acceptance:** Source builds, the design stage renders, pieces can be placed/selected/moved, dimensions update, save/undo/redo work; no unsupported safety or product claims.

## Stage 2 — Premium visual realism
Status: **RENDERING UPGRADE DELIVERED (2026-10-26). Licensed asset and device-QA polish remains.**

- [x] Procedural water ripple shader, caustics, light shafts and particles.
- [x] Glass tint and clearcoat, textured sand, scattered gravel.
- [x] Improved three-dimensional rocks, driftwood, botanical foliage and swimming fish.
- [x] Design-aware animation plus Balanced/Immersive quality presets, reduced-motion and hidden-page rendering guards.
- [x] Seeded inspirational scene without overwriting saved drafts.
- [x] TypeScript check, tests, bundling and mobile browser interaction smoke test.
- [x] Working preview hosted on Adido Group Cloudflare: https://adido-aquarium-stage2-preview.adidogroup.workers.dev/
- [ ] Replace procedural placeholders with verified, licensed high-fidelity GLB assets; record model credits and optimise LOD.
- [ ] Final physical-device GPU, performance and visual acceptance review.
- [ ] Confirm original manufacturer photography, sizing and product finishes.

**The delivered experience is richer and genuinely interactive 3D, but not yet photorealistic.** See [VISUAL_REALISM.md](VISUAL_REALISM.md). Outstanding material polish carries forward. When the user says “Continue”, the next numbered stage is **Stage 3 — Professional configurator tools**.

## Stage 3 — True custom product configurator
Status: **INTERACTIVE CONFIGURATOR PROTOTYPE DELIVERED (2026-10-26). Actual manufacturer catalogue remains pending.**

- [x] Precise dimension entry in centimetres and conservative external-volume estimate.
- [x] Visual 10 cm grid, 2/5/10 cm snap settings, object nudging, offset editing, scaling, rotation and duplication.
- [x] Conceptual cabinet / metal-frame stands and selectable wood/black finishes.
- [x] Equipment preferences for water system, filtration, lighting and delivery/installation; nothing suggests stock or a confirmed price.
- [x] Four compositional starting points, user-device concept gallery, save/export/share and quotation brief.
- [x] Compatibility reminders and a manufacturer-approval checklist that does not claim structural or livestock safety.
- [x] TypeScript, tests, Vite build and 390 px / 1440 px browser interaction checks.
- [x] Live Adido Group Cloudflare preview: https://adido-aquarium-stage3-preview.adidogroup.workers.dev/
- [ ] Replace conceptual options with confirmed manufacturer SKUs, product specifications, available dimensions and service zones.
- [ ] Manufacturer review of real glass, stand, equipment and husbandry constraints.
- [ ] Physical device and user acceptance testing.

See [Stage 3 specification and QA](CONFIGURATOR_STAGE3.md). **Next Continue advances to Stage 4, not another Stage 3 planning cycle.**

## Stage 4 — Real AI-assisted room planning (two phases)

### Stage 4A — Genuine neural object detection + placement UX
Status: **IMPLEMENTED AND DEMO VALIDATED (2026-10-26); neural output evaluation requires more real-room test images.**

- [x] COCO-SSD/MobileNet V2 Lite pretrained neural inference on uploaded photographs via TensorFlow.js, WebGL backend and CPU fallback.
- [x] Local image decoding and 640px neural input; no image upload to our servers.
- [x] Confidence-scored bounding boxes, explanatory notes and furniture-aware candidate ranking.
- [x] Three ranked placements with overlap detection; no false claims of measured room fit.
- [x] Draggable/resizable aquarium concept preview derived from live 3D design; optional PNG export.
- [x] Lazy-loading ML library, useful failure states, clear consent/user action and privacy description.
- [x] Unit tests for scoring, bounding boxes, uncertainty and rank bounds.
- [x] Browser test verified **actual WEBGL neural inference** on an uploaded canvas image; 3D canvas and photo workspace both functional.
- [ ] Validate furniture detection on a representative set of real rooms; current sample photo detection can be empty. Do not invent recognition accuracy numbers or promise all photos are supported.
- [ ] Physical phone/network tests, particularly older Android devices.

Stage 4A preview: https://adido-aquarium-stage4a-preview.adidogroup.workers.dev/

### Stage 4B — Monocular depth model + spatial intelligence
Status: **NEXT STAGE — NOT STARTED**. This is what the next user "Continue" means.

- [ ] Integrate a verified pretrained depth-estimation model (Depth Anything V2 Small / Transformers.js) with opt-in heavy download and WASM/WebGPU fallback.
- [ ] Show **relative** depth visualisation and fuse it with furniture bounding boxes. No single-camera absolute measurements.
- [ ] Explain data uncertainty and camera-specific blind spots rather than presenting fabricated certainty.
- [ ] Implement benchmarking across room photographs with error audits, confidence calibration and on-device performance evaluation.
- [ ] Consider future multi-frame room scan / true anchored AR only with supported sensors and user consent.

See [AI technical specification and truthful portfolio wording](AI_ROOM_PLANNING_STAGE4.md).

## Stage 5 — Adido Group commerce and launch
Status: **NOT STARTED**.

- Client-signed product catalogue and production photos/videos.
- Enquiries, quote approval, manufacturing workflow, order status and commission ledger.
- Customer security, storage policy, admin permissions, analytics, consent, SEO and performance.
- Production launch under Adido Group only after QA and business agreement.

## Assets awaited from manufacturer

Actual photos and videos; sizes/dimensions; glass types and thickness rules; stand and lighting materials; feasible water systems, hardware and maintenance offerings; delivery areas; estimated lead times; prices/quotation procedure; approved public contact details.

## Non-negotiables

Legibility, restrained premium styling, generous mobile touch targets, meaningful buttons instead of decorative arrows, clear error states, no fake pricing, no customer photo uploaded without consent, no secrets committed.
