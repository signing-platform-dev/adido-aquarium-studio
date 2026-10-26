# Adido Aquarium Studio

A premium, interactive **3D aquarium design configurator** for AQUAFORM, an Adido Group commerce project. Customers will eventually design aquariums and request manufacturer-reviewed quotations.

## Status

**Stage 1 complete; Stage 2 rendering upgrade delivered** on 2026-10-26. The next user-directed milestone is **Stage 3 — Professional configurator tools**. Licensed high-fidelity model replacement and hands-on device testing are still pending visual-polish tasks. The repository is private, and procedural models must not be represented as photographs or exact manufacturer products.

## Working Stage 2 preview

https://adido-aquarium-stage2-preview.adidogroup.workers.dev/

This preview runs on **Adido Group Cloudflare Workers**. GitHub Actions automatically runs source checks and publishes compiled assets to a private `preview-build` branch. Cloudflare preview deployment is manual; no production orders are being collected. See [Stage 2 visual notes](docs/VISUAL_REALISM.md).

## Local setup

- Node.js 22.12+ (or newer supported LTS)
- `npm install`
- `npm run dev`
- `npm run check` (TypeScript)
- `npm test` (design model tests)
- `npm run build` (production bundle)

## Product direction

An authentic 3D design **simulator** with game-like interactivity, rather than a standalone game. Hosted within Adido Group infrastructure when production ready.

## Ground rules

- Do not claim that exploratory tank dimensions, glass, fish stocking, filtration or fixtures are safe or available. A qualified manufacturer must validate all final specifications.
- No ordering, payment or commission tracking is live yet.
- Any future AI room-photo analysis must clearly explain upload consent, privacy, limits, pricing and retention.
- Do not add assets without checking their model and commercial use licences.
- Keep development and customer data private; never commit credentials.

For implementation notes and the exact stage-by-stage checklist, see [docs/ROADMAP.md](docs/ROADMAP.md).
