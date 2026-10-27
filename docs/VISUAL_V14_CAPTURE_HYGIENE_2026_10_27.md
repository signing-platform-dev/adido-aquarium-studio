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
