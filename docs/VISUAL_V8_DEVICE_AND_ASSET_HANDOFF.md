# AQUAFORM — V8 Real-Device Acceptance & Manufacturer Asset Handoff

**Engineering status:** Source implemented, CI passed, and a separate Cloudflare **V8 visual-only preview is live**. Customer transactions, real media publication, physical-device certification and final approvals remain disabled/outstanding.

**Live V8 review:** https://aquaform-visual-v8-review.adidogroup.workers.dev/  
**3D editor:** https://aquaform-visual-v8-review.adidogroup.workers.dev/#designWorkspace  
**CI verification:** https://github.com/matetcho-steven/adido-aquarium-studio/actions/runs/40427953423 (**79 frontend tests and 46 backend tests; 125 passed**). TypeScript and Vite build passed. Source revision `746c58453c4f16723eace1e537412728ae24c05b`.

### Cloudflare deployment verification

V8 uses separate Worker `aquaform-visual-v8-review`, binding only `VISUAL_ASSETS` KV plus a plain-text manifest selector; no D1, commerce or payment integration. The independent `review/v8-active-manifest` provides the exact 17-file Vite build allowlist; 13 new source-pinned file keys were uploaded and four prior content-identical assets reused after comparing the build MD5 manifest. The existing `review/active-manifest` serving V7 was **not changed**. Live checks returned the correct V8 source commit, health JSON with `commerce=false`, collection/home routes rendered, and `/api/commerce/config` returned HTTP 404. A Cloudflare headless **390×740 emulated-mobile** screenshot showed the 3D aquarium and newly added phone test panel. It is a simulated viewport and **not** a physical phone test.

## What changed

1. `src/scene/touchGestureGate.ts` handles one-pointer drag and two-finger navigation distinctly. A second finger entering while an aquatic asset is being moved now **cancels** the drag, restores its original placement, and returns control to the Three.js OrbitControls for pinch interaction. Pointer cancellation also rolls back instead of changing a saved design. Movement is committed only on the original dragging pointer's successful release.
2. `src/scene/deviceAcceptance.ts` provides a seven-item voluntary, locally recorded phone acceptance checklist covering orbit, pinch, object drag, screen rotation, persistence, quality switching and optional room-planner entry. Supported answers are only *untested, works, needs work*; no inferred physical-device test passes are fabricated.
3. After the already-existing local six-window rendering measurement, the user may download or copy a **plain-text, minimal, anonymous** acceptance report. The report contains manual answers and **aggregate performance figures only**, not an IP address, full user-agent fingerprint, photographs, geolocation, account, customer name, stored designs or phone hardware identifier. Nothing is transmitted, auto-saved or uploaded by the QA feature.
4. The static-only preview Worker supports optional `assetRevisions` aliases **only for compiled `assets/` files** when a publisher first confirms that Git blob content digests are identical. This allows **unchanged** large Vite chunks to reuse previous immutable Cloudflare KV objects. HTML and the build-source stamp must remain bound to the active source revision; invalid aliases fail closed. New manifest activation happens only *after* every referenced KV asset is verified.
5. New regression tests check normal drag/commit, simultaneous-finger cancellation, touch cancellation, empty-space zoom, report confidentiality and the revision-alias static-worker rules. This does not substitute for real hardware.

## Real-phone test procedure

Open the currently approved V8 visual-only review page in a mobile browser. Do **not** use an actual customer or private room photograph. In the 3D workspace:

1. Orbit using one finger on empty space; note unwanted page scroll.
2. Pinch with two fingers, starting near a fish/plant. Confirm the selected decoration does not move to an unintended location.
3. Move a decoration deliberately with one finger; verify that *only* this selection's placement is saved.
4. Rotate portrait↔landscape; ensure the tank stays visible and controls remain usable.
5. Change walnut/marble and compact/media-wall; save a sample design and reload, verifying it persisted (prefer a browser without existing important drafts).
6. Switch Balanced↔Immersive and sample approximate FPS using the voluntary render check. Note overheating/throttling or freezing but **do not interpret headless FPS as hardware FPS**.
7. Open the room planner with an innocuous fictional/mock test image only. Do not use private property photos or submit actual leads.

Mark **Works** or **Needs work** for steps physically performed. Copy/download the report and share it voluntarily for follow-up; do not mark tests as passed from CI.

## Manufacturer asset/reference release prerequisites

**No submitted manufacturer-owned photo, video, customer interior, source scan or asset is approved for this stage.** The present collection is illustrative. Approval should occur in a private contractual system, **not** by uploading private client photographs, property details, signatures, bank records or EXIF into GitHub or a publicly accessible KV namespace.

For each **real** candidate portfolio photo, product texture scan or licensed GLB model, obtain and privately register:
- Unique project / product ID, actual manufacturer responsible, photographer or source rights holder and signed agreement reference.
- Explicit license for the exact intended AQUAFORM deployment hostname, edit/crop use, display duration and required attribution.
- For household interiors, confirmation from the property owner or relevant customer that public interior publication is allowed. If people are identifiable, obtain those people's specific consent or approve an appropriately anonymised variant.
- Provenance verification: original source format, verified SHA-256 hash, any license expiry and approved retention/deletion process.
- Manufacturer-confirmed product family, exact dimensions, allowable glass and cabinet finishes, valid electrical/filtration setups, installation constraints, service area, warranties and limitations.
- Approved quotation and commissioning authority, plus Adido–manufacturer contracts/commission terms for any future transactions.

The existing `src/showcase/assetApproval.ts` model defaults to zero authorised media and rejects unapproved material. A signed record **does not automatically upload or publish a file**; a separate reviewed public build and commercial release is mandatory.

## Release controls still open

Actual real-phone touch/thermal/browser tests; licensed true photorealistic materials and specimen models; manufacturer's signed production specifications; independent privacy and rights documentation; live Cloudflare Access and Turnstile accounts, abuse mitigation, user consent/retention/deletion verification and an authorised commission contract. The locked commerce Worker remains off. Stage V8 does not enable orders, notifications, payments or real customer intake.

## Next user-directed stage

After the source build and V8 non-transacting Cloudflare preview are checked: respond to findings from **actual** phone tests, progress private commercial staging identity/privacy security, and integrate rights-cleared manufacturer visual references **only** once permissions are independently documented.
