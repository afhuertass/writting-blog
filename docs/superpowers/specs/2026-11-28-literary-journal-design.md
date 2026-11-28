# Design: Literary journal reader

## Goal

Turn the story reader into a professional literary-journal-style website that uses the frontmatter metadata already present in the source stories.

## Decisions

- `cuentos/build.py` preserves `id`, `title`, `system`, `anchor`, `summary`, and `order` from markdown frontmatter in `stories.json`.
- Website types and synced data include those metadata fields; stories sort by `order` when present, then title.
- Index becomes an issue page: masthead *Otros cuentos · Nº 1* by Andrés Huertas, short issue note, and a numbered table of contents with motif plate, title, system/anchor label, summary, reading time, and order.
- Article page: metadata kicker, title, byline, accent drop cap, sticky title bar, scroll progress, faint motif backdrop, and a footer linking to the next story in issue order.
- Focus mode remains available and strips decoration as before.
- Visual system: warm paper, near-black serif text, muted red accent, strong rules, two-column contents on desktop / single column on mobile. No 3D or new dependencies.

## Verification

- Parser/discovery tests confirm metadata is present and no frontmatter leaks into prose.
- Sync check, typecheck, build, and app checks pass.
- Browser check confirms TOC rows, metadata rendering, article navigation, and focus mode.

## Out of scope

- No backend, accounts, comments, audio, deployment, or changes to markdown sources.
