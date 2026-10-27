# AQUAFORM — Stages 34 and 35: Tracking, Delivery Evidence & Financial Reconciliation
**Source checkpoint: 27 October 2026. No live commercial launch or customer data intake.**

## Stage 34 — manufacturer/evidence-based customer progress
Committed source: `server/customer-tracking-stage34.mjs`, `server/commerce-worker.mjs`, `server/commerce-stage5d.mjs`, `src/commerce/stage5.ts`.

- The private receipt-holder tracking POST now retrieves its status with a **LEFT JOIN to manually recorded quotation delivery**, rather than marking a merely manufacturer-approved but *unissued* draft as ready. Only a truly issued quote in a suitable lifecycle state is shown as available.
- After explicitly acknowledged acceptance, only the **latest enum-coded, staff-recorded production milestone** is returned. The public response excludes documentary evidence, customer contact data, notes, internal staff identities, payout details and delivery references. Milestone language warns that staff recording is **not external physical delivery certification**; no automatic shipment or courier integration is added.
- The tracking UI shows status, a factual milestone when present, and receipt-protected quotation review only if the backend says a manually issued quotation is available. It never offers online payment, stock allocation or guaranteed delivery dates.
- A manual communication draft can no longer be marked as externally delivered when the enquiry status or revision has changed since preparation. It must be reviewed again instead. There is still **no email, WhatsApp, SMS or push sender** inside the application.
- Tests: `server/customer-tracking-stage34.test.mjs`; added stale-draft rejection assertion to `server/commerce-stage5d.test.mjs` and real-SQL/JWT synthetic tracking checks to `server/commerce-integration.test.mjs`.

## Stage 35 — commission/refund reconciliation safety
Committed source: `server/reconciliation-stage35.mjs`, `server/commerce-stage5c.mjs`, `server/staff-page-stage5c.mjs`.

- Finance/manufacturer-protected **read-only aggregate** route `GET /api/commerce/admin/commissions/reconciliation` reports documented GHS accrued/paid/reserved amounts, evidence still awaiting review, matching ledger gaps, outstanding payout countersignatures and recovery deficits.
- The finance dashboard now shows a restrained reconciliation status. **Internal balancing is not bank settlement confirmation, signed contractual entitlement, approved tax treatment or actual payment.** The software still cannot transfer money.
- A concurrent finance evidence insertion now re-checks **receipt amount versus the issued quote** and **refund amount versus the original verified receipt** inside conditional SQLite/D1 `INSERT ... SELECT ... WHERE EXISTS` statements. A failed predicate yields a 409 conflict instead of recording an over-limit proof after a stale preflight SELECT. The pre-existing distinct finance/manufacturer verifier checks, unique external payment references, historical agreement rate for refunds, optimistic refund verification and immutable evidence-ledger design remain in place.
- No actual manufacturer commission rate or contractual term is populated or assumed.
- Tests: `server/reconciliation-stage35.test.mjs`; extended end-to-end `server/commerce-integration.test.mjs` to inspect protected aggregate reconciliation with synthetic evidence. Both new test modules are included in `package.json`'s mandatory Node test list.

## No-GitHub-Actions workaround and tests
**GitHub Actions usage: zero.** All files were created/updated through the connected **GitHub Contents API**, with `[skip ci]` commits. This allows iterative implementation while GitHub-hosted CI minutes are unavailable; it is not a substitute for integration verification.

**Actually verified:** Six isolated execution/source checks on source read back from the private GitHub repository passed, covering stage-34 tracking and stale manual dispatch, stage-35 reconciliation calculations, conditional SQL wiring, finance-panel inline JavaScript parsing and test-suite registration. Separately, six representative conditional receipt/refund SQLite `INSERT` exercises passed in a local standalone Python SQLite runtime with synthetic rows and capped quote/receipt amounts. The isolated SQL exercises are not a full concurrent D1 test.

**Still not executed:** complete `npm run check`, `npm test` including the required real-SQL D1-compatible fixture, production Vite build, authenticated live Cloudflare Access/Turnstile requests, controlled D1 concurrency soak test, actual bank document verification, real phone/desktop browser acceptance. New changes are committed **but not deployed** to the locked Cloudflare Worker or public preview.

**Cloudflare read-only safety check, Oct 27:** Commerce staging Worker `aquaform-commerce-staging` has workers.dev **disabled**, preview subdomains **disabled**, and all six relevant launch flags read **false**: `BUSINESS_APPROVED`, `ENABLE_REQUEST_INTAKE`, `ENABLE_CUSTOMER_TRACKING`, `ENABLE_CUSTOMER_QUOTE_PORTAL`, `ENABLE_OPERATIONS_WRITES` and `ENABLE_COMMISSION_OPERATIONS`. The D1 staging binding still exists. **No Cloudflare settings changed.** Existing public visual review remains V15.

## Next user `Continue`: Stages 36 & 37 together
Stage 36 is a full codebase and browser/device QA/security/pilot release gate; Stage 37 is controlled launch readiness, with an explicit **GO/NO-GO** assessment. Neither stage should publicly activate sales without tested approvals. **Two numbered stages remain**; manufacturer rights, actual engineering documents, signed agreements, legally reviewed privacy, production security and whole-system tests remain separate owner-controlled launch blockers.
