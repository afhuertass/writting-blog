# Design: Diorama reader redesign

## Goal

Replace the space/thread reader with three walkable dioramas where the prose is physically embedded in the world as anchored HTML sheets, not shown in a separate panel.

## Decisions

- Drop the space/thread motif entirely. No starfield, glowing thread, or floating sculptures.
- World: the app presents stories in thematic order regardless of source order — snowy train platform for *Trenes y Manzanas*, Bogotá night street for *El último día de Paula en Bogotá*, and dark harbor for *El último regalo*. Each story's motif is a physical prop at its entrance (apple crate, rose stall, cross/crescent wall mark).
- Text: one paragraph per HTML "paper sheet" anchored in 3D via Three.js `CSS3DRenderer`. Sheets tilt and scale with camera perspective, remain crisp and selectable. No fixed reader panel.
- Navigation: scroll-driven walkthrough along a camera path; arrow keys, sheet clicks, and a minimal progress rail also navigate. Current sheet is emphasized; distant sheets recede.
- Intro: title/author painted on a station sign inside the first diorama. Topbar is minimal or removed.
- Reduced motion: render all paragraphs in a plain scrollable document with motif images; no WebGL/CSS3D animation.
- Keep Vite + TypeScript + Three.js setup and the synced `stories.json` / motif SVGs unchanged.

## Files

| Path | Responsibility |
| --- | --- |
| `src/scene.ts` | WebGL renderer, three diorama builders, camera path, scroll-driven walk, props and environmental lighting. |
| `src/sheets.ts` | CSS3DRenderer layer; creates one DOM sheet per paragraph, anchors them at waypoints, updates emphasis from progress. |
| `src/reader.ts` | State/progress only: current story/paragraph, next/prev/goto, progress callback. No panel rendering. |
| `src/themes.ts` | Per-diorama palette, fog, prop layout, and waypoint positions. |
| `src/styles.css` | Sheet/paper styling, sign typography, progress rail, responsive and reduced-motion rules. |
| `index.html` | Replace fixed reader panel with CSS3D layer and minimal progress rail; keep `#scene`, `#all-text`, and accessibility hooks. |

## Verification

- `npm run sync`, `npx tsc --noEmit`, `npm run build`, and the dev-server smoke check must pass.
- Generated `src/data/stories.json` and `public/motifs/*.svg` remain valid.
- In reduced-motion mode, all paragraphs appear in DOM text.
- Visual QA requires the user/browser; do not claim visual correctness from this environment.

## Out of scope

- No backend, audio, free-look/WASD controls, or individual story apps.
- No changes to the source markdown or the Typst/PDF pipeline.
- No push or deployment; only the local dev server is started.
