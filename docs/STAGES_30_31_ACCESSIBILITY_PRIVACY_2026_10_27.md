# AQUAFORM — Stages 30 and 31
**Source checkpoint: 27 October 2026. Visual V15 is still the last independently reviewed live Cloudflare preview.**

## Stage 30 — Information architecture, accessibility, SEO hygiene and usability
- Added keyboard-visible **skip to main** links for both the studio and the collection, named main landmarks, stronger focus styles, wrapped mobile navigation and reduced-motion-safe section navigation.
- Replaced an overpromising studio header label with **Enquiry status** and a prominent non-commercial preview badge.
- Improved the design-brief dialog's focus lifecycle: opening remembers the originating control; Tab and Shift+Tab remain inside the dialog; Escape and close restore keyboard focus.
- Updated both static page descriptions to accurately say the experience is conceptual. All static review pages and the Worker **retain noindex**. A real SEO launch, with approved domain, canonical URLs, robots/sitemap and structured data, is **deliberately NOT enabled** while product claims, rights, business identity and actual content remain unapproved.
- Added an explicit preconnect for the showroom font origin. The existing browser-local AI lazy loading and adaptive WebGL pixel/frame budgets remain intact. No new runtime library, tracking script or remote media download was added.

Source: `src/main.ts`, `src/showcase/main.ts`, `src/styles.css`, `src/showcase/styles.css`, `index.html`, `collection/index.html`.
Tests committed: `tests/seo-accessibility-stage30.test.ts`.

## Stage 31 — Privacy notice readiness, local-data controls and business approvals
- Created an actual third static Vite page, `/privacy/`, headed **Privacy and your choices**. It describes the current non-commercial preview, site-local design storage, room-photo canvas processing, optional AI model downloads, third-party font/model connections and optional WhatsApp sharing. It does **not** purport to be a final approved legal policy.
- Added a purposeful, confirmed local draft-erasure action limited to the current website origin's AQUAFORM saved design and concept-gallery storage keys. It **does not** remove separate downloaded files, shared links, model caches, hosting logs or future customer database entries.
- Existing studio tabs now react to a primary draft being deleted in another tab and clear the in-memory preview **without immediately recreating the deleted key**.
- Added confirmation before opening WhatsApp with a user's design brief.
- Extended the Vite multi-page build, standalone no-commerce Cloudflare Worker route and zero-Actions immutable-KV release-plan validation to include the new privacy page. The /privacy route is GET/HEAD only and inherits noindex/anti-framing protections; the other restricted backend routes still return 404 in a visual-only Worker.
- Added `docs/STAGE31_PRIVACY_AND_LEGAL_LAUNCH_GATES.md` detailing the required externally verified controller/business identity, final privacy/consumer legal review, retention/deletion records, vendor/partner data rights, commercial permissions, security, support contacts and contract signatures. **None of these approvals was invented or treated as complete.**

Source: `privacy/index.html`, `src/privacy/main.ts`, `src/privacy/styles.css`, `src/state/localData.ts`, `vite.config.ts`, `deploy/cloudflare/visual-review-worker.js`, `scripts/prepare-direct-release.mjs`.
Tests committed: `tests/privacy-local-stage31.test.ts`, updates to `deploy/cloudflare/visual-review-worker.test.mjs` and `scripts/prepare-direct-release.test.mjs`.

## Test status and release boundary
Source changes are committed and subject to pure-source review. **Do not report a full TypeScript/Vitest/Node test suite, production Vite build, screenshot acceptance or real Android QA as passing until executed in a fully authenticated checkout**. Existing GitHub Actions remain manual-only because the owner's minutes are exhausted. No GitHub Actions jobs were started and no Cloudflare Worker/manifest was deployed for these stages.

**Next two stages: 32 and 33** — private backend security/auth/database hardening and controlled manufacturer-reviewed customer quotation flow, still locked until the separate approvals are complete.

Remaining numbered stages after this checkpoint: **32–37 (6 stages, 3 rounds of Continue)**. Supplier assets, contract/legal approvals, full automated tests and real device verification remain additional acceptance gates.
