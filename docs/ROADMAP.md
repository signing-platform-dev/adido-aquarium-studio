# AQUAFORM — Single Source of Truth

**Project:** `matetcho-steven/adido-aquarium-studio`  
**Customer experience:** An immersive professional aquarium configurator, **not** a children's game.  
**Hosting:** Adido Group infrastructure (Cloudflare); do not introduce a new Vercel dependency.  
**Approval rule:** The user says **“Continue”** to explicitly move to the *next numbered stage*. Do not skip stages or switch projects.

## Stage 1 — Repository and interactive foundation
Status: **COMPLETE — source checks, tests and production bundle succeeded in GitHub Actions on 2026-10-26.**

- [x] Confirm private repository and access.
- [x] Choose Three.js + TypeScript + Vite.
- [x] Define reusable catalogue and versioned, validated design data.
- [x] Establish core Three.js tank scene and interaction controls.
- [x] Support a basic mobile-friendly editing workflow.
- [x] Persist designs locally and support undo/redo.
- [x] Add baseline model tests and basic CI configuration.
- [x] TypeScript check, design-model tests and Vite production build verified in GitHub Actions ([successful Stage 1 run](https://github.com/matetcho-steven/adido-aquarium-studio/actions/runs/40314514919)).
- [ ] Final manual QA on physical Android and desktop browsers; track during Stage 2 UI/visual QA.

**Acceptance:** Source builds, the design stage renders, pieces can be placed/selected/moved, dimensions update, save/undo/redo work; no unsupported safety or product claims.

## Stage 2 — Premium visual realism
Status: **RENDERING UPGRADE DELIVERED (2026-10-26). Licensed asset and device-QA polish remains.**

- [x] Procedural water ripple shader, caustics, light shafts and particles.
- [x] Glass tint and clearcoat, textured sand, scattered gravel.
- [x] Improved three-dimensional rocks, driftwood, botanical foliage and swimming fish.
- [x] Design-aware animation plus Balanced/Immersive quality presets, reduced-motion and hidden-page rendering guards.
- [x] Seeded inspirational scene without overwriting saved drafts.
- [x] TypeScript check, tests, bundling and mobile browser interaction smoke test.
- [x] Working preview hosted on Adido Group Cloudflare: https://adido-aquarium-stage2-preview.adidogroup.workers.dev/
- [ ] Replace procedural placeholders with verified, licensed high-fidelity GLB assets; record model credits and optimise LOD.
- [ ] Final physical-device GPU, performance and visual acceptance review.
- [ ] Confirm original manufacturer photography, sizing and product finishes.

**The delivered experience is richer and genuinely interactive 3D, but not yet photorealistic.** See [VISUAL_REALISM.md](VISUAL_REALISM.md). Outstanding material polish carries forward. When the user says “Continue”, the next numbered stage is **Stage 3 — Professional configurator tools**.

## Stage 3 — True custom product configurator
Status: **NOT STARTED**.

- Real manufacturer catalogue: glass, stands, filters, lighting, fish stocking rules and optional services.
- Snap/grid tools, physical dimensions, save/share, guided presets and customer design gallery.
- Engineering guardrails and *manufacturer validation*, never imply that 3D visualisation proves structural safety.

## Stage 4 — Optional AI room planning
Status: **NOT STARTED**.

- User photo consent, privacy notice, deletion/retention policy and cost controls.
- AI-assisted room suggestions and visual overlays *clearly presented as approximate*.
- Never infer engineering measurements or guaranteed fit from a single photograph.
- Cloudflare Workers AI currently not provisioned with reliable paid inference capacity; no pretending it works.

## Stage 5 — Adido Group commerce and launch
Status: **NOT STARTED**.

- Client-signed product catalogue and production photos/videos.
- Enquiries, quote approval, manufacturing workflow, order status and commission ledger.
- Customer security, storage policy, admin permissions, analytics, consent, SEO and performance.
- Production launch under Adido Group only after QA and business agreement.

## Assets awaited from manufacturer

Actual photos and videos; sizes/dimensions; glass types and thickness rules; stand and lighting materials; feasible water systems, hardware and maintenance offerings; delivery areas; estimated lead times; prices/quotation procedure; approved public contact details.

## Non-negotiables

Legibility, restrained premium styling, generous mobile touch targets, meaningful buttons instead of decorative arrows, clear error states, no fake pricing, no customer photo uploaded without consent, no secrets committed.
