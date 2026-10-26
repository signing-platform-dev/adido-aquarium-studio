# AQUAFORM Visual V4 — Joined Customer Journey

**Date:** 26 October 2026  
**Delivery:** implementation in GitHub source. GitHub CI build checks and manual Cloudflare/physical device acceptance are separate gates.

## One coherent journey

`/collection/` → `/?inspiration=<curated-id>#architectureChooser` → `/#designWorkspace` → explicit opt-in AI planner button → `/#commerceArea`.

1. **Discover:** searchable editorial design-reference collection, nine themed studies mapped to the twelve private photograph references. Images remain **withheld from public builds**; no real manufacturing claim or public media has been authorised. A study detail view now includes an explicit **Use this style as a 3D starting point** link. Query data is an allowlisted short editorial study ID, never photograph bytes or customer information.
2. **Select:** the studio shows a dismissible inspiration banner with the suggested architecture family and finish. **Nothing changes automatically.** Only pressing *Use this style* applies the mapped conceptual 3D family/finish/dimensions in one undoable design mutation, while keeping the current plants, fish, other decorations and unrelated equipment preferences. Decline preserves the entire draft. The inspiration query argument is removed after choice.
3. **Customise:** a mobile-scrollable five-step navigation connects the collection, structure selector, Three.js editor, room planner and commerce section. Design data remains local in the existing versioned state; the public inspiration URL holds no design JSON.
4. **Place in room:** both the top journey action and commerce section invoke the existing **lazy-loaded** room planner explicitly. The room photograph stays local in the browser. Direct navigation to the room anchor opens only the planner interface; neural model execution and the additional depth download are still separate opt-in actions. COCO-SSD object detection and the larger optional Depth Anything V2 model are still separately user-triggered with the previous consent gate. No automatic model download occurs by merely visiting a section.
5. **Request human review:** the commerce form now reflects the **current in-memory editor state**, not just the last successful localStorage save. The main editor dispatches a version-3, clone-based `aquaform:designchange` event after redraw. Commerce independently validates and clones its snapshot before showing dimensions, structure, canopy/finish and submitting a design. When localStorage is blocked, the active design still reaches the form through this same-page event. No room photo, depth map, third-party model data or property image accompanies the enquiry.

## Privacy, rights and no-sales release gate

- Stage 5A enquiry intake remains fail-closed unless *all* server authorisation, D1, Turnstile, actual HTTPS policy URL and explicit launch flags exist. V4 does **not** enable real customer intake or manufacture orders.
- The manufacturer's twelve photographs and two videos remain unpublished; study descriptors are not validated proof of his manufacturing work. Approved per-image commercial rights, property/person permission and attribution are required before publication.
- The browser remains a **concept design**; it cannot certify dimensions, glass thickness, floor loading, electrical safety, wildlife compatibility, delivery or actual price.
- No commission calculation or automatic customer communication was added at V4.
- Artificial 3D content does not claim to reproduce verified existing products.
- Analytics/cookies and external tracking were **not** introduced in this integration. Google Fonts from existing pages are the only pre-existing external text-style dependency (not newly added).

## Test plan

`npm run check`, `npm test`, `npm run build`, then examine GitHub Actions results and build-source stamp on `preview-build`.

The new `tests/journey.test.ts` covers all editorial references, allowlisted inspiration IDs, single-parameter links only, restoration of existing decorated drafts, safe migration/format changes, no transmission of private images, and the full sequence of deep-link destinations.

Further manual acceptance required:
- Open `/collection/`, filter, open a study, activate *Use this style*, verify explicit user choice, then decline and repeat with apply; check undo restores the exact prior form.
- Confirm an existing saved draft, prior shared `#design=` links and new V3 projects are not silently overwritten.
- On a phone, navigate through five steps; open AI planner; confirm no photographs are sent to servers and heavy AI download is separately opt-in.
- Test the live commerce form using D1 staging and verify in-memory edits are used even where storage is denied; no production intake.
- Desktop keyboard and focus checks, narrow Android screens, V3 actual hardware GPU speed and browser screenshot comparisons.
- Cloudflare staging preview of *exact* successful build commit, with no customer data collection, separately gated.

## Next user-directed stage

**Stage 5A verification and Cloudflare staging hardening** (existing backend). Then **Stage 5B manufacturer quotation/order operations**, **Stage 5C contract-based commission ledger** and **Stage 5D notifications and launch controls**. Technical image asset realism/device QA and manufacturer approvals remain open quality gates, not erased by this V4 integration.
