# AQUAFORM — Stages 36 & 37: Actions-Free Quality Gate and Launch Decision
**Checkpoint: 27 October 2026, private GitHub repository. Decision: NO-GO for a new public build and for any commercial activation.** Existing independently verified visual V15 stays online unchanged.

## Stage 36 — quality audit and verified bug fix
**Committed:**
- `scripts/release-preflight-stage36.mjs` — locally executable Node source-integrity audit requiring all nine Actions workflow triggers remain `workflow_dispatch` only; all three static HTML review routes stay `noindex`; the visual Worker remains GET/HEAD-only and commerce/backend routes are blocked; Vite retains all three entries; registered tests exist; commerce remains protected by explicit flags and Cloudflare Access. The optional `--dist <revision> <v-number>` path uses the existing exact-source immutable bundle manifest preparation and fails closed when an actual built `dist/` bundle is absent. It **never deploys or changes Cloudflare**.
- `scripts/release-preflight-stage36.test.mjs` — fixtures detect accidental search indexing, automatic GitHub Actions and missing dist. The local-only audit reports explicitly that TypeScript compilation, unit tests and browser/Android QA were **not** performed by this audit.
- **A security-relevant customer race fix:** `src/commerce/stage5.ts` now aborts obsolete tracking calls when a different private receipt is submitted and checks cancellation both after the network response and after JSON parsing. `src/commerce/stage5b-customer.ts` propagates the same AbortSignal into the protected quotation fetch and decisions, preventing earlier private responses from painting into a newly selected receipt's view after cancellation. `tests/stage36-private-quote-races.test.ts` records static invariants and awaits full Vite/Vitest/browser execution.
- `package.json` registers the new offline verifier and tests. Its exact zero-Actions workflow remains `npm run qa:runnerless` for a full checkout; `npm run qa:offline` then invokes local `npm run check`, `npm test` and Vite build. **These commands have not yet been executed in a full authenticated checkout**.

**Read-only verification actually performed:**
- Nine GitHub workflow files were fetched from the connected private repository and individually inspected. All nine have only `workflow_dispatch` triggers. No Actions were started.
- The actual fetched Stage 36 source-audit and Stage 37 documentary-decision JavaScript logic were evaluated in an isolated V8 tool with representative current-source fixtures: **2 isolated checks passed**. Dist absence correctly yields a negative audit result. This is not a complete Node test suite.
- The connected Cloudflare settings API returned HTTP 200 for both Workers: `aquaform-commerce-staging` has workers.dev OFF, preview subdomains OFF, D1 binding present and six business flags OFF; `aquaform-visual-v15-review` has its existing workers.dev ON, preview URLs OFF, KV present and no D1 binding. No Cloudflare settings or Workers were changed.

**Not yet verifiable/complete:** whole-repository `tsc`, Vitest + all Node/D1 integration tests, full Vite 3-page dist, independent asset/manifest readback, automated headless mobile/desktop browser tests for this newest build, accessibility audit with screen reader, physical Android performance and memory, actual model inference device QA, real manufacturer media permissions and engineering evidence, production security review, business terms. These remain release-blocking.

## Stage 37 — strictly non-activating GO/NO-GO protocol
**Committed:**
- `server/launch-gate-stage37.mjs`: explicit documentary requirements for either the **visual preview** (11 independently reviewed items) or **commercial release** (the visual requirements plus 14 additional verified business/security/manufacturer/data/finance items). Missing, duplicate, future-dated, malformed or unknown evidence cannot produce review readiness.
- The only return values are `NO_GO` or `READY_FOR_OWNER_REVIEW`. **Even a simulated fully completed checklist can never turn on a Worker, API, customer intake, bank payment, manufacturer claim or actual deployment.** Reviewers must inspect original evidence; owner's explicit separate authorization is required.
- `server/launch-gate-stage37.test.mjs` checks incomplete and synthetic complete evidence paths, duplicate/invalid evidence and more stringent commercial review requirements.
- `scripts/assess-launch-stage37.mjs` allows local review by passing `visual` or `commercial` and optionally a private evidence JSON file; it displays a structured NO_GO in the absence of independently supplied documentation and makes **zero network calls**.

## Actual GO/NO-GO decision as of this checkpoint

| Scope | Decision | Reason |
| --- | --- | --- |
| New Visual V16+ public release | **NO-GO** | Full build, functional browser/physical Android verification, immutable release manifest and independent QA evidence are not available. V15 remains unchanged. |
| Private commerce activation | **NO-GO** | Signed manufacturer product engineering and commercial contracts, privacy/consumer review, Access/Turnstile/WAF, D1 backup/restore and full end-to-end QA are not approved. Six toggles remain OFF. |
| Payments, automatic communications, commissions | **NO-GO** | No payment processor/payout controls, signed amounts or manufacturer rate basis, lawful customer contact system or externally verified settlement has been authorized. |
| Continue work without Actions | **YES** | Connected GitHub Contents API file commits and independent non-Actions inspection are working. |

### Owner-facing release prerequisites, in order
1. Obtain a clean full GitHub checkout on a runner-independent machine with Node 22 and dependencies.
2. Run `npm run qa:runnerless` and `npm run qa:offline`, saving complete successful command transcripts, app revision and dependency lockfile.
3. Run the same new build in desktop/mobile browsers, perform independent accessibility/phone/WebGL validation and real optional on-device AI privacy/photo deletion tests; document screenshots and hardware model.
4. Approve right-to-use for any genuine manufacturer assets and real signed technical product specs; if they remain withheld, use only genuinely generic illustration assets.
5. For visual-only release, independently match all immutable assets and Cloudflare KV keys to the verified complete build SHA, prepare a **separate new** preview Worker/manifest, inspect it before making a new public link. Never overwrite V15 blindly.
6. For any commerce launch, complete signed operating entity and vendor documents, jurisdiction-appropriate privacy/consumer policy, manufacturer price and engineering authority, secure production Access roles, live Turnstile/WAF/rate limits, D1 rollback/backup drills, receipt/quote/refund concurrency acceptance, and written owner approval. Enable no flags merely because a source test passes.

**No GitHub Actions minutes consumed, no customer personal data or payments collected, no Cloudflare deployment.**
