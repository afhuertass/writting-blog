# Design: Tab title and favicon

## Goal

Rename the browser tab title and add a small authored icon that matches the literary identity.

## Decisions

- `index.html` `<title>` becomes exactly `Blog Literario -- Andres H.`.
- The on-page masthead remains `Blog literario`; no other copy changes.
- Add `public/favicon.svg`: 64×64 warm-paper square, drawn serif-style `A` in ink, small burgundy accent line.
- Add `public/apple-touch-icon.png` generated from the SVG at 180×180.
- Link both assets from `index.html`.
- No new dependencies or runtime code changes.

## Verification

- `npm run build` and `node scripts/check-app.mjs` pass.
- Browser fetch confirms `/favicon.svg` and `/apple-touch-icon.png` return 200.
- HTML contains the exact title string.

## Out of scope

- No web manifest, theme-color meta, or changes to PDF/EPUB titles.
