# AQUAFORM Visual V2 — Manufacturing-first Three.js Configurator

**Date:** 26 October 2026  
**Status:** Source delivery and automated CI successfully verified on GitHub Actions run 40364977345 (TypeScript, Vitest/Node regressions, Vite build; compiled preview-build branch stamped with commit c396e7ddc4dbb57cec3e82bf957fa87a39b9c606). Commercial products and safety engineering are NOT approved; Cloudflare preview deployment is separate and manual.

## Implemented

The existing 3D aquarium studio is now organised around **architecture before aquascaping** rather than beginning only with fish and stones.

1. **Compact cabinet** — 80 × 40 × 45 cm *concept starting proportions*, soft ivory, full canopy.
2. **Statement cabinet** — 150 × 50 × 55 cm *concept starting proportions*, walnut, slim canopy.
3. **Media-wall integrated** — 190 × 40 × 35 cm *concept starting proportions*, graphite and a low-profile glass presentation against a procedural feature wall with TV reference.

These numbers are **editor defaults, not manufacturer catalogue specifications, maximum safe spans, certified glass thickness or quotations**. Users can change length, front-to-back depth, height, cabinet finish and canopy after choosing a family. Switching architecture updates format starting proportions in one undoable action and **retains their existing plants, fish and hardscape** as normalized layout positions. Cabinet fronts, edge trim and optional feature-wall mockup are now genuinely different parametric Three.js geometry, rather than relabelled options. The integrated feature-wall reference is explicitly not a construction plan, plumbing specification or electrical layout.

Additional finishes: soft ivory, marble effect and graphite, alongside black, light oak and walnut; canopy options: open edge, slim cap and full hood. Rendering uses simple generated physical meshes appropriate for V2: photorealistic licensed GLB assets, accurate material maps and the premium realism pass remain V3.

## Data migration and compatibility

Design schema upgraded from v2 to **v3** with a nested `structure` field holding `family` and `canopy`. Existing localStorage key and gallery keys remain intact; `validateDesign()` accepts valid v1/v2 saved work, preserving all decorative positions and prior equipment/finish selections. Previously shared v1/v2 design URLs should still validate and migrate in-browser. Unknown family/canopy/finish choices fail closed. Design snapshots exported as JSON use v3. The Stage 5A server contract accepts both strictly validated v2 and v3 design snapshots, to avoid breaking existing frontends.

The technical rendering structure lives in `AquariumScene.buildFurniture()` and only rebuilds the furniture meshes when their family/finish/stand/canopy changes, not for every water or object manipulation. Existing AI depth inference and object detection, object dragging, rotation, gallery, save/undo/redo, snapshots and quotation brief are preserved. The manufacturer brief now contains the architectural concept and canopy, and integrated designs display a bespoke engineering/ventilation/electrical-access warning.

## What is intentionally incomplete

- Manufacturer-verified products, dimensions, engineering/floor strength, glass calculations, plumbing/wiring, ventilation and fire safety.
- Production-quality material scans and verified/licensed fish/plant/wood/glass 3D models (V3).
- Actual photograph-cleared media in the public showcase.
- Physical Android GPU performance, layout QA and browser render screenshot review. Passing headless/unit CI is not a substitute.
- The live Cloudflare update; GitHub CI builds source but Cloudflare deployment is manual.

## Release verification

`npm run check`, `npm test`, `npm run build`, then review GitHub Actions. A new compiled source commit is only a candidate preview until the Cloudflare Worker is manually updated and its build-source stamp is verified. Do not enable live enquiries.

## Next explicit Continue — Visual V3

Premium realistic geometry/materials, glass, water and lighting, mobile performance tiers, licensed visual assets and measured browser/device checks, without representing simplified fallback meshes as physically accurate build drawings.
