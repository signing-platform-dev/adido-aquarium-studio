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
