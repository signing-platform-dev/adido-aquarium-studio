# AQUAFORM — Post-Stage-37 acceptance and remediation checkpoint
**27 October 2026 · private-source QA; no deployment and no GitHub Actions execution.**

This checkpoint continues real quality and security work **after** the original 37-stage roadmap. It does not create a new numbered development stage or mean that the project is ready for launch.

## Implemented and committed

**Customer-data intake privacy gate tightened.** `server/commerce-worker.mjs` now requires the configured final published privacy URL to be **HTTPS and on the same approved public origin** as the customer intake endpoint, with a non-root page path and no credentials/query/fragment. Previously any unrelated HTTPS origin could be configured. In a genuine launch this still requires separately validated content, responsible business information and legal signoff; a URL alone does not prove legal adequacy.

**New regression coverage.** `server/intake-privacy-acceptance.test.mjs` checks success for a fully synthetic allowed configuration and denial of malicious/malformed/foreign privacy policy links, cross-origin requests, disabled business/intake flags, absent Turnstile and absent abuse-control bindings. Test is registered in `package.json`'s Node suite and required in the runnerless source audit; the isolated test fixture list was updated accordingly.

## Verifications actually executed

1. The **latest connected GitHub source** for nine JS/JSON files was fetched and 40 isolated JavaScript assertions **executed successfully** in an independent V8 isolate. Covered: least-privilege staff/manufacturer/finance case projections; JWT lifetime validity; strict quote date and nonbinding human-review eligibility; issued quote and milestone bounds; stale manual dispatch rejection; finance sums/deficits/evidence flags; NO-GO decision with absent or invalid evidence; and presence of the tightened same-origin privacy gate and registered tests. **40/40 passed**. This is **not** the full Node/Vitest/TypeScript/Vite suite, and the new Node test itself has not been executed.
2. Connected Cloudflare **read-only** API checks confirmed `aquaform-commerce-staging` worker subdomain and preview URLs are disabled and all six commerce toggles remain `false`. The active public visual V15 uses a KV asset binding, not commerce D1.
3. A separate **read-only D1 schema query** returned the expected 11 named tables from the original commerce, manufacturer orders, commission and operations migrations. No schema changes were attempted.
4. Aggregate **read-only D1 counts**: zero enquiries, zero commission ledger rows, zero commission agreements, zero production milestones and zero communication records in the isolated staging D1 at check time. No customer records were opened, created or modified.
5. All nine repository GitHub Actions workflow files remain `workflow_dispatch` only, preserving the zero-runner-minute strategy. New direct GitHub Contents API commits used `[skip ci]`. No Actions dispatch, release upload or Cloudflare setting mutation occurred.

## Remaining hard release blockers
- Full clean checkout, dependency install and **actual** `npm run qa:runnerless`, `npm run qa:offline` (TypeScript, all Node tests including SQLite, Vitest and Vite build).
- Real desktop/tablet/Android browser journeys; hardware GPU/memory/gesture/AR-photo and ML downloads; keyboard and screen reader acceptance; defect fixing.
- A reviewable, immutable **new** visual build/manifest and independent readback (V15 is unchanged).
- Manufacturer image/model rights, engineering/structural signoff and approval of truthful product specifications.
- Final signed manufacturer agreement, genuine customer support information, final legal privacy notice and retention rules.
- Production Access/Turnstile/WAF/rate limits, D1 backups/restores, concurrency tests, independent security assessment, written finance settlement rules and external bank reconciliation.
- Separate owner approval to activate any commercial features.

**Current independent decision: NO-GO for new public V16+ or commerce release.** Continue QA/remediation without prematurely activating features.
