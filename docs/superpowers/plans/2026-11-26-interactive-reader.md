# Interactive Story Reader Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Build a standalone Vite + TypeScript + Three.js app at `/home/andresh/lector-otros-cuentos` that presents the three stories as a scroll-driven 3D journey with crisp DOM text.

**Architecture:** A sync script copies story JSON and motif SVGs from `/home/andresh/vauls/cuentos` into the app. `main.ts` wires input to a `Reader` (DOM text/progress) and a `StoryScene` (Three.js thread, chambers, particles, motif sculptures). Vercel serves the static Vite build.

**Tech Stack:** Vite 8.4, TypeScript 7.0, Three.js 0.187, Node 24, npm 11.

## Global Constraints

- Project path: `/home/andresh/lector-otros-cuentos`; independent git repo; no backend.
- Source data: `/home/andresh/vauls/cuentos/data/stories.json` and `/home/andresh/vauls/cuentos/motifs/*.typ` (overridable with `STORY_SOURCE`).
- Story order comes from the synced JSON; no editorial changes to text.
- Text is DOM-rendered; WebGL never renders prose.
- Palette: paper `#f2f2f0`, ink `#1e1712`, accent `#6d2026`.
- `prefers-reduced-motion` shows all paragraphs as static scrollable text and disables animation.
- Build must pass `npx tsc --noEmit` and `npm run build`; Vercel-ready output in `dist/`.

---

### Task 1: Scaffold and data sync

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `vercel.json`
- Create: `scripts/sync-stories.mjs`, `scripts/check-sync.mjs`
- Generate: `src/data/stories.json`, `public/motifs/*.svg`

**Interfaces:**
- Consumes: source JSON and Typst motif modules from the `vauls` repo.
- Produces: app-local `src/data/stories.json` and `/motifs/<slug>.svg` assets.

- [x] **Step 1: Write the failing sync test**

Create `scripts/check-sync.mjs`:

```js
import fs from 'node:fs';

const data = JSON.parse(fs.readFileSync('src/data/stories.json', 'utf8'));
if (data.title !== 'Otros cuentos' || data.author !== 'Andrés Huertas') {
  throw new Error('unexpected book metadata');
}
if (!Array.isArray(data.stories) || data.stories.length < 1) {
  throw new Error('no stories in synced data');
}
for (const story of data.stories) {
  if (!story.slug || !story.title || !Array.isArray(story.paragraphs) || story.paragraphs.length === 0) {
    throw new Error(`bad story entry: ${story.slug}`);
  }
  const svgPath = `public/motifs/${story.slug}.svg`;
  if (!fs.existsSync(svgPath)) throw new Error(`missing motif: ${svgPath}`);
  const svg = fs.readFileSync(svgPath, 'utf8');
  if (!svg.includes('<svg') || !svg.includes('viewBox=')) {
    throw new Error(`invalid motif SVG: ${svgPath}`);
  }
}
if (!fs.existsSync('public/motifs/_default.svg')) {
  throw new Error('missing default motif');
}
console.log('OK: synced story data and motifs');
```

- [x] **Step 2: Run the test to verify it fails**

Run: `node scripts/check-sync.mjs`
Expected: FAIL, `ENOENT: no such file or directory, open 'src/data/stories.json'`.

- [x] **Step 3: Create the Vite scaffold**

Create `package.json`:

```json
{
  "name": "lector-otros-cuentos",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "sync": "node scripts/sync-stories.mjs",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "three": "^0.187.0"
  },
  "devDependencies": {
    "@types/three": "^0.187.0",
    "typescript": "^7.0.2",
    "vite": "^8.4.0"
  }
}
```

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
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

Create `vite.config.ts`:

```ts
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/',
  build: { target: 'es2022' },
});
```

Create `vercel.json`:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Create `.gitignore`:

```gitignore
node_modules/
dist/
*.local
```

Create `index.html`:

```html
<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Otros cuentos — lector interactivo</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Libertinus+Serif:ital,wght@0,400;0,700;1,400&display=swap"
      rel="stylesheet"
    />
  </head>
  <body>
    <div id="app">
      <div id="scene" aria-hidden="true"></div>
      <div id="grain" aria-hidden="true"></div>

      <header class="topbar">
        <span id="book-title"></span>
        <span id="book-author"></span>
      </header>

      <main id="reader">
        <section id="intro" class="intro">
          <p class="eyebrow">Una lectura interactiva</p>
          <h1 id="intro-title"></h1>
          <p id="intro-author" class="intro-author"></p>
          <button id="begin" type="button">Empezar a leer</button>
        </section>

        <article id="story-panel" class="story-panel" hidden>
          <p id="story-kicker" class="kicker"></p>
          <h2 id="story-title"></h2>
          <p id="story-author" class="byline"></p>
          <p id="paragraph" class="paragraph"></p>
          <div class="reader-controls">
            <button id="prev" type="button">Anterior</button>
            <span id="counter"></span>
            <button id="next" type="button">Siguiente</button>
          </div>
        </article>

        <div id="all-text" class="all-text" hidden></div>
      </main>

      <nav id="story-nav" class="story-nav" aria-label="Cuentos"></nav>
      <div id="progress" class="progress" aria-hidden="true">
        <div id="progress-fill"></div>
      </div>
      <p id="hint" class="hint">Desliza o usa las flechas</p>
    </div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [x] **Step 4: Write the sync script**

Create `scripts/sync-stories.mjs`:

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
  let svg = parts.join('').replace(/\\"/g, '"');
  const viewBox = svg.match(/viewBox='0 0 ([\d.]+) ([\d.]+)'/);
  if (viewBox) {
    svg = svg.replace('<svg ', `<svg width='${viewBox[1]}' height='${viewBox[2]}' `);
  }
  return svg;
}

function main() {
  if (!fs.existsSync(sourceData)) throw new Error(`missing ${sourceData}`);
  const data = JSON.parse(fs.readFileSync(sourceData, 'utf8'));
  fs.mkdirSync(path.dirname(targetData), { recursive: true });
  fs.mkdirSync(targetMotifs, { recursive: true });
  fs.writeFileSync(targetData, `${JSON.stringify(data, null, 2)}\n`);

  const slugs = [...data.stories.map((story) => story.slug), '_default'];
  for (const slug of slugs) {
    const source = path.join(motifSource, `${slug}.typ`);
    if (!fs.existsSync(source)) throw new Error(`missing motif source: ${source}`);
    fs.writeFileSync(path.join(targetMotifs, `${slug}.svg`), svgFromTypst(fs.readFileSync(source, 'utf8')));
  }
  console.log(`Synced ${data.stories.length} stories and ${slugs.length} motifs`);
}

main();
```

- [x] **Step 5: Install, sync, and verify**

Run:
```bash
npm install
npm run sync
node scripts/check-sync.mjs
```
Expected: install succeeds; sync prints `Synced 3 stories and 4 motifs`; check prints `OK: synced story data and motifs`.

- [x] **Step 6: Commit**

```bash
git add . package.json package-lock.json tsconfig.json vite.config.ts vercel.json index.html \
  scripts src/data public/motifs docs
git commit -m "feat: scaffold Vite reader and sync story data"
```

---

### Task 2: Reader shell and DOM text

**Files:**
- Create: `src/types.ts`, `src/themes.ts`, `src/reader.ts`, `src/styles.css`, `src/vite-env.d.ts`, `src/scene.ts` (temporary stub), `src/main.ts`
- Create: `scripts/check-app.mjs`

**Interfaces:**
- Consumes: `src/data/stories.json` via Vite JSON import.
- Produces: working DOM reader with progress callback `(progress: number) => void` for the scene; temporary `StoryScene` no-op implementation.

- [x] **Step 1: Write the failing app build test**

Create `scripts/check-app.mjs`:

```js
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });

const html = fs.readFileSync('dist/index.html', 'utf8');
for (const id of ['scene', 'intro', 'story-panel', 'all-text', 'story-nav', 'progress-fill']) {
  if (!html.includes(`id="${id}"`)) throw new Error(`missing element: ${id}`);
}
const assets = fs.readdirSync('dist/assets').filter((file) => file.endsWith('.js'));
if (assets.length === 0) throw new Error('no JS bundle in dist/assets');
const data = JSON.parse(fs.readFileSync('src/data/stories.json', 'utf8'));
for (const story of data.stories) {
  if (!fs.existsSync(`dist/motifs/${story.slug}.svg`)) {
    throw new Error(`missing built motif: ${story.slug}`);
  }
}
console.log('OK: production build with reader shell and motif assets');
```

- [x] **Step 2: Run the test to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, TypeScript cannot find `src/main.ts` (or Vite build fails).

- [x] **Step 3: Write types, themes, reader, styles, stub scene, and main**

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

export interface Theme {
  background: number;
  fog: number;
  accent: number;
  particle: number;
  particleSize: number;
  drift: number;
  motifHeight: number;
  motifRatio: number;
}
```

Create `src/themes.ts`:

```ts
import type { Theme } from './types';

export const themes: Record<string, Theme> = {
  'el-ultimo-regalo': {
    background: 0x15110f,
    fog: 0x1e1712,
    accent: 0x8a1726,
    particle: 0xb05a63,
    particleSize: 0.07,
    drift: 0.35,
    motifHeight: 2.4,
    motifRatio: 1,
  },
  elultimodiaenbogota: {
    background: 0x1b150f,
    fog: 0x2a1e12,
    accent: 0xb5651d,
    particle: 0xffcdd2,
    particleSize: 0.05,
    drift: 0.7,
    motifHeight: 2.2,
    motifRatio: 0.77,
  },
  trenesmanzanas: {
    background: 0x141a20,
    fog: 0x22303a,
    accent: 0x6d2026,
    particle: 0xe8eef2,
    particleSize: 0.09,
    drift: 0.25,
    motifHeight: 2.4,
    motifRatio: 1,
  },
  _default: {
    background: 0x151210,
    fog: 0x1e1712,
    accent: 0x6d2026,
    particle: 0xb08a8a,
    particleSize: 0.06,
    drift: 0.4,
    motifHeight: 2.4,
    motifRatio: 1,
  },
};

export function themeFor(slug: string): Theme {
  return themes[slug] ?? themes._default;
}
```

Create `src/vite-env.d.ts`:

```ts
/// <reference types="vite/client" />
```

Create `src/reader.ts`:

```ts
import type { BookData } from './types';

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`missing #${id}`);
  return node as T;
}

export class Reader {
  private storyIndex = 0;
  private paragraphIndex = 0;
  private started = false;
  private readonly reduced: boolean;

  constructor(
    private readonly data: BookData,
    private readonly onProgress: (progress: number) => void,
    reduced: boolean,
  ) {
    this.reduced = reduced;
    this.bind();
    this.render();
  }

  begin(): void {
    this.started = true;
    el('intro').hidden = true;
    el('story-panel').hidden = false;
    this.render();
  }

  next(): void {
    if (this.reduced) return;
    if (!this.started) {
      this.begin();
      return;
    }
    const story = this.data.stories[this.storyIndex];
    if (this.paragraphIndex < story.paragraphs.length - 1) {
      this.paragraphIndex += 1;
    } else if (this.storyIndex < this.data.stories.length - 1) {
      this.storyIndex += 1;
      this.paragraphIndex = 0;
    }
    this.render();
  }

  prev(): void {
    if (this.reduced) return;
    if (this.paragraphIndex > 0) {
      this.paragraphIndex -= 1;
    } else if (this.storyIndex > 0) {
      this.storyIndex -= 1;
      this.paragraphIndex = this.data.stories[this.storyIndex].paragraphs.length - 1;
    }
    this.render();
  }

  gotoStory(index: number): void {
    if (this.reduced) return;
    this.storyIndex = Math.max(0, Math.min(index, this.data.stories.length - 1));
    this.paragraphIndex = 0;
    this.started = true;
    el('intro').hidden = true;
    el('story-panel').hidden = false;
    this.render();
  }

  private progress(): number {
    if (this.reduced) return 1;
    const before = this.data.stories
      .slice(0, this.storyIndex)
      .reduce((total, story) => total + story.paragraphs.length, 0);
    const total = this.data.stories.reduce((sum, story) => sum + story.paragraphs.length, 0);
    return (before + this.paragraphIndex + 1) / total;
  }

  private bind(): void {
    el('begin').addEventListener('click', () => this.begin());
    el('next').addEventListener('click', () => this.next());
    el('prev').addEventListener('click', () => this.prev());
    const nav = el('story-nav');
    this.data.stories.forEach((story, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = story.title;
      button.addEventListener('click', () => this.gotoStory(index));
      nav.appendChild(button);
    });
  }

  private render(): void {
    el('book-title').textContent = this.data.title;
    el('book-author').textContent = this.data.author;
    el('intro-title').textContent = this.data.title;
    el('intro-author').textContent = this.data.author;

    const progress = this.progress();
    el<HTMLElement>('progress-fill').style.width = `${(progress * 100).toFixed(2)}%`;
    this.onProgress(progress);

    if (this.reduced) {
      el('story-panel').hidden = true;
      el('all-text').hidden = false;
      const all = el('all-text');
      all.replaceChildren();
      for (const story of this.data.stories) {
        const heading = document.createElement('h2');
        heading.textContent = story.title;
        all.appendChild(heading);
        for (const paragraph of story.paragraphs) {
          const node = document.createElement('p');
          node.textContent = paragraph;
          all.appendChild(node);
        }
      }
      return;
    }

    const story = this.data.stories[this.storyIndex];
    el('story-kicker').textContent = `Cuento ${this.storyIndex + 1} de ${this.data.stories.length}`;
    el('story-title').textContent = story.title;
    el('story-author').textContent = this.data.author;
    el('paragraph').textContent = story.paragraphs[this.paragraphIndex];
    el('counter').textContent = `${this.paragraphIndex + 1} / ${story.paragraphs.length}`;
    Array.from(el('story-nav').children).forEach((node, index) => {
      node.classList.toggle('active', index === this.storyIndex);
    });
  }
}
```

Create `src/scene.ts` (temporary stub, replaced in Task 3):

```ts
import type { Story } from './types';

export class StoryScene {
  constructor(_container: HTMLElement, _stories: Story[]) {}
  setProgress(_progress: number): void {}
  setPointer(_x: number, _y: number): void {}
  resize(): void {}
  update(_delta: number): void {}
}
```

Create `src/main.ts`:

```ts
import './styles.css';
import book from './data/stories.json';
import { Reader } from './reader';
import { StoryScene } from './scene';
import type { BookData } from './types';

const data = book as BookData;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const container = document.getElementById('scene');
if (!container) throw new Error('missing #scene');

const scene = new StoryScene(container, data.stories);
const reader = new Reader(data, (progress) => scene.setProgress(progress), reduced);

window.addEventListener('resize', () => scene.resize());
window.addEventListener('pointermove', (event) => {
  scene.setPointer(
    (event.clientX / window.innerWidth) * 2 - 1,
    -((event.clientY / window.innerHeight) * 2 - 1),
  );
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown' || event.key === 'ArrowRight' || event.key === ' ') {
    event.preventDefault();
    reader.next();
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
    event.preventDefault();
    reader.prev();
  } else if (event.key === 'Home') {
    reader.gotoStory(0);
  } else if (event.key === 'End') {
    reader.gotoStory(data.stories.length - 1);
  }
});

if (!reduced) {
  let previous = performance.now();
  const frame = (now: number): void => {
    const delta = Math.min((now - previous) / 1000, 0.1);
    previous = now;
    scene.update(delta);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
} else {
  document.body.classList.add('reduced-motion');
}
```

Create `src/styles.css`:

```css
:root {
  --paper: #f2f2f0;
  --ink: #1e1712;
  --accent: #6d2026;
  font-family: 'Libertinus Serif', Georgia, serif;
  color: var(--ink);
  background: #151210;
}

* { box-sizing: border-box; }

html, body, #app { width: 100%; height: 100%; margin: 0; overflow: hidden; }

#scene { position: fixed; inset: 0; z-index: 0; }
#scene canvas { display: block; width: 100%; height: 100%; }

#grain {
  position: fixed;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  opacity: 0.12;
  background-image: radial-gradient(#f2f2f0 0.5px, transparent 0.5px);
  background-size: 4px 4px;
}

.topbar {
  position: fixed;
  z-index: 3;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  justify-content: space-between;
  padding: 1.2rem 1.6rem;
  color: var(--paper);
  font-size: 0.85rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

#reader { position: relative; z-index: 2; height: 100%; }

.intro {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: var(--paper);
}

.eyebrow { letter-spacing: 0.3em; text-transform: uppercase; font-size: 0.75rem; opacity: 0.8; }
.intro h1 { font-size: clamp(2.4rem, 7vw, 5.4rem); margin: 0.5rem 0; font-weight: 400; }
.intro-author { font-style: italic; opacity: 0.85; }

button {
  font-family: inherit;
  border: 1px solid var(--accent);
  border-radius: 999px;
  background: rgba(242, 242, 240, 0.06);
  color: var(--paper);
  padding: 0.55rem 1.2rem;
  cursor: pointer;
  transition: background 160ms ease, transform 160ms ease;
}
button:hover, button:focus-visible { background: var(--accent); transform: translateY(-1px); }
button:focus-visible { outline: 2px solid var(--paper); outline-offset: 3px; }

#begin { margin-top: 2rem; font-size: 1rem; }

.story-panel {
  position: absolute;
  right: clamp(1rem, 6vw, 6rem);
  top: 50%;
  transform: translateY(-50%);
  width: min(34rem, calc(100vw - 2rem));
  max-height: 76vh;
  overflow: auto;
  padding: 2rem 2.2rem;
  background: var(--paper);
  color: var(--ink);
  border-left: 4px solid var(--accent);
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.45);
}

.kicker { font-size: 0.7rem; letter-spacing: 0.22em; text-transform: uppercase; color: var(--accent); }
.story-panel h2 { margin: 0.3rem 0 0.2rem; font-size: clamp(1.5rem, 3vw, 2.3rem); font-weight: 400; }
.byline { margin: 0 0 1.6rem; font-style: italic; color: var(--accent); }
.paragraph { font-size: clamp(1rem, 1.5vw, 1.2rem); line-height: 1.65; text-align: justify; }

.reader-controls { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 1.8rem; }
.reader-controls button { color: var(--accent); border-color: var(--accent); }
.reader-controls button:hover, .reader-controls button:focus-visible { background: var(--accent); color: var(--paper); }
#counter { font-size: 0.8rem; letter-spacing: 0.1em; }

.story-nav {
  position: fixed;
  z-index: 3;
  left: 1.6rem;
  bottom: 3.2rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: flex-start;
}
.story-nav button { font-size: 0.75rem; border-color: rgba(242, 242, 240, 0.35); }
.story-nav button.active { background: var(--accent); color: var(--paper); }

.progress { position: fixed; z-index: 4; left: 0; bottom: 0; width: 100%; height: 3px; background: rgba(242, 242, 240, 0.18); }
#progress-fill { height: 100%; width: 0; background: var(--accent); transition: width 220ms ease; }

.hint { position: fixed; z-index: 3; right: 1.6rem; bottom: 1.2rem; color: var(--paper); font-size: 0.7rem; letter-spacing: 0.15em; opacity: 0.7; }

.all-text { position: absolute; inset: 0; overflow: auto; padding: 5rem max(1.5rem, 12vw); background: var(--paper); color: var(--ink); }
.all-text h2 { margin-top: 3rem; font-weight: 400; }
.all-text p { font-size: 1.05rem; line-height: 1.65; text-align: justify; }

.reduced-motion #scene, .reduced-motion #grain, .reduced-motion .hint { display: none; }
.reduced-motion html, .reduced-motion body { overflow: auto; }

@media (max-width: 720px) {
  .story-panel { right: 1rem; left: 1rem; width: auto; top: auto; bottom: 4rem; transform: none; max-height: 58vh; padding: 1.3rem; }
  .story-nav { left: 1rem; bottom: 0.8rem; flex-direction: row; flex-wrap: wrap; }
  .story-nav button { font-size: 0.65rem; padding: 0.35rem 0.7rem; }
  .topbar { padding: 0.8rem 1rem; font-size: 0.7rem; }
}
```

- [x] **Step 4: Run the test to verify it passes**

Run: `node scripts/check-app.mjs`
Expected: PASS with `OK: production build with reader shell and motif assets`. The reader works functionally but the 3D scene is still a stub.

- [x] **Step 5: Commit**

```bash
git add src scripts/check-app.mjs
git commit -m "feat: add DOM reader shell and styles"
```

---

### Task 3: Three.js world and integration

**Files:**
- Modify: `src/scene.ts`
- Modify: `src/main.ts` only if needed for resize timing
- Verify: `scripts/check-app.mjs` remains green

**Interfaces:**
- Consumes: `Story[]`, `themeFor(slug)`, and DOM input from `main.ts`.
- Produces: a real WebGL scene with `setProgress`, `setPointer`, `resize`, `update`.

- [x] **Step 1: Replace the stub with the Three.js scene**

Replace `src/scene.ts` with:

```ts
import * as THREE from 'three';
import { themeFor } from './themes';
import type { Story } from './types';

export class StoryScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(48, 1, 0.1, 400);
  private readonly curve: THREE.CatmullRomCurve3;
  private readonly particles: THREE.Points;
  private readonly motifs: THREE.Mesh[] = [];
  private readonly target = new THREE.Vector3();
  private readonly lookTarget = new THREE.Vector3();
  private readonly pointer = new THREE.Vector2();
  private progress = 0;
  private elapsed = 0;

  constructor(
    private readonly container: HTMLElement,
    private readonly stories: Story[],
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    const firstTheme = themeFor(stories[0]?.slug ?? '_default');
    this.scene.background = new THREE.Color(firstTheme.background);
    this.scene.fog = new THREE.FogExp2(firstTheme.fog, 0.028);

    const points = [
      new THREE.Vector3(0, 0, 8),
      ...stories.map((_, index) => new THREE.Vector3(Math.sin(index * 1.7) * 2.4, 0, -index * 20)),
      new THREE.Vector3(0, 0, -stories.length * 20 - 12),
    ];
    this.curve = new THREE.CatmullRomCurve3(points);

    const thread = new THREE.Mesh(
      new THREE.TubeGeometry(this.curve, 240, 0.035, 8, false),
      new THREE.MeshBasicMaterial({ color: firstTheme.accent, transparent: true, opacity: 0.7 }),
    );
    this.scene.add(thread);

    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      const point = this.curve.getPoint(Math.random());
      positions[index * 3] = point.x + (Math.random() - 0.5) * 16;
      positions[index * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[index * 3 + 2] = point.z + (Math.random() - 0.5) * 16;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particles = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: firstTheme.particle,
        size: firstTheme.particleSize,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.scene.add(this.particles);

    const loader = new THREE.TextureLoader();
    stories.forEach((story, index) => {
      const theme = themeFor(story.slug);
      const texture = loader.load(`/motifs/${story.slug}.svg`);
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
      const anchor = this.curve.getPoint((index + 1) / (stories.length + 1));
      mesh.position.copy(anchor).add(new THREE.Vector3(0, 1.5, 0));
      mesh.scale.set(theme.motifHeight * theme.motifRatio, theme.motifHeight, 1);
      mesh.userData.baseY = mesh.position.y;
      mesh.userData.index = index;
      this.motifs.push(mesh);
      this.scene.add(mesh);

      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          color: theme.accent,
          transparent: true,
          opacity: 0.13,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      glow.position.copy(mesh.position);
      glow.position.z -= 0.05;
      glow.scale.copy(mesh.scale).multiplyScalar(1.6);
      this.scene.add(glow);
    });

    this.camera.position.copy(this.curve.getPoint(0));
    this.lookTarget.copy(this.curve.getPoint(0.02));
    this.resize();
  }

  setProgress(progress: number): void {
    this.progress = Math.max(0, Math.min(progress, 1));
    const scaled = this.progress * this.stories.length;
    const index = Math.min(Math.floor(scaled), Math.max(this.stories.length - 1, 0));
    const theme = themeFor(this.stories[index]?.slug ?? '_default');
    (this.scene.background as THREE.Color).setHex(theme.background);
    if (this.scene.fog) (this.scene.fog as THREE.FogExp2).color.setHex(theme.fog);
    (this.particles.material as THREE.PointsMaterial).color.setHex(theme.particle);
  }

  setPointer(x: number, y: number): void {
    this.pointer.set(x, y);
  }

  resize(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  update(delta: number): void {
    this.elapsed += delta;
    const here = this.curve.getPoint(this.progress);
    const ahead = this.curve.getPoint(Math.min(this.progress + 0.025, 1));
    this.target.copy(here).add(new THREE.Vector3(this.pointer.x * 1.1, this.pointer.y * 0.7, 0));
    this.camera.position.lerp(this.target, 0.055);
    this.lookTarget.lerp(ahead, 0.09);
    this.camera.lookAt(this.lookTarget);

    const theme = themeFor(this.stories[Math.min(Math.floor(this.progress * this.stories.length), this.stories.length - 1)]?.slug ?? '_default');
    this.particles.rotation.z = Math.sin(this.elapsed * theme.drift * 0.1) * 0.04;
    this.motifs.forEach((mesh) => {
      const index = mesh.userData.index as number;
      mesh.rotation.y = Math.sin(this.elapsed * 0.35 + index) * 0.18;
      mesh.position.y = (mesh.userData.baseY as number) + Math.sin(this.elapsed * 0.7 + index) * 0.1;
      const distance = Math.abs(index / Math.max(this.stories.length - 1, 1) - this.progress);
      mesh.visible = distance < 0.32 || this.progress < 0.04;
    });

    this.renderer.render(this.scene, this.camera);
  }
}
```

- [x] **Step 2: Run the full app test again**

Run: `node scripts/check-app.mjs`
Expected: PASS with `OK: production build with reader shell and motif assets` and no TypeScript errors.

- [x] **Step 3: Serve and smoke-check the built app**

Run:
```bash
npm run build
(npm run preview -- --host 127.0.0.1 --port 4173 > /tmp/lector-preview.log 2>&1 & echo $! > /tmp/lector-preview.pid)
sleep 3
curl -fsS http://127.0.0.1:4173/ | grep -q 'id="scene"'
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4173/motifs/trenesmanzanas.svg
kill "$(cat /tmp/lector-preview.pid)"
```
Expected: HTML contains `id="scene"` and the motif request returns `200`.

- [x] **Step 4: Visual QA note**

Use a browser to open `npm run dev`. Verify the intro, three chambers, keyboard navigation, and reduced-motion mode. This cannot be visually asserted from this environment; report honestly that visual QA is pending user review rather than claiming it looks correct.

- [x] **Step 5: Commit**

```bash
git add src/scene.ts src/main.ts scripts/check-app.mjs
git commit -m "feat: add Three.js story journey and verify build"
```

Then mark all plan steps complete with a small script and commit the plan file:

```bash
python3 - <<'PY'
from pathlib import Path
p = Path('docs/superpowers/plans/2026-11-26-interactive-reader.md')
s = p.read_text(encoding='utf-8')
p.write_text(s.replace('- [x]', '- [x]'), encoding='utf-8')
PY
git add docs/superpowers/plans/2026-11-26-interactive-reader.md
git commit -m "chore: mark reader plan steps complete"
```
