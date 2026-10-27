# AQUAFORM — Stages 26 and 27, 27 October 2026

## Stage 26: Manufacturer evidence foundation

Implemented source-only product-specification review, strict date validation, photo/video consent checks, and independent media/product publication gates. The repository now includes private-media ID inventory, structured technical-evidence references, and tests.

**Actual manufacturer approvals are still outstanding.** There are twelve reference photos, two reference videos, zero cleared public manufacturer assets, and zero reviewed public technical product records. No image/video bytes or confidential agreements were committed. No real product size, safety rating, model availability, price, or warranty has been invented.

Before actual supplier publication, independently verify source ownership, licence scope, customer/property and identifiable-person consent, attribution, file hashes, approved manufacturer technical specifications and written quotation authority. Publish only after an explicitly reviewed, separately compiled release.

Code: `src/showcase/assetApproval.ts`, `src/showcase/mediaInventoryV26.ts`, `src/showcase/manufacturerSpecifications.ts`, `src/showcase/mediaPublicationV26.ts`.
Tests: `tests/manufacturer-stage26-readiness.test.ts`, `tests/manufacturer-stage26-publication.test.ts`.

## Stage 27: Premium showroom

Added an interactive architecture guide, responsive illustrated concept cards, curated/name sorting, search, filters, empty-state recovery, and a private, ephemeral two-concept comparison with direct inspiration links to the 3D studio. Public collection remains explicitly conceptual; only authored illustrations are shown. No commercial forms or publishing privileges were enabled.

Code: `src/showcase/experienceV27.ts`, `src/showcase/main.ts`, `src/showcase/styles.css`.
Tests: `tests/showroom-stage27-comparison.test.ts`.

## Verification boundary

Changes have been committed to the connected private GitHub repository. Isolated source-derived checks confirmed the nine concept records, twelve image references, sorting, browsing, two-selection cap, strict rights-expiry validation, and default-deny product release behaviour. The full Vite/TypeScript/Vitest build, real-browser interactions and physical Android testing were not run in this stage and must not be reported as passed.

No GitHub Actions were triggered. The existing public V15 static-only preview is unchanged, and protected commerce is not launched. The source is not a new deployed public preview.

The next two stages are **28 and 29** (professional configurator and AI room-planner refinement). Ten numbered stages remain after this checkpoint; external supplier approvals and end-to-end tests remain separate release gates.
