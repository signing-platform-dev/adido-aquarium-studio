# AQUAFORM — Visual Upgrade V1: Private Photo-Led Collection

**2026-10-26 · Source-stage implemented, not deployed · current product build: Stage 4B preview**

## Why the direction changed

Twelve photos and two videos supplied by the user's aquarium-manufacturing contact show freestanding compact units, elongated cabinet-integrated pieces, statement marble effects and media-wall integration. The premium opportunity is interior-integrated **custom aquarium craftsmanship**, not just cartoon-like aquascape gameplay. AQUAFORM is a placeholder name; actual company identity and manufacturer attribution require confirmation.

## V1 delivered source

- New dedicated Vite multi-page route `/collection/` with design-reference editorial landing section, 3-step customer story, responsive filter/search, modal inspection, keyboard Escape/left/right keys and focus trapping.
- Nine descriptive reference studies comprising **12 unique private photo references**, grouped by *format*. Grouping does not imply all images depict the same physical project.
- Camera-photo publication gate: assets do not ship with public builds. A private-only development flag, `VITE_PRIVATE_MEDIA_REVIEW=1`, allows photos named `/review-media/<uploaded-id>.jpg` to appear when locally provided. Development-only checking (import.meta.env.DEV) prevents enabling this on a production Vite build. If images are unavailable, cards use labelled conceptual illustrations.
- Searchable captions accurately describe visible surfaces without inventing dimensions, manufacturers, fish species, warranty, delivery promises or prices.
- Existing 3D studio's Collection navigation directs to the new page, and the portfolio links back to the 3D designer.
- Tests cover complete photo inventory, duplicate detection, filter logic and nonpublication guard.

**Stage V1 media are purposefully not uploaded to any Cloudflare public Worker, GitHub public-assets directory or public gallery.** A local private preview package can be used for photo selection. The showroom production release waits for documented per-image rights, customer/property/person release where necessary, and the manufacturer's explicit project attribution confirmation.

## Photo-reference inventory

- `1000146702` — long under-television aquarium; media-wall integration.
- `1000146690` — pale marble-finish cabinet statement.
- `1000146694` — long gold-trim/glass and dark cabinet format.
- `1000146696` — long dark cabinet in decorated living room.
- `1000146693` — grey long cabinet by curtains.
- `1000146692` — long white cabinet near an arch.
- `1000146691` — black compact cabinet.
- `1000146695` — compact white cabinet by sofa.
- `1000146697` — white hallway installation.
- `1000146701` — another white cabinet beside barred window.
- `1000146700` — slim tank within a media console.
- `1000146699` — narrow aquarium on black pedestal.

Uploaded videos **1000146685.mp4** (~19 s vertical) and **1000146687.mp4** (~8 s horizontal) remain local-only for private review. Do not autoplay over metered connections; later implementation will consider viewport-based muted plays with poster frames, manual controls and reduced-motion/data handling.

No current-price data should be derived from the historical example quotation of GHS 10,600.

## Design system and architecture decisions

Use restrained forest-green / mineral / warm-neutral palette, strong editorial serif headings, legible sans-serif body and prominent 3D/customisation calls to action. Showcase architectural *form*, not dozens of cheap decorative objects. Keep separate showroom and studio routes rather than growing one infinite landing page. The user-provided media will be placed only after permissions; avoid stock imagery falsely described as completed work.

## Next user-directed step — Visual V2

Implement 3D **product structure first**: (1) freestanding compact, (2) extended cabinet statement, (3) media-integrated low-profile *concept* families. Update visual parameters/materials and preserve the existing valid v2 saved designs with explicit migration if necessary. Place aquascaping after structure; retaining COCO-SSD + Depth Anything V2 in the existing AI planner. Every structure remains conceptual until actual engineering specs are supplied.

## Build and verification

Run `npm run check`, `npm test`, and `npm run build`. GitHub Actions compiles bundles to private `preview-build` upon successful checks; existing Cloudflare preview is manually deployed and **is not updated by GitHub commits**. Verify the exact published source revision before claiming Cloudflare deployment.

## Required outstanding approvals

Confirm which of the photos are different installations, documented commercial image rights, property-owner/person consent, manufacturer identity, cabinet dimensions/materials, product families, delivery footprint and leads/commission agreement. Do not publish unverified source photos or present prototypes as certified safe/available products.
