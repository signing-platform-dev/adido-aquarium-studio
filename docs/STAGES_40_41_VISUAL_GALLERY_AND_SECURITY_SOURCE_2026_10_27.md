# AQUAFORM — Stages 40–41: gallery polish and private-commerce security (source checkpoint)
**27 October 2026 | `signing-platform-dev/adido-aquarium-studio` | zero GitHub Actions dispatched | no production deployment or commerce activation**

These are **acceptance/remediation** stages following the original 37 source-development stages. They are advanced in source only; external evidence still blocks closure.

## Stage 40 — premium visual presentation: SOURCE ADVANCED; ACCEPTANCE OPEN
- Added `src/scene/galleryStudioV17.ts`, a deterministic, immutable set of natural/evening/marine **dark exhibition-room palettes**. This replaces the earlier bright grey-green 3D wall, ground, background and fog with restrained charcoal, blue and deep-sea interiors for a more architectural showroom presentation.
- Updated `src/scene/AquariumScene.ts` to reuse material instances for gallery wall and ground, apply the selected mood in `applyStudioLighting()`, and **remove the legacy bright-room reset** inside `setDesign()`. The 3D design itself, equipment constraints, fish options, glass specifications and saved-design schema are unchanged.
- This change needs **no downloaded HDRI, video, photography or manufacturer textures**, no new runtime dependencies and no extra draw-call-intensive lights. It is an art-direction improvement, not photorealism or an approved installation.
- Added `tests/gallery-studio-stage40.test.ts` for palette bounds and scene integration.
- **Unresolved:** complete Vite/TypeScript/Vitest bundle, real browser/phone screenshot comparison, accessibility/contrast validation, manufacturer source-photo/GLB publication rights and measured truthful product specifications. Latest *deployed* review remains V15; the new look is **not visible at V15**.

## Stage 41 — customer intake and identity defense: SOURCE ADVANCED; PRODUCTION SECURITY OPEN
- Added `server/public-intake-errors-stage41.mjs` as an explicit fail-closed public-error classifier. Known request-validation messages remain readable; oversized/incorrect content-type returns appropriate status; arbitrary internal D1/SQL/vendor errors and thrown objects become a fixed generic 503 response. No raw exception content is reflected to prospective customers.
- Updated `server/commerce-worker.mjs` to use that classifier and to reject excessively long/malformed Access JWT assertions (overall token >8 KiB, any segment >4 KiB, missing/empty/overlong `kid`) **before** attempting JWKS lookup. Genuine Cloudflare Access RSA signatures, issuer, audience, lifetime and role checks remain mandatory.
- Added `server/security-stage41.test.mjs` and registered it with `npm test`, `qa:node:offline`, `qa:core:offline`, and `scripts/release-preflight-stage36.mjs`.
- **Unresolved:** all full real Node/SQLite/JWT integration, encrypted backup/restore, effective production Cloudflare Access role policy, Turnstile, WAF/rate binding, privacy/retention review, signed manufacturer and finance terms, and owner authorization. Existing private commerce staging is **not** activated by these changes.

## Checks performed independently, not CI
- 73 focused V8 assertions against live-connected GitHub source passed: actual gallery palette function, actual public-error function, related GitHub source integration and registered-test-path checks.
- 7 focused malformed/oversized token cases were executed against the actual `authorizeStaff` body with network stubbed to disallow JWKS fetches; all correctly returned null. **This is not a real signed-JWT verification run**.
- Tests files are committed and registered, but **the Node test runner, TypeScript, Vitest, Vite, actual Three.js WebGL browser, physical Android and D1/Access end-to-end suites have NOT been executed** in this checkpoint.
- No GitHub Actions workflow dispatch, Cloudflare configuration change, D1 migration, backend public-route change, or new preview deployment occurred. Messages use `[skip ci]`, and the repository's nine Actions workflow definitions were previously checked as manual-only.

## Acceptance / release decision
- **Stage 40 remains open** until a clean, source-pinned complete frontend build with mobile/desktop visuals and rights/engineering evidence.
- **Stage 41 remains open** until full isolated and live protected-security acceptance with proper commercial controls and approved legal terms.
- **Stage 42 (next):** run authenticated synthetic business workflow acceptance and reconciliation; maintain private launch flags OFF.
- **Stage 43 (later):** independent build provenance, visual-only promotion review, then separate written commercial GO/NO-GO. Never automatically promote the commerce Worker.

**Actual current decision: NO-GO for V16+ public release and commercial activation.** Continue implementation and runnerless QA, then obtain the indispensable human evidence.
