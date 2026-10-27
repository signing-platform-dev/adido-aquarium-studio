# AQUAFORM — Stage 10: Protected Staging Entry and Negative Authentication Smoke
**27 October 2026 · Completed infrastructure checkpoint.**

## Delivered live

Cloudflare Access application `aquaform-commerce-staging - Cloudflare Workers` protects the **entire Worker** (not previews only). Its sole Allow policy targets one administrator email, with a 24-hour Access session. The Worker has a configured issuer domain and audience and additionally verifies Access JWTs and staff allowlists at the application layer.

For testing, the previously disabled **workers.dev route was deliberately enabled**, *after* checking Access scope, identity policy and six false commercial release switches; **preview URLs remain disabled**. This is a temporary **Internet-reachable but Access-gated** staging address, **not** a customer ordering website.

- Sign-in gate / staff dashboard: https://aquaform-commerce-staging.adidogroup.workers.dev/staff
- Protected no-commerce config: https://aquaform-commerce-staging.adidogroup.workers.dev/api/commerce/config
- Protected staff identity endpoint: https://aquaform-commerce-staging.adidogroup.workers.dev/api/commerce/admin/me

An independent anonymous browser-fetch attempt to `/staff` and `/api/commerce/config` returned **`login_required`**, not application contents. Cloudflare API readbacks must continue to confirm that the self-hosted application destination is of type `worker` and has only the exact administrator Allow policy. This is negative authentication evidence, **not** proof an administrator successfully logged in.

## Code and automation

- `server/staging-access-smoke.mjs`: anonymous, body-free GET checks using `redirect: 'manual'` for all three sensitive paths; only Access login redirects or explicit 401/403 are accepted. 200, 404, unexpected redirects, failed network and wrong host cause a failed smoke. No cookies, passwords, saved identity, customer records or form POST.
- `server/staging-access-smoke.test.mjs`: synthetic positive, negative, redirect and no-leak regression cases. Included in `npm test`.
- `.github/workflows/protected-staging-smoke.yml`: opt-in **workflow_dispatch** to re-run the negative smoke from GitHub infrastructure, without any secrets or customer data.

## Actual administrator validation still pending

Open the **staff dashboard URL** in a browser. Cloudflare Access should require the exact authorised administrator to complete sign-in. Successful sign-in must then render the private dashboard rather than an application-layer HTTP 401. This has **not** been demonstrated by an actual authenticated browser session; if sign-in succeeds but the dashboard returns `401`, inspect the actual Access assertion header and verification environment before changing the security policy.

Once signed in, confirm the staff identity route has `staff:true` and no manufacturer/finance privileges; the empty staging dashboard should load, with no real enquiries. Do not capture tokens, identity headers, client information, browser cookies, payment details, real supplier media or customer records in issue logs/screenshots.

## Unchanged commercial and safety restrictions

Six flags remain disabled: `BUSINESS_APPROVED`, `ENABLE_REQUEST_INTAKE`, `ENABLE_CUSTOMER_QUOTE_PORTAL`, `ENABLE_CUSTOMER_TRACKING`, `ENABLE_COMMISSION_OPERATIONS`, `ENABLE_OPERATIONS_WRITES`. D1 remains a separate staging database. No live orders, payments, receipts, messages or customer personal information are authorised. No production customer domain was attached. The no-commerce public visual V8 review remains unaffected.

## Rollback and redeploy caution

To shut off this sign-in test URL without affecting the Access policy: Cloudflare **Workers & Pages → aquaform-commerce-staging → Domains & Routes → workers.dev → Disable**. Confirm Preview URLs remain disabled. The checked-in `server/wrangler.staging.example.jsonc` intentionally still declares `workers_dev:false`: deploying that locked example disables the temporary route. **Do not turn off Worker-level Access to obtain a publicly reachable login URL.**

## Next milestone

Complete a **human-authorised** real login acceptance test, including read-only identity/operational dashboards, confirm mobile layout, and then plan manufacturer rights and actual V8 phone performance tests. For any future public customer API, use a separate carefully approved public Worker instead of weakening the protected staff Worker.
