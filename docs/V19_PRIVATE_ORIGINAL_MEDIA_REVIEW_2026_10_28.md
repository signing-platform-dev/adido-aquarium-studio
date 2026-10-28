# AQUAFORM V19 private original-work showroom — media recovery and preservation
**28 October 2026 | PRIVATE LOCAL REVIEW | NOT deployed, NOT an online public gallery**

## Recovered
- Original native Library resource `AQUAFORM_V1_Private_Photo_Showroom.html` with **12 genuine previously supplied photographic references**, embedded as data URIs. Source photo identifiers: `1000146702`, `1000146690`, `1000146694`, `1000146696`, `1000146693`, `1000146692`, `1000146691`, `1000146695`, `1000146697`, `1000146701`, `1000146700`, `1000146699`.
- Original native Library resource `AQUAFORM_V1_Private_Showroom_Preview.zip`, containing source clips `1000146687.mp4` (**8.43 s**, 1,534,223 bytes) and `1000146685.mp4` (**18.86 s**, 2,354,204 bytes).
- These were the maker-supplied/private reference assets described in the October 26 handoff. One shows a person in a living room; interiors may identify properties. The twelve images may include multiple angles of the same project, and cannot be called twelve distinct verified installations.
- The screenshot of an aqua-blue reef aquarium in the user's latest question was an assistant illustrative image, **not** published on the V18 website. Do not represent it as the manufacturer's installation.

## Built real V19 local site
Built a new **7-page private review** using the recovered real aquariums and oceanic blue/ivory/charcoal/coral palette: `index.html`, `collection.html`, `films.html`, `experience.html`, `about.html`, `consultation.html`, `privacy.html`. Includes mobile layout, filtering, lightbox, original MP4 playback on demand with no autoplay, and a local-only project brief; the illustrative V18 public 3D viewer is linked as optional.
Generated two private-review artifacts in the current ChatGPT session:
- `AQUAFORM_V19_Private_Originals_Showroom.zip` (6.3 MB; unpack before opening `index.html`; 12 JPG originals and 2 MP4 clips with original file bytes).
- `AQUAFORM_V19_Private_Originals_Single_File.html` (14.2 MB; all original photographs and both videos embedded, in-page gallery and media sections, so it can be opened directly in a browser with no extraction).
These artifacts are deliberately **not** copied into GitHub source, Cloudflare public KV, or the V18 public Worker.

## Source integrity and local tests
- Parsed all 12 embedded source images and decoded without failure.
- Verified both clips via ffprobe (durations above).
- All 7 HTML pages have valid `main` and known relative links; no missing local image/media/script/style references. 12 JPGs and 2 MP4s in ZIP; zip CRC test returned OK.
- `node --check` passed for local frontend controller; single-file version contains 12 unique photo references (with duplicates for thumbnails), all original media as data URIs and no `assets/` dependencies.
- Chromium screenshot attempt in this sandbox timed out; actual visual/UI and Android playability need the user's phone test.
- No GitHub Actions workflows dispatched or minutes consumed; original V18 public Worker and commerce staging left unchanged.

## Publication rights gate
**Manufacturer/photographer and property/depicted-person authorization is needed before putting the source media in a publicly reachable Cloudflare site**. User instruction to use the media for the AQUAFORM project is sufficient for local/private design review, but not proof of third-party publication rights. After clearance, deploy selected photographs/videos (preferably high-quality, anonymous, distinct projects), not fake stock-work claims, with accurate project descriptions.
