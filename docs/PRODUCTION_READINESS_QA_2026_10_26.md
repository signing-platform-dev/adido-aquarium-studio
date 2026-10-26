# AQUAFORM — Production Readiness, Integration QA & Release Gates

**Date:** 26 October 2026  
**Result:** substantial *engineering verification* completed; **production launch NOT APPROVED**. Staging remains inaccessible and customer intake is disabled.

## Verified during this stage

**Restored a required full-route integration test.** The stale `server/commerce-integration.test.mjs` previously assumed a direct `reviewing → quoted` status change, which Stage 5B correctly made illegal; it was excluded from required CI. The test has been replaced with an end-to-end synthetic fixture that runs **all four real SQL migrations** in a local SQLite database and exercises the production Worker dispatch with a D1-compatible transactional adapter. It signs synthetic Cloudflare Access RS256 JWTs, serves a fixture JWKS, mocks Turnstile with a matching hostname, and refuses all unexpected external network activity.

The test now covers:
- Same-origin/consent/Turnstile verification and fail-closed public configuration.
- Enquiry creation with hash-only receipt key storage, unauthenticated staff rejection, private receipt tracking, and known/unknown receipt handling.
- Manufacturer-only internal product approval, staff-created quotation, manufacturer-only quotation approval, and deliberate refusal of bypassing evidence-based issue.
- Private customer quote access only after manually evidenced external issue, exact quote hash matching, one-time customer acceptance request, staff confirmation and an ordered production milestone.
- Finance/manufacturer-separated *synthetic* written agreement, actual-receipt-evidence workflow, a manufacturer-verified commission event, refund with exact historic contract rate, evidence-only payout reconciliation.
- Operational private dashboard aggregates, role-based task completion, manual contact records and audit writes.
- A rate-limit rejection (HTTP 429), missing-release-config checks and no automatic outbound contacts.

The newly required test uncovered a **real bug**: Stage 5C refund validation rejected lowercase `crypto.randomUUID()` receipt IDs because it mistakenly used an uppercase catalogue-reference validator. The model now validates proper UUID receipt references and has a regression test.

Additional hardening:
- Public enquiry submission, receipt tracking and private customer-quote routes require a **Cloudflare Rate Limiting binding** and an independently configured secret salt. If missing, the APIs fail closed. The key is a salted SHA-256 hash of the Cloudflare-supplied client network address scoped to the route; no raw IP is written to D1. HTTP 429 is returned when the binding refuses a request.
- Customer receipt tracking also requires **`ENABLE_CUSTOMER_TRACKING=true` and `BUSINESS_APPROVED=true`**, separate from merely having a D1 binding. No origin-less cross-site queries.
- Already-expired manufacturer quotations are blocked from being marked as manually issued.
- All release/example configs still default **all business flags to false**; `RATE_LIMIT_SALT` is deliberately **not checked into GitHub**.

**Automated evidence:** GitHub Actions run **40389466804** on revision **`971ac5b29a77483a6068e025808234f94193907a`** passed TypeScript checking, **53 frontend tests**, **40 Node backend tests** (including the restored complete transaction workflow), and Vite production build. This is **93 automated tests**, not a proof of live Access/Turnstile integration or real-device performance.

## Cloudflare staging verification

- All four migration files (`0001`–`0004`) are applied to the isolated `aquaform-commerce-staging` D1 database. The previous synthetic-only read/write/delete smoke left **zero** customer, communication, task and commission-ledger records.
- After successful CI, the twelve current Worker modules were uploaded to `aquaform-commerce-staging` from exact revision `971ac5b29a77483a6068e025808234f94193907a` (Cloudflare upload returned status 200).
- Cloudflare settings independently confirm **all six release flags are `false`**: business approval, request intake, customer quote portal, customer tracking, commission operations, operations writes. `DB` still points only to the isolated staging database.
- `workers.dev` and preview URLs are **disabled** and no public routes were added. `PUBLIC_RATE_LIMITER` and `RATE_LIMIT_SALT` are **not configured**, so future customer API activation would additionally fail closed. Existing Stage 4B is still the old public aquarium website.

## Cloudflare rate limiter — future approved deployment, NOT active now

Cloudflare's Worker Rate Limiting API exposes `env.PUBLIC_RATE_LIMITER.limit({key})`; rules are **approximate and Cloudflare-location-local**, so they are not a strict fraud-defense system. A separate Cloudflare WAF/bot/abuse policy, monitoring and device tests are needed. Reference: https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/.

Example future Wrangler configuration only (do not add to existing live Worker yet; replace with a unique authorised namespace ID):

```json
{
  "ratelimits": [
    {
      "name": "PUBLIC_RATE_LIMITER",
      "namespace_id": "REPLACE_WITH_UNIQUE_NUMERIC_NAMESPACE_ID",
      "simple": { "limit": 20, "period": 60 }
    }
  ]
}
```

Configure `RATE_LIMIT_SALT` as a private Worker secret, not a plaintext repository variable. `CF-Connecting-IP` is used only to derive the local limiter key. Shared mobile data/IP networks can produce false positives; the rate and strategy **must** be reviewed before production. Production load and multi-location bypass cases are not yet verified.

## Launch blockers (explicit HOLD)

| Gate | Status as of 26 October 2026 |
| --- | --- |
| CI + synthetic full-route SQLite transaction suite | **PASS** |
| D1 schema migrations 0001–0004 in isolated staging | **PASS** |
| Private Worker bundle refresh & disabled public URLs | **PASS** |
| Actual HTTPS staging site/service binding + signed Cloudflare Access users | **NOT CONFIGURED** |
| Turnstile real site keys/secret, live network abuse/WAF test | **NOT CONFIGURED** |
| Rate Limiting binding, salt and false-positive tuning | **NOT CONFIGURED** |
| Browser screenshot/design QA on phone/tablet/desktop | **PENDING** |
| Measured Android FPS/WebGL and photo AI accuracy checks | **PENDING** |
| Manufacturer confirmation of portfolio attribution/media/property permissions | **PENDING** |
| Written Adido–manufacturer payment, commission and cancellation terms | **PENDING** |
| Actual approved catalogue, dimensions, glass/warranty/delivery terms | **PENDING** |
| Approved data controller, retention/deletion process & Ghana privacy obligations | **PENDING** |
| Real accounts, authentic payment/reversal audit, backup/recovery drills | **PENDING** |
| Customer-contact permission and actual messaging provider | **NOT ENABLED** |

## Next recommended verified work

1. Obtain the manufacturer's signed commercial and imagery permissions (12 image references across real installations, not a fabricated portfolio), actual catalogue/product data, support/delivery rules and Adido attribution/payout terms.
2. Review versioned UI in a **separate non-customer preview** with tested exact build revision, screenshots, mobile/keyboard accessibility and the AI room photo privacy gate. This step does not require opening commerce intake.
3. Create an **Access-protected staging hostname**, restrict identities and deploy an approved rate-limiting/WAF strategy. Test real JWT/Turnstile/cookie/origin flows using synthetic-only data.
4. Implement and verify privacy retention/deletion, anti-spam, operational recovery, access logs, idempotent financial audit reconciliations and any legally required notices.
5. Request a separate **explicit production-release approval** after all gates pass. This document does not constitute approval.

**Next user-directed continuation:** focus on a visually reviewable but non-transacting preview, physical/mobile acceptance, and remaining staging security tasks. Do not flip commerce flags, activate messaging, publish private household photographs or initiate any bank payments.
