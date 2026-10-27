# AQUAFORM — Stages 28 and 29, 27 October 2026

## Stage 28: Professional configurator and supplier review worksheet

Implemented `src/configurator/manufacturerWorksheetV28.ts` and the live checklist in `src/main.ts`. Each design now generates a locally downloadable, nonbinding eight-part manufacturer worksheet covering actual user-selected preferences for external envelope dimensions, architecture, cabinetry, water system, filtration, lighting, visual livestock/decor and service scope. Every item remains either a decision needed, a customer preference entered, or a question requiring specialist review. The document includes existing attention warnings and an explicit distinction between external bounding volume and actual usable water volume. It includes **no customer identity, prices, photographs, transactions, signed manufacturer approvals or submission endpoints**. Saved concepts and the existing versioned manufacturer design pack remain supported.

The main design editing transaction now uses the existing `validateDesign` before it changes undo history, local storage or the rendered scene. Rejected edits preserve the previous concept rather than storing a corrupted configuration. Users can expand the live checklist and manually download a JSON worksheet to their device. This is NOT an order, quote, safety certificate or proof that any configuration is manufacturable.

Test source committed: `tests/manufacturer-worksheet-stage28.test.ts`.

## Stage 29: Safer on-device AI room visualizer and photo lifecycle

Implemented `src/ai/roomInteractionV29.ts` and refinements to `src/ai/RoomPlanner.ts`:

- The overlaid aquarium can be moved using focused keyboard arrow keys, Shift+arrow for larger visual adjustments, or five mobile buttons including Reset position. Sizing retains the tank's selected aspect as an illustrative image composition and is bounded within the canvas. The underlying COCO-SSD and Depth Anything V2 models remain genuine pretrained models with existing opt-in/lazy loading rules, and their results remain *photo-relative*, not room dimensions.
- A prominent **Clear photo and analysis** button invalidates current photo/inference callbacks, clears all three page canvases, hides prior detections/candidates/depth heatmaps, resets depth download consent and the file input, removes the room preview from the current page, and disables analysis/export until another photo is selected. Page disposal also invokes that cleanup before removing the UI. Already-started local inference/model downloads may continue until the browser completes them; a previous downloaded file is not remotely deleted.
- Pointer events are tied to the initiating finger's pointer ID. Browser cancellation and an incoming second finger revert uncommitted room mock-up drags.
- Export is disabled while loading or without a photo. A user-initiated saved mock-up now uses bounded in-browser PNG Blob export rather than allocating a large base64 data URL, with revoked temporary object URL after the download starts. A stale asynchronous export cannot finish after a photo is cleared.
- No upload of room photographs and no server-side personal-photo storage were added. User-initiated downloaded files and cached pretrained model files remain under the browser/device's own control.

Test source committed: `tests/room-interaction-stage29.test.ts`.

## Verification and release gates

The private GitHub repository contains source changes and regression tests for both stages. A limited independent check performed on the fetched current source evaluated worksheet construction, bounded overlay maths and key UI integration points. Those isolated checks **passed**. The complete `npm run check`, `npm test`, Vite build, real-browser workflow and physical Android memory/performance checks **have not run** and therefore cannot be claimed as green.

The isolated public Visual V15 site is still the last previously verified Cloudflare preview. These new features are source-only and require a complete Actions-free build, independent readback of immutable Cloudflare assets and visual testing before a newer preview is announced. Public commerce, quote intake, payments, messaging and supplier media publication remain disabled. No GitHub Actions minutes were consumed.

## Next pair

The next user-directed `Continue` covers **Stages 30–31**: customer-facing navigation/accessibility/SEO/performance, then privacy, permissions, legal/contract documentation and data lifecycle controls. **Eight numbered stages remain (30 through 37), four two-stage development rounds.** Supplier rights/engineering signoff, full tests and physical phone acceptance remain release dependencies.
