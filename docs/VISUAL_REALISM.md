# Stage 2 — Visual realism and performance

## Implemented (2026-10-26)

- Procedural caustic highlights animating across the substrate.
- Gently animated water-surface normal/displacement approximation.
- Coloured light shafts and suspended particulate motion.
- Glass clearcoat, tinted transparency and a restrained reflective rim.
- Procedurally textured substrate plus 135 instanced riverbed pebbles.
- Angular stone materials with varied vertices and facet tone.
- Detailed branching driftwood, curved aquatic foliage and subtle plant sway.
- Swimming fish bodies with eye and tail features; gentle schooling motion.
- Graphic-quality presets: **Balanced** (low-DPR, fewer light shafts, reduced effects and ~30 FPS) and **Immersive** (higher-DPR, soft shadows and ~60 FPS).
- Prevent invisible scenes from continuously drawing; pause rendering in hidden tabs; honour reduced motion.
- First-time visitors receive a considered introductory aquascape. Stored designs remain unchanged.
- Private GitHub CI runs TypeScript checks, unit tests and Vite production build. Compiled assets also publish to private `preview-build` branch.
- Preview manually deployed on the user's **Adido Group Cloudflare Workers** account:
  https://adido-aquarium-stage2-preview.adidogroup.workers.dev/

## Important limitations

This version is **not photorealistic**. The fish, plants, hardscape and glass are improved procedural graphics, *not* manufacturer-certified materials or biological models. Water ripples, rays and caustics are shader approximations, not fluid simulation, optical measurement or ray-traced engineering.

The live preview is a **manual worker deployment** of the checked Vite bundle; updating the GitHub branch does not automatically update the live Worker. The Cloudflare Pages Git integration returned an installation/credential error. No API key is stored in GitHub.

## Remaining visual polish

- Replace placeholder flora, fauna and materials with verified, licensed high-fidelity GLB/glTF assets and preserve each asset's licence.
- Expand species-specific fish rigging and animation, not only generic shoal movement.
- Improve physically based glass/water response using IBL and validated PBR environment maps within a mobile performance budget.
- Complete hands-on Android/desktop GPU compatibility, accessibility and performance tests with real devices.
- Obtain original manufacturing photos, permissible aquarium dimensions and material details from the manufacturer.

## Future asset policy

Choose individual models with verified commercial-use permissions. Khronos glTF sample models vary by individual model licence; Poly Haven provides CC0 assets. Licences must be recorded alongside model paths and attributions before deployment. Prefer compressed GLB/glTF and mobile LOD representations.

## What “Continue” means

Stage 2's functional rendering upgrade is delivered. The remaining licensed-asset upgrades are **ongoing polishing tasks**, and depend on suitable source assets. Once the user says **Continue**, work moves to **Stage 3: professional configurator tools**, without losing these outstanding visual requirements.
