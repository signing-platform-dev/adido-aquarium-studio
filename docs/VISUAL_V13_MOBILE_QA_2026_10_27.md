# AQUAFORM Stage 18 — V13 Mobile Evidence and Compare-Mode QA
**27 October 2026 — staged implementation log**

## Verified checkpoint
Last completed Stage 17 shipped Visual V12 on its own KV-only Worker with 17 immutable verified assets, no commerce APIs, and running safety smoke checks; the GitHub main baseline `dac9a0fc7a58b427601c5e739da8a8543559a265` had successful CI `40497407008` with 176 tests. Cloudflare commerce operations remain locked. The scheduled hourly AQUAFORM automation is active; this stage is being undertaken in response to an explicit `Continue` command, not the scheduler.

## Stage 18 changes
The source introduces `MobileTierComparison`: a fully browser-local, explicitly requested Balanced-versus-Immersive QA workflow that collects six performance reading windows **per mode**, the lowest adaptive-resolution ratio, median and worst FPS, draw-call peaks and geometry triangles. Comparison only happens for the *same in-memory design*; editing that design invalidates the old paired evidence. No telemetry, cookies, IP/device fingerprint, room photos, personal data, stored user agent or automatic upload.

The page displays the next required mode, whether adaptive lowering occurred, and a non-certified interpretation. The optional user-initiated Copy/Download of the existing manual acceptance report now appends the quality comparison and labels it V13. Existing device acceptance and touch check remain available.

Four new Vitest cases check both modes, design reset, malformed data, privacy and reading scale propagation. No startup benchmark runs automatically. This change does **not** assert performance improvement: actual on-phone runs and a controlled visual comparison are still required.

## Verification / deployment
Do not call V13 live until CI has passed, its independent immutable `preview-build` is verified and a **new** `aquaform-visual-v13-review` KV-only Worker is published. Keep V8–V12 and the administrator commerce Worker untouched; preserve all commerce flags disabled. After source verification, run an anonymous negative smoke against all public routes and test the download button manually on a device.

**User input still required:** To prove mobile results, open the V13 designer on an actual Android phone, run the six-window check in Balanced and Immersive using the same design, and share only the optional anonymous text report and subjective blur/touch feedback. Do not treat browser automation or a 3 FPS off-device reading as the phone's capabilities.

## Stage 18 completed source and visual release verification

A separate **visual-only** preview is now live at https://aquaform-visual-v13-review.adidogroup.workers.dev/ with editor at `/#designWorkspace`. This new Worker has exactly two bindings (KV `VISUAL_ASSETS`, `VISUAL_MANIFEST_KEY=review/v13-active-manifest`), no D1 or money processing; preview URLs disabled. The existing V12 Worker and Access-protected commerce backend were not changed.

- GitHub source revision `112011b59667b040201773e2d0f6d6bf6c1f4b5b` passed `Studio Checks` CI run `40499312378`: **99 frontend Vitest + 81 Node tests = 180 passing**, with TypeScript and build successful.
- All **17** compiled V13 asset values passed content readback, Git blob SHA-1, and byte-size checks against the source-pinned GitHub `preview-build`: **12** new immutable source-revision objects and five independently content-matched older chunks.
- Independent JavaScript-rendered V13 page returned the new QA interface and the on-device comparison explanation. `/build-source.json` matched the intended source; `/_review/health` returned `backend=false`, `commerce=false`, `notifications=false`, `mediaPublication=false`; `/api/commerce/config` and `/staff` returned 404.
- The newly added `visual-v13-smoke` GitHub Action runs automated GET/HEAD-only safety/source checks on pushes and manually. It does **not** constitute an actual physical-phone acceptance test.
- The opt-in local reports avoid personal or photographic data and remain entirely in browser memory unless the user explicitly copies/downloads the report.

**Physical-device acceptance remains blocked on user participation**. Only the user can test V13 on their real Android phone, choose the same scene, start a six-window performance check in Balanced, switch to Immersive, run it again, inspect quality and touch behavior, then optionally copy/share the local report. Do not assert any actual FPS gain from these infrastructure checks. Any later performance fine-tuning should use the user's real-phone findings.
