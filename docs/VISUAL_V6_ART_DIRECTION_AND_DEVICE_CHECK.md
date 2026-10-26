# AQUAFORM Visual V6 — Aquatic Art Direction and Opt-in Device Acceptance

**Delivery date:** 26 October 2026
**Status:** Implemented in GitHub source, **108 required automated tests passed**, V6 visual-only review deployed separately. **Not photographic realism, not physical device certification, not production commerce.**

## Review destinations

- **Latest public visual-only V6 preview:** https://aquaform-visual-v6-review.adidogroup.workers.dev/
- **Interactive aquarium:** https://aquaform-visual-v6-review.adidogroup.workers.dev/#designWorkspace
- **Collection:** https://aquaform-visual-v6-review.adidogroup.workers.dev/collection/
- **Opt-in room planner:** https://aquaform-visual-v6-review.adidogroup.workers.dev/#roomPlannerArea
- **No-commerce health status:** https://aquaform-visual-v6-review.adidogroup.workers.dev/_review/health

This is a **publicly viewable but noindexed** design review, not a private website. Never enter genuine customer details or unconsented photographs into the review.

## Actual V6 implementation

1. **Underwater depth:** added `src/scene/opticalStudio.ts`. A deterministic, small local DataTexture creates a mood-aware dark-to-light background inside the tank; three palette variants (natural, evening, marine) can be changed live. A concealed illustrative LED strip and very thin front waterline highlight provide a clearer aquarium silhouette. **No actual manufacturer's photos, external proprietary 3D asset, or neural artwork is imported**; these are stylised geometry/textures for design exploration. The backing uses 128-pixel Balanced/256-pixel Immersive memory budgets with proper GPU disposal when mood/quality changes.
2. **Product-focused camera:** replaced previous fixed distant framing for perspective, front and top with a pure, tested `studioFrame` model. It responds to viewport aspect, aquarium width/height and cabinetry family; integrated media-wall layouts receive a higher target and wider framing. Users can still orbit/zoom and manually adjusted cameras are not reset by resize; selecting a new family deliberately reframes the product.
3. **Light balance:** reduced the very strong former tank accent lamp and focused light on the aquascape and substrate rather than a washed-out surrounding volume. Changed no manufacturing/engineering limits.
4. **Device acceptance UI:** added a **user-invoked, six-sample (~15-second) browser-local test**. It reports median and lowest sampled rendered FPS, peak draw calls and triangles. There are no network reports, identifying device properties, permanent logs, photo uploads, telemetry or tracking. The check cancels when the tab becomes hidden or rendering quality changes. Initial quality labels now use the same reduced-motion/memory/core hints as the actual Three.js scene.
5. **Automated coverage:** `tests/optical-studio.test.ts` and `tests/device-review.test.ts` exercise reproducible mood palettes, pixel limits, quality resolution, lifecycle, responsive family framing, sample medians and interrupted sessions.

## Automated verification

- CI run: https://github.com/matetcho-steven/adido-aquarium-studio/actions/runs/40409989242
- Tested source revision: `61542e95c3297e0e81c80ca35500c8f62ef96117`
- **65 frontend Vitest tests** (15 suites), **43 Node backend/integration tests**: **108 passed**.
- TypeScript `tsc --noEmit` and Vite production build passed; `preview-build` generated all **17 exact files**.

## Separate Cloudflare V6 deployment

- Cloudflare Worker: `aquaform-visual-v6-review`. Its **only binding** is `VISUAL_ASSETS` (a new `AQUAFORM_VISUAL_V6_REVIEW_ASSETS` KV namespace). It has no D1 database, customer, payment or messaging integration.
- All 17 compiled assets were stored under exact source-revision key prefix `review/61542e95c3297e0e81c80ca35500c8f62ef96117/`, verified present, then activated by a separate public-safe manifest. The source fingerprint endpoint matches that revision.
- `GET /_review/health` confirms `commerce=false`, `notifications=false`, `mediaPublication=false`; `GET /api/commerce/config` returned **404**. Internal `/staff` is likewise blocked by the static preview Worker. The original V4, V5 and Stage 4B previews and the disabled private commerce Worker were **not replaced or activated**.

## Actual visual QA and limitations

Emulated browser screenshots were taken at **390×740 mobile** and **1200×750 desktop** of the V6 3D workspace. Both show the foreground cabinet and tank occupying more of the product viewport, contrasted by a dark teal aquatic backdrop; perspective/front/top, Balanced/Immersive quality controls, dimension panels and the new local device-check button remain visible. The aquarium is now more legible and product-focused, but is **still visibly procedural/stylised**, with simplified plant/fish geometry, lighting and glass effects. No promise of premium photorealism is appropriate yet.

**Not verified:** an actual Android phone's WebGL speed, touch gesture ergonomics, battery/thermal throttling, keyboard/screenreader audit, 15-second sampling on hardware, real AI model inference using consented room photos, physical buildability, manufacturer finish match, glass strength, publication licenses/consent, legally approved data processing, authentic Cloudflare Access users, real Turnstile and rate-limiter/WAF. Cloudflare's remote browser environment is not a substitute for these checks.

## Physical phone acceptance steps for the user

1. Open the V6 designer on the Android phone (use Wi-Fi then mobile data). Save a test draft and ensure it persists after reload.
2. Try Balanced mode. Drag and pinch the aquarium; press **Run a 15-second device check** and gently orbit while the six local samples are collected. Note median/min FPS, draw calls and visible responsiveness. Repeat in Immersive only if the phone remains responsive.
3. Test portrait then landscape, resize aquarium and switch compact/statement/media-wall. Ensure cabinets stay on screen, 3D camera is usable and touch doesn't trigger unintended scroll.
4. Review the room-photo interface with a non-private mock image only. Do not submit customer data or assume dimension estimates are structural engineering.
5. Check reduced-motion setting and keyboard controls on another browser. Document any screenshot or glitch in the conversation.

## Next stage and launch gates

**Next user-directed stage: Visual V7 — manufacturer-referenced premium materials/asset fidelity and targeted phone QA**, while keeping staged commerce disabled. A genuine installed-portfolio presentation and product-realistic materials require written permission and actual product and photo/scan references from the manufacturer. Final public sales require additional signed business terms, privacy/security, actual device checks, verified Cloudflare Access/Turnstile/rate controls and release sign-off.

No order acceptance, price guarantee, customer communication or commission payout was enabled by V6.
