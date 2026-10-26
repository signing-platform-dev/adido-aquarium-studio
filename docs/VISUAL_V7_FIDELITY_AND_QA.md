# AQUAFORM — Visual V7: Surface and Aquatic Asset Fidelity, Rights Gate, QA

**Engineering milestone:** 26 October 2026  
**Status:** V7 source committed, automated test suite passed and an isolated visual-only Cloudflare preview was deployed. **Not an approved manufacturer product model, not photorealism, not a commercial launch, and not tested on a physical Android handset.**

## Open the V7 review

- Studio: https://aquaform-visual-v7-review.adidogroup.workers.dev/
- 3D configurator: https://aquaform-visual-v7-review.adidogroup.workers.dev/#designWorkspace
- Design collection: https://aquaform-visual-v7-review.adidogroup.workers.dev/collection/
- Local opt-in room planner: https://aquaform-visual-v7-review.adidogroup.workers.dev/#roomPlannerArea
- No-commerce health check: https://aquaform-visual-v7-review.adidogroup.workers.dev/_review/health

The previous V6, V5, V4 and Stage 4B Workers were preserved. This publicly reachable but noindexed preview is **not authenticated** and only serves compiled frontend assets.

## Implemented functionality

1. **Higher-fidelity first-party concept cabinetry:** six existing finish selectors keep exactly the same user controls and saved-draft schema. In **Immersive** quality, procedural finish colours are now augmented by bounded tangent-space normal maps and varied roughness maps, in addition to the earlier bump maps. Timber pores and marble-like highlights respond more subtly to the studio lighting. The material is an **illustrative finish study, not an actual manufacturer's approved timber/marble sample or a physical material specification**.
2. **Mobile GPU/memory restraint:** **Balanced** uses the existing 128×128-colour-only budget without the new extra maps. **Immersive** generates 256×256 local maps. A second-pass height-grid derivative reuses the sampled image rather than computing four extra procedural noise evaluations for every normal-map texel. Furniture rebuilds dispose owned maps and meshes. Actual Android FPS/memory impact remains unmeasured.
3. **Less toy-like aquatic fish:** replaced tiny sphere-shaped dorsal and pelvic fins with thin curved translucent fin surfaces; added restrained paired gill arcs with a shared line batch. The existing tail animation remains addressable. These are **generic fish concepts, not species-accurate husbandry recommendations or licensed scans**.
4. **GPU resource management:** disposed line-only meshes and line materials along with fish geometry when assets are removed or replaced.
5. **Rights-ready manufacturer-asset gate:** new `src/showcase/assetApproval.ts` independently models requirements for future installation photographs, supplier finish scans and approved GLBs: signed usage reference, copyright/source owner, project/attribution reference, host scope, content hash, actual manufacturer product confirmation, time limits, home/property consent and identifiable-person consent. **No images or supplier models are approved or published by this change.** A metadata validator alone is not proof that consent actually exists; off-repository human legal and manufacturer verification remains mandatory.

## Tests and deployment evidence

- GitHub Actions: **https://github.com/matetcho-steven/adido-aquarium-studio/actions/runs/40415457154** — exact source `92d23f38b18a324d5264f07440462c1ae0a7092f`.
- **74 frontend tests across 18 suites + 43 backend tests = 117 automated tests passed**. TypeScript and production build passed. New regression checks cover finish normals/roughness, map budgets, fish fin/gill geometry and disposal, and rights/property/person-consent fail-closed cases.
- A fresh dedicated KV namespace `AQUAFORM_VISUAL_V7_REVIEW_ASSETS` stores 17 exact preview-build assets under the source-commit prefix; each asset was checked present before updating the active manifest.
- The separate Cloudflare Worker `aquaform-visual-v7-review` has only a `VISUAL_ASSETS` KV binding: **no D1 database, Access bypass, backend service, payment system, external message provider or live customer data**. Its `/api/commerce/config` returned **404** and health returned `commerce=false`, `notifications=false`, `mediaPublication=false`. Public asset source stamp matches `92d23f...`.
- Browser smoke checked homepage, collection and live WebGL studio after upload. The additional detail is most visible in Immersive mode; visual changes may be subtle at mobile preview resolutions. Do not confuse this check with measured hardware performance.

## What is **not** done

The V7 stage provides richer **procedural** surfaces, not the target premium photorealistic manufacturer's product catalogue. We still need rights-cleared reference photographs/scans, product geometry and cabinetry specifications, known material colours and roughness, accurate LED equipment and light placement, and expert manufacturing validation. The private set of 12 supplied installation image references remains **withheld**; in particular, publishing private homes or recognizable people requires appropriate permission. Physical Android/iOS/browser performance, memory/thermal, frame consistency and touch ergonomics are still **untested**. The AI room detector and relative-depth models have not been certified for reliable measurements. The private commerce staging worker remains inactive with business gates off.

## Physical-device acceptance to be completed

Open V7 on an actual low-/midrange Android phone and a higher-powered phone if possible. Test **Balanced** first, gently orbit/pinch/zoom, and run the existing opt-in approximately 15-second **Run a device check** control. Record the median and minimum FPS locally, frame draw calls and any heat/reload anomalies. Then test **Immersive** if responsive, switch cabinet finishes repeatedly, compare oak/walnut/marble under differing moods, change compact/statement/media-wall dimensions, reload saved drafts, and check orientation changes and WebGL recovery. Avoid uploading real client/household images to the public preview.

## Next user-directed continuation

**Next milestone: Manufacturer-verified visual references and physical-device acceptance**, while source development can continue on accessible UI/performance and security gates. Any real-photo or GLB publication requires actual rights and sourcing evidence, not just code flags. Commerce activation requires separately approved manufacturer business terms, privacy/deletion policies, real Cloudflare Access, live Turnstile and rate-limiting/WAF verification, and a distinct production release decision.
