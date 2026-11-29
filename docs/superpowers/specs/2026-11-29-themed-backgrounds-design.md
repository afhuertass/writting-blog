# Design: Per-story background scenes

## Goal

Extend the global snow canvas with subtle per-story space or forest background scenes while keeping text dominant.

## Decisions

- Keep one fixed canvas and one animation loop; add scene rendering to the existing snow layer.
- Scene mapping:
  - space: `el-mensajero`, `nunca-encontramos-a-los-otros`, `paula-en-el-fin-del-mundo`, `un-coctel-para-regresar-a-casa`
  - forest: `trenesmanzanas`, `el-ultimo-regalo`, `elultimodiaenbogota`, `mientrasdescansomicabeza`
  - index: mixed calm field (stars + mist hints)
- Scene elements are restrained: faint star specks and slow orbital arcs for space; low pine silhouettes and soft mist bands for forest.
- Scene opacity stays 6–12%; dark snow remains the primary motion. No flashing or abrupt changes.
- Focus mode hides the whole canvas; reduced motion renders one static frame; hidden tabs pause the loop.
- No new dependencies, no story-data changes, no PDF/EPUB changes.

## Verification

- `npm run build` and `node scripts/check-app.mjs` pass.
- Browser checks capture index, one space story, and one forest story; animation, reduced motion, and focus behavior verified.

## Out of scope

- No audio, controls, new page formats, or changes to typography.
