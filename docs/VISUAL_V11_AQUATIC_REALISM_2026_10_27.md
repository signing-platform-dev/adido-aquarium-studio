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

## Deployed V11 release and readback — 27 October 2026

- Visual V11: https://aquaform-visual-v11-review.adidogroup.workers.dev/ and https://aquaform-visual-v11-review.adidogroup.workers.dev/#designWorkspace
- The new dedicated `aquaform-visual-v11-review` Worker has **only two bindings**, the same static visual-only KV namespace and `VISUAL_MANIFEST_KEY=review/v11-active-manifest`. Unlike the private commercial Worker, it has **no D1, Access-protected staff route, payment system, customer intake, or notifications**.
- The Vite `preview-build` output is pinned to audited source `48fb5eeeee4becc641140f5126ca4269412f9d50`; all **17** files were compared to matching Git blob SHA-1 and byte size after being saved to Cloudflare KV. **Twelve new** revision-scoped files and **five independently content-matched immutable aliases** compose this distinct V11 build.
- Public `workers.dev` is enabled for V11; Cloudflare preview URLs are disabled. The V10 manifest and Worker remain on their previous revision `5a13e3221901bc6de928fba913b04bfc1434aee4`, and the protected commerce Worker retains all six false release flags.
- Independently rendered V11 homepage and collection show the actual V11 subtitle and interactive 3D work area. `/_review/health` shows all commerce and backend features false; `/build-source.json` matches the source SHA; `/api/commerce/config` and `/staff` both return 404. The compiled studio code contains the new riverbed instance node and locally downloadable manufacturer review pack.
- CI on source `48fb5eeeee4becc641140f5126ca4269412f9d50`, workflow run `40494359292`: **90 Vitest frontend tests and 75 Node backend/infrastructure tests (165 passed)**; TypeScript and build completed.
- Stage 16 release adds a GET/HEAD-only `visual-v11-smoke` security and source-pinning monitor that runs on each main push. It rejects accidental payment/staff endpoints, source drift, missing static assets or a server reporting backend capabilities.
- **Performance warning:** an automated off-device browser fetch once reported about **3 FPS** under its own rendering conditions. This is NOT an Android FPS result, and is not a valid physical-phone acceptance measurement; nevertheless it is grounds for focused 3D performance review. Actual device FPS, lag, overheating and screenshots should be measured on the user's phone.

**Outstanding:** real on-device test of visuals, touch gestures, Immersive vs Balanced performance, export click, manufacturer media/GLB ownership permissions and any future real quotation flow.
