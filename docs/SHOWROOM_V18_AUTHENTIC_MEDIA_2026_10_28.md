# AQUAFORM V18 — authentic manufacturer-supplied installation media
**28 October 2026 | Uploaded and deployed: `aquaform-showroom-v18-review.adidogroup.workers.dev` | NO COMMERCIAL GO**

## Correction of the public preview
The earlier showroom had only third-party Wikimedia stock/reference images, even though the original user supplied real aquarium installation photos and videos in previous project conversations. Those original files were recovered from the user's ChatGPT file library:
- `AQUAFORM_V1_Private_Photo_Showroom.html` — 12 embedded actual installation photographs.
- `AQUAFORM_V1_Private_Showroom_Preview.zip` — original photo showroom plus the two original uploaded MP4s; originals independently materialized as `1000146685.mp4` (480×624 H.264 ~18.86 sec) and `1000146687.mp4` (1024×576 H.264 ~8.43 sec).

The live V18 showroom now serves **nine** original photographs via a dedicated Cloudflare KV namespace bound as `SHOWROOM_PHOTOS`. Supplied image source IDs:
`1000146690,1000146696,1000146693,1000146692,1000146691,1000146695,1000146697,1000146700,1000146701`.

The image with a visible person (`1000146702`) and another with partial people (`1000146694`) have not been published; do not publish until direct subject/client permission is verified. Another source (`1000146699`) remains unselected. Some of the chosen photos show private home interiors; all require client/property and photographer publication-rights checks before any public commercial site.

**Both** original MP4s were transferred into the same dedicated Cloudflare KV namespace as base64 text. The Worker serves on-demand JPEG and MP4 responses at explicit allowlisted `/media/photo-*.jpg` and `/media/clip-*.mp4` paths. MP4 delivery includes byte-range/206 support and `Content-Type: video/mp4`. CSP now includes `media-src 'self'`; image URLs no longer point to Wikimedia stock media.

## Presentation delivered
- Homepage hero and collection now highlight actual, supplied aquarium installations. Eight real-image gallery cards are organized by cabinet/project format, without falsely calling freshwater examples “marine reef.”
- `/films/` is a dedicated original-video page, also linked from the homepage, desktop/mobile nav and footer. Video controls are **manual** with `preload="none"` and `playsinline`, with source photograph posters. Neither video autoplays.
- Review links:
  - Home: https://aquaform-showroom-v18-review.adidogroup.workers.dev/
  - Gallery: https://aquaform-showroom-v18-review.adidogroup.workers.dev/collection/
  - Films: https://aquaform-showroom-v18-review.adidogroup.workers.dev/films/
- Source of truth: `deploy/cloudflare/aquaform-showroom-v18-worker.js` in the private repo.
- A separate portable, self-contained offline photo-and-video reference file exists for personal review (created in the conversation) and can be used if browser streaming is unavailable.

## Verified vs pending
- Cloudflare authenticated upload of the Worker with KV binding succeeded; API confirmed script and subdomain enabled.
- Nine image values and two video values were PUT to dedicated KV with 200 status; separate authenticated KV read verified an original JPEG base64 payload.
- External page retrieval confirmed homepage, collection, Films, credits, and experience pages are accessible with links and actual photo source URLs. Binary MP4 fetches returned a binary/empty-content extractor status, **not** HTTP 500 (not a guarantee of real playback).
- Twelve isolated V8 assertions against current Worker source passed for correct byte-range responses, photo MIME, HEAD and read-only/deny routes. This is not an actual Chrome/Android video playback test.
- **No GitHub Actions workflows executed**. Previous visual V15 and private commerce Worker unchanged. Read-only Worker with noindex remains **publicly accessible by direct URL**; noindex is not authentication.
- The 3D viewer is still an original conceptual Three.js tank, not 3D reconstruction of the filmed manufactured aquarium.
- **Release blockers:** manufacturer’s confirmed image license, photographer and homeowner/property consent, rights to any television/media audio captured in video, product specs/prices/legal terms, physical Android video and WebGL playback QA, commercial permissions.

**Priority:** Validate website on the user's Android. Before wider publication, obtain formal rights and either crop the second video to exclude any copyrighted TV broadcast or use cleared footage. The stock watermark image shown in an earlier ChatGPT illustration was never licensed for commercial publication and is not used on site.
