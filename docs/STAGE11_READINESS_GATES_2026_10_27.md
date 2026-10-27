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
