# AQUAFORM Stage 5B — Manufacturer Catalogue, Quote Issue & Order Workflow

**26 October 2026 · implementation status: SOURCE DELIVERED; NOT PUBLIC OR PRODUCTION-ACTIVE.**

## Delivered in GitHub

**Internal manufacturer catalogue** (`catalogue_products`):
- Manufacturer-role accounts can add draft item references with architectural family, name, description and actual specification text.
- Only an independently authenticated manufacturer-role account can approve a draft with documented approval evidence and an explicit feasibility confirmation.
- These are **internal records only**, not a verified public product listing, stock/price feed or automatically available manufacturing offering.
- No prices, sizes, materials, photographs or product permissions have been invented.

**Quote issue and private customer decision** (`quote_deliveries` + `customer_decisions`):
- Existing Stage 5A quotation drafts require manufacturer approval.
- A staff user must explicitly record a genuine **external** delivery channel (email, WhatsApp, in person or other) and documentary reference; the application **does not send** an email or message.
- D1 transactionally moves the enquiry to **quoted** and freezes a SHA-256 fingerprint of the issued quote. Old direct `status=quoted` shortcuts are blocked.
- Customer may retrieve the **issued and approved** quote with the original private receipt ticket/key, on the same origin. No contact information is returned.
- Customer may explicitly request acceptance review or decline by acknowledging the **exact** quote fingerprint. Duplicate/conflicting decisions are rejected; expired quotes cannot be accepted.
- A receipt token is **bearer authorisation**, not independent personal identity verification or a signed contract. Staff must still check identity/evidence before marking an enquiry `accepted`. No automatic order, payment, inventory reservation or manufacturer obligation arises.

**Production milestone history** (`production_milestones`):
- Staff can record sequential materials reviewed → fabrication started → quality review → ready for handover → handover recorded, with documentary reference and actor/time.
- Milestones require prior staff-reviewed customer acceptance and are not automatically interpreted as real-world proof of completed work.
- The existing secure Cloudflare Access staff dashboard gains manufacturer catalogue forms, explicit quote issue recording, response history and milestone records.

## API routes

All admin routes require verified Cloudflare Access JWT and role allowlist; admin writes require same-origin requests.

| Route | Access | Meaning |
| --- | --- | --- |
| GET/POST `/api/commerce/admin/catalogue` | Staff read / manufacturer draft write | Internal catalogue |
| POST `/api/commerce/admin/catalogue/:sku/approve` | Manufacturer | Documentary manufacturer authorisation |
| POST `/api/commerce/admin/requests/:ticket/issue` | Staff | Record actual external quote delivery |
| GET `/api/commerce/admin/requests/:ticket/decision` | Staff/manufacturer | Customer receipt response |
| GET/POST `/api/commerce/admin/requests/:ticket/milestones` | Staff read / staff write | Production record |
| POST `/api/commerce/customer/quote` | Private receipt + same origin | Released quotation only |
| POST `/api/commerce/customer/decision` | Private receipt + exact quote hash | Accept-review or decline receipt |

## Database migration

`server/migrations/0002_manufacturer_orders.sql` creates four linked tables and indexes. **This migration WAS successfully applied to isolated non-public Cloudflare D1 staging on 2026-10-26.** Do **not** enable or expose new endpoints to customers before migration, role verification and test data cleanup. Existing Stage 5A staging Worker stays unpublicised and intake disabled.

## Testing and known regression gap

Automated checks include pure Stage 5B business-rule tests, unauthenticated/cross-origin HTTP rejections, HTML dashboard syntax/controls, 53 existing frontend tests, Stage 5A model rules, TypeScript and Vite compilation.

**Important:** The old `server/commerce-integration.test.mjs` was written against Stage 5A's legacy direct `reviewing → quoted → accepted` flow. Stage 5B intentionally forbids this bypass. It remains in the repo and can be invoked with `npm run test:legacy-5a`, but is **not** in the main CI test list because its assertions are now obsolete. This is a known testing gap, **not** evidence that a fully updated D1-backed end-to-end workflow passes. The complete Stage 5B transactional D1/Access/Turnstile lifecycle must be retested before launch.

## Activation blockers

Manufacturer-signed catalogue and price references; documented rights and agreements; actual catalogue input; verified customer communications; data retention/deletion handling; access configuration, Turnstile and rate limits; independent staging SQL migration, audit and transaction tests; actual phone/desktop acceptance; explicit approval from owner/manufacturer. All remain outstanding.

## Next development stage

Stage **5C — Contract-defined commission ledger**, source-only until signed payout basis and real manufacturer transaction evidence exist. Separately, the Stage 5B QA and staging migration gates remain open and must be satisfied before production activation.
