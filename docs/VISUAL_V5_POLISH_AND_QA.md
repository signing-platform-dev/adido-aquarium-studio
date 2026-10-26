# AQUAFORM — Visual V5: Furniture Polish, Mobile Draw Budget & Browser QA

**Date:** 26 October 2026  
**Status:** Source implemented, GitHub CI passed, and a separate **visual-only V5 review** deployed. Real physical-device acceptance and photographic realism **not complete**.

## Live preview

- **V5 design studio:** https://aquaform-visual-v5-review.adidogroup.workers.dev/
- **3D editor:** https://aquaform-visual-v5-review.adidogroup.workers.dev/#designWorkspace
- **Architecture collection:** https://aquaform-visual-v5-review.adidogroup.workers.dev/collection/
- **Opt-in room-photo interface:** https://aquaform-visual-v5-review.adidogroup.workers.dev/#roomPlannerArea
- **Disabled-commerce self-check:** https://aquaform-visual-v5-review.adidogroup.workers.dev/_review/health

The original V4 site at `aquaform-visual-v4-review.adidogroup.workers.dev` and the older Stage 4B demo remain unchanged. V5 has its **own** Cloudflare Worker `aquaform-visual-v5-review` and a dedicated KV namespace `AQUAFORM_VISUAL_V5_REVIEW_ASSETS`; no database, payment, customer or messaging bindings. `/api/*` and `/staff` return 404. All text assets, including Vite content-hashed chunks, were copied from the verified `preview-build` branch; its public source-stamp now identifies exact revision `141a19dd8bc638a77dcf9697c4d02e934eec591e`, with a 17-file allowlist. This is a publicly shareable **unindexed review site**, not access-controlled and not commercially launched.

## Actual engineering implemented in source

1. **Cabinet-first visitor presentation.** First-time designers now see a warm walnut furniture cabinet by default rather than a bare metal frame. Existing stored user drafts are preserved without migration or change. Family/material selectors and historical designs continue to work.
2. **More detailed furniture.** Added local rounded cabinet-door geometry, dark cabinet gasket/reveal and optional satin-metal inlay at Immersive quality. Door panels remain illustrated concepts, not a manufacturer's actual bill of materials.
3. **Glass & surroundings.** Added a small set of opacity-limited glass light-return planes, warmer neutral studio wall/floor presentation and a procedurally generated soft contact shadow, including a cheap shadow substitute for lower-powered devices with shadow maps disabled. It is not ray-traced water/glass or true architectural interior lighting.
4. **GPU/mobile draw-call optimisation.** Plant stems/leaves use **three instanced mesh draws per plant** rather than a separate mesh for every stem and leaf. A restrained group sway replaces per-leaf animation and avoids instance-buffer churn. Geometry remains selectable/dragged as a single plant, and high quality still includes richer reflections.
5. **Device-local performance feedback.** The 3D scene now measures approximate on-screen rendered frames per second, triangle counts and renderer draw calls on a short moving interval and shows them under the 3D preview. Measurements are browser-local with no analytics, tracking cookies or external telemetry; they reset after tab hidden/long idle. **Headless browser FPS is not representative of an actual Android device.**

## Automated verification

GitHub Actions run `40406713598` passed on source `141a19dd8bc638a77dcf9697c4d02e934eec591e`:
- **60 frontend Vitest tests** across 13 test files, including new furniture/detail/frame meter and plant-instancing tests.
- **43 backend Node tests**, including all prior Stage 5A–5D integration and static preview route tests.
- TypeScript type checks and Vite production build.
- **103 automated tests passed.**

## Cloudflare headless-browser smoke (not real hardware)

- Browser preview loaded at `#designWorkspace` at **390 × 740 emulated-mobile** and **1200 × 750 desktop**.
- Captured screenshots show a wooden cabinet, glass tank, underwater fish/plants, the Balanced/Immersive selection, dimension controls and local FPS/draw count indicator. Collection, intro, safe-commerce controls and room-planner entry remain present.
- Before plant instancing, the automated browser displayed **approximately 215 draw calls** for a nine-component sample; afterward it displayed **111** for the same default scene. This is a *local renderer draw count observation*, not a benchmark guarantee. On a CPU/software headless browser, apparent FPS was extremely low (~0–5 sampled FPS). **Do not infer that a physical phone will run at 5 FPS or at 30 FPS from this.** Actual Android/WebGL performance and thermal stability remain entirely unverified.
- The source revision endpoint returns `141a19...` and the health endpoint reports `commerce=false`. The separate preview's `/api/commerce/config` returns **404**, showing commercial requests cannot be submitted from its host.
- The default scene still looks **illustrative and not photorealistic**. It does not yet reproduce the manufacturer's premium installations, lighting, real fish anatomy, interior scene props or true glass refraction.

## Remaining product launch constraints

No rights-approved owner-supplied photographs; no manufacturer-approved product bill of materials, structures, prices or guarantees; no signed Adido–manufacturer commission contract; no live Access/Turnstile/waf/rate-limiter setup on customer routes; no verified privacy retention/deletion path. Commerce is still default-disabled on the separate private staging Worker. No email, WhatsApp, payment or order functions are enabled on the visual review.

## Real-device acceptance checklist (not yet completed)

**Android low/midrange and premium:** Check page open, three-axis orbit/pinch, long-session thermal/throttling, Balanced vs Immersive responsiveness, canvas recovery after orientation changes, navigation scroll, cabinetry width sliders, gallery handoffs and locally calculated FPS/calls. Avoid personal-room photographs; AI quality testing must use consented test photographs only. A screenshot cannot establish touch latency or GPU overheating; actual user or device-lab hardware testing is necessary.

## Next stage on user-directed continuation

**Visual V6 — Photographic art-direction & real-phone acceptance.** Improve assets/materials/lighting based on the real installed aquarium references only after documented licensing and photographer/customer permission; make the 3D rendering materially more realistic while retaining adaptive performance. Continue production security/privacy and final business approvals separately. Do not claim this V5 stage is ready for customers to buy.
