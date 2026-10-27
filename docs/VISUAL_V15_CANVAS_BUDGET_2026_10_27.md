# AQUAFORM Stage 20 / Visual V15 — Strict Canvas Pixel Area Budget
**27 October 2026 — source implementation.**

## Why
Visual V14 switched off persistently retained WebGL framebuffers and introduced an on-demand bounded PNG capture. A separate performance problem remains on large, high-DPR Android/tablet screens: a constant DPR cap still allows the physical framebuffer pixel **area** to grow with viewport size. An externally run browser once rendered slowly, but this is **not proof of phone FPS**.

## Implementation
- Introduce pure `src/scene/canvasPixelBudget.ts` limiting physical render area to **2 million pixels on Balanced**, **3.2 million on Immersive**, using native CSS canvas dimensions, the user-selected quality cap and existing adaptive resolution scale.
- Apply policy during scene creation, manual quality changes, ResizeObserver updates and existing low-FPS adaptive downshifts. The original user choice (Balanced/Immersive), glass settings, actual dimensions, fish positions, saved design JSON, offscreen PNG capture path, 3D touch gestures and contact storage remain untouched.
- Area protection is deterministic; it collects no telemetry or identifying device features and causes no background requests.
- Add four deterministic Vitest cases: conventional phones, 1080p/4K canvas bounds, existing adaptive changes and invalid-input fail-closed behavior.

## Safety
This is a rendering-workload *upper bound*, not a measured GPU speedup or product-quality guarantee. Some large displays can look softer and should be assessed by the user. The physical-phone FPS comparison, screenshot click check, manufacturer media rights, and authenticated admin login remain unverified.

## Stage gate
Verify CI TypeScript, Vitest, Node tests and Vite; use a separately pinned Visual V15 KV-only Worker with 17 checked immutably published assets. Preserve earlier Visual V14 and all six false commerce flags.

## Verified Visual V15 Publication and Security

- New separate static-only public review Worker `aquaform-visual-v15-review` at https://aquaform-visual-v15-review.adidogroup.workers.dev/ and editor `/#designWorkspace`.
- Immutable 17-file Vite build pinned to source commit `3838cda4662734678e247ee6af699972510fc53c` (includes correction for adaptive downshifts on already area-capped canvases). **12** new revision-scoped assets and **5** previously published assets after exact identity checks. Every referenced Cloudflare KV value was independently verified against Git blob SHA-1 and UTF-8 byte count before manifest activation.
- Manifest key `review/v15-active-manifest` is separate from V14. Dedicated V15 Worker binds **only** static `VISUAL_ASSETS` KV and `VISUAL_MANIFEST_KEY`. Public workers.dev is enabled with preview URLs disabled. No D1, customer intake, email, payments or administrative routes.
- GitHub CI `40504421235` passed **106 frontend Vitest and 87 Node backend/infrastructure tests (193)**, TypeScript, and Vite build before deployment.
- Live browser fetch returned the V15 source and label; after initial edge propagation, `/_review/health` returned backend/commerce/notifications/mediaPublication all `false`, `/collection/` loaded, `/build-source.json` reported exact source, and public `/api/commerce/config` and `/staff` returned 404.
- V14 still points to its own manifest and the Access-protected commercial backend is unchanged with all six approval/commerce flags false.
- New `.github/workflows/visual-v15-smoke.yml` and 3 synthetic smoke tests add continuous verification of static build provenance, read-only access, noindex and inaccessible commerce/staff API routes.
- **Not yet verified:** actual phone FPS gains, Android GPU memory, real customer PNG click/capture, successful Access login, licensed photos/GLBs or manufacturer engineering acceptance. This is an upper-bound GPU workload optimization, not a guaranteed speed improvement.
