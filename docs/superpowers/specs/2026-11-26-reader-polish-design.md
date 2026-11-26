# Design: Editorial reader polish pass

## Goal

Improve the React reader's Next/Prev transition and give each story a subtle CSS-only atmosphere without reintroducing 3D, motifs, or images.

## Decisions

- Next/Prev render the outgoing paragraph briefly with a fade/slide-out while the incoming paragraph fades/slides in (~320 ms). No instant disappearance.
- Transition is implemented in `StoryReader.tsx` with current and outgoing paragraph indices; a timeout clears the outgoing layer. Buttons and arrow keys share the same navigation function.
- Each story supplies CSS variables for paper, glow, and accent on `.reader-page`: cool gray-blue for *Trenes y Manzanas*, warm amber for *El último día de Paula en Bogotá*, soft burgundy for *El último regalo*.
- Typography, layout, and the warm paper/ink system remain unchanged. No images, WebGL, SVG motifs, or new dependencies.
- `prefers-reduced-motion` disables the page-turn animation but keeps paragraph navigation functional.

## Files

| Path | Change |
| --- | --- |
| `src/components/StoryReader.tsx` | Add outgoing/current paragraph state and shared `goTo` navigation used by buttons and keys. |
| `src/App.tsx` | Pass a per-story theme (paper, glow, accent) to `StoryReader`. |
| `src/styles.css` | Add per-story background gradients via CSS variables and incoming/outgoing page-turn animations. |
| `scripts/check-app.mjs` | Assert transition/theme wiring and that build still passes. |

## Verification

- `npx tsc --noEmit`, `npm run build`, and `node scripts/check-app.mjs` must pass.
- Browser automation confirms Next still changes the paragraph and the outgoing layer clears.
- Visual QA requires the user/browser; do not claim visual correctness from this environment.

## Out of scope

- No new page sizes, formats, motifs, 3D, or deployment changes.
