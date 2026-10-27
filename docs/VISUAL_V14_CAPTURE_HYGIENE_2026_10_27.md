# AQUAFORM — Stage 19 / Visual V14: On-Demand 3D Screenshots and GPU Backbuffer Hygiene
**27 October 2026 · implementation checkpoint**

## Purpose and evidence
The Stage 18/V13 user-controlled mobile comparison panel is live, but actual Android measurements are **not available**. Stage 19 tackles a specific and independently auditable renderer inefficiency rather than inventing phone FPS gains: the Three.js WebGL renderer has previously been created with `preserveDrawingBuffer:true` on *every animated frame*, only so the customer could occasionally export a PNG or use a locally initiated room-planner snapshot.

## Implementation
- Replace unconditional `preserveDrawingBuffer:true` with `false` on the 3D studio renderer. Normal frames no longer request persistent framebuffer preservation just for screenshots.
- New `src/scene/snapshotCapture.ts`: **on-demand** separate offscreen WebGLRenderTarget readback and ordinary local 2D canvas PNG encoding. The export is bounded to a **1600px maximum edge**. The helper restores the prior render target and releases temporary GPU resources in `finally`, even if rendering/readback throws.
- The explicit **Save PNG** action and the *user-invoked* local room-planner capture continue to use `AquariumScene.snapshotPng()`; neither generates a screenshot continuously. The image is not uploaded by this feature.
- `tests/snapshot-capture-v14.test.ts` covers dimension bounds, aspect preservation, WebGL origin flip, no raw-pixel mutation, invalid buffer rejection.
- V14 is source-versioned to avoid confusing the previous published V13 preview. It changes no manufacturer/media rights, price, account storage, public API, or payment system.

## Limits
An offscreen snapshot readback may still stall the GPU/CPU **when the user explicitly asks for a PNG**. The change removes the normal-frame preserve setting but does not prove any numerical FPS improvement. Tests verify pure pixel transformation and bound computation; **real browser/WebGL snapshot functionality and room planning must be checked on an actual phone**. Actual GPU, battery, thermal and gesture testing, comparison report, licensed GLB/manufacturer assets, and admin login remain required. Do not claim photorealism, certified engineering, or device acceptance.

## Deployment gate
CI TypeScript, Vitest, Node tests and Vite must pass. Create independent static-only `aquaform-visual-v14-review`, verify every immutable asset against Git and put its own KV manifest before enabling its workers.dev route. Preserve V8–V13 workers and all six disabled commercial flags. If CI fails, correct source/tests before deploying.

## Verified Visual V14 Release (27 October 2026)

- The separate **static-only** preview `aquaform-visual-v14-review` is live at https://aquaform-visual-v14-review.adidogroup.workers.dev/ and 3D studio `/#designWorkspace`.
- The immutable Vite `preview-build` was compiled from source commit `595cd819c5b9b5b199f4b2ce933d89f43664671a`. All **17** Cloudflare KV objects were checked against corresponding Git blob SHA-1 and UTF-8 byte counts. There are **12** newly uploaded revision-scoped assets and **5** reused files that had been compared for exact identity.
- A distinct `review/v14-active-manifest` was created and read back before activation. The V14 Worker has exactly two bindings: `VISUAL_ASSETS` KV and `VISUAL_MANIFEST_KEY`, and no commerce, payment, D1 or staff capability. Workers.dev is on with preview URLs disabled.
- The existing Visual V13 Worker still uses its original `review/v13-active-manifest`. The Access-protected commerce backend remains on its earlier version with **all six commercial flags false**.
- A JavaScript-rendered public fetch confirmed the V14 3D page and collection load; `/_review/health` explicitly reports `backend=false,commerce=false,notifications=false,mediaPublication=false`; `/build-source.json` reports the expected SHA. Public `/api/commerce/config` and `/staff` return 404.
- Initial source `Studio Checks` run `40501385193` passed **102 frontend Vitest cases and 84 backend/infrastructure Node cases (186 total)**, TypeScript checks and production build. The new V14 no-commerce smoke script and GitHub Action will run on main commits, checking pinned assets and restricted paths via safe GET/HEAD.
- Compiled V14 JavaScript contains `preserveDrawingBuffer: false` and new bounded PNG readback logic.

**Not yet verified:** exporting an actual 3D PNG and room-planner snapshot end-to-end on a physical Android browser, GPU/thermal improvements on physical devices, accurate refractive appearance, supplier-owned media rights or manufacturer-certified structure. Actual on-device performance and screenshots must guide further optimization, rather than inferring a gain from the buffer flag.
