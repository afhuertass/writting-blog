# Design: Global snow layer

## Goal

Add a subtle, global falling-snow effect to the website that preserves reading clarity and respects accessibility preferences.

## Decisions

- Add `src/components/SnowLayer.tsx`: a fixed canvas mounted once from `App.tsx`, behind content and above the page background.
- Snow appears on the index and in every story; focus mode hides it via a body class.
- Flakes are small, low-opacity, and vary in size/speed with gentle sway. Density scales with viewport area (~60–100 flakes).
- One `requestAnimationFrame` loop with device-pixel-ratio capped at 2; resize handler; pause on `visibilitychange`.
- `prefers-reduced-motion` renders a faint static field without animation.
- Canvas has `pointer-events: none`; content gets explicit stacking above it.
- No new dependencies, no changes to story data, PDFs, or EPUB.

## Verification

- `npm run build` and `node scripts/check-app.mjs` pass.
- Browser check confirms canvas exists, flakes animate frame-to-frame, scroll/clicks still work, focus mode hides snow, and reduced motion disables animation.

## Out of scope

- No per-story particle themes, sound, or controls.
