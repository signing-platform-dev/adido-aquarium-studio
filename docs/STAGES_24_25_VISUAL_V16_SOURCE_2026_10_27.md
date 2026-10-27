# AQUAFORM — Stages 24 & 25, Visual V16 Source Candidate
**27 October 2026 · private GitHub source implementation, not a live commercial launch**

## Stage 24 — Premium 3D optical and lighting refinement (source delivered)

Changes are wholly first-party/procedural. No private household photos, supplier marks/models/scans, new remote dependencies, or manufacturer safety assumptions are involved.

1. `src/scene/studioLightingV24.ts` defines mood-aware (Natural, Evening, Marine) studio lighting using deterministic bounded hemisphere, key, fill, aquarium accent, exposure and colour values. It respects both Balanced and Immersive. `AquariumScene` applies the profile when the user changes their selected mood, brightness or render quality, rather than letting light colours and exposure drift independently. The design JSON, equipment preferences, geometry scale and previously saved concepts remain unchanged.
2. `src/scene/depthHazeV24.ts` implements a small locally computed RGBA texture, **64×48 Balanced** or **128×96 Immersive**, using a smooth spotlight-inspired alpha falloff. `opticalStudio.ts` adds exactly **one** low-cost rear-plane scattering mesh behind plants/fish and ahead of the backdrop; disposal traverses the mesh's map and material. This produces a restrained sense of underwater depth rather than covering the aquascape in opaque haze.
3. Existing water ripples, caustics, fish swimming, saved configuration, 3D furniture, reflections and photo-safe media controls were deliberately retained. No claim of photorealistic supplier accuracy is made.

**Regression tests added:** `tests/visual-stage24-light-haze.test.ts` and updated `tests/optical-studio.test.ts` to expect one extra optical mesh. Tests include palette variation, brightness response, invalid inputs, deterministic haze, memory budget, construction and disposal.

**Not yet certified:** rendered colour balance on a physical Android device, licensed photo-accurate assets, supplier-specific glass/cabinet materials, and actual GPU measurements.

## Stage 25 — Mobile interaction, accessibility and pacing (source delivered)

1. `src/scene/dragIntentV25.ts` adds a **10 CSS-pixel threshold for touch**, **5 for pen**, **4 for mouse** before a selected decoration may move. Tap-to-select no longer becomes accidental repositioning from hand jitter. The original two-finger cancellation logic stays in `TouchGestureGate`; drag state is cleared on cancellation and destruction. Release without an intentional drag restores the previous model position and performs no save or undo mutation.
2. `AquariumScene.zoomBy()` plus `src/scene/cameraZoomPolicyV25.ts` provide explicit, bounded camera zoom (preserving the customer's orbit angle and respecting OrbitControls' near/far limits). Buttons for **Zoom out (−)**, **Zoom in (+)** and **Reset view** are wired into the existing studio toolbar. They enable keyboard and touch use when two-finger pinch is awkward.
3. Screen-reader semantics: front, top and perspective controls now maintain `aria-pressed` and a visible selected state; zoom actions have accessible labels and `aria-controls`.
4. `src/scene/framePacingV25.ts` keeps idle Balanced at ~33 ms per eligible frame but permits ~16 ms between redraws **while actively manipulating** the tank; Immersive stays ~16 ms. With reduced-motion enabled, only ~33 ms when interacting and ~50 ms at rest are requested. This changes *requested timing*, not a measured FPS guarantee. The prior strict framebuffer pixel-area caps and adaptive lower-resolution logic remain intact.
5. Responsive CSS provides minimum **44px** camera/button targets, wraps the controls on narrow screens and maintains a usable 3D canvas height at <380px width.

**Regression tests added:** `tests/mobile-stage25-gesture.test.ts`, `tests/mobile-stage25-zoom.test.ts`, `tests/mobile-stage25-frame-pacing.test.ts`, including malformed coordinates, accidental taps, cancellation, zoom clamp and reduced-motion priority.

## Verified and unverified QA

**Verified with connected source tools:** Files and imports were committed and refetched; the source changes are on private `main`. Five isolated browser-independent algorithm checks were run on the *fetched source* using a V8 type-erased evaluation for lighting, haze math, pointer intent, zoom clamp and frame pacing; all five passed.

**Not executed in this stage:** a complete `npm run check`, `npm test`, and `npm run build` against the entire private repository with its Three.js/Vite dependencies. The current code-runner lacks the private checkout and dependencies. The new tests exist in GitHub but **must not be reported as passing** until executed normally. Real browser click-through and actual-device test results are also missing.

**Safeguards independently reconfirmed:** All six D1 commerce staging launch flags remain false; commerce staging's workers.dev and preview URLs are disabled; V15 public Worker remains KV-only on its separate `review/v15-active-manifest`. None of these Workers were modified for this source stage.

## Deployment and release gate
This is a **Visual V16 source candidate**, not an advertised V16 Cloudflare preview. The existing public [V15 read-only concept review](https://aquaform-visual-v15-review.adidogroup.workers.dev/) is unchanged. Before deploying a separate V16 preview, do a full Actions-free check/build in a complete Node environment, prepare a source-SHA-pinned KV manifest with `scripts/prepare-direct-release.mjs`, verify all bytes, deploy an isolated no-commerce Worker, confirm public routes/404 protections, and compare actual phone screenshots/interaction. No live checkout, requests, orders, communication sending or commission handling.

## Two-at-a-time continuation
Stage 24 and 25 **source work delivered** with offline regression coverage committed. Next user `Continue` should implement **Stages 26 and 27**: manufacturer-approved assets/data integration gates and professional collection/showroom refinements. Model/media publication still requires documented permissions and actual manufacturer data; avoid faking these approvals. Historical roadmap references that suggest one stage per continue are superseded by the two-stage instruction.

Remaining: **Stages 26–37 (12 stages, six rounds of Continue)**. Any unmet integration / physical-device acceptance carries forward to Stage 36 rather than being silently treated as verified.
