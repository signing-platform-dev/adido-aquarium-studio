# Stage 3 — Professional Aquarium Configurator

## Delivered on 26 October 2026

The working **Stage 3 preview** is hosted in the user's Cloudflare account at:

https://adido-aquarium-stage3-preview.adidogroup.workers.dev/

This is an experimental quote-preparation workspace. It is **not** live ordering, an engineer's CAD drawing, a medically/biologically validated habitat tool, or an inventory catalogue.

### Professional editing tools

- Full interactive aquarium with front/top/perspective camera controls.
- Adjustable dimensions, including **exact centimetre entry**; external box volume shown as a simple approximation, never water capacity.
- Select, drag, edit X/Z *indicative centre offsets*, rotate, rescale, duplicate or remove components.
- **2 cm / 5 cm / 10 cm** snapping settings, off switch, and a **10 cm grid** overlay.
- Undo/redo and cleared/restored local drafts.
- Four composition presets: nature, river, minimal, ocean-inspired. Marine preset is an aesthetic concept, not livestock selection.
- A locally saved personal gallery of up to eight concepts.
- Export full design JSON, copy a shareable URL with embedded design data, capture a 3D preview PNG, and prepare a manufacturer-review quotation brief.

### Manufacturer preferences (NOT a verified catalogue)

A user can express intended preferences for:
- Freshwater or marine (or request advice).
- Metal-frame stand or storage cabinet.
- Matte-black, light-wood, or dark-walnut finish.
- Internal, external canister, or sump filtration (or request advice).
- White, planted-tank, or reef-inspired lighting.
- Aquarium-only, delivery or delivery-plus-installation.

The 3D scene updates its conceptual cabinet / stand display when the user changes stand or finish. No price, exact material SKU or availability is implied.

### Helpful warning logic

The design review calls attention to mismatched water-system/lighting preferences, generic fish assets in marine concepts, filtration planning, oversized builds needing a qualified structural review, and livestock welfare. These are prompts to consult the manufacturer, **not safety certification**. The outgoing brief includes relevant warnings.

### Compatibility and data

- Existing **v1 local designs are migrated** to a v2 schema, retaining placements.
- Invalid stored options and malformed shared links are rejected.
- A shareable URL includes **only the user's design**, not name, address or photos. A URL recipient must explicitly approve loading the shared concept over their current draft.
- The optional "Share via WhatsApp" button opens a draft through WhatsApp — it does not automatically send a message or register a lead.
- Saving the gallery is on-device only (browser localStorage). No cloud sync, accounts or customer dashboard.

### QA

Automated Vitest tests cover migrations, invalid choices, cm coordinate conversion, snapping, presets, review warnings and quotation briefs. GitHub Actions performs TypeScript checks, tests and a Vite build.

Browser checks were performed at **390 px mobile** and **1440 px desktop**; no horizontal overflow, with WebGL canvas available. Interactions tested: selecting, adding, options, exact dimensions, snapping, grid, gallery save, preset, undo, manufacturer brief and dialog controls. **Physical mobile/GPU QA remains outstanding.**

### What still requires the manufacturer

We need real product images/videos, manufacturing constraints, available stand/lighting/filter hardware, glass/specification rules, service areas, lead times, and quotation procedures. This version offers conceptual options only until such facts are supplied.

## Checkpoint

**Stage 3 demonstration built and tested.** The next user command **“Continue”** advances to **Stage 4 — AI-assisted room planning**. Stage 2 licensed visual-asset polish and Stage 3 manufacturer-specific catalogue verification remain open dependencies and must not be misrepresented as complete.

Development is backed by the private GitHub repository. The deployed Cloudflare Worker is a manual snapshot of the tested compiled bundle; GitHub pushes do not automatically update that Worker.
