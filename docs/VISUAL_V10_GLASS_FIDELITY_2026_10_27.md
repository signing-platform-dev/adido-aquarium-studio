# AQUAFORM Stage 15 — Visual V10 Premium Glass Concept

**Source milestone, 27 October 2026.**

Implemented a fresh, separate visual detail layer for the actual AQUAFORM Three.js aquarium: four small corner silicone hints, front/back visible waterline menisci, and optional immersive-tier returns on the top sides and polished glass corners. The existing procedural water surface, local mood-aware aquatic backdrop, key/fill lighting, furniture materials, touch gesture controller and all customer privacy restrictions are preserved.

- New `src/scene/glassDetailing.ts` with reproducible aquatic mood colours, **6 meshes on Balanced** and **12 meshes in Immersive**, shared geometries, transparent non-depth-writing optical surface materials and bounded tank-relative geometry. No photo, manufacturer GLB, proprietary texture, remote call or personal data.
- `AquariumScene.updateOptics()` replaces/disposes the detail group **only when underwater mood or quality changes**. All positions live in the existing tank transform, so width/height/depth edits scale joinery with the concept geometry without rebuilding per drag. Existing resource teardown disposes it with the scene. Zero added React or background analytics.
- `tests/glass-detailing-v10.test.ts` covers tier budgets, bounding volumes, material safety, waterline/seal presence, deterministic mood changes and disposal.
- Text in `src/main.ts` distinguishes **Visual V10** from previously frozen V9 and reiterates no approved manufactured product is being depicted.

This is a *measured, incremental realism improvement* to procedural demonstration geometry. It is **not** photorealistic glass refraction or real structural/lamination engineering. The actual product-quality goal still requires supplier-approved glass material properties, licensed 3D models and real device visual testing.

Existing Visual V8 and V9 Workers are separate and must remain unchanged. The new source/compiled V10 must pass CI and be deployed to a fresh static-only review Worker with independent KV manifest before its public URL can be advertised. Real Android touch, battery, performance and graphics QA is still unverified.
