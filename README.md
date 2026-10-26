# Adido Aquarium Studio

A premium, interactive **3D aquarium design configurator** for AQUAFORM, an Adido Group commerce project. Customers will eventually design aquariums and request manufacturer-reviewed quotations.

## Status

**Stage 1 — Architecture and interaction foundation completed** (2026-10-26; TypeScript, tests and production build passed in GitHub Actions). **Stage 2 — Premium realism is next**, when the user says “Continue”. This repository is private. Development assets and procedural geometry are placeholders, not representations of finished products.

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
