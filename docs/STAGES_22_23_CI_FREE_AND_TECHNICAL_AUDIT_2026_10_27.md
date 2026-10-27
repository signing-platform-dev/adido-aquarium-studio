# AQUAFORM — Stages 22 and 23 actual delivery
**Date:** 27 October 2026  
**Scope:** GitHub repository `matetcho-steven/adido-aquarium-studio`, isolated Cloudflare Visual V15 and separate commerce staging. This is a **source and infrastructure checkpoint**, not an unverified claim of a newer public website release.

## Stage 22 — GitHub Actions-free development and release: IMPLEMENTED / RELEASE PROCESS VERIFIED AT THE ACCESS AND POLICY LEVEL

### GitHub runner quota guard
The owner reported **2,000/2,000 GitHub Actions minutes consumed**, resetting 1 November 2026. All **nine** existing AQUAFORM YAML workflows were enumerated from the repository, their triggers read and individually checked. Each now has **only** `workflow_dispatch`, with no `push`, `pull_request`, or scheduled trigger:

- `.github/workflows/ci.yml` (Studio Checks; changed previously)
- `.github/workflows/protected-staging-smoke.yml` (**last overlooked automatic push trigger fixed in Stage 22**)
- `.github/workflows/visual-v9-smoke.yml` through `.github/workflows/visual-v15-smoke.yml` (changed previously).

Only explicit manual dispatch can run these workflows. **Do not dispatch while out of budget**. Commits use `[skip ci]` as an additional precaution. This is scoped to **AQUAFORM**, not a guarantee about automatic workflows in other account repositories.

### A usable offline-to-Cloudflare path
New `scripts/runnerless-verify.mjs` rejects a newly introduced automatic trigger, supports local full QA (`--build`) and reuses the V15 **read-only** safety smoke (`--live`). New `scripts/prepare-direct-release.mjs` turns a successfully locally built, clean Git-revision-pinned Vite `dist/` into a text-only, SHA1/SHA256-auditable, revision-scoped KV asset upload plan. It does **not** publish, flip a manifest, open commercial endpoints, or transmit media; it fails closed for binary/hidden/private files, unsupported paths and missing imported assets.

New `npm run qa:runnerless` performs the workflow guard and dependency-free unit tests, and `npm run qa:offline` additionally performs TypeScript checking, the existing frontend/backend test suites and Vite build in **any** fully provisioned Node 22+ local/temporary development runtime. No GitHub hosted runner is involved.

### Exact deploy sequence for the **next** isolated review
1. From a full clean checkout install dependencies, run `npm run qa:offline`, and record the successful outputs. Do not claim pass if dependencies/build are unavailable.
2. Run `node scripts/prepare-direct-release.mjs <checked-out-40-hex-SHA> v16` (or the next explicitly chosen review label). Inspect `.runnerless/release-plan.json`.
3. Use connected Cloudflare APIs to create a **new** visual-only KV namespace or isolate a versioned manifest key, then upload every `review/<source-sha>/<path>` UTF-8 value. Compare Cloudflare-readback **bytes, Git blob SHA1 and SHA256** with the local plan. Reuse old chunks only when byte-identity is proven.
4. Deploy `deploy/cloudflare/visual-review-worker.js` to an isolated **new** Visual V16 Worker with exactly `VISUAL_ASSETS` (KV) and `VISUAL_MANIFEST_KEY=review/v16-active-manifest`. Do not give it D1 bindings, Access credentials, public `/staff` or any commerce binding.
5. Activate the manifest **last** and GET/HEAD test both page URLs, referenced JS/CSS, source commit, health, noindex and that `/api/commerce/requests`, `/api/commerce/config`, `/staff` still return 404. Leave V15, prior previews, and staging untouched.

**Limits of present verification:** This chat runtime has Node 22 and TypeScript but **does not have an authenticated checkout of the private repo or downloadable build dependencies**; no fresh complete `npm run check/test/build` or V16 deployment was performed. GitHub-side workflow audit and connected Cloudflare read-only settings verification **were** performed. A standalone JS parse/basic behavior check was performed on the newly committed preflight, placement and room-photo budget helpers; full integrated test outcome remains **pending**.

## Stage 23 — Technical audit and functional fixes: SOURCE FIXES COMMITTED

### High-impact defects identified and repaired
1. **Room photo races, potentially mixed model input.** Previously a slow first photo decode could overwrite a newer selection, and AI could read the mutable canvas after switching photos. Fixed in `src/ai/RoomPlanner.ts`: invalidate work at selection start, check revision after decode/inference, perform inference against a frozen in-browser canvas, suppress stale progress/errors, always close decoded bitmaps, prevent updates after disposal, and preserve a valid prior photo after a failed decode. The unnecessary persistent image object URL was removed.
2. **Decoded-photo memory pressure.** New `src/ai/photoSafety.ts` rejects invalid dimensions and images exceeding **24 million decoded pixels**; canvas previews are bounded to **1180 pixels** on the longest edge. The temporary browser decode itself may still use significant memory, so this is a risk reduction, not a guaranteed memory ceiling.
3. **Aquarium saves invalidated by UI overfilling.** Design import rejected more than **120** placements, but the ordinary "add decoration" button did not enforce this ceiling. New `src/state/limits.ts` shares the count rule between persistence, add action and duplication. A 121st new item is now refused rather than making the user's saved concept fail validation on reload.
4. **Brand navigation inconsistency.** On the main studio page the `aria-label="AQUAFORM home"` link incorrectly pointed to `/collection/`. Changed to `/`, matching the collection page and actual navigation purpose.

### Regression coverage added
- `tests/photo-safety-stage23.test.ts` — scale, portrait/landscape, decoded-pixel maximum, invalid metadata.
- `tests/placement-limits-stage23.test.ts` — safe counts, boundary and malformed counts.
- `scripts/runnerless-verify.test.mjs` — YAML trigger fail-closed behavior.
- `scripts/prepare-direct-release.test.mjs` — pinned upload plan, missing files, wrong revision, binary/private JSON protection.

The tests have been **committed** but not all **executed** against a full checkout. Do not count them as passed.

### Verified live release boundaries
The public Visual V15 Worker remains on its own KV manifest `review/v15-active-manifest` with no D1, customer database or commerce binding, and previews disabled. Its source-pinned immutable V15 build is `3838cda4662734678e247ee6af699972510fc53c`. The private `aquaform-commerce-staging` Worker has `workers.dev` and preview subdomains **disabled**, and all six named commercial gating flags read as **false** through Cloudflare. These gates have **not** been loosened.

**Important:** Stage 23 fixes are in the private source repository **only**. They will appear on the public site only after a later, separately built and tested, isolated Cloudflare preview is released. The V15 site was not modified.

## Audit items deliberately left open
- Actual physical Android FPS, touch interaction, PNG export and orientation feedback.
- Full-source TypeScript, Vitest, Node integration, Vite production build in an authenticated checkout.
- Real-browser click-through QA; no browser automation run was completed in this chat.
- Manufacturer engineering and visual accuracy, licensed photographs/video/GLBs, contract pricing.
- Real protected Access/Turnstile/WAF/rate-limit tests, privacy and retention approvals.
- Production launch or enabling customer quotation/notifications/finance.

**Next user "Continue": advance two stages, Stage 24 (3D realism) and Stage 25 (phone experience), while respecting all security and quota boundaries.**
