# AQUAFORM — Stage 5A Cloudflare Verification & Isolated Staging (26 October 2026)

## Verified staging resources (not public)
- Cloudflare account: the connected account containing the existing Adido Aquarium Workers.
- Database: `aquaform-commerce-staging` (D1), ID `804610a4-dcda-4c9d-9215-126673801993`.
- Worker: `aquaform-commerce-staging`, with `DB` bound exclusively to the staging database.
- Worker subdomain: **disabled**; preview URLs: **disabled**. **No public route or site service binding** was added. This is *not* a customer-accessible deployment.
- `ENABLE_REQUEST_INTAKE=false`; `BUSINESS_APPROVED=false`; Access, site origin, Turnstile and privacy bindings empty. Customer PII collection fails closed.
- Applied `server/migrations/0001_commerce.sql` remotely to staging. Verified `enquiries` and `audit_log` exist and are initially empty.
- Ran a **synthetic-only remote D1 smoke test** inserting a test ticket, an associated audit event, reading them both, then deleting both. Verified both tables returned to **0 records**. No real customer details, manufacturer approvals or prices were used.

## Verified application source
- Node 22 integration suite uses a real in-memory SQLite engine and a D1-compatible adapter: exercises a synthetic v3 enquiry, required consent, Turnstile hostname verification, sha256 receipt/secret-based status lookups, signed Cloudflare Access JWT validation through an isolated JWKS fixture, separated staff/manufacturer roles, GHS minor unit draft calculation, actual manufacturer approval state transition, stale revision rejection, acceptance evidence and audit records.
- Additional gates require both `ENABLE_REQUEST_INTAKE=true` **and independently controlled** `BUSINESS_APPROVED=true`, an exact HTTPS public site origin, Turnstile hostname match, working D1, verified privacy URL, Turnstile sitekey and secret.
- Staff update endpoints reject cross-origin writes. JSON request parsing is bounded by **raw bytes**, rather than trusting content length or allocating unbounded text; stored designs are canonicalised to allowlisted fields to prevent extra customer data being hidden in a design snapshot.
- Existing front-end still calls the same-origin `/api/commerce/*` path. Production web site's Worker **has not been modified** and therefore enquiries remain disabled.

## Why this is not production-ready
- No confirmed manufacturer identity/account or binding commercial agreement.
- No approved privacy policy URL, retention/deletion handling, lawful contact/data-controller arrangements, Turnstile production secrets, rate limits, full audit durability guarantee or confirmed operational backup process.
- No Cloudflare Access application, real signed JWT identity tested **against an actual live Access gateway**, nor physical mobile browser end-to-end acceptance.
- No live quotations, emailed approvals, payment capture, product prices, commissions or order fulfilment.
- The current deployed Stage 4B aquarium preview was deliberately not overwritten with unpublished V1–V4 visual work.

## Next activation-only checklist (must be authorised and verifiable)
1. Obtain signed manufacturer/Adido commercial arrangement and maker-approved product/price process.
2. Approve actual business privacy/retention, deletion-request contact and legal processing notice; decide staff and manufacturer accounts.
3. Create appropriately scoped Turnstile and Cloudflare Access applications for a **separate staging hostname**; configure no production customer data.
4. Keep `workers.dev` disabled until a protected staging endpoint and Access policy exist. Wire the COMMERCE service binding only after protected end-to-end QA.
5. Perform physical Android and desktop UI/browser acceptance, WAF/rate-limit and signed JWT tests; handle backups, deletion and incident-response planning.
6. Only then consider a separate, explicitly authorised production launch. Do not simply flip `BUSINESS_APPROVED` or `ENABLE_REQUEST_INTAKE`.

## Next user-directed implementation stage
**Stage 5B** — manufacturer-reviewed catalogue, quotation communication, acceptance evidence and order milestones. This stage can advance in source while the Stage 5A production-gating checklist stays unresolved.

## Later schema update, 26 October 2026 (Stage 5D)
The 0002 manufacturer-order, 0003 commission and 0004 operations migrations have now all been successfully applied **only** to the same inaccessible staging D1 database. Schema presence was verified. A synthetic customer enquiry, communication draft, follow-up task and audit record were created, read and deleted, leaving zero enquiries, communications, tasks or commission-ledger rows. This update does not make the Worker public or test live Access identities. See [Stage 5D report](COMMERCE_STAGE5D.md).

## Private application-code refresh after Stage 5D, 26 October 2026
The same locked-down `aquaform-commerce-staging` Worker was refreshed with the current 5B, 5C and 5D module tree, from source commit `ce68840a3d815b881b08b1a7a03c01b28709586a`. Deployment reported HTTP 200, Cloudflare Workers settings confirm `DB` points only to staging D1 and every release flag (`ENABLE_REQUEST_INTAKE`, `BUSINESS_APPROVED`, `ENABLE_CUSTOMER_QUOTE_PORTAL`, `ENABLE_COMMISSION_OPERATIONS`, `ENABLE_OPERATIONS_WRITES`) remains **false**. workers.dev and preview URLs remain disabled; this is **not public activation**. Code deployment is not a substitute for signed Access/Turnstile users or real API end-to-end tests.
