# AQUAFORM — Recovery and Commerce Release-Gate Audit (27 October 2026)

This is an engineering checkpoint, **not** a real-phone validation, penetration test, or commercial launch approval.

## Completed Visual V7 recovery

Cloudflare Worker `aquaform-visual-v7-review` is deployed, receiving 100% of its configured traffic. Its isolated KV manifest `review/active-manifest` pins revision `92d23f38b18a324d5264f07440462c1ae0a7092f`, selecting 17 present build assets. Its stored `build-source.json` matches the pinned revision.

**V8 was subsequently deployed**, separately: Worker `aquaform-visual-v8-review` has 100% deployment, manifest `review/v8-active-manifest`, and revision `746c58453c4f16723eace1e537412728ae24c05b`. The 17-file manifest uses 13 V8-specific entries and four byte-identical, explicitly aliased immutable V7 assets; V7's manifest was unchanged. V6 remains in its own isolated namespace. The moving `preview-build` GitHub branch already points to a newer V8 documentation commit; that branch is not an input to either already-active immutable manifest.

Cloudflare deployment settings, KV key lists and source stamps were inspected in this checkpoint. Independent external HTTP smoke testing could not be repeated through the available HTTP tools; live responses/headless emulation were documented in the previous V7/V8 release reports. Actual-phone performance and touch acceptance are **not yet verified**.

## Private commerce staging: what is confirmed

- `aquaform-commerce-staging` has `workers.dev` and preview URLs **disabled**, with no listed custom domain.
- D1 remains linked; all six commercial/release/operations flags are literal `false`.
- Access audience/team details, staff role lists, privacy URL, public site origin and Turnstile identifiers remain blank. No Worker secret bindings were listed.
- **Cloudflare Access is not enabled** for this account: the Access applications API returned HTTP 403 `access.api.error.not_enabled`. Activation and a genuine identity provider are still required for end-to-end staff QA.
- Read-only count queries found **zero** rows in the `enquiries`, `communication_records`, `operations_tasks`, `commission_ledger` and `verified_payment_events` tables. No private record contents were fetched.

## Newly implemented guard

`server/staging-lock.mjs` validates the checked-in staging template, and `server/staging-lock.test.mjs` provides five Node regression checks (disabled flags, no public routes or preview URLs, no credential publication and preserved D1 scope). The Wrangler staging example now explicitly sets `preview_urls: false`; `npm test` includes these checks. This **does not inspect live resources in CI** and cannot replace a direct Cloudflare API audit, Access/Turnstile/WAF verification or contractual reviews. No live Worker, KV key, D1 row or route was modified.

## Next work

Real physical-phone V8 test observations; Cloudflare Access, Turnstile, WAF/abuse and retention policies; rights-cleared manufacturer assets and approved specifications; signed commercial terms. Visual preview Workers remain no-commerce and non-tracking. Do not publish household photos, activate orders, or accept personal/customer data until independently approved.
