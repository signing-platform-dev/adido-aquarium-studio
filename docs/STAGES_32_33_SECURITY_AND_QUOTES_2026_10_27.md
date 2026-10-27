# AQUAFORM — Stages 32 & 33: Least-Privilege Commerce and Verified Quote Lifecycle
**Source checkpoint: 27 October 2026. Private repository work only, NOT a deployed backend release, not approved public intake.**

## Stage 32 — private backend authentication and data minimization

Earlier Stage 5A–5D backend source already had signed Cloudflare Access JWT verification, distinct role allowlists, bounded JSON input, same-origin POST checks, salted rate-limiter keys, separate manufacturer/finance roles, a D1 audit record, and independent commercial off-switches. Stage 32 **actually hardened** that existing system:

1. New `server/security-stage32.mjs` makes customer-case response fields an explicit allowlist. The verified **staff** role may read necessary customer contact details; **manufacturer** receives the technical design and quotation plus status, **without** name, email, phone, address/location, notes, consent details or bearer token hash; **finance-only** receives just non-sensitive ticket/status/revision/timestamps. New or unexpected D1 columns are not emitted by accident.
2. `server/commerce-worker.mjs` selects **only role-required SQL columns** before responding, both in lists and individual cases. Finance and manufacturer no longer need to fetch raw client contact fields even into Worker memory for these endpoints.
3. Access JWT temporal validation now rejects expired assertions, sessions with `exp` more than **24 hours** in the future, invalid `nbf`, and invalid/future `iat` when present. It **still** requires the preexisting verified Access RS256 signature, exact issuer, audience and configured role allowlist; claim checks alone are never authentication.
4. All main-line commercial changes remain prohibited unless the independent account-managed business/operations release flags are explicitly true. **No flags were changed.** Neither public `workers.dev` nor preview subdomains were enabled for commerce staging.

**Tests committed:** `server/security-stage32.test.mjs`; role-redaction integration assertions in `server/commerce-integration.test.mjs`. Added to the required package Node test command.

### Continued outstanding security work
A real Access app/policy, credentials/identities, route binding, Turnstile, customer WAF/rate-limiter effectiveness, isolated live auth session QA, financial transaction concurrency/idempotency under real D1, data retention/deletion + backups, and third-party penetration assessment remain unverified. This is neither an account provisioning exercise nor a claim of certification.

## Stage 33 — manufacturer-reviewed quotation lifecycle and customer decisions

The existing Stage 5B quotation flow already supported draft → maker approval → documentary external delivery → private receipt quote access → customer choice → staff verification, without sending messages, charging money or creating automatic orders. Stage 33 closed distinct gaps:

1. `server/quote-lifecycle-stage33.mjs` centralizes strict UTC calendar-expiry parsing and response eligibility: **accept only if manufacturer-approved, explicitly issued, unexpired, still quoted and undecided**. Expired quotations may still be declined, but acceptance review is unavailable. Invalid/impossible dates and drafts fail closed. A valid quote response explicitly communicates `paymentAvailable:false`, `bindingOnlineOrder:false`, `needsHumanVerification:true`.
2. A product/price author can no longer approve their own quote even if their Access address appears in both staff and manufacturer allowlists. The approval route queries the latest `draft_quote` audit actor for the same ticket, and requires a **different authenticated manufacturer reviewer**.
3. A manufacturer reviewer cannot also record delivery of their own quote: the independently authenticated staff issuer must differ from the stored `approved_by` address. An actual external email/WhatsApp/in-person delivery still requires a reference; **this software performs no delivery**.
4. Quote expiration is validated before draft persistence, at issuance, and when the customer attempts a response. The customer response endpoint includes an explicit eligibility object and still requires the exact hash of the issued quote plus the private receipt ticket/key, explicit acknowledgement, and same-origin/rate-limited browser request.
5. `src/commerce/stage5b-customer.ts` handles expiring/expired quotes explicitly. It **fails closed** without a server-issued eligibility object, disables expired acceptance, keeps a permitted decline choice, explains human verification, and shows a generic privacy-safe unavailable message instead of disappearing without feedback.
6. SQL optimistic revisions, unique decisions, approved-quote hashes, recorded external delivery, and no automatic invoice/order/payment policy remain as before.

**Tests committed:** `server/quote-lifecycle-stage33.test.mjs` and extended `server/commerce-integration.test.mjs` for dual-role self-approval denial, public quote window and Access role response minimization. Added to the required package Node test command.

### Verification actually performed
- Source changes committed to `matetcho-steven/adido-aquarium-studio`.
- Five isolated JavaScript/source-level behavior and wiring checks passed on the GitHub-fetched current Stage 32/33 modules, covering role projection and bounded Access session lifetimes, quote expiry and human-review flags, Worker wiring, issuer separation and fail-closed client UI.
- Cloudflare settings independently inspected: **visual V15 Worker is KV-only**, on `review/v15-active-manifest`; **commerce staging Worker subdomain and previews are disabled**, D1 stays staging-only and all **six** relevant commercial launch flags read **false**.

**Not run:** full Node 22 backend/unit/database integration suite, TypeScript/Vitest, production Vite build, signed live Cloudflare Access/Turnstile request tests, physical Android and end-to-end browser acceptance. The new integration assertions were committed **but cannot be represented as passing** until run in a complete authenticated checkout. The updated backend code has **not been deployed** to the isolated Cloudflare Worker. V15 public preview was not modified.

### Release-blocking prerequisites
Verified manufacturer product specifications, written Adido/partner rate and price authority, licensed assets, signed commercial/data agreements, legal policies, live authentication/gateway, WAF, operational security, actual receipt verification, finance reconciliation, tests and owner launch approval. A preview privacy page does NOT authorise customer data intake.

## Next Continue: Stages 34 and 35
- **34:** production and delivery evidence tracking, protected staff operations and manually approved communications (no unverified dispatch).
- **35:** contract-defined commission, refunds, payout reconciliation, historic ledgers and segregation of duties. No invented commission rates or actual money movement.
- **4 numbered stages remain (34–37), two two-stage continuations**. Carry all release blockers to Stage 36 end-to-end QA and Stage 37 launch gate.
