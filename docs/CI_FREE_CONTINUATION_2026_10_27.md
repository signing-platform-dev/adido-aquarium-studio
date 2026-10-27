# AQUAFORM — CI-free continuation and live-release safety (27 October 2026)

## Verified checkpoint
- Latest publicly accessible non-transactional review: **Visual V15** at `https://aquaform-visual-v15-review.adidogroup.workers.dev/`, 3D editor at `/#designWorkspace`.
- Its verified `/build-source.json` identifies revision `3838cda4662734678e247ee6af699972510fc53c`.
- The public `/_review/health` currently identifies visual-only mode with `backend`, `commerce`, `notifications`, and `mediaPublication` all `false`. This is not a checkout or customer enquiry portal.
- Visual V13 added opt-in, locally retained Balanced/Immersive actual-phone QA. V14 changed PNG snapshots to explicit bounded on-demand capture rather than retained WebGL drawing buffers. V15 added pixel-area framebuffer ceilings (Balanced 2.0 million; Immersive 3.2 million pixels). **Real physical Android FPS and screenshots remain unverified**.
- The backend `aquaform-commerce-staging` is still private D1-backed staging. On 27 October its six approval/request/customer/operations/commission flags were verified `false`. A previously enabled Workers.dev subdomain was switched **off**; preview URLs also remain **off**. No commerce was turned on.

## GitHub Actions quota protection
GitHub Actions included minutes have been exhausted according to the owner. Do not trigger `workflow_dispatch`, reruns, deployment actions or any automation that depends on hosted GitHub runners without renewed owner approval.

All nine existing AQUAFORM workflows were verified **manual-only** (including one overlooked staging workflow corrected in Stage 22) (no automatic main-branch push triggers):
- `.github/workflows/ci.yml` ("Studio Checks"; former `push` + `pull_request`)
- `.github/workflows/protected-staging-smoke.yml` (former `push`; corrected Stage 22).
- `.github/workflows/visual-v9-smoke.yml` through `.github/workflows/visual-v15-smoke.yml`.

Each update was committed with `[skip ci]` as additional protection. For all subsequent commits use `[skip ci]` too, and check that no other workflow can run on events outside GitHub's supported skip rules. The automation remains callable manually in the future, but **do not call it while the quota is exhausted**.

## Stage 22–23 implementation handoff
The executable offline scripts are `scripts/runnerless-verify.mjs`, `scripts/prepare-direct-release.mjs` and their Node tests. From a complete checkout, `npm run qa:runnerless` checks the workflow gates without installing any packages; `npm run qa:offline` runs TypeScript, all tests and Vite locally when dependencies are installed. See [implemented stages, remaining QA gates and upcoming Stage 24/25](STAGES_22_23_CI_FREE_AND_TECHNICAL_AUDIT_2026_10_27.md). This does **not** mean a fresh full build ran in this chat runtime.

## No-Actions implementation and publication method
1. Change tracked source through the connected GitHub repository, using a `[skip ci]` commit. Preserve immutable past review versions; never rewrite the V15 source provenance.
2. In an available temporary Node development runtime (not the owner's broken computer), independently verify new source: dependency installation, `npm run check`, `npm test`, `npm run build`. **Do not claim these pass unless actually executed**. If the full source and dependencies are not available, stop before deploying a newly built visual version.
3. Use the connected Cloudflare API to publish a **separate visual-only Worker** and immutable versioned KV asset set, not GitHub Actions/Pages auto-deploy. Verify bytes, content type, absolute paths, asset references and stamped GitHub source revision before switching its own manifest key. Never attach D1/commerce secrets to a public visual Worker.
4. Independently GET/HEAD smoke-test home, collection, script/CSS URLs, `/_review/health`, provenance and 404s on `/api/commerce/*` and `/staff`. Preserve noindex and security headers. Recheck locked staging gates and previous preview health.
5. On a real Android device, compare the *same* design in Balanced and Immersive. Verify one-finger orbit, two-finger zoom, selection/drag, portrait/landscape, design save/reload and user-triggered PNG snapshot. Only the owner can certify hardware performance; no report is automatically transmitted.

## Launch blockers still open
Do not publish the user's private portfolio photos/videos or manufacturer model/scans without documented permission and attribution. Real manufacturer parameters, load/glass/livestock safety review, genuine prices/agreements, privacy notice/data retention and authenticated Access/Turnstile/rate limiting are not launch-certified. The product remains a professional conceptual 3D design studio, not a live merchant or verified engineering tool.

## Near-term next implementation
Continue premium mobile interaction and compositional quality with lightweight reversible changes, while keeping physical-device QA and supplier asset clearance as independent release gates. New source stages may proceed using **zero GitHub Actions minutes**; newly deployed previews still require successful non-Actions build and runtime verification.
