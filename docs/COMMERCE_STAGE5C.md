# AQUAFORM — Stage 5C Commission Contracts and Reconciliation

**Development date:** 26 October 2026  
**Status:** Source implemented. **No agreed rate, signed contract, commission earned, external transfer or automatic payout has been claimed.** Production activation remains blocked.

## Purpose

Track **Adido Group's potentially attributable manufacturer commissions** without assuming the commission rate, who bears taxes, when entitlement arises, settlement rights or how cancellations/refunds are handled. All live rates and contractual triggers must come from an actual signed agreement.

## Delivered software

### 1. Manufacturer-counterparty contract register
- Finance-role user enters an externally documented partner, actual written agreement reference, exact rate in **integer basis points**, effective dates and an owner-side signed evidence reference. There is **no default commission rate**.
- Only the manufacturer-role user may activate a draft after providing evidence of the *same written terms*. A single email address cannot both draft and activate the contract.
- An active, currently effective contract is required for new customer receipt evidence. The migration enforces a single active contract while the business has one partner. Financial records retain the historical contract/rate even if it is retired.
- **Only the explicit contractual basis** `gross_verified_receipts` is implemented. This is the gross sum of externally verified GHS customer payments documented against an accepted quotation; it currently includes components such as quoted delivery/tax charges. If the signed agreement is on a **net** basis or excludes taxes/delivery, **do not activate this workflow**: implement the precise exclusions first.
- Rate is between 1 and 10,000 basis points (0.01–100%). Displayed example percentages in tests are synthetic only, never user-approved commercial terms.

### 2. Payment evidence and staged manufacturer confirmation
- Finance enters a receipt or refund supported by a unique external payment reference and a separate documentary proof.
- A receipt is permitted only against an AQUAFORM enquiry already manually marked accepted and for which manufacturer-approved quote issue was recorded; total recorded receipts cannot exceed the original issued quotation.
- Every refund identifies its **original verified receipt**, preventing unrelated refund claims. Refunds use the **historical contract rate** even when that agreement has later been retired.
- Manufacturer independently checks actual bank/cash movement with further documentary evidence before a pending event produces any ledger amount.
- SQL `batch` ties verification to exactly one immutable ledger entry and audit event. Signed refund ledger entries are negative. Split refunds use **cumulative round-half-up pesewa math** so a full refund reverses exactly the original receipt's commission, rather than leaving rounding residues.
- A receipt-specific optimistic `refund_version` prevents two concurrent verifications from silently computing the same cumulative refund baseline.

### 3. Commission ledger and payout reconciliation
- Immutable event-level ledger: GHS integer minor units; persisted contract reference and exact basis-point rate. No hypothetical quotes generate commission entries.
- Balance dashboard separates documented earnings, externally evidenced confirmed payouts, unconfirmed transfer records, unpaid balance and any refund-related recovery deficit.
- Finance can document an **already-executed external** Adido commission transfer, limited to currently available documented balance. Pending transfers reserve that balance.
- Manufacturer countersigns or verifies transfer evidence. The application **never sends funds or initiates bank/mobile-money transfers**.
- GET and write endpoints require a valid, signed Cloudflare Access identity. Finance and manufacturer role allowlists are separate. **Every write additionally needs both** `BUSINESS_APPROVED=true` and `ENABLE_COMMISSION_OPERATIONS=true` **plus same-origin request**. Both flags default off in Wrangler templates.

### 4. Private operational interface
- The Cloudflare Access staff page now includes a restricted finance/manufacturer panel. Users can review documentary contract terms, submit and approve written agreements, review cash evidence, verify receipts/refunds, review the append-only commission ledger, and record/confirm externally made commission transfers.
- The page writes DOM text via `textContent`; no contact data is placed in URLs, browser localStorage or public analytics.

## Database schema

Migration `server/migrations/0003_commission_ledger.sql` (must run **after** `0001_commerce.sql` and `0002_manufacturer_orders.sql`):
- `commission_agreements`: draft/active/retired immutable commercial rate basis; signed references; one-active contract constraint.
- `verified_payment_events`: pending/verified receipt and refund evidence, original receipt links, manufacturer verification and refund optimistic revision.
- `commission_ledger`: one immutable signed commission line per approved cash event; unique `event_id`.
- `commission_payouts`: pending/confirmed externally evidenced GHS commission transfers.
- `commission_audit`: actor, action, evidence reference and timestamps; separate from enquiry audit FK.

No rates, account numbers, private client records or test payouts have been seeded.

## Integration and QA — limitations not to overlook

- TypeScript/Vite and automated model/route-security tests are part of CI. Test amounts and contract percentages are fictitious.
- **Update 2026-10-26:** The previously excluded Stage 5A legacy lifecycle suite has been replaced by a required full-route 5A–5D SQL migration/Cloudflare Access JWT/Turnstile fixture. It exercises signed-contract activation, exact-UUID receipt/refund evidence, payout reconciliation and operations through production Worker routing. It passes in CI with synthetic only. Actual signed Cloudflare Access identities, real D1 concurrency/race tests, payout idempotency and bank settlement verification are **still outstanding**. See [production-readiness report](PRODUCTION_READINESS_QA_2026_10_26.md).
- **Both 0002 and 0003 were applied to isolated non-public Cloudflare staging D1 on 2026-10-26; runtime staging Worker integration remains unverified**; customer-data collection and commission features are **not exposed**. The existing Cloudflare staging Worker remains locked and the last public website remains the Stage 4B preview.
- Commission payments may be subject to tax, refunds, withholding, chargeback, fees, outside sales and attribution disputes. Those terms are not covered by the generic gross basis; manufacturer and Adido must explicitly agree on the underlying books, cash evidence, audit windows and cancellation treatment.
- This is a documentary business ledger, **not a regulated payment system**, tax engine, audited accounting package or proof of physical bank settlement.

## Production launch gates

Signed contract with exact basis/rate/currency, manufacturer-approved quotation and terms, attribution/lead process, documented privacy/retention and authorized accounts, independent real bank confirmation, staging migrations and tested transaction constraints, dedicated Cloudflare Access and Turnstile, WAF/rate limits, device/accessibility acceptance, and incident/backup procedures.

## Next user-directed stage

**Stage 5D — Notifications, operational oversight and release controls.** Continue coding while preserving the required 5B/5C staging and end-to-end verification debt. Do not automatically enable public intake or commission payouts.
