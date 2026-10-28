# AQUAFORM — premium showroom pivot, V18 actual preview
**28 October 2026 | Review Worker: `aquaform-showroom-v18-review` | New deployed website: https://aquaform-showroom-v18-review.adidogroup.workers.dev/**

## Product direction approved
AQUAFORM is now a **premium aquarium inspiration and manufacturer-discussion showroom**, not primarily a customer-directed aquarium-building game. A polished photo-led journey and simple choices matter more than numerous 3D placements or complex AI flows. The original Three.js configurator and AI room planner remain preserved in the separate earlier source/project, but are **not the main sales journey** of the new preview.

### Visual system across every preview page
- Primary backgrounds: soft **ivory** (#f6f3ed), pale stone (#ebe8df), warm white (#fbfaf7).
- Contrast: midnight navy (#0a1624), dark slate/blue and oceanic lighting photographs.
- Accent: muted coral (#d58a64) and restrained sand/gold (#d9af72).
- Green/sage (#768b83) is a rare supporting accent, never a large full-width brand section.
- Editorial serif (Playfair Display), practical sans-serif (DM Sans), generous whitespace, clear CTAs.
- Real, credited aquarium photos instead of cartoon aquarium drawings. They are third-party visual examples, **not AQUAFORM manufacturer work or available inventory**. Photos are subject to their named Wikimedia licenses and sources, with attribution at `/credits/`.

### Actual code deployed
`deploy/cloudflare/aquaform-showroom-v18-worker.js`: a standalone **50,856-byte** Worker module containing the preview's HTML, CSS, and JS. Seven linked pages: `/`, `/collection/`, `/experience/`, `/about/`, `/consultation/`, `/privacy/`, `/credits/`. Mobile and desktop responsive navigation, active-page links, collection filtering, local-only concept brief copy/download, and optional illustrative genuine WebGL Three.js 3D tank (external ESM import with image fallback) are included.

This is a **separate new prototype implementation** so the user can view the design immediately and choose a direction. It is *not yet* a Vite rebuild of the legacy AQUAFORM repo, and does *not* make the old V15 site adopt the new theme. Next integration should port this established showroom system into the canonical Vite app, preserving old advanced functions off the primary customer journey, after visual acceptance.

### Deployment, verification and safety
- New Cloudflare script `aquaform-showroom-v18-review` uploaded successfully via authenticated Cloudflare API on 28 October 2026 and its `adidogroup.workers.dev` subdomain enabled. The old `aquaform-visual-v15-review` Worker and separate private `aquaform-commerce-staging` Worker were not modified.
- The new worker is GET/HEAD only with `noindex`, a restrictive content security policy, no database/secrets/analytics/business writes, no customer orders/payments or personal data intake.
- Live external page retrieval confirmed successful HTML content, page title, linked navigation and image references for `/`, `/collection/`, `/experience/`, `/privacy/`, and `/consultation/`. The homepage routes and working read-only brief interface were inspected through page extraction; an in-browser hands-on WebGL/Chrome/Android interaction audit has not been independently completed yet.
- JavaScript Worker module and browser viewer script syntax were checked separately in a V8 parser (the latter with its ESM import line temporarily omitted for function-level syntax parsing). This is not a full browser runtime verification.
- **Zero GitHub Actions minutes or workflow dispatches used.**
- If photos fail to load or the CDN module is blocked by client policies, the real-photo gallery may be degraded and the viewer falls back to a still image; do not claim physically realistic CAD. The model does not reproduce the user's original private videos.
- Cloudflare review link is public/unindexed; do not add private manufacturer work until publication rights are confirmed.

### User acceptance questions
Evaluate on phone and desktop: (1) whether ivory/navy/coral is preferable to the green brand, (2) whether the homepage photography feels genuinely high end, (3) whether collection/3D navigation is effortless, and (4) whether the simple pre-made 3D viewer is useful or should be de-emphasized further. Follow real browser feedback before promoting to the canonical site.

### Rollback
The previous V15 preview remains available at https://aquaform-visual-v15-review.adidogroup.workers.dev/ and is unchanged. This new review Worker can be taken offline separately if necessary. Do not enable commerce based on acceptance of the design.
