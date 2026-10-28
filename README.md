# Adido Aquarium Studio

**Product direction updated 28 October 2026:** AQUAFORM is now a **premium aquarium showroom and inspiration-led concept experience**, not primarily a customer-facing aquarium-building game. The sophisticated Vite 3D configurator remains preserved as an advanced earlier development track, not the recommended main journey.

## NEW — V18 deployed showroom preview (28 October 2026)

**[Open the new navigable AQUAFORM homepage](https://aquaform-showroom-v18-review.adidogroup.workers.dev/)**. Source: `deploy/cloudflare/aquaform-showroom-v18-worker.js`. Across the new site's eight pages, the theme is now warm ivory/stone, midnight navy and oceanic blue, with subtle coral/gold; no large green-branded panels. An optional ready-made illustrative Three.js aquarium can be rotated and zoomed; only simple lighting and cabinet preferences remain. **28 October revision:** the V18 homepage and eight-image gallery now use **actual aquarium installation photos recovered from the previously supplied private showroom** rather than stock photos. Both original MP4 clips now have a dedicated **[Films page](https://aquaform-showroom-v18-review.adidogroup.workers.dev/films/)** and manual, mobile-friendly video playback; nine original photo assets and two MP4 assets are hosted through dedicated Cloudflare review KV. These are **real supplied project references, not a cleared commercial portfolio**: client/property, photographer and TV-content rights still need verification; noindex alone does not make the preview private. The real Android player has not been independently tested. [Authentic media and rights checkpoint](docs/SHOWROOM_V18_AUTHENTIC_MEDIA_2026_10_28.md). Consultation is local-only copy/download; **sales, payments and incoming customer requests are OFF**. The new Worker is separate from the previous V15 visual preview and commerce staging. Homepage/collection/experience/privacy/consultation navigation was checked on the deployed URL. Actual mobile WebGL and full legacy-app test/build acceptance are still outstanding. **Zero GitHub Actions minutes consumed.** See [V18 redesign, implementation and limitations](docs/SHOWROOM_V18_REDESIGN_2026_10_28.md).

## Prior development and acceptance checkpoints

## Current checkpoint — 27 October 2026

**Stages 40–41 — gallery/commerce-security source advanced (27 Oct; not deployed):** The Three.js showroom now has in-source, mood-reactive deep-charcoal gallery wall/floor/background/fog palettes (and the legacy bright-background reset was removed). Private customer intake now maps only explicitly allowed validation errors to public responses, avoiding raw D1/SQL exceptions; Access assertions are rejected early when oversized or structurally invalid. Security regressions are registered in Node and offline QA scripts. **73 focused palette/error/source checks plus 7 malformed JWT-rejection checks passed in an isolated JavaScript harness, not the full TypeScript/Vitest/Node/Vite suite or physical Android testing.** All changes committed without GitHub Actions or Cloudflare activation. The live V15 preview is unchanged; both Stages 40 and 41 remain open for browser/device, manufacturing-rights and legal/security acceptance. [Stage 40–41 checkpoint](docs/STAGES_40_41_VISUAL_GALLERY_AND_SECURITY_SOURCE_2026_10_27.md).

**Post-37 runnerless QA — visual redirect fix and independently scoped tests (27 Oct):** Fixed security-header omissions on the visual-only `/privacy` and `/collection` redirects and added regression protections. Exposed dependency-free `qa:core:offline` and `qa:node:offline` test commands for a full Node 22 checkout (not executed there yet). **38/38** GitHub-fetched business-logic test callbacks passed in an isolated V8 harness, **9/9** SQLite predicate simulations passed locally, and **10/10** visual Worker route checks passed with stand-in web runtime objects. These numbers are **not** a passing whole-application build or Android acceptance. V15 remains the last deployed preview; commerce remains disabled and release remains **NO-GO**. [Detailed scoped verification](docs/POST37_QA_RUNNERLESS_REDIRECTS_2026_10_27.md).

**Post-Stage-37 acceptance and remediation (27 Oct):** Tightened commercial intake to reject privacy-policy URLs on unapproved outside domains, registered new Node regression coverage, and executed **40/40 isolated JS checks** against freshly fetched current GitHub source. Read-only Cloudflare checks found the isolated commerce D1 has the 11 expected schema tables and **zero** enquiry, commission, milestone or communication rows; the protected commerce Worker still has all six flags off. New production builds, actual Node/Vitest/TypeScript suites, hardware acceptance and rights/legal approvals are **not** yet complete. Commercial and new-visual release decisions remain **NO-GO**. [Acceptance report](docs/ACCEPTANCE_REMEDIATION_AFTER_STAGE37_2026_10_27.md).

**Stages 36–37 — final numbered development-stage source delivered, new launch decision NO-GO.** Added an independent **Actions-free** source/bundle audit, documentary visual-versus-commercial launch evidence checker, and critical receipt-switch privacy fix that aborts stale async quotation requests. The source audit cannot stand in for full TypeScript/Vitest/D1 integration, Vite production build or physical Android/browser QA; those are **not yet passed**. Cloudflare live read-only check shows the visual V15 is unchanged and the private commerce Worker has workers.dev/previews disabled with six business release flags false. Stage 37 has **NO-GO** for any new public V16+ or commerce release until original independent evidence is completed and approved. **All planned numbered source stages 1–37 have been addressed; this is not a production launch or completed acceptance test.** Next work is the remaining QA, rights, legal/security and approved deployment gates, not another automatic stage. See [Stage 36–37 source and NO-GO report](docs/STAGES_36_37_QA_AND_NO_GO_2026_10_27.md).

**Stages 34–35 — tracking and financial reconciliation source committed; commerce remains PRIVATE and disabled.** Customer receipt tracking now distinguishes manually issued quotations from internal approvals, reports only bounded staff-recorded milestone names, and never displays private evidence or payments. Outdated manual communication drafts cannot be marked sent. Finance-only/manufacturer-protected reconciliation now surfaces pending external evidence/ledger mismatches; receipt/refund SQL rechecks financial caps when inserting records. Six isolated source checks and six standalone SQLite capped-insert exercises passed, **not** the whole Node/Vite/Android suite. No GitHub Actions ran. Next pair **Stages 36–37** (comprehensive QA and controlled GO/NO-GO launch assessment). [Report](docs/STAGES_34_35_TRACKING_AND_RECONCILIATION_2026_10_27.md).

**Stages 32–33 — security/quote source delivered; commercial release disabled.** Hardened Access token lifetime and least-privilege D1/HTTP projections for manufacturer/finance, quote maker-checker and issuer independence, accurate UTC quote expiry, human-review-only response eligibility and safe private quote UI. Added backend unit assertions and expanded end-to-end SQL/JWT tests to the main test command. **Five isolated source checks passed; full tests have not yet run.** Cloudflare staging has no public URL and all six business flags remain off. Next pair **Stages 34–35**. [Implementation and remaining QA gates](docs/STAGES_32_33_SECURITY_AND_QUOTES_2026_10_27.md).

**Stages 30–31 — source committed; public privacy/business launch still gated.** Added mobile/keyboard navigation improvements, non-indexed preview metadata, dialog focus handling, a separate `/privacy/` visual-only page, confirmed local browser draft deletion, and manufacturer/legal privacy release requirements. The privacy page is part of the **new undeployed source**, not yet the V15 live preview. Complete Vite/TypeScript/Node tests, physical Android checks and independently reviewed legal notices are still outstanding. Next pair **Stages 32–33**. [Full Stage 30–31 report](docs/STAGES_30_31_ACCESSIBILITY_PRIVACY_2026_10_27.md).

**Stages 28–29 — configurator and AI room UX committed to source.** The 3D designer now provides an always-unapproved manufacturer review worksheet, safe design validation before saving, and offline checklist download. The local AI room preview adds keyboard/touch placement arrows, bounds checking, a clear-photo/evidence action, safer multi-touch cancellation and user-initiated Blob PNG export. Relative depth is **not** a distance or installation assessment. Full integrated tests, browser checks and physical Android performance remain outstanding; **V15 is still the last live public preview**. Next pair: **Stages 30–31**. See [Stages 28–29 report](docs/STAGES_28_29_CONFIGURATOR_AND_LOCAL_ROOM_2026_10_27.md).

**Stages 26–27 — source delivered, supplier authorization pending.** Implemented fail-closed photo/video rights review, a zero-approved-product manufacturer specification registry, a guided showroom, curated sorting/search and an in-memory two-concept comparison. No supplier images/videos or actual technical specifications were published. **Next stages: 28–29**. The public site remains V15; new source requires a complete runnerless build and live-device QA. [Stage 26–27 report](docs/STAGES_26_27_SUPPLIER_AND_SHOWROOM_2026_10_27.md).

**Stages 24–25 — Visual V16 source candidate committed; NOT deployed.** New local depth-haze layer, mood-aware studio lighting, tap-safe mobile drag thresholds, accessible camera zoom/reset, and gesture-aware lower-power redraw pacing. Regression tests are committed, with five standalone pure-logic checks passing, but the complete Vite/TypeScript/Vitest/Node build, actual-browser validation and physical Android acceptance **have not run**. **The live public site remains V15.** See [the detailed Stage 24/25 source and release gate](docs/STAGES_24_25_VISUAL_V16_SOURCE_2026_10_27.md). Next two-stage continuation: Stages **26–27**. All nine known GitHub Actions workflows remain manual-only; public ordering remains off.

**Latest live visual-only preview: [Visual V15](https://aquaform-visual-v15-review.adidogroup.workers.dev/)** · [3D editor](https://aquaform-visual-v15-review.adidogroup.workers.dev/#designWorkspace). The deployed source is pinned to `3838cda4662734678e247ee6af699972510fc53c`, with explicit bounded PNG captures (V14) and capped WebGL framebuffer area (V15). Independent live checks confirmed preview mode with commerce, notifications, backend and media publication disabled. These are *concept previews*, not approved engineering specifications, phone performance guarantees or live ordering.

**GitHub Actions quota conservation:** all nine enumerated AQUAFORM workflows (Studio Checks, protected-staging smoke, and V9–V15 public smokes) now require manual dispatch; do not dispatch them until the owner authorises additional runner use. Development commits use `[skip ci]`. Compile/test in an independent Node environment and deploy revision-pinned immutable static assets directly through Cloudflare **without GitHub Actions**. The isolated D1 commerce backend remains unlaunched with all six business flags off and workers.dev/preview subdomains disabled. For the actual Stage 22–23 code and QA boundaries see [Stage 22–23 checkpoint](docs/STAGES_22_23_CI_FREE_AND_TECHNICAL_AUDIT_2026_10_27.md) and [CI-free continuation](docs/CI_FREE_CONTINUATION_2026_10_27.md).

**Still required before commercial use:** real Android hardware QA; approved licensed photos/video/3D models; manufacturer confirmation of actual dimensions, glass and structural feasibility; separate privacy, identity, security, retention, pricing and signed business permissions.

## Historical milestone status (26 October 2026; latest live version is V15)

**Stages 1–4B, Visual V1–V4 and commercial stages 5A–5D source delivered (2026-10-26); commerce is NOT publicly deployed or accepting customer data.** Two real pretrained vision models were confirmed in browser. **Production-readiness engineering QA advanced (2026-10-26): 93 automated tests passed, including a restored, full 5A–5D real-SQL simulated Access/Turnstile flow.** Private staging Worker was refreshed from a verified commit and all customer, finance and messaging flags remain off. **The V8 visual-only device-review preview is now live** at https://aquaform-visual-v8-review.adidogroup.workers.dev/ with a corrected two-finger interaction guard, manual actual-phone acceptance checklist and local copy/download report. It reuses the four byte-identical immutable V7 chunks through a separate KV manifest; V7 remains unchanged. **125 automated tests passed** (79 frontend + 46 Node). Real phone, supplier asset rights and live commerce security verification remain pending. The prior V7 design preview remains available with V6's cabinet/optical improvements plus new local normal-and-roughness finish maps in Immersive, refined illustrative fish fins, asset-consent guardrails and opt-in device-local frame samples; still **not photorealistic or production-certified**. Headless browser checks confirmed home, collection, 3D canvas and room planner in mobile/desktop emulation; actual phones, security permissions and media rights remain pending. No commerce was activated. Stage 5A now has a non-public Cloudflare D1 + Worker staging deployment and local SQL integration tests; public/customer-facing release remains blocked by privacy, Access and manufacturer approval. Procedural materials are not photo-accurate approved manufacturer finishes. Stage 5B remains non-production, pending integration QA. Real-world AI accuracy has not yet been benchmarked. Manufacturer-verified hardware/product data, licensed photorealistic models and physical-device testing remain pending. All current equipment choices are conceptual and cannot be used as a safety approval or confirmed order.

## HISTORICAL DEVICE-ACCEPTANCE REVIEW — Visual V8 (no transactions)

**Historical visual V8 preview:** https://aquaform-visual-v8-review.adidogroup.workers.dev/

**3D designer and phone QA:** https://aquaform-visual-v8-review.adidogroup.workers.dev/#designWorkspace

**Collection:** https://aquaform-visual-v8-review.adidogroup.workers.dev/collection/

Use the expandible **V8 · Check touch controls on your actual phone** panel inside the 3D editor. Mark the checks personally performed on hardware, optionally run the 15-second render sample, then copy or download a text report locally. The website **does not send QA results, media, messages or orders**. The latest confirmed 125-test CI run is [40427953423](https://github.com/matetcho-steven/adido-aquarium-studio/actions/runs/40427953423); [V8 device/asset handoff](docs/VISUAL_V8_DEVICE_AND_ASSET_HANDOFF.md) explains limitations. No manufacturer-provided photos, texture scans or media are newly published.

## PREVIOUS DESIGN REVIEW — Visual V7 (no transactions or unapproved real photos)

**V7 design studio:** https://aquaform-visual-v7-review.adidogroup.workers.dev/

**V7 interactive 3D aquarium:** https://aquaform-visual-v7-review.adidogroup.workers.dev/#designWorkspace

**V7 architectural collection:** https://aquaform-visual-v7-review.adidogroup.workers.dev/collection/

**V7 opt-in room planner:** https://aquaform-visual-v7-review.adidogroup.workers.dev/#roomPlannerArea

V7 now adds locally generated fine-scale normal/roughness finish shading at **Immersive** quality, sculpted generic fish fins and low-overhead gill lines, and stricter evidence requirements for any future manufacturer photo, product scan or 3D asset. **Zero manufacturer/private-home photos or actual supplier 3D models have been published.** CI **117 automated tests passed** (74 frontend + 43 backend), and the V7 frontend is deployed separately to a publicly accessible **no-commerce** Cloudflare preview, source revision `92d23f38b18a324d5264f07440462c1ae0a7092f`. Real manufacturer product accuracy, physical phone performance and photorealism remain **unverified**. See [V7 implementation and release gates](docs/VISUAL_V7_FIDELITY_AND_QA.md).

## PREVIOUS LIVE DESIGN REVIEW — Visual V6 (no orders or private portfolio photos)

**New visual V6 studio:** https://aquaform-visual-v6-review.adidogroup.workers.dev/

**V6 3D editor:** https://aquaform-visual-v6-review.adidogroup.workers.dev/#designWorkspace

**V6 collection:** https://aquaform-visual-v6-review.adidogroup.workers.dev/collection/

**V6 room planner:** https://aquaform-visual-v6-review.adidogroup.workers.dev/#roomPlannerArea

Stage V6 adds mood-sensitive local underwater backing, small simulated LED/waterline details, adaptive camera framing for furniture families and a voluntary six-sample device check that never uploads metrics. CI **108 tests passed** (65 frontend and 43 backend), with desktop and emulated-mobile 3D screenshots captured from the deployed preview. Actual phone testing and realism matching any manufacturer installation remain unverified. See [V6 technical delivery and QA](docs/VISUAL_V6_ART_DIRECTION_AND_DEVICE_CHECK.md). Commerce is not connected.

## PREVIOUS LIVE DESIGN REVIEW — Visual V5 (no commerce or private photographs)

**Latest V5 design studio:** https://aquaform-visual-v5-review.adidogroup.workers.dev/

**Interactive V5 3D workspace:** https://aquaform-visual-v5-review.adidogroup.workers.dev/#designWorkspace

**V5 collection:** https://aquaform-visual-v5-review.adidogroup.workers.dev/collection/

**V5 opt-in room planner:** https://aquaform-visual-v5-review.adidogroup.workers.dev/#roomPlannerArea

The default design is now a warmer furniture-style walnut cabinet. Four sample plants use three instanced mesh draw calls each instead of individual stem/leaf meshes, and the designer shows local-only render diagnostics. Tests show **60 frontend + 43 backend passing**. Actual low-end Android performance and a rights-approved photoreal asset library remain outstanding. See [V5 polish and QA report](docs/VISUAL_V5_POLISH_AND_QA.md).

## PREVIOUS DESIGN REVIEW — Visual V4 (no transactions or private portfolio photos)

**New independent visual preview:** https://aquaform-visual-v4-review.adidogroup.workers.dev/

**Collection:** https://aquaform-visual-v4-review.adidogroup.workers.dev/collection/

**Interactive 3D editor:** https://aquaform-visual-v4-review.adidogroup.workers.dev/#designWorkspace

**Opt-in room planner:** https://aquaform-visual-v4-review.adidogroup.workers.dev/#roomPlannerArea

This deliberately unindexed but publicly accessible preview contains only conceptual products and editorial visual references. It has **no D1 binding and no functional /api/commerce or /staff routes**. No purchases or customer personal-data collection. The original Stage 4B preview remains intact. See [deploy and viewport QA report](docs/VISUAL_PREVIEW_RELEASE.md). The default Balanced aquarium scene is functional but still stylised, not photographic manufacturer-approved product imagery.

## Previous deployed preview — Stage 4B

https://adido-aquarium-stage4b-preview.adidogroup.workers.dev/

Earlier Stage 4A object-detection preview: https://adido-aquarium-stage4a-preview.adidogroup.workers.dev/

Earlier Stage 3 professional configurator: https://adido-aquarium-stage3-preview.adidogroup.workers.dev/

Previous Stage 2 rendering preview: https://adido-aquarium-stage2-preview.adidogroup.workers.dev/

This preview runs on **Adido Group Cloudflare Workers**. GitHub Actions automatically runs source checks and publishes compiled assets to a private `preview-build` branch. Cloudflare preview deployment is manual; no production orders are being collected. See [Stage 5A commerce architecture and launch gates](docs/COMMERCE_STAGE5A.md), [Stage 4B architecture, evaluation and real runtime QA](docs/AI_STAGE4B.md), [Stage 4A object detection](docs/AI_ROOM_PLANNING_STAGE4.md), [Stage 3 specification](docs/CONFIGURATOR_STAGE3.md), [Stage 2 visuals](docs/VISUAL_REALISM.md), and [the stage tracker](docs/ROADMAP.md).

## Premium visual direction — Stage Visual V1
A separate premium showroom source page now exists at `/collection/` (in a Vite multi-page build), with searchable installation-style references, responsive project details and a deliberate photograph-publication gate. **The supplied 12 photographs and two videos remain private; they are not committed into public static assets or deployed.** The new page shows illustrative fallback art unless an explicitly local development-only review folder is provided. See [Visual V1 design and photo-review protocol](docs/VISUAL_REDESIGN_V1.md).

The currently deployed Cloudflare preview still represents Stage 4B until a new build is reviewed and manually deployed.

## Manufacturing-first 3D — Visual V2
The 3D studio now offers **compact**, **statement**, and **media-wall integrated** architecture templates before aquatic decoration, additional finishes, canopy options, and safe v1/v2 to v3 design-state migration. All sizes/products are conceptual. See [Visual V2 implementation](docs/VISUAL_REDESIGN_V2.md). No public Cloudflare preview claims are made until manual deployment is verified.

## Visual V3 — locally generated rendering improvements
The 3D studio now includes first-party procedural PBR textures for six finish concepts, softer architectural lighting, high-mode local reflections, a more organic fish silhouette and conservative Balanced/Immersive hardware budgets. See [V3 implementation and asset rights](docs/VISUAL_REDESIGN_V3.md). Real Android FPS and high-fidelity licensed assets remain outstanding.

## Visual V4 — connected customer journey
The private collection can hand off any approved editorial **concept ID**, not a photograph, to the Three.js studio. A visitor must explicitly accept the suggested architecture and finish; existing saved designs and aquascapes are not silently overwritten. A five-step mobile journey links curated references, architecture, customisation, the separate opt-in AI room planner and the Stage 5A enquiry area. The commerce summary listens for validated in-memory design changes, so it reflects the current editor. Customer intake remains disabled without independently configured approvals. See [Visual V4 report](docs/VISUAL_REDESIGN_V4.md). There is no new Cloudflare deployment in this source stage.

## Stage 5A — locked-down Cloudflare staging, not accepting customers
Isolated staging D1 `aquaform-commerce-staging` was migrated and verified with a synthetic-only insert/read/delete check. Staging Worker `aquaform-commerce-staging` is bound to the DB but not publicly routed; workers.dev and preview URLs are disabled and the intake and commercial release gates are both false. See [staging verification report](docs/STAGE_5A_STAGING_VERIFICATION.md). Front-end public Stage 4B preview remains untouched.

## Stage 5B — manufacturer catalogue and quote acceptance workflow
An internal role-controlled catalogue, evidence-based external quote issuance, secret-bound quote review and explicit customer response, plus ordered production milestones, have been added in source. **No automatic email/WhatsApp delivery, signed customer contract, public catalogue, manufacturer price agreement or live order/payout has been configured.** D1 migration `0002_manufacturer_orders.sql` is applied to isolated non-public staging; signed staff identity and transaction-level end-to-end verification still remain outstanding. The legacy Stage 5A lifecycle integration test is intentionally excluded from CI because its status shortcuts must now be reworked; do not treat the current suite as end-to-end sign-off. See [Stage 5B implementation and QA gates](docs/COMMERCE_STAGE5B.md).

## Stage 5C — contract-defined commission ledger
Finance may record an **actual written contract rate**, with no default or invented percentage; a manufacturer counterparty must separately approve evidence of identical written terms. Evidence-only customer receipts and refunds produce signed commission entries only after independent manufacturer verification, and documentary external commission transfers are reconciled without initiating payments. The whole private operations flow requires verified roles and both `BUSINESS_APPROVED=true` and `ENABLE_COMMISSION_OPERATIONS=true`; templates set these to **false**. See [Stage 5C implementation, test limitations and compliance gates](docs/COMMERCE_STAGE5C.md). Database migration is verified only on **isolated non-public staging**; real bank, identity, contract and application runtime integration remain **not completed**.

## Stage 5D — operational inbox and communication evidence
The authenticated staff workspace includes a private status dashboard, internal follow-up assignments and five safe **unsent** communication templates. Staff can record externally performed customer contact with evidence; AQUAFORM itself sends **no** email, WhatsApp, SMS or push messages. No tracking beacon or contact analytics were added. Operational writes require `BUSINESS_APPROVED=true` and `ENABLE_OPERATIONS_WRITES=true`, both default off. Schema `0004_operations.sql` was applied to isolated Cloudflare D1 staging alongside 0002/0003, and synthetic smoke records were deleted. The updated Stage 5B–5D commerce modules **have been deployed only to the inaccessible staging Worker**, with all commercial/operational flags false, no workers.dev/preview URL and no public routing. See [Stage 5D report](docs/COMMERCE_STAGE5D.md).

## Production-readiness QA (not launched)
The restored full-route commerce test now covers manufacturer issue, customer decision, documented cash events, refunds, payout evidence and staff operations using real migrations. We fixed a real UUID-refund validation bug, added default-closed tracking and Cloudflare rate-limit binding guards, and blocked issue of expired quotations. All 93 tests passed in [GitHub Actions run 40389466804](https://github.com/matetcho-steven/adido-aquarium-studio/actions/runs/40389466804). The updated private commerce Worker has every business flag false, no public URL and no configured limiter secret. See [exact release and QA gates](docs/PRODUCTION_READINESS_QA_2026_10_26.md).

## Local setup

- Node.js 22.12+ (or newer supported LTS)
- `npm install`
- `npm run dev`
- `npm run check` (TypeScript)
- `npm test` (design model tests)
- `npm run build` (production bundle)

## Product direction

An authentic 3D design **simulator** with game-like interactivity, rather than a standalone game. Hosted within Adido Group infrastructure when production ready.

## Ground rules

- Do not claim that exploratory tank dimensions, glass, fish stocking, filtration or fixtures are safe or available. A qualified manufacturer must validate all final specifications.
- No ordering, payment, customer enquiry intake or commission tracking is live yet. The Stage 5A D1 intake is disabled until consent, security and commercial approvals are in place.
- Any future AI room-photo analysis must clearly explain upload consent, privacy, limits, pricing and retention.
- Do not add assets without checking their model and commercial use licences.
- Keep development and customer data private; never commit credentials.

For implementation notes and the exact stage-by-stage checklist, see [docs/ROADMAP.md](docs/ROADMAP.md).
