# AQUAFORM Visual V3 — Premium Procedural Rendering

**Date:** 26 October 2026  
**Status:** Source implementation; GitHub Actions verification and physical browser acceptance tracked separately. Cloudflare Stage 4B remains the last verified deployed preview unless independently updated.

## Actual implementation

**Materials:** new `src/scene/materialLibrary.ts` deterministically generates original, first-party colour and relief textures for six concept cabinet finishes: oak/walnut wood grain, branching marble-effect veining, and subtle painted black/ivory/graphite. Uses Three.js MeshStandardMaterial with sRGB albedo and opt-in high-quality bump maps. Samples approximate appearance, not manufacturer scans or product specifications.

**Geometry and rendering:** existing V2 compact, statement and integrated parametric aquarium furniture preserved. Cabinet material changes now alter the real mesh surfaces, not simply UI swatches. The integrated feature wall also uses generated cabinet material. Studio lighting is now more neutral, with softened shadows and fill; high quality attempts a local Three.js RoomEnvironment PMREM environment probe (not a remote HDR download). Glass uses a quality-adaptive physical material with a conservative low-power translucent path. Underwater caustic and animated ripple parameters were softened. Fish now use lofted coloured 3D body geometry, paired fins, lateral line and subtle iridescent finish, while remaining generic illustrative aquatic animals, not realistic species biology.

**Performance and resource control:** new `src/scene/quality.ts` defines Balanced and Immersive budgets, using Balanced by default on touch, low-core, low-memory and reduced-motion devices. Balanced restricts device pixel ratio to 1.08, 512px shadow setting, 68 pebbles, 55 particle draws and 128px cabinet textures without bump or glass transmission. Immersive permits device pixel ratio 1.55, shadow setting 1024px, 135 pebbles, 120 particle draws and 256px cabinet maps with relief, optional PMREM reflection and glass transmission. These are configuration limits, not measured performance statistics. User control of quality remains available.

**Lifecycle:** generated cabinet textures and material maps are released with disposed mesh subtrees. The optional GPU reflection target is released on scene disposal. Plant leaf meshes reuse geometry within each plant where possible, avoiding repeated geometry copies.

## Tests

- Unit tests for swatch determinism, non-flat procedural grain/stone detail, RGB/height bounds, actual mapped Three.js materials and tier size.
- Quality tests for low-power defaults and distinct rendering budgets.
- Fish geometry tests for valid finite vertex/normal/colour attributes.
- Existing aquarium, configurator, AI, quote validation and private photo-gating tests continue through GitHub Actions.

Passing CI confirms static checks, asset creation and source validity, **not** verified mobile frame rate, actual material photo-realism or safe structural design.

## Asset license and privacy register

| Asset | Source | Commercial rights/status |
| --- | --- | --- |
| PBR cabinet pixel maps | Original deterministic repository algorithms | First-party procedural; no borrowed photo textures |
| Fish, plants, rocks, driftwood geometry | Original repository meshes | Procedural visuals; not manufacturing specifications |
| Studio PMREM environment | `RoomEnvironment` supplied by existing Three.js dependency | Generated locally via code; honour Three.js package license |
| Manufacturer's 12 photographs + 2 videos | Private user uploads | **Not bundled, not publicly published; release and attribution pending** |
| Premium photogrammetry/GLB library | Not sourced or installed | **Still pending**. Record creator, URL, license, commercial permission, attribution and byte budget before use |

## Outstanding release gates

- Actual physical low-memory Android browser review (WebGL exceptions, crashes, power and real measured FPS).
- Desktop and mobile screenshots reviewed at representative screen sizes, check cabinet material mapping and silhouette.
- Professionally created or commercially licensed accurate high-fidelity GLB assets; current visuals remain procedural approximations.
- Real manufacturer cabinet dimensions, glass thickness/loads, moisture protection, safety, delivery pricing and supplier-approved products.
- Explicit rights to use submitted installation photographs in a public commercial portfolio.
- Cloudflare development-only deployment from the exact verified compiled commit; separate from live commerce/data collection.

## Next stage

**Visual V4** — navigation and end-to-end journey between private-photo-gated showroom, manufacturer-first 3D studio, opt-in local AI room planner and privacy-safe quote handoff; retain existing customer intake disabled until independent approvals.
