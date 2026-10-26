# AQUAFORM — Visual V4 Preview Deployment and Browser QA

**Date:** 26 October 2026  
**Outcome:** A *separate public, visual-only* Cloudflare preview is now live, without activating commerce, revealing the manufacturer's private household photos, or replacing the older Stage 4B Worker.

## Review links

- **Main design studio:** https://aquaform-visual-v4-review.adidogroup.workers.dev/
- **Architecture / design reference collection:** https://aquaform-visual-v4-review.adidogroup.workers.dev/collection/
- **Jump to interactive 3D workspace:** https://aquaform-visual-v4-review.adidogroup.workers.dev/#designWorkspace
- **Jump to opt-in AI room planner:** https://aquaform-visual-v4-review.adidogroup.workers.dev/#roomPlannerArea
- **Read-only operational self-check:** https://aquaform-visual-v4-review.adidogroup.workers.dev/_review/health

The preview is a **shareable visual concept only**, not a client quotation/ordering system. The host intentionally uses no-index and no-follow instructions but is still accessible to anyone who has the URL. Do not mistake an unindexed public site for a private/authenticated site.

## Deployment architecture

1. Used the `preview-build` GitHub branch's Vite-compiled **17 text assets**, with a frozen public-preview source revision `6a185b6955479aa51d96fa0d47162d14e9fe1d9f`.
2. Uploaded those files to the dedicated Cloudflare Workers KV namespace `AQUAFORM_VISUAL_V4_REVIEW_ASSETS`. They are immutable revision-scoped keys, e.g. `review/<source-revision>/assets/<Vite-hashed-filename>`. A separate `review/active-manifest` provides an allowlist of exact files and controls which version is served. The `build-source.json` stamp and manifest checksum were pinned to the frozen V4 preview source to prevent a moving GitHub Actions branch from mixing revisions.
3. Created the **separate** Worker `aquaform-visual-v4-review` from `deploy/cloudflare/visual-review-worker.js`, bound only to `VISUAL_ASSETS` (KV). No D1, commerce service, payment gateway, Access application, customer-data storage or external messaging credential is bound. The Worker is read-only, allows only `GET` and `HEAD`, and returns **404** for `/api/*`, `/staff`, `/admin`, and source-like paths.
4. Enabled its own `workers.dev` review URL without changing **`adido-aquarium-stage4b-preview`** or the **private `aquaform-commerce-staging`** Worker.
5. Added noindex headers, noarchive/noimageindex, same-origin and framing controls, a limited content security policy, long-lived hashed JS/CSS caching and no-store HTML. This is *not* authenticated access; it simply blocks commercial API routes.
6. The supplied household aquarium photographs and videos have **not** been uploaded, embedded or published. Collection items currently use editorial/concept illustrations and safe architecture labels pending attribution and rights approval.

## Verification evidence

**GitHub CI:** workflow run `40392906009`, commit `f0e4ee2bc28322afeafab8f71fdcc63451ac1979`: 53 Vitest frontend tests and 43 Node tests **passed (96 total)**, including three new static-only Worker tests. TypeScript checking and the Vite build passed.

**Live browser smoke:** independently opened the deployed home page and collection and verified that JavaScript generated actual navigation and the page text (not merely static server HTML). `/_review/health` returned `mode=visual-only, backend=false, commerce=false, notifications=false, mediaPublication=false`. `/api/commerce/config` returned **404**, so the visual preview cannot accidentally submit an enquiry. The `build-source.json` endpoint returned the frozen 6a185b source revision.

**Cloudflare Browser Rendering (emulated viewports):**
- **390 × 700 mobile:** homepage renders readable premium typography, the five-step horizontal journey control and AI room planner entry banner.
- **390 × 700 mobile:** collection page renders its feature heading, concept rather than real photo, 3D Studio CTA and copyright/rights disclaimer. Dynamic page shows **9 editorial design references**. This number denotes design concept cards, not nine confirmed customer installations.
- **390 × 700 mobile, `#designWorkspace`:** Three.js aquarium is **visibly rendered** on canvas with plants, glass, a metal-frame stand, perspective/front/top controls, Balanced/Immersive quality switch, dimensions and component counts. This is concrete browser execution of the 3D graphics, **not photorealism or a manufacturer-certified product**.
- **390 × 700 mobile, `#roomPlannerArea`:** opt-in photo input and explanatory AI interface present. No room photo or neural model was uploaded or executed during this check.
- **1200 × 750 desktop:** multi-column 3D editor layout renders: decorative-piece panel on left, live aquarium in centre and dimensions/material controls on right. No obvious major overflow in the captured viewport. Typography and layout benefit from further high-resolution visual polish.
- **1280 × 800 desktop:** homepage and room-planner banner render; main navigation and five-step journey are visible.

**Honest design findings:** Real 3D rendering is functional, but the default **Balanced** scene currently looks **stylised, somewhat basic and not at premium photorealistic furniture-advertisement quality** (simplified plants, cabinetry/glass reflections, lighting and room background). The premium design goal remains legitimate, but additional materials, licensed/high-quality assets, lighting and art direction are required. The mobile journey navigation horizontally scrolls; test discoverability on actual small devices. The collection has not yet published the photographer/manufacturer's real work for rights reasons. These should not be represented as finished photorealistic commercial products.

## Explicitly NOT verified

- Hardware Android/iOS tablet and low-power phone testing, measured WebGL FPS, GPU memory/thermal limits, or touch-gesture reliability.
- Full automated browser click-through, file upload, model inference, 3D inspiration acceptance and accessibility audit (browser automation service was unavailable due a separate wallet-credit limitation; **Cloudflare headless snapshots** and live-rendered content checks were used instead).
- Real-image AI detector/depth accuracy, camera perspective dimensions or glass/stand engineering safety.
- Email/WhatsApp delivery, quotations, commission, finance and customer intake on this visual-only Worker (intentionally unavailable).
- Signed manufacturer publication rights, commercial pricing/catalogue, privacy/retention/deletion, Access or Turnstile production credentials, validated Ghana legal/data processing requirements, banking evidence, incident/backup drills, WAF and anti-abuse tests on public commerce services.

## User device review / acceptance checklist

1. Open the **main preview** on an actual Android device over mobile data. Confirm layout readability and swipe the five-step journey menu; try landscape and portrait.
2. Open **collection**, choose a conceptual style card and explicitly confirm the transition into the 3D designer (existing saved designs must not be silently replaced).
3. Orbit/zoom the aquarium with pinch and touch, switch perspective/front/top and Balanced/Immersive, then modify widths/cabinet finish/plants. Check FPS, input lag, thermal behaviour and visual realism.
4. Open the **opt-in room planner**, choose only a test/mock room photo, verify it remains local, and run the real AI models only after consent. Validate unreliable placement/measurements are called conceptual.
5. Check mobile/readability/keyboard interaction, reduced-motion behaviour and quotation fallback; never supply real customer contact information on this visual preview.

## Next user-directed milestone

**Visual polish and device acceptance**, using observed default 3D limitations and the user's actual-phone findings. Meanwhile, restore/strengthen real Access-protected private staging runtime flows, retention/deletion and manufacturer commercial/portfolio sign-offs before **any** commercial release. Production remains on hold.
