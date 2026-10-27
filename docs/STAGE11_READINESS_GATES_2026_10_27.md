# AQUAFORM — Stage 11: Fail-closed Staff Readiness and Write Authority
**27 October 2026**

## What was implemented
1. A shared source-level staff/manufacturer write gate now requires **both** `BUSINESS_APPROVED=true` and `ENABLE_OPERATIONS_WRITES=true`. Previously, the Stage 5A core admin status/quote routes and Stage 5B catalogue/approval/quote-issue/milestone routes were only protected by JWT/role and same-origin checks, without the business release gate. This is a material authorization hardening.
2. New authenticated-only read endpoint: `GET /api/commerce/admin/readiness`. It returns a minimal non-PII/non-secret release snapshot and never reports real customer details, access audience or credentials.
3. A composed private staff dashboard banner shows the read-only state with an accessibility-friendly `aria-live` status. Editing forms are CSS-hidden until readiness returns matching authority. This is **an additional visual guard only**: the server is authoritative and does not trust the browser.
4. `server/stage11-readiness.test.mjs` validates the release gate combinations, all Stage 5B write routes fail before touching D1, permitted read-only catalogue behaviour and assembled staff script syntax.
5. The previous Stage 5B test fixture now explicitly provides the two required business approvals when checking cross-origin rules. Stage 5C finance and Stage 5D operational write gates remain separately enforced and covered by their existing tests.

## Deployment status
This stage is **implemented and tested in GitHub source**. The existing live protected Cloudflare Worker is **not automatically re-deployed** by a GitHub commit: its source is a separately packaged Worker module bundle. Do not claim the new readiness endpoint or dashboard is live until an independently verified, complete Worker deployment has taken place. In the meantime, the existing all-traffic Cloudflare Access policy remains in force.

## Safe rollout
Build a complete multi-module `commerce-worker` payload with all relative imports, compare D1 schema and all existing bindings, run a private candidate smoke test with the same Access protection and zero customer activity, and promote only after CI and authenticated staff page checks. Never weaken Access, enable public customer intake or payment flags to accommodate this source change.

## Remaining product validation
Actual authenticated browser sign-in, phone-scale staff layout, and V8 Android touch/GLB and manufacturer licensing review remain open. Never collect real customer data before explicit commercial approvals.

## Inactive Cloudflare version staged after code verification

GitHub Actions run `40453271570` passed: **79 frontend tests and 66 Node tests (145 total)**, as well as code checks and build. The validated source tree at commit `625c6ae96e42c6e08032241ce877d45352c52bfd` has been uploaded as a **nondeployed** Cloudflare Worker version `a96833b7-131b-4df0-8841-f45a1c053711` with all 13 local ESM modules. The Version Upload API returned success.

Live Cloudflare readback showed the **previous version `7ba0470e-a391-4654-bffa-eb7c539947e8` still receives 100% of traffic** under unchanged deployment `d5862ad6-9fec-4887-bb22-9d6ea058da26`. The `worker`-wide Access policy remains, `workers.dev` is Access-gated, preview URLs disabled, and all six commercial flags are still `false`. This is a candidate upload, **not a production or staging deployment**.

**Important provenance caveat:** The inactive candidate inherited its 17 exact runtime bindings including the historical `STAGING_SOURCE_COMMIT` value used by the currently deployed Worker. Before promoting, create an updated immutable candidate with `STAGING_SOURCE_COMMIT` set to the validated source commit, preserve its D1 ID / Access issuer and audience, and run a full module/response verification. Do not mislabel the inherited stamp as proof of new code deployment. Do not turn on any release feature flags.
