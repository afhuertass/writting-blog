# Design: Shareable story links

## Goal

Give every story a real URL so readers can copy, bookmark, and share links directly.

## Decisions

- Story paths follow `/cuento/<slug>`; the index is `/`.
- `App.tsx` owns URL state: reads the initial path, pushes a new path on story open/next/index, and syncs from `popstate` for browser back/forward.
- Unknown slugs fall back to the index without rewriting the URL.
- Reader header gains a "Copiar enlace" button using `navigator.clipboard.writeText(location.href)` with a transient "Copiado" label.
- Vercel SPA rewrite already maps all paths to `index.html`; no server change needed.
- No new dependencies.

## Verification

- `npm run build` and `node scripts/check-app.mjs` pass.
- Browser check verifies URL changes on open/next/back, direct load of a story path renders that story, and copy button exists.

## Out of scope

- No server-side rendering, metadata per route, or analytics.
