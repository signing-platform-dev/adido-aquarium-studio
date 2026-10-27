# AQUAFORM — Post-37 QA continuation: runnerless verification and redirect hardening
**27 October 2026 | source-only continuation | zero GitHub Actions runs | NOT A LAUNCH CLEARANCE**

## Code changes committed
1. `deploy/cloudflare/visual-review-worker.js`: the `/privacy` and `/collection` redirects now return the same noindex, no-store, anti-framing and restricted permissions headers as normal preview pages. Previously, redirects used the platform redirect constructor and bypassed the visual review response-header policy. No site was deployed.
2. `deploy/cloudflare/visual-review-worker.test.mjs`: regression assertions for both short-path 308 redirects and their required security headers.
3. `scripts/release-preflight-stage36.mjs`: the independent source audit now fails if the safe redirection mechanism disappears.
4. `package.json`: added `npm run qa:core:offline` and `npm run qa:node:offline` to run only native Node test modules, with no Vitest or NPM dependency installation needed. This is separate from the full `npm run qa:offline` TypeScript/Vite/Vitest quality gate. The new scripts are committed; their full native Node execution still needs a complete checkout.

## Executed verification evidence (scope precisely delimited)
- **38 of 38 passed:** actual functions from eight GitHub-fetched backend business logic source files, invoked by 38 corresponding repository test callbacks in an isolated JavaScript V8 environment with minimal Node-style assert and synthetic crypto.randomUUID shims. Three tests from the `commerce-model.test.mjs` file that require the real Worker/Request/Response runtime were deliberately **not executed** in this harness. This is neither a full Node test suite nor live D1/Access verification.
- **9 of 9 passed:** local Python SQLite simulation of the conditional receipt/refund cap predicates from `server/commerce-stage5c.mjs` against simplified synthetic schema, including exceeding the quote, exact-limit receipts, cumulative refunds and missing originals. These were SQL-predicate tests, **not full backend or concurrent Cloudflare D1 tests**.
- **10 of 10 passed:** fetched static visual Worker exercised in isolated V8 with stand-in URL, Request, Response and KV objects for visual routes, redirect headers, GET-only/POST denial, and commerce/staff route isolation. This is not a deployed Cloudflare Worker smoke or full browser run.
- Connected GitHub directly: nine known Actions workflows have `workflow_dispatch` only; none was started.
- **Cloudflare remains unchanged**. Commerce remains locked; public V15 remains the most recent separately verified deployed preview. An attempted generic web-reader fetch of V15 was inaccessible; therefore no new live availability claim is made.

## What is still unverified
Whole repository native Node 22 suite, TypeScript compilation, Vite 3-page build, complete Vitest suite, browser/WebGL acceptance, Android hardware, accessibility/screen reader, full authenticated D1/Access/Turnstile integration, engineering/legal/manufacturer approvals, production deploy integrity and licensed supplier media.

## Commands for a complete, clean checkout (no Actions)
```bash
npm run qa:core:offline
npm run qa:node:offline
npm run qa:runnerless
# After installing dependencies in that checkout:
npm run qa:offline
npm run qa:launch-visual
npm run qa:launch-commerce
```

Launch checks will continue to say **NO_GO** until genuine owner-reviewed evidence is supplied. Testing this source and creating a checklist do not enable the website for orders or payments.

**Next remediation target:** run the complete Node/D1-backed integration suite and full TypeScript/Vite/Vitest build in an authenticated full checkout without GitHub Actions, resolve failures, then perform physical-device and external authorization acceptance. There is no evidence to authorize a new V16+ or commerce deployment yet.
