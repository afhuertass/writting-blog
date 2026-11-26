# Editorial React Reader Rewrite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the failed 3D prototype with a reliable React + Vite editorial reader using React 19, TypeScript, and CSS only.

**Architecture:** `sync-stories.mjs` copies the generated story JSON into the app. `App.tsx` holds index/reading state; `StoryIndex.tsx` lists stories; `StoryReader.tsx` paginates paragraphs with buttons and keyboard navigation. `styles.css` defines the warm editorial design. No WebGL, motifs, or CSS3D.

**Tech Stack:** React 19.3, React DOM 19.3, TypeScript 7.0, Vite 8.4, Node 24.

## Global Constraints

- Rewrite in place at `/home/andresh/lector-otros-cuentos`; keep git history.
- Data source: `/home/andresh/vauls/cuentos/data/stories.json` (overridable with `STORY_SOURCE`).
- No Three.js, CSS3D, motifs, scene/themes/sheets modules, or WebGL canvases.
- Warm paper/ink visual style; subtle per-story accent colors only.
- Semantic buttons, visible focus, keyboard navigation, responsive layout, reduced-motion support.
- `npm run build` and `node scripts/check-app.mjs` must pass.

---

### Task 1: Clean scaffold and sync

**Files:**
- Delete: all current app source/components/styles from the prototype
- Modify: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `scripts/sync-stories.mjs`, `scripts/check-app.mjs`
- Keep: `vercel.json`, `.gitignore`, docs

**Interfaces:**
- Consumes: source `stories.json`.
- Produces: React-ready project with `src/data/stories.json` and no old 3D code.

- [ ] **Step 1: Write the failing app check**

Replace `scripts/check-app.mjs` with:

```js
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });

const html = fs.readFileSync('dist/index.html', 'utf8');
if (!html.includes('<div id="root"></div>')) throw new Error('missing React root');

for (const file of ['src/App.tsx', 'src/components/StoryIndex.tsx', 'src/components/StoryReader.tsx']) {
  if (!fs.existsSync(file)) throw new Error(`missing ${file}`);
}
for (const file of ['src/scene.ts', 'src/sheets.ts', 'src/themes.ts']) {
  if (fs.existsSync(file)) throw new Error(`old 3D file remains: ${file}`);
}
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
if (pkg.dependencies?.three) throw new Error('three is still a dependency');

const data = JSON.parse(fs.readFileSync('src/data/stories.json', 'utf8'));
if (!Array.isArray(data.stories) || data.stories.length === 0) throw new Error('no stories');
for (const story of data.stories) {
  if (!story.paragraphs?.length) throw new Error(`no paragraphs for ${story.slug}`);
}

const assets = fs.readdirSync('dist/assets').filter((file) => file.endsWith('.js'));
if (assets.length === 0) throw new Error('no JS bundle');
console.log('OK: editorial React reader builds cleanly');
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, `missing src/App.tsx` (or old files / dependency check).

- [ ] **Step 3: Replace the scaffold**

Delete old app files and write new config. Use shell for deletion:

```bash
rm -f src/main.ts src/scene.ts src/sheets.ts src/themes.ts src/reader.ts src/types.ts src/styles.css
rm -rf src/components public/motifs
```

Replace `package.json` with:

```json
{
  "name": "lector-otros-cuentos",
  "private": true,
  "version": "0.2.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "sync": "node scripts/sync-stories.mjs",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "react": "^19.3.1",
    "react-dom": "^19.3.1"
  },
  "devDependencies": {
    "@types/react": "^19.3.3",
    "@types/react-dom": "^19.3.0",
    "typescript": "^7.0.2",
    "vite": "^8.4.0"
  }
}
```

Replace `tsconfig.json` with:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

Replace `index.html` with:

```html
<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Otros cuentos — lector</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Libertinus+Serif:ital,wght@0,400;0,700;1,400&display=swap"
      rel="stylesheet"
    />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Keep `vite.config.ts` as:

```ts
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/',
  build: { target: 'es2022' },
});
```

Replace `scripts/sync-stories.mjs` with:

```js
import fs from 'node:fs';
import path from 'node:path';

const source = path.resolve(
  process.env.STORY_SOURCE ?? '/home/andresh/vauls/cuentos/data/stories.json',
);
const target = path.resolve('src/data/stories.json');

if (!fs.existsSync(source)) throw new Error(`missing ${source}`);
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.copyFileSync(source, target);
const data = JSON.parse(fs.readFileSync(target, 'utf8'));
console.log(`Synced ${data.stories.length} stories`);
```

- [ ] **Step 4: Install and sync**

Run:
```bash
npm install
npm run sync
```
Expected: install succeeds; sync prints `Synced 3 stories`.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "refactor: replace prototype scaffold with React/Vite setup"
```

---

### Task 2: React editorial reader

**Files:**
- Create: `src/main.tsx`, `src/types.ts`, `src/App.tsx`, `src/components/StoryIndex.tsx`, `src/components/StoryReader.tsx`, `src/styles.css`

**Interfaces:**
- Consumes: `src/data/stories.json`.
- Produces: working index and reading views with buttons/keyboard navigation.

- [ ] **Step 1: Write types and bootstrap**

Create `src/types.ts`:

```ts
export interface Story {
  slug: string;
  title: string;
  paragraphs: string[];
}

export interface BookData {
  title: string;
  author: string;
  language: string;
  stories: Story[];
}
```

Create `src/main.tsx`:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('missing #root');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

- [ ] **Step 2: Write the index component**

Create `src/components/StoryIndex.tsx`:

```tsx
import type { BookData, Story } from '../types';

interface Props {
  data: BookData;
  onSelect: (story: Story) => void;
}

function readingMinutes(story: Story): number {
  const words = story.paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

export function StoryIndex({ data, onSelect }: Props) {
  return (
    <main className="index-page">
      <header className="index-header">
        <p className="eyebrow">Tres cuentos</p>
        <h1>{data.title}</h1>
        <p className="author">{data.author}</p>
      </header>

      <ol className="story-list">
        {data.stories.map((story, index) => (
          <li key={story.slug}>
            <button type="button" className="story-row" onClick={() => onSelect(story)}>
              <span className="story-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="story-name">{story.title}</span>
              <span className="story-meta">
                {story.paragraphs.length} párrafos · {readingMinutes(story)} min
              </span>
              <span className="story-arrow" aria-hidden="true">→</span>
            </button>
          </li>
        ))}
      </ol>
    </main>
  );
}
```

- [ ] **Step 3: Write the reader component**

Create `src/components/StoryReader.tsx`:

```tsx
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import type { Story } from '../types';

interface Props {
  story: Story;
  author: string;
  accent: string;
  onBack: () => void;
}

export function StoryReader({ story, author, accent, onBack }: Props) {
  const [index, setIndex] = useState(0);
  const last = story.paragraphs.length - 1;

  const next = useCallback(() => {
    setIndex((current) => (current >= last ? current : current + 1));
  }, [last]);

  const prev = useCallback(() => {
    setIndex((current) => (current <= 0 ? current : current - 1));
  }, []);

  useEffect(() => {
    setIndex(0);
  }, [story.slug]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent): void => {
      if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault();
        next();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        prev();
      } else if (event.key === 'Escape') {
        onBack();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [next, prev, onBack]);

  const progress = ((index + 1) / story.paragraphs.length) * 100;

  return (
    <main className="reader-page" style={{ '--accent': accent } as CSSProperties}>
      <header className="reader-header">
        <button type="button" className="back-button" onClick={onBack}>← Volver</button>
        <span className="reader-title">{story.title}</span>
        <span className="reader-author">{author}</span>
      </header>

      <div className="reader-progress" aria-hidden="true">
        <div className="reader-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <article className="reading-surface" key={index}>
        <p className="paragraph-label">
          {story.title} · {index + 1}/{story.paragraphs.length}
        </p>
        <p className="paragraph-text">{story.paragraphs[index]}</p>
      </article>

      <footer className="reader-controls">
        <button type="button" onClick={prev} disabled={index === 0}>Anterior</button>
        <span className="reader-counter">{index + 1} / {story.paragraphs.length}</span>
        {index === last ? (
          <button type="button" onClick={onBack}>Terminar</button>
        ) : (
          <button type="button" onClick={next}>Siguiente</button>
        )}
      </footer>
    </main>
  );
}
```

- [ ] **Step 4: Write the app shell**

Create `src/App.tsx`:

```tsx
import { useState } from 'react';
import { StoryIndex } from './components/StoryIndex';
import { StoryReader } from './components/StoryReader';
import book from './data/stories.json';
import type { BookData, Story } from './types';

const data = book as BookData;

const accents: Record<string, string> = {
  'el-ultimo-regalo': '#6d2026',
  elultimodiaenbogota: '#8a5a1d',
  trenesmanzanas: '#3e5c6b',
};

export default function App() {
  const [selected, setSelected] = useState<Story | null>(null);

  if (!selected) {
    return <StoryIndex data={data} onSelect={setSelected} />;
  }

  return (
    <StoryReader
      story={selected}
      author={data.author}
      accent={accents[selected.slug] ?? '#6d2026'}
      onBack={() => setSelected(null)}
    />
  );
}
```

- [ ] **Step 5: Write the stylesheet**

Create `src/styles.css`:

```css
:root {
  --paper: #f4efe6;
  --ink: #1e1712;
  --accent: #6d2026;
  --muted: #7a7268;
  --rule: rgba(30, 23, 18, 0.16);
  font-family: 'Libertinus Serif', Georgia, serif;
  color: var(--ink);
  background: var(--paper);
}

* { box-sizing: border-box; }

body {
  margin: 0;
  min-height: 100vh;
  background:
    radial-gradient(rgba(30, 23, 18, 0.035) 0.6px, transparent 0.6px) 0 0 / 5px 5px,
    var(--paper);
}

button {
  font: inherit;
  color: inherit;
  cursor: pointer;
}

button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}

.index-page {
  max-width: 980px;
  margin: 0 auto;
  padding: clamp(3rem, 8vh, 7rem) clamp(1.2rem, 5vw, 4rem) 5rem;
}

.index-header { margin-bottom: clamp(3rem, 8vh, 6rem); }
.eyebrow {
  margin: 0 0 1rem;
  font-size: 0.75rem;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--accent);
}
.index-header h1 {
  margin: 0;
  font-size: clamp(3rem, 10vw, 7rem);
  font-weight: 400;
  line-height: 0.95;
  letter-spacing: -0.03em;
}
.author { margin: 1.2rem 0 0; font-size: 1.1rem; font-style: italic; color: var(--muted); }

.story-list { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--rule); }
.story-list li { border-bottom: 1px solid var(--rule); }
.story-row {
  width: 100%;
  display: grid;
  grid-template-columns: 4rem 1fr auto 2rem;
  align-items: baseline;
  gap: 1rem;
  padding: 1.6rem 0;
  border: 0;
  background: transparent;
  text-align: left;
  transition: padding-left 180ms ease, color 180ms ease;
}
.story-row:hover { padding-left: 0.7rem; color: var(--accent); }
.story-number { font-size: 0.8rem; color: var(--muted); letter-spacing: 0.1em; }
.story-name { font-size: clamp(1.5rem, 4vw, 2.6rem); line-height: 1.1; }
.story-meta { font-size: 0.78rem; color: var(--muted); white-space: nowrap; }
.story-arrow { font-size: 1.4rem; color: var(--accent); text-align: right; }

.reader-page {
  min-height: 100vh;
  padding: 0 clamp(1.2rem, 5vw, 4rem) 5rem;
}

.reader-header {
  position: sticky;
  top: 0;
  z-index: 2;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 1rem;
  padding: 1rem 0;
  background: var(--paper);
  border-bottom: 1px solid var(--rule);
  font-size: 0.85rem;
}
.back-button {
  border: 0;
  background: transparent;
  color: var(--accent);
  padding: 0.4rem 0;
}
.reader-title { font-size: 0.9rem; letter-spacing: 0.08em; text-transform: uppercase; }
.reader-author { color: var(--muted); font-style: italic; }

.reader-progress {
  position: sticky;
  top: 57px;
  z-index: 2;
  height: 2px;
  background: var(--rule);
}
.reader-progress-fill {
  height: 100%;
  background: var(--accent);
  transition: width 240ms ease;
}

.reading-surface {
  max-width: 68ch;
  margin: clamp(3rem, 9vh, 6rem) auto;
  min-height: 42vh;
  animation: fade-in 260ms ease both;
}
.paragraph-label {
  margin: 0 0 1.5rem;
  font-size: 0.72rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--accent);
}
.paragraph-text {
  margin: 0;
  font-size: clamp(1.2rem, 2.1vw, 1.55rem);
  line-height: 1.65;
  text-align: justify;
  hyphens: auto;
}

.reader-controls {
  max-width: 68ch;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--rule);
}
.reader-controls button {
  border: 1px solid var(--accent);
  border-radius: 999px;
  background: transparent;
  color: var(--accent);
  padding: 0.55rem 1.3rem;
}
.reader-controls button:hover:not(:disabled) { background: var(--accent); color: var(--paper); }
.reader-controls button:disabled { opacity: 0.35; cursor: not-allowed; }
.reader-counter { font-size: 0.8rem; color: var(--muted); letter-spacing: 0.08em; }

@keyframes fade-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 700px) {
  .story-row { grid-template-columns: 2.5rem 1fr 1.5rem; }
  .story-meta { display: none; }
  .reader-header { grid-template-columns: auto 1fr; }
  .reader-author { display: none; }
  .reading-surface { margin-top: 3rem; min-height: 50vh; }
  .paragraph-text { font-size: 1.1rem; text-align: left; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

- [ ] **Step 6: Verify the app**

Run:
```bash
npm run sync
node scripts/check-app.mjs
```
Expected: `Synced 3 stories`, then TypeScript/Vite build succeeds and `OK: editorial React reader builds cleanly`.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: build editorial React story reader"
```

---

### Task 3: Dev server and visual handoff

**Files:** none (verification only)

- [ ] **Step 1: Restart the dev server**

Run:
```bash
if [ -f /tmp/lector-dev.pid ]; then kill "$(cat /tmp/lector-dev.pid)" 2>/dev/null || true; fi
cd /home/andresh/lector-otros-cuentos
(nohup ./node_modules/.bin/vite --host 127.0.0.1 --port 5173 > /tmp/lector-dev.log 2>&1 & echo $! > /tmp/lector-dev.pid)
sleep 4
curl -fsS -o /dev/null -w 'HTTP %{http_code}\n' http://127.0.0.1:5173/
```
Expected: `HTTP 200`.

- [ ] **Step 2: Browser smoke check**

Use headless Chrome or a browser to confirm: title page renders, story rows are clickable, reading view shows paragraph 1, Siguiente/Anterior and arrow keys advance, Volver returns to index. Report visual QA as pending user confirmation rather than claiming it looks right.

- [ ] **Step 3: Mark plan complete**

```bash
python3 - <<'PY'
from pathlib import Path
p = Path('docs/superpowers/plans/2026-11-26-editorial-reader-rewrite.md')
s = p.read_text(encoding='utf-8')
p.write_text(s.replace('- [ ]', '- [x]'), encoding='utf-8')
PY
git add docs/superpowers/plans/2026-11-26-editorial-reader-rewrite.md
git commit -m "chore: mark editorial reader plan complete"
```
