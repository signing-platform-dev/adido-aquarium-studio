# AQUAFORM Stage 5A — Commerce Handoff (26 October 2026)

## Status: implemented in source, not activated for customers

The premium aquarium studio now includes real foundations for the customer-to-manufacturer process. Stage 5A includes a responsive quotation enquiry form, explicit consent, an opt-in Cloudflare Turnstile verification, server-side v2 aquarium design validation, a Cloudflare D1 enquiry table, a secure private status receipt, and a staff-only operations dashboard.

The Cloudflare Worker verifies Cloudflare Access RS256 JWT signatures, issuer, audience, expiry and email-role allowlists. Authorised staff can review an enquiry, draft GHS quotations using integer pesewa arithmetic, and change permitted statuses. A separately authorised manufacturer identity must approve the specific draft before staff can mark a quote prepared. Staff changes are audit logged, and revision checks prevent stale updates.

**A request is not an order. A draft is not a manufacturer-approved price. Approval is not delivery. The studio does not verify physical suitability.**

## Files and responsibilities

- src/commerce/stage5.ts and stage5.css — browser form, consent, tracking, mobile UI.
- server/commerce-model.mjs — input validation, status machine and money rules.
- server/commerce-worker.mjs — Worker HTTP API, Turnstile, Cloudflare Access and D1.
- server/staff-page.mjs — private HTML staff desk.
- server/migrations/0001_commerce.sql — enquiries and audit schema.
- server/wrangler.example.jsonc — fail-closed configuration template.
- deploy/cloudflare/commerce-routing.js — same-origin commerce Worker service-binding fragment.
- server/commerce-model.test.mjs — Node regression checks.

## Actual API contract

| Endpoint | Methods | Permission | Function |
| --- | --- | --- | --- |
| /api/commerce/config | GET | Public | Whether intake is truly ready |
| /api/commerce/requests | POST | Same origin + Turnstile + consent | Send one unpriced request |
| /api/commerce/track | POST | Same origin + receipt secret | Status only; no customer details |
| /staff | GET | Verified Cloudflare Access | Private staff desk |
| /api/commerce/admin/me | GET | Verified staff | Role identity |
| /api/commerce/admin/requests | GET | Verified staff | Recent enquiries |
| /api/commerce/admin/requests/:ticket | GET | Verified staff | Private enquiry details |
| /api/commerce/admin/requests/:ticket/status | POST | Staff role | Permitted status transition |
| /api/commerce/admin/requests/:ticket/quote | POST | Staff role | Draft GHS quotation |
| /api/commerce/admin/requests/:ticket/approve | POST | Manufacturer role | Approve exact draft |

The path /staff and all admin APIs must also be protected by a Cloudflare Access application on the chosen hostname.

## Required activation gates — NOT performed

1. Get an explicit business agreement defining data ownership, approved public business contact, manufacturer quotation and structural responsibility, privacy notice, retention/deletion policies, and actual products. Don't invent these.
2. In the correct Adido Group Cloudflare account create a D1 database named aquaform-commerce, record its UUID securely, and apply the migration to *staging first*. CLI example after selecting the right account: npx wrangler d1 execute aquaform-commerce --remote --file=server/migrations/0001_commerce.sql.
3. Copy server/wrangler.example.jsonc to a private server/wrangler.jsonc, replace the placeholder database UUID, privacy URL, Turnstile public sitekey, expected verified hostname, Access team domain/AUD, and separate staff/manufacturer account allowlists. Set the Turnstile secret with npx wrangler secret put TURNSTILE_SECRET --config server/wrangler.jsonc. Never commit credentials.
4. Configure Cloudflare Access to protect /staff and /api/commerce/admin/* and separately verify each manufacturer approver. Keep ENABLE_REQUEST_INTAKE=false.
5. Deploy the commerce Worker as a separate Cloudflare Worker. Attach a service binding named COMMERCE to the existing 3D studio/model Worker, and run handleCommerceRoute(request,env) **before** its static asset handler. This preserves one same-origin customer experience. If not integrated, the form stays disabled. Do not attach staging to production D1.
6. Test real D1 migration, Turnstile, staff JWT, manufacturer-only approval, mobile behavior, rate limits and private tracking. Put in place database backup and customer deletion/retention requests. Only turn intake on after QA and business approval.

### Privacy boundaries

The room photograph and depth output are **not sent** with an enquiry. Only the current aquarium design and customer-provided contact/location/note go to D1 after explicit consent. A tracking token is returned to the customer; only its SHA-256 digest is persisted. The form does not cache customer details in localStorage.

The system does not yet offer an automated deletion mechanism or customer email notifications. Establish an actual privacy request process before launching.

### Status progression

new → reviewing → quoted → accepted → in_production → ready → completed, with limited explicit closure reasons. A quote cannot be marked prepared without a verified manufacturer approval. A recorded customer acceptance requires evidence; **the system does not independently verify that evidence**.

### Tests and known limitations

npm test executes existing Vitest tests plus Node commerce regression tests. npm run check and npm run build verify browser integration. These are source-level checks, not evidence of a live D1 deployment or a production security assessment.


## 2026-10-26: verified Cloudflare staging (strictly non-public)

An **isolated** D1 database named `aquaform-commerce-staging` now exists in the connected Cloudflare account, with the 0001 migration applied and both tables verified. A synthetic insert/read/delete smoke test left zero records. A dedicated `aquaform-commerce-staging` Worker is bound to that database but has **no public route or workers.dev/preview URLs** and both release flags off; no customer intake is possible. Real SQLite-backed application-level tests exercise the complete mocked Cloudflare Access / Turnstile enquiry-to-approval process. See [Cloudflare staging verification](STAGE_5A_STAGING_VERIFICATION.md). The existing public aquarium Worker was not modified.

This is a **deployment of locked-down backend infrastructure**, not customer-facing Cloudflare integration. Access, origin, privacy, retention, maker authorisation and rate-limit gates must be explicitly approved before any public intake.

### Next: Stage 5B

Manufacturer-signed catalogue and real pricing, customer quote delivery, order milestones, commission-agreement ledger and reconciliation, privacy deletion/retention automation, security/performance checks, physical-device QA and production launch. There is no invented inventory, payment route or commission rate.
