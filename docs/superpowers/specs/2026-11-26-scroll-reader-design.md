# Design: Continuous scroll reader

## Goal

Replace paragraph paging with a natural continuous-scroll article for each story, keeping the editorial typography and per-story backgrounds.

## Decisions

- `StoryReader.tsx` renders every paragraph in one `<article>`; no Next/Prev, no outgoing state, no page-turn animation.
- Sticky header keeps title, author, and "Volver"; progress rail reflects actual scroll position.
- `IntersectionObserver` adds a gentle fade/rise to paragraphs entering view. The reveal class is added by JS, so text remains visible if JS fails. `prefers-reduced-motion` disables it.
- Index page, story themes, and CSS backgrounds remain unchanged.
- End-of-story footer offers "Volver al índice".

## Verification

- `npx tsc --noEmit`, `npm run build`, and `node scripts/check-app.mjs` pass.
- Browser check: all paragraphs are in the DOM, scrolling updates progress, and story switch/back still work.

## Out of scope

- No virtualized list, new dependencies, motifs, images, WebGL, or deployment.
