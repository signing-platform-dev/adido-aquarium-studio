# AQUAFORM — Protected Staging Access Integration, 27 October 2026

**Milestone:** Worker-level Access for the locked AQUAFORM commerce-staging Worker, with defense-in-depth JWT configuration and synthetic route regressions. **No public commercial launch.**

## Verified live Cloudflare account configuration

- The linked self-hosted Access application for `aquaform-commerce-staging` now has a single `worker` destination (all Worker traffic, not preview only).
- The existing reusable policy `Adido Group — Authorized Administrators` grants `allow` to **one exact authorised email address**; no everyone/email-domain allow rule. The policy session duration is 24 hours.
- The live Access organization reports issuer domain `crimson-mouse-651d.cloudflareaccess.com`. Its application audience has been read from the actual linked Worker Access app.
- The **existing private commerce Worker settings were patched** to bind `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` and `STAFF_EMAILS` to the verified organization, audience and policy user, preserving all other 14 bindings including D1. This uses Cloudflare's current settings endpoint, **not** a frontend redeploy.
- Readback verified the exact Access app audience matches the Worker binding; all six business/operations flags remain the literal `false`, the D1 binding is preserved, `workers.dev` and preview URLs remain disabled, and the Worker still has no custom public domain.
- **No real browser Access login or live authenticated HTTPS transaction was tested**: this Worker deliberately has no publicly routed URL. Policy creation and binding correctness do not by themselves prove an entire end-user login flow.

## GitHub source and regression protection

`server/commerce-access.test.mjs` adds synthetic tests for cryptographically signed RSA JWT login, rejection of unsigned or modified tokens, invalid issuer/audience/email/expiry/nbf/algorithm, fail-closed missing config and unchanged disabled commerce features. It exercises the actual `commerce-worker.mjs` entrypoint, not a simplified mock. External JWKS HTTP is mocked to a local synthetic public key; no real identity data or customer data is used.

`npm test` now includes this suite. The last pre-change CI run, 40438470942, passed. The current update requires its own new CI run; **do not call it passed until GitHub reports success**.

## Safe future rollout architecture

- The private staging Worker is not an appropriate *public ordering endpoint* as long as a Worker-level **All traffic** Access policy is present. An authorised future public customer frontend/API must be deliberately separated from the private staff backend, or use a rigorously reviewed hostname/path Access model. Do not remove Access simply to make customer ordering work.
- If authorised, the next infrastructure stage may provide a separate **Access-protected staging test hostname** with all commercial feature flags disabled, to test real authenticated `/staff` and JWT claims. That is not part of this milestone.
- Do not activate orders, receipts, SMS/email, payments, customer intake, public Worker URLs, or live manufacturer assets without legal, operational, manufacturer and privacy checks.
- Actual Android 3D touch and photoreal supplier rights remain separately open; visual V8 remains an unchanged no-commerce preview.

## Next on Continue

Run/inspect the new GitHub CI; complete private staging authentication checks without enabling public commerce, and progress physical-phone V8 acceptance and actual supplier photo/GLB licensing when available. Any live staging domain must stay secured by Worker-level Access before creation and must not take customer data.
