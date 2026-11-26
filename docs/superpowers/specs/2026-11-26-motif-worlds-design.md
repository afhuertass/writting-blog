# Design: Per-story motif worlds

## Goal

Make each story visually distinct again by bringing back the old SVG motifs as large, faint, slowly moving background marks.

## Decisions

- `sync-stories.mjs` extracts SVG markup from `/home/andresh/vauls/cuentos/motifs/*.typ` again and writes `public/motifs/<slug>.svg` plus `_default.svg`.
- `StoryReader` renders one motif image per story inside the atmosphere layer, behind the text.
- Motifs are large, low-opacity, desaturated, multiply-blended, positioned differently per story, and drift slowly via CSS; scroll parallax still applies.
- Per-story paper/glow/accent colors become noticeably stronger while preserving text contrast.
- Typography, continuous scroll, index page, and reduced-motion behavior remain unchanged.

## Verification

- Sync check confirms one SVG per story plus `_default.svg`.
- Build/typecheck and app checks pass.
- Browser check confirms the motif image is present and animated.

## Out of scope

- No 3D, no new dependencies, no changes to the markdown sources or PDF pipeline.
