# Architecture notes (Stage 1)

`src/catalog.ts` holds typed, deliberately **concept-only** component definitions.

`src/state/design.ts` holds the versioned saved design schema, dimension bounds, unit calculation, serialization and bounded undo/redo history. Placements use X/Z normalized to [-1, 1] to remain portable as dimensions change.

`src/scene/meshFactory.ts` creates temporary geometry for plants, hardscape and fish. Real licensed GLB assets arrive in Stage 2.

`src/scene/AquariumScene.ts` owns the WebGL renderer, scene, camera, controls, picking, drag movement, object meshes, lighting, resize and disposal.

`src/main.ts` builds the semantic user interface and connects user actions to model and scene. The UI must not mutate Three.js meshes directly.

The static Vite bundle can be deployed through Adido Group's Cloudflare infrastructure. Actual hosting/workflow migration from the earlier standalone worker prototype is future integration, not part of a live order workflow.

## Design choices
- Keep browser WebGL independent from Cloudflare AI: no secret or GPU server key is necessary for foundational design.
- Rendering assets are first-party procedural placeholders; source code does not depend on external 3D asset servers.
- Current visualiser is *not CAD*, structural analysis or an automatic fish-welfare certification.
- Mobile performance: cap device pixel ratio, pause animation while document is hidden, observe container resizing.
