# Design: Subtle background flair for the scroll reader

## Goal

Add atmospheric background motion to the continuous-scroll reader without compromising readability or reintroducing 3D/complex dependencies.

## Decisions

- Add a fixed `.atmosphere` layer behind the article with two soft radial glow layers using the story's `--glow` variable and a faint animated grain layer.
- `StoryReader.tsx` exposes `--scroll` (0–1) on the reader page; CSS uses it for gentle parallax translation of the glows.
- CSS keyframes slowly drift the glows and shift the grain; no JavaScript animation loop.
- Article, header, progress rail, and footer remain above the atmosphere; typography unchanged.
- Reduced motion sets `--scroll` to 0 and disables animations; scrolling still works.

## Verification

- `npx tsc --noEmit`, `npm run build`, and `node scripts/check-app.mjs` pass.
- Browser check confirms `.atmosphere` exists and `--scroll` changes when scrolling.

## Out of scope

- No WebGL, images, motifs, new dependencies, or bold/distracting motion.
