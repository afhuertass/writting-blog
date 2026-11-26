# Design: Editorial React reader (fresh rewrite)

## Goal

Replace the failed 3D/diorama prototype with a reliable, typography-first React app for reading the three stories in a warm editorial style.

## Decisions

- Rewrite the existing Vite project at `/home/andresh/lector-otros-cuentos` in place; keep the git repo and branch.
- Stack: React + React DOM + TypeScript + Vite. Remove Three.js, CSS3DRenderer, `scene.ts`, `sheets.ts`, `themes.ts`, motifs, and all WebGL/CSS3D layers.
- Visual tone: warm cream paper, near-black serif text, one muted red accent, generous margins, subtle grain — modern literary magazine.
- Index page: title *Otros cuentos*, author Andrés Huertas, three large clickable story rows with number, title, paragraph count, and estimated reading time.
- Reading view: centered ~68ch column, sticky header with story title and "Volver", thin progress rail, one paragraph at a time, "Siguiente"/"Anterior" buttons, arrow-key navigation, short CSS fade transitions.
- Subtle per-story accents via CSS variables (burgundy / amber / slate); same paper-and-ink system throughout.
- No motifs, no 3D, no fixed panels overlaying the environment, no WebGL.
- Accessibility: visible focus states, semantic buttons/headings, keyboard navigation, responsive mobile layout, `prefers-reduced-motion` disables transitions.
- Data source remains `/home/andresh/vauls/cuentos/data/stories.json`; sync script copies only JSON into `src/data/stories.json`.

## Files

| Path | Responsibility |
| --- | --- |
| `scripts/sync-stories.mjs` | Copy source JSON to `src/data/stories.json`; no motif extraction. |
| `src/types.ts` | `Story` and `BookData` types. |
| `src/main.tsx`, `src/App.tsx` | React bootstrap, app state (index vs reading, current story/paragraph). |
| `src/components/StoryIndex.tsx` | Title page and story rows. |
| `src/components/StoryReader.tsx` | Reading view, paragraph state, controls, progress. |
| `src/styles.css` | Editorial design system, responsive and reduced-motion rules. |
| `index.html`, `package.json`, `tsconfig.json`, `vite.config.ts`, `vercel.json` | Vite/React setup and Vercel config. |
| `scripts/check-app.mjs` | Build and DOM/data assertions. |

## Verification

- `npm run sync`, `npx tsc --noEmit`, `npm run build`, and `node scripts/check-app.mjs` must pass.
- `check-app.mjs` asserts React components exist in source, stories/data are present, and no Three.js/CSS3D modules remain.
- Dev server smoke check returns HTTP 200 and serves built assets.
- Visual QA requires the user/browser; do not claim visual correctness from this environment.

## Out of scope

- No backend, analytics, audio, animation frameworks, or deployment push.
- No changes to markdown sources or the Typst/PDF pipeline.
- No motifs or visual reuse from the previous prototypes.
