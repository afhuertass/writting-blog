# Motif Worlds Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Restore motif SVG syncing and use the motifs as large, faint animated backgrounds for each story.

**Tech Stack:** React 19, TypeScript, CSS, synced SVG assets.

## Global Constraints

- No 3D or new dependencies; motifs are static SVG files behind the text.
- Text contrast and continuous scroll remain unchanged.
- Reduced motion disables motif drift but keeps the image visible.
- `npm run sync`, build, and `check-app.mjs` must pass.

---

### Task 1: Sync and render motifs

**Files:** Modify `scripts/sync-stories.mjs`, `scripts/check-sync.mjs`, `scripts/check-app.mjs`, `src/components/StoryReader.tsx`, `src/App.tsx`, `src/styles.css`

- [x] **Step 1: Add failing checks**

In `scripts/check-sync.mjs`, add inside the story loop:

```js
  const motifPath = `public/motifs/${story.slug}.svg`;
  if (!fs.existsSync(motifPath)) throw new Error(`missing motif: ${motifPath}`);
  const svg = fs.readFileSync(motifPath, 'utf8');
  if (!svg.includes('<svg') || !svg.includes('viewBox=')) throw new Error(`invalid motif: ${motifPath}`);
```

After the loop, assert `public/motifs/_default.svg` exists.

In `scripts/check-app.mjs`, add:

```js
if (!readerSource.includes('motif-backdrop')) throw new Error('motif backdrop is missing');
```

- [x] **Step 2: Run to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, `motif backdrop is missing`.

- [x] **Step 3: Restore motif extraction in `scripts/sync-stories.mjs`**

```js
import fs from 'node:fs';
import path from 'node:path';

const sourceRoot = path.resolve(process.env.STORY_SOURCE ?? '/home/andresh/vauls/cuentos');
const sourceData = path.join(sourceRoot, 'data', 'stories.json');
const motifSource = path.join(sourceRoot, 'motifs');
const targetData = path.resolve('src/data/stories.json');
const targetMotifs = path.resolve('public/motifs');

function svgFromTypst(text) {
  const line = text.split('\n').find((candidate) => candidate.includes('let svg = '));
  if (!line) throw new Error('Typst motif has no svg expression');
  const expression = line
    .slice(line.indexOf('let svg = ') + 'let svg = '.length)
    .replaceAll('ink', '"#6d2026"')
    .replaceAll('alpha', '"1"');
  const parts = [...expression.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((match) => match[1]);
  if (parts.length === 0) throw new Error('Typst motif has no string literal');
  return parts.join('').replace(/\\"/g, '"');
}

if (!fs.existsSync(sourceData)) throw new Error(`missing ${sourceData}`);
const data = JSON.parse(fs.readFileSync(sourceData, 'utf8'));
fs.mkdirSync(path.dirname(targetData), { recursive: true });
fs.mkdirSync(targetMotifs, { recursive: true });
fs.copyFileSync(sourceData, targetData);

const slugs = [...data.stories.map((story) => story.slug), '_default'];
for (const slug of slugs) {
  const source = path.join(motifSource, `${slug}.typ`);
  if (!fs.existsSync(source)) throw new Error(`missing motif source: ${source}`);
  fs.writeFileSync(path.join(targetMotifs, `${slug}.svg`), svgFromTypst(fs.readFileSync(source, 'utf8')));
}
console.log(`Synced ${data.stories.length} stories and ${slugs.length} motifs`);
```

- [x] **Step 4: Render the motif backdrop**

In `StoryReader.tsx`, insert inside `.atmosphere` before the glows:

```tsx
        <img
          className={`motif-backdrop motif-${story.slug}`}
          src={`/motifs/${story.slug}.svg`}
          alt=""
        />
```

- [x] **Step 5: Strengthen themes in `src/App.tsx`**

Replace the theme values with:

```tsx
const themes: Record<string, ReaderTheme> = {
  'el-ultimo-regalo': {
    paper: '#f2e5e3',
    glow: 'rgba(120, 35, 45, 0.24)',
    accent: '#6d2026',
  },
  elultimodiaenbogota: {
    paper: '#f4e6d5',
    glow: 'rgba(190, 120, 45, 0.26)',
    accent: '#8a5a1d',
  },
  trenesmanzanas: {
    paper: '#e8eef1',
    glow: 'rgba(72, 105, 126, 0.28)',
    accent: '#3e5c6b',
  },
};
```

- [x] **Step 6: Add motif CSS**

Append to `src/styles.css`:

```css
.motif-backdrop {
  position: absolute;
  width: min(64vw, 720px);
  height: auto;
  opacity: 0.13;
  filter: saturate(0.5);
  mix-blend-mode: multiply;
  pointer-events: none;
  transform: translate3d(var(--parallax-x), var(--parallax-y), 0) rotate(-4deg);
  animation: motif-drift 34s ease-in-out infinite alternate;
}

.motif-trenesmanzanas { top: 6%; right: -8%; }
.motif-elultimodiaenbogota { top: 20%; left: -10%; transform: translate3d(var(--parallax-x), var(--parallax-y), 0) rotate(8deg); }
.motif-el-ultimo-regalo { top: 2%; left: 12%; transform: translate3d(var(--parallax-x), var(--parallax-y), 0) rotate(-12deg); }

@keyframes motif-drift {
  from { margin-left: 0; margin-top: 0; }
  to { margin-left: 2vw; margin-top: 3vh; }
}
```

Add `.motif-backdrop { animation: none !important; }` to the reduced-motion block.

- [x] **Step 7: Verify and commit**

Run:
```bash
npm run sync
node scripts/check-sync.mjs
node scripts/check-app.mjs
```
Expected: all pass.

```bash
python3 - <<'PY'
from pathlib import Path
p = Path('docs/superpowers/plans/2026-11-26-motif-worlds.md')
s = p.read_text(encoding='utf-8')
p.write_text(s.replace('- [x]', '- [x]'), encoding='utf-8')
PY
git add -A
git commit -m "feat: bring back motifs as animated story backdrops"
```
