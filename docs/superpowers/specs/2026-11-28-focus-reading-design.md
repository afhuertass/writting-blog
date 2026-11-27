# Design: Focus-first reading layer

## Goal

Make the scroll reader feel calmer and more deliberate with a focus mode, refined typographic rhythm, and a small time-remaining cue.

## Decisions

- Add a `Foco` toggle in the reader header and an `F` keyboard shortcut. Escape exits focus mode.
- In focus mode, hide the atmosphere layer, topbar details, progress rail, and footer; keep a discreet exit button. Increase line height and paragraph spacing slightly.
- Keep per-story colors and motifs in normal mode. Focus mode uses plain warm paper without decoration.
- Add a subtle accent drop cap on the first paragraph and show estimated minutes remaining in the normal header.
- Scroll behavior, story switching, index page, and reduced-motion behavior remain unchanged.
- No new dependencies.

## Verification

- `npx tsc --noEmit`, `npm run build`, `node scripts/check-app.mjs` pass.
- Browser check confirms toggling focus changes DOM state and scrolling still updates progress.

## Out of scope

- No audio, fonts download, bookmarks, themes, or new page formats.
