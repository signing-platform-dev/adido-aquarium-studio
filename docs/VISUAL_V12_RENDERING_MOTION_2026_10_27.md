# AQUAFORM — Stage 17 / Visual V12: Private Adaptive Rendering & Fish Motion
**27 October 2026 · code implementation**

The prior visual-only V11 concept was deployed, but an external automated browser measured approximately 3 rendered FPS once. That observation is **not** a reliable Android GPU benchmark. Stage 17 adds local, conservative mechanisms rather than claiming the performance problem is solved.

## Implementation

1. `src/scene/adaptivePixelBudget.ts`: a deterministic, fully local two-step downshift in the WebGL pixel-ratio cap after two consecutive slow local frame-meter windows (<18 FPS Balanced, <24 FPS Immersive). Progressive factors: 100%, 83%, 69% of tier resolution cap. An 8-second cooldown blocks cascades. Pixel resolution **never auto-increases**, preventing oscillation. User quality changes reset the budget; chosen quality, actual aquarium dimensions, decorations and saved design remain unchanged. No external telemetry is added.
2. `AquariumScene` integrates adaptive pixel ratio after local frame measurements, preserving the existing `requestAnimationFrame` pacing and hidden-tab/IntersectionObserver guard. The on-screen diagnostics additionally display when resolution is reduced. The owner chooses Balanced vs Immersive; code does **not** automatically turn off Immersive textures/shadows, and never silently changes selected quality mode.
3. `src/scene/swimPose.ts`: deterministic ID-hashed per-fish phases replace shared id-length phases (fish with similarly-sized IDs were previously synchronized). The movement is subtle, smooth and constrained inside tank boundaries, with a smaller caudal-fin motion. While a fish is being dragged, animation does not move it out from under the user's finger. Reduced-motion preference freezes movement.
4. Six new unit tests cover slow-window thresholds, cooldown, tier reset, invalid/background samples, fish identity/tank bounds and reduced-motion state. All routines remain offline, retain no customer data and make no animal welfare/species accuracy promises.

## Verification and release plan

Before declaring this stage live, run actual GitHub TypeScript, Vitest/Node, bundle CI. Generate a pinned separate V12 `preview-build` and deploy only through a **new static-only V12 Worker** after verifying immutable asset contents and source revision. Keep V9/V10/V11 Workers and Access-protected commerce unchanged, with zero commercial release flags.

**Actual phone validation required:** check pinch and drag, record on-screen local FPS in Balanced and Immersive for ~30 seconds, compare motion smoothness, heat/battery, and look for blur from dynamic downshift. A private high-DPI phone browser test cannot be replaced by off-device CI. No manufacturer-certified aquascape, real supplier models, or live orders are implied.
