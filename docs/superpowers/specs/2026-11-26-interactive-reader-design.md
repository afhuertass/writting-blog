# Design: Interactive reader for "Otros cuentos"

## Goal

Create a standalone, Vercel-deployable Vite + TypeScript + Three.js web app that lets readers move through the three short stories as a playful 3D journey while reading crisp, accessible DOM text.

## Decisions

- Project lives at `/home/andresh/lector-otros-cuentos`, separate from `/home/andresh/vauls`, with its own git repository and Vercel-ready Vite build.
- Concept: "El hilo de los cuentos" — a glowing thread through three themed 3D chambers. Scroll or arrow keys move the camera; each story's motif floats as a glowing SVG plane at its entrance.
- Text is rendered in the DOM, never as WebGL canvas text, so Spanish typography stays sharp and selectable.
- Story data comes from `/home/andresh/vauls/cuentos/data/stories.json`; motif SVGs are extracted from `/home/andresh/vauls/cuentos/motifs/*.typ`. A sync script copies both into the app so Vercel builds need no access to the source repo.
- Reading mode shows one paragraph at a time with previous/next controls, progress bar, and keyboard navigation. `prefers-reduced-motion` disables animation and shows all paragraphs as normal scrollable text.
- No backend, no audio autoplay, no external runtime APIs.

## Project structure

| Path | Responsibility |
| --- | --- |
| `scripts/sync-stories.mjs` | Reads the source JSON and Typst motif files, writes `src/data/stories.json` and `public/motifs/<slug>.svg` (plus `_default.svg`). Source path overridable with `STORY_SOURCE`. |
| `src/main.ts` | App bootstrap, input handling, story/paragraph state, DOM wiring. |
| `src/scene.ts` | Three.js scene: renderer/camera, curved thread, themed chambers, particles, motif planes, scroll-driven camera easing and pointer parallax. |
| `src/reader.ts` | Reading panel: title/author, paragraph transitions, progress, controls. |
| `src/themes.ts` | Per-story palette, fog, particle behavior, and camera segment configuration. |
| `src/styles.css` | Typography and layout using paper `#f2f2f0`, ink `#1e1712`, accent `#6d2026`; responsive and reduced-motion rules. |
| `index.html`, `vite.config.ts`, `tsconfig.json`, `package.json`, `vercel.json` | Vite/TypeScript setup and Vercel deployment config. |
| `src/data/stories.json`, `public/motifs/*.svg` | Generated/committed app assets. |

## Interaction details

- Entry screen: "Otros cuentos" by Andrés Huertas over a drifting particle field, with the three motif sculptures receding along the thread and a scroll hint.
- Chamber themes in story order: *El último regalo* — burgundy harbor mist with cross/crescent; *El último día de Paula en Bogotá* — amber city lights, storm swirl, rose; *Trenes y Manzanas* — cool snow, rails, apple.
- Camera movement is driven by a single scroll/progress value, eased over time. Pointer movement adds subtle parallax. Arrow keys and on-screen controls change paragraphs; Home/End jump to start/end.
- The reading panel stays readable at mobile widths; the WebGL scene becomes a subtle background there.

## Verification

- `npm install`, `npm run sync`, `npx tsc --noEmit`, and `npm run build` must all succeed.
- `npm run dev` serves the app; a static check fetches the dev page and confirms the entry markup and bundled assets resolve.
- Generated `src/data/stories.json` contains all three stories and their paragraphs; `public/motifs/` contains one SVG per slug plus `_default.svg`.
- Visual WebGL QA cannot be performed in this environment; final visual approval requires the user or screenshots. This limitation must be stated, not papered over.

## Out of scope

- No individual story apps, backend, comments, analytics, or audio.
- No edits to the markdown sources or the existing Typst/PDF pipeline beyond reading its generated data.
- No push to Vercel or any remote; the repo is prepared for deployment only.
