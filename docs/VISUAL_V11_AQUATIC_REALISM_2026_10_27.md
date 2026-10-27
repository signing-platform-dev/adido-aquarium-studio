# AQUAFORM — Stage 16 / Visual V11, Natural Substrate and Aquatic Leaf Fidelity
**Implementation date: 27 October 2026.**

This is a practical procedural-art increment to the premium 3D AQUAFORM aquarium. It improves the existing aquatic interior without manufacturing claims, licensed models, web requests or customer data.

## Source changes
- New first-party `src/scene/riverbedRealism.ts`: deterministic multi-scale sediment colour field and **single-draw** instanced stones, each with stable earth-tone colour, organic rotation and varying flattened proportions. No added remote assets, personal media or texture scans.
- Existing `AquariumScene` still owns lifecycle and positioning: its 192×192 local canvas sand texture now samples the new reproducible sediment field; its riverbed mesh is constructed once per scene and renderer quality changes **only** alter active instance count (existing 68 Balanced / 135 Immersive budget).
- Existing plant foliage mesh gets a deterministic edge-to-midvein tint encoded as vertex colours on the *already-instanced* leaf geometry. This adds **zero** leaf draw calls, keeps all ten-to-24 plant leaves, and preserves existing drag/raycast/edit flow.
- Public studio wording is explicitly versioned `Visual V11` (if/when compiled preview is published). Source adds four independent Vitest cases covering determinism, gamut/bounds, low/high tier stability, matrix preservation and plant vertex colours.

## Safety and accuracy
Stone layouts are stable between quality tiers; exported aquarium designs are unchanged. This does not claim physically validated substrate, live animal welfare, photogrammetry, true volumetric lighting or actual manufacturer timber/stone material rights. No payment, quotation submission, photograph uploads or real customer data.

## Publication and acceptance
The next release step is a **new, separate static-only Visual V11 Worker** with pinned 17-file build artifacts and matching revision-scoped KV manifest; do not overwrite V10 or protected commerce. CI success alone does not certify a physical Android phone GPU or browser-download journey. Real phone, manufacturer approvals and licensed photographic/3D models remain open.
