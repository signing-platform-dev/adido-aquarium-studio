# AQUAFORM — Stage 14, Visual V9 Release
**Date: 27 October 2026**

## Published visual-only preview
- Public 3D aquarium studio: **https://aquaform-visual-v9-review.adidogroup.workers.dev/**
- Design workspace: https://aquaform-visual-v9-review.adidogroup.workers.dev/#designWorkspace
- Collection: https://aquaform-visual-v9-review.adidogroup.workers.dev/collection/
- Build source: https://aquaform-visual-v9-review.adidogroup.workers.dev/build-source.json

V9 incorporates the Stage 13 **offline, JSON manufacturer review packet**. Under **Prepare a design brief**, users can **Download review pack (JSON, offline)**. This is an offline export of a validated AQUAFORM V3 design concept with dimensions, family, canopy, decoration placements, equipment preferences and a nonbinding manual-review disclaimer. It is not a live enquiry, final quote, product approval or product listing. It does not contain customer contact information, room photos, price quotes or payment information. The visible UI is clearly marked as Visual V9.

## Deployment identity and isolation
- Published compiled GitHub `preview-build` assets from **source commit `7001e5ba3592e26ddf848bd77ab902594be69abe`**. The staging build changed only the V9 label/privacy language after Stage 13's validated core offline exporter.
- Created separate Cloudflare Worker `aquaform-visual-v9-review`, binding **only** `VISUAL_ASSETS` KV namespace and `VISUAL_MANIFEST_KEY=review/v9-active-manifest`.
- Validated all **17** immutable Vite build objects against the actual Git blob SHA-1 digests and UTF-8 byte sizes. Uploaded **12 new** revision-scoped KV assets, reused **5** previously published immutable chunks **only after exact content comparison**.
- The independent V9 manifest has `revision=7001e5ba3592e26ddf848bd77ab902594be69abe` and a five-item immutable alias allowlist. **The existing V8 manifest, V8 Worker, V7 manifest and private commerce Worker were not changed.**
- Enabled `workers.dev` for this separate **public visual-only** Worker, with preview URLs disabled. The Worker denies `/api/*` and `/staff`, returns read-only HTTP 405 for non-GET/HEAD, and has no D1, payments, orders, customer storage or outbound messaging bindings.

## Independent post-publication checks
A live JavaScript-rendered fetch of the V9 site showed the 3D studio heading, the correct Visual V9 wording, functioning collection text and revision-specific JS references. `/_review/health` returned `commerce=false`, `backend=false`, `notifications=false`, `mediaPublication=false`. `/build-source.json` returned the pinned source SHA. `/api/commerce/config` and `/staff` returned 404, not a commerce or staff page. The compiled JS contains the new V9 label, offline review pack control, local download filename and non-submission confirmation.

CI for source `7001e5ba3592e26ddf848bd77ab902594be69abe`: GitHub run `40456501142`, **83 Vitest + 69 Node = 152 tests passed**, TypeScript and Vite build passed.

Stage 14 adds `deploy/cloudflare/visual-v9-smoke.mjs`, a safe GET/HEAD-only live regression check which verifies the exact pinned source, basic frontend assets, noindex, visual-only health and forbidden commerce routes. The workflow `.github/workflows/visual-v9-smoke.yml` runs on main pushes and is manually dispatchable.

## Open quality and governance gates
**Not certified or yet verified:** an actual person's click-to-JSON-download journey, Android/iOS physical GPU/touch performance, real photo/GLB manufacturer rights, genuine photo-real material fidelity, manufacturer dimensions/warranties, real administrator Cloudflare Access login, or a production-ready quote/payment service. The V8 device checklist is still explicitly labelled V8 because it tests the earlier interaction baseline; this does not imply V9 phone QA passed. All customer-facing form submits remain locked.

## Next
Review V9 on an actual phone, test the offline JSON download and reimport locally without identity data, inspect aquascape visuals and material fidelity, and collect approval-cleared manufacturer references before introducing real photos or models. For eventual quotation bridging, implement a separate explicit consenting public service after business and privacy approval; never send the offline design packet to the protected staff Worker automatically.
