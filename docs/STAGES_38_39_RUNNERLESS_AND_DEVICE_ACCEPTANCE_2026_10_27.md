# AQUAFORM — Stages 38–39 acceptance work, first checkpoint
**27 October 2026 | organization repository `signing-platform-dev/adido-aquarium-studio` | NOT A LAUNCH APPROVAL**

The original 37 source-development rounds remain addressed. Stages 38–43 are a *separate acceptance/remediation sequence*, not retroactive claims of production readiness. **Stages 38 and 39 are now in progress; neither is complete.**

## GitHub Actions conservation, independently rechecked
- Repository now resides in `signing-platform-dev` as a private repository.
- All **nine** existing `.github/workflows/*.yml` files were fetched from the transferred repository and checked. Each lists `workflow_dispatch` only; none currently lists `push`, `pull_request` or `schedule` as a trigger.
- Changes in this checkpoint have `[skip ci]` commit messages. **No Actions workflow was manually dispatched or required for these changes.**
- Do not assume Actions credits are unlimited or exclusive to AQUAFORM: organizational quota is shared. Keep workflows manual-only unless owner approves runner use.

## Stage 38 — full application build and regression acceptance: IN PROGRESS
**Implemented:** extended `tests/device-review.test.ts` with malformed local performance sampling and timestamp regression cases, so that a full Vitest suite will later reject corrupted results. Existing runner-independent entry points remain `npm run qa:core:offline`, `npm run qa:node:offline`, `npm run qa:runnerless`, and (after dependency installation) `npm run qa:offline`.

**Actually verified in this checkpoint:** freshly fetched production `src/scene/deviceReview.ts` was executed in an isolated V8 JavaScript harness after stripping TypeScript-only annotations. **14/14 scoped assertions passed**, including valid results, invalid FPS, NaN/Infinity, fractional/negative GPU counts, invalid adaptive-resolution scale, and invalid clock/quality values. This does **not** execute the checked-in Vitest test runner, full TypeScript check, Vite build, real SQLite integration suite, or browser.

**Release blocker:** full authenticated checkout in a Node 22-capable, runner-independent environment; dependency install; entire Node/Vitest/TypeScript/Vite test/build logs; fixes for any issues; immutable build manifest readback. No new visual release was deployed.

## Stage 39 — physical-device, 3D and AI acceptance: IN PROGRESS
**Fixed in production source:** `DeviceReviewSession.start()` rejects corrupted quality/timestamps; `push()` fails closed and discards the active window when frame readings are malformed, rather than emitting an invalid FPS/GPU summary. All sample data remains ephemeral and user-initiated. Tests were added to ensure bad samples cancel and cannot produce a certification-like report.

**Still blocked:** hands-on Android touch/orientation/memory/thermal/low-end performance; visual 3D snapshot/lighting comparisons; real Chrome/Firefox/Safari and screen-reader/keyboard acceptance; consented real-room ML comparison and memory/network behavior. The interactive report is *not* proof that anyone tested an actual device.

## Non-negotiable release posture
- Last separately verified **deployed** visual preview remains **V15**; newer V16+ source stays undeployed pending full verification.
- Private commerce D1/Worker remains separate, inaccessible to customers, with all six commercial flags off; no orders, payments or messages enabled.
- Manufacturer image/GLB rights, signed engineering dimensions, actual pricing and legal/security permissions remain independent owner/manufacturer approvals.

### Completion conditions
- **Stage 38 can close** only with full checkout + passing complete test/build transcripts tied to a source revision and review of defects.
- **Stage 39 can close** only after concrete device/browser/AI/keyboard/accessibility evidence tied to that same tested revision.
- Maintain an Actions-free route where possible; use paid organization runner minutes only if an essential check cannot be performed elsewhere and the owner authorizes it.

## Continued source implementation — same-day second pass
- **Rendered-frame animation correctness:** `src/scene/framePacingV25.ts` defines a capped visible-render delta. `src/scene/AquariumScene.ts` now advances fish/water only from consecutive *rendered* timestamps rather than all requestAnimationFrame callbacks. This avoids slowing animation under Balanced's deliberate lower rendering rate and avoids fast-forward after a hidden-tab gap.
- **Interrupted gestures:** aquarium editing now cancels an unfinished decoration movement, clears pointer/drag intent state and restores the orbit camera when the window loses focus or the document becomes hidden. Both listeners are removed on disposal. This prevents a cancelled touch interaction from leaving navigation locked.
- **New regression coverage:** `tests/mobile-stage25-frame-pacing.test.ts` checks the timing policy and malformed clocks; `tests/scene-interruption-stage39.test.ts` covers actual gesture gate reset plus source registration/disposal contracts.
- **Verification executed without paid CI:** fetched current GitHub production-source frame pacing and touch/drag helpers were directly evaluated in isolated V8 after removing their TypeScript type-only syntax; 32/32 focused runtime/static integration assertions passed. These are **scoped assertions** — they are not a complete TypeScript/Vitest/Vite build, WebGL runtime test, or physical Android result. Separately this turn's preceding checkpoint verified 14/14 exact-device-reading checks (with modified TS syntax) in the same scoped way.
- **Release decision remains NO-GO.** Stages 38/39 stay in progress. Do not trigger workflows, deploy V16+, activate D1 commercial APIs, or count unexecuted Vitest test files as passing results.

**Next hard dependency:** reliable independent clean checkout with full dependencies to execute the full Node/SQLite/Vitest/TypeScript/Vite suite, followed by real device and browser QA. Treat those as mandatory acceptance evidence rather than documentation-only tasks.
