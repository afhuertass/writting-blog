# Diorama Reader Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the space/thread reader with three walkable dioramas whose prose appears as CSS3D paper sheets anchored in the world.

**Architecture:** `themes.ts` defines thematic story order, per-diorama palettes, and paragraph waypoints. `reader.ts` manages only state/progress. `sheets.ts` renders DOM paragraphs into Three.js `CSS3DRenderer` space. `scene.ts` builds WebGL dioramas and drives the camera along a scroll-controlled path. `main.ts` wires input and both renderers.

**Tech Stack:** Vite 8.4, TypeScript 7.0, Three.js 0.187 (`CSS3DRenderer` from `three/examples/jsm/renderers/CSS3DRenderer.js`), Node 24.

## Global Constraints

- No space/thread visuals; no fixed reader panel.
- Story display order: `trenesmanzanas` → `elultimodiaenbogota` → `el-ultimo-regalo`; unknown stories appended.
- Text is DOM, rendered through CSS3D; no WebGL canvas text.
- Scroll, arrow keys, sheet clicks, and progress rail navigate.
- Reduced motion shows all paragraphs as ordinary scrollable DOM text.
- `npm run build` and `node scripts/check-app.mjs` must pass.

---

### Task 1: State, waypoints, and shell

**Files:**
- Modify: `src/types.ts`, `src/themes.ts`, `src/reader.ts`, `index.html`, `src/styles.css`, `scripts/check-app.mjs`
- Create: nothing else

**Interfaces:**
- Consumes: `src/data/stories.json`.
- Produces: ordered stories, shared waypoints, progress state, and an HTML shell without a fixed reader panel.

- [ ] **Step 1: Update the failing app test**

Replace `scripts/check-app.mjs` with:

```js
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });

const html = fs.readFileSync('dist/index.html', 'utf8');
for (const id of ['scene', 'css3d', 'intro', 'all-text', 'story-nav', 'progress-fill']) {
  if (!html.includes(`id="${id}"`)) throw new Error(`missing element: ${id}`);
}
if (html.includes('id="story-panel"')) throw new Error('fixed reader panel still present');
const assets = fs.readdirSync('dist/assets').filter((file) => file.endsWith('.js'));
if (assets.length === 0) throw new Error('no JS bundle in dist/assets');
const data = JSON.parse(fs.readFileSync('src/data/stories.json', 'utf8'));
for (const story of data.stories) {
  if (!fs.existsSync(`dist/motifs/${story.slug}.svg`)) {
    throw new Error(`missing built motif: ${story.slug}`);
  }
}
console.log('OK: diorama shell builds with anchored text layer');
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, `missing element: css3d` (and/or `fixed reader panel still present`).

- [ ] **Step 3: Update types and themes**

Replace `src/types.ts` with:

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
  ground: number;
  light: number;
}

export interface Waypoint {
  slug: string;
  paragraphIndex: number;
  position: [number, number, number];
}
```

Replace `src/themes.ts` with:

```ts
import type { Story, Theme, Waypoint } from './types';

const storyOrder = ['trenesmanzanas', 'elultimodiaenbogota', 'el-ultimo-regalo'];

export const themes: Record<string, Theme> = {
  trenesmanzanas: {
    background: 0x141a20,
    fog: 0x22303a,
    accent: 0x6d2026,
    ground: 0xbfc7cc,
    light: 0xe8eef2,
  },
  elultimodiaenbogota: {
    background: 0x1b150f,
    fog: 0x2a1e12,
    accent: 0xb5651d,
    ground: 0x241b14,
    light: 0xffb347,
  },
  'el-ultimo-regalo': {
    background: 0x15110f,
    fog: 0x1e1712,
    accent: 0x8a1726,
    ground: 0x111318,
    light: 0xb05a63,
  },
  _default: {
    background: 0x151210,
    fog: 0x1e1712,
    accent: 0x6d2026,
    ground: 0x1e1712,
    light: 0xb08a8a,
  },
};

export function themeFor(slug: string): Theme {
  return themes[slug] ?? themes._default;
}

export function orderedStories(stories: Story[]): Story[] {
  const bySlug = new Map(stories.map((story) => [story.slug, story]));
  const ordered = storyOrder
    .map((slug) => bySlug.get(slug))
    .filter((story): story is Story => Boolean(story));
  for (const story of stories) {
    if (!ordered.includes(story)) ordered.push(story);
  }
  return ordered;
}

export const SEGMENT_LENGTH = 70;

export function buildWaypoints(stories: Story[]): Waypoint[] {
  const waypoints: Waypoint[] = [];
  stories.forEach((story, storyIndex) => {
    story.paragraphs.forEach((_paragraph, paragraphIndex) => {
      const span = Math.max(story.paragraphs.length - 1, 1);
      const t = paragraphIndex / span;
      waypoints.push({
        slug: story.slug,
        paragraphIndex,
        position: [
          (paragraphIndex % 2 === 0 ? -1 : 1) * 2.4,
          1.7 + (paragraphIndex % 3) * 0.12,
          -(storyIndex * SEGMENT_LENGTH + 8 + t * 48),
        ],
      });
    });
  });
  return waypoints;
}

export function totalLength(stories: Story[]): number {
  return stories.length * SEGMENT_LENGTH;
}
```

- [ ] **Step 4: Replace the reader with state only**

Replace `src/reader.ts` with:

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

  get globalIndex(): number {
    const before = this.data.stories
      .slice(0, this.storyIndex)
      .reduce((total, story) => total + story.paragraphs.length, 0);
    return before + this.paragraphIndex;
  }

  begin(): void {
    this.started = true;
    el('intro').hidden = true;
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
    this.gotoParagraph(
      this.data.stories.slice(0, index).reduce((total, story) => total + story.paragraphs.length, 0),
    );
  }

  gotoParagraph(index: number): void {
    if (this.reduced) return;
    let remaining = Math.max(0, Math.min(index, this.totalParagraphs() - 1));
    this.data.stories.forEach((story, storyIndex) => {
      if (remaining >= story.paragraphs.length) {
        remaining -= story.paragraphs.length;
      } else if (this.storyIndex !== storyIndex || this.paragraphIndex !== remaining) {
        this.storyIndex = storyIndex;
        this.paragraphIndex = remaining;
      }
    });
    this.started = true;
    el('intro').hidden = true;
    this.render();
  }

  private totalParagraphs(): number {
    return this.data.stories.reduce((total, story) => total + story.paragraphs.length, 0);
  }

  private progress(): number {
    if (this.reduced) return 1;
    return (this.globalIndex + 1) / this.totalParagraphs();
  }

  private bind(): void {
    el('begin').addEventListener('click', () => this.begin());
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

    Array.from(el('story-nav').children).forEach((node, index) => {
      node.classList.toggle('active', index === this.storyIndex);
    });
  }
}
```

- [ ] **Step 5: Update the HTML shell**

Replace `index.html` with:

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
      <div id="css3d" aria-label="Texto de los cuentos"></div>
      <div id="grain" aria-hidden="true"></div>

      <header class="topbar">
        <span id="book-title"></span>
        <span id="book-author"></span>
      </header>

      <section id="intro" class="intro">
        <p class="eyebrow">Una lectura interactiva</p>
        <h1 id="intro-title"></h1>
        <p id="intro-author" class="intro-author"></p>
        <button id="begin" type="button">Entrar</button>
      </section>

      <div id="all-text" class="all-text" hidden></div>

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

- [ ] **Step 6: Update base styles**

Replace `src/styles.css` with the diorama-shell stylesheet:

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

#scene, #css3d { position: fixed; inset: 0; }
#scene { z-index: 0; }
#css3d { z-index: 2; pointer-events: none; }
#scene canvas, #css3d > div { display: block; width: 100%; height: 100%; }

#grain {
  position: fixed;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  opacity: 0.1;
  background-image: radial-gradient(#f2f2f0 0.5px, transparent 0.5px);
  background-size: 4px 4px;
}

.topbar {
  position: fixed;
  z-index: 4;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  justify-content: space-between;
  padding: 1rem 1.5rem;
  color: var(--paper);
  font-size: 0.75rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.intro {
  position: fixed;
  z-index: 5;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--paper);
  text-align: center;
  background: rgba(10, 8, 7, 0.35);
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
}
button:hover, button:focus-visible { background: var(--accent); }
button:focus-visible { outline: 2px solid var(--paper); outline-offset: 3px; }
#begin { margin-top: 2rem; }

.story-nav {
  position: fixed;
  z-index: 4;
  left: 1.5rem;
  bottom: 2.4rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  align-items: flex-start;
}
.story-nav button { font-size: 0.68rem; border-color: rgba(242, 242, 240, 0.35); }
.story-nav button.active { background: var(--accent); color: var(--paper); }

.progress { position: fixed; z-index: 5; left: 0; bottom: 0; width: 100%; height: 3px; background: rgba(242, 242, 240, 0.18); }
#progress-fill { height: 100%; width: 0; background: var(--accent); transition: width 220ms ease; }
.hint { position: fixed; z-index: 4; right: 1.5rem; bottom: 1.2rem; color: var(--paper); font-size: 0.68rem; letter-spacing: 0.14em; opacity: 0.7; }

.all-text { position: fixed; z-index: 6; inset: 0; overflow: auto; padding: 5rem max(1.5rem, 12vw); background: var(--paper); color: var(--ink); }
.all-text h2 { margin-top: 3rem; font-weight: 400; }
.all-text p { font-size: 1.05rem; line-height: 1.65; text-align: justify; }

.reduced-motion #scene, .reduced-motion #css3d, .reduced-motion #grain,
.reduced-motion .hint, .reduced-motion .story-nav { display: none; }
.reduced-motion html, .reduced-motion body { overflow: auto; }

@media (max-width: 720px) {
  .story-nav { left: 1rem; bottom: 0.8rem; flex-direction: row; flex-wrap: wrap; }
  .story-nav button { font-size: 0.62rem; padding: 0.35rem 0.7rem; }
  .topbar { padding: 0.7rem 1rem; font-size: 0.66rem; }
}
```

- [ ] **Step 7: Run the test to verify it passes**

Run: `node scripts/check-app.mjs`
Expected: PASS with `OK: diorama shell builds with anchored text layer`. The old scene may still render space, but the shell and state are ready.

- [ ] **Step 8: Commit**

```bash
git add src/types.ts src/themes.ts src/reader.ts src/styles.css index.html scripts/check-app.mjs docs
git commit -m "refactor: replace reader panel with story state and diorama shell"
```

---

### Task 2: CSS3D paragraph sheets

**Files:**
- Create: `src/sheets.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: `Story[]`, `Waypoint[]`, and `Reader.gotoParagraph(index)`.
- Produces: CSS3D-rendered paragraph sheets; `render(camera)` and `resize(width, height)`.

- [ ] **Step 1: Write the failing sheet test**

Append to `scripts/check-app.mjs` before the final `console.log`:

```js
const appSource = fs.readFileSync('src/main.ts', 'utf8');
if (!appSource.includes('sheets.render')) throw new Error('CSS3D sheets are not rendered');
if (!appSource.includes('orderedStories')) throw new Error('stories are not thematically ordered');
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, `CSS3D sheets are not rendered`.

- [ ] **Step 3: Create the sheet layer**

Create `src/sheets.ts`:

```ts
import * as THREE from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { buildWaypoints } from './themes';
import type { Story } from './types';

export class SheetLayer {
  private readonly renderer = new CSS3DRenderer();
  private readonly scene = new THREE.Scene();
  private readonly objects: CSS3DObject[] = [];

  constructor(
    container: HTMLElement,
    stories: Story[],
    onSelect: (index: number) => void,
  ) {
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.inset = '0';
    this.renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(this.renderer.domElement);

    const waypoints = buildWaypoints(stories);
    waypoints.forEach((waypoint, index) => {
      const story = stories.find((candidate) => candidate.slug === waypoint.slug);
      if (!story) return;
      const element = document.createElement('article');
      element.className = 'sheet';
      element.tabIndex = 0;

      const kicker = document.createElement('p');
      kicker.className = 'sheet-kicker';
      kicker.textContent = `${story.title} · ${waypoint.paragraphIndex + 1}/${story.paragraphs.length}`;
      const paragraph = document.createElement('p');
      paragraph.className = 'sheet-text';
      paragraph.textContent = story.paragraphs[waypoint.paragraphIndex];
      element.append(kicker, paragraph);

      element.addEventListener('click', () => onSelect(index));
      element.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(index);
        }
      });

      const object = new CSS3DObject(element);
      object.position.set(...waypoint.position);
      object.rotation.y = waypoint.position[0] < 0 ? 0.32 : -0.32;
      object.scale.setScalar(0.01);
      object.userData.index = index;
      this.objects.push(object);
      this.scene.add(object);
    });
  }

  setProgress(progress: number): void {
    const total = this.objects.length;
    if (total === 0) return;
    const current = Math.min(Math.round(progress * (total - 1)), total - 1);
    this.objects.forEach((object, index) => {
      const element = object.element as HTMLElement;
      const distance = Math.abs(index - current);
      element.classList.toggle('active', distance === 0);
      element.style.opacity = distance === 0 ? '1' : String(Math.max(0.22, 0.75 - distance * 0.12));
    });
  }

  render(camera: THREE.Camera): void {
    this.renderer.render(this.scene, camera);
  }

  resize(width: number, height: number): void {
    this.renderer.setSize(width, height);
  }
}
```

Append sheet styling to `src/styles.css`:

```css
.sheet {
  width: 420px;
  padding: 1.6rem 1.8rem;
  background: var(--paper);
  color: var(--ink);
  border-left: 4px solid var(--accent);
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.45);
  pointer-events: auto;
  cursor: pointer;
  transform-origin: center;
  transition: opacity 240ms ease, filter 240ms ease;
  filter: brightness(0.8);
}
.sheet.active { filter: brightness(1); }
.sheet:focus-visible { outline: 3px solid var(--accent); outline-offset: 4px; }
.sheet-kicker { margin: 0 0 0.8rem; font-size: 0.7rem; letter-spacing: 0.18em; text-transform: uppercase; color: var(--accent); }
.sheet-text { margin: 0; font-size: 1rem; line-height: 1.6; text-align: justify; }
```

- [ ] **Step 4: Wire sheets into main**

Replace `src/main.ts` with:

```ts
import './styles.css';
import book from './data/stories.json';
import { Reader } from './reader';
import { SheetLayer } from './sheets';
import { StoryScene } from './scene';
import { orderedStories } from './themes';
import type { BookData } from './types';

const data = book as BookData;
data.stories = orderedStories(data.stories);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sceneHost = document.getElementById('scene');
const sheetHost = document.getElementById('css3d');
if (!sceneHost || !sheetHost) throw new Error('missing scene or CSS3D host');

const scene = new StoryScene(sceneHost, data.stories);
const sheets = new SheetLayer(sheetHost, data.stories, (index) => reader.gotoParagraph(index));
const reader = new Reader(data, (progress) => {
  scene.setProgress(progress);
  sheets.setProgress(progress);
}, reduced);

function resize(): void {
  scene.resize();
  sheets.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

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
    sheets.render(scene.camera);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
} else {
  document.body.classList.add('reduced-motion');
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `node scripts/check-app.mjs`
Expected: PASS with `OK: diorama shell builds with anchored text layer`.

- [ ] **Step 6: Commit**

```bash
git add src/sheets.ts src/styles.css src/main.ts scripts/check-app.mjs
git commit -m "feat: anchor paragraph sheets in 3D with CSS3D"
```

---

### Task 3: WebGL dioramas

**Files:**
- Modify: `src/scene.ts`

**Interfaces:**
- Consumes: ordered stories, `themeFor`, `totalLength`, waypoints.
- Produces: `camera` getter for the CSS3D layer, `setProgress`, `setPointer`, `resize`, `update`.

- [ ] **Step 1: Replace the space scene with dioramas**

Replace `src/scene.ts` with:

```ts
import * as THREE from 'three';
import { themeFor, totalLength } from './themes';
import type { Story } from './types';

export class StoryScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly cameraInstance = new THREE.PerspectiveCamera(52, 1, 0.1, 500);
  private readonly target = new THREE.Vector3(0, 1.7, 0);
  private readonly lookTarget = new THREE.Vector3(0, 1.7, -10);
  private readonly pointer = new THREE.Vector2();
  private progress = 0;
  private elapsed = 0;
  private length = 1;

  constructor(
    private readonly container: HTMLElement,
    private readonly stories: Story[],
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);
    this.length = totalLength(stories);

    const theme = themeFor(stories[0]?.slug ?? '_default');
    this.scene.background = new THREE.Color(theme.background);
    this.scene.fog = new THREE.FogExp2(theme.fog, 0.018);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.55));

    this.buildDioramas();
    this.resize();
  }

  get camera(): THREE.Camera {
    return this.cameraInstance;
  }

  private buildDioramas(): void {
    const loader = new THREE.TextureLoader();
    this.stories.forEach((story, storyIndex) => {
      const theme = themeFor(story.slug);
      const baseZ = -storyIndex * 70;

      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(50, 70),
        new THREE.MeshStandardMaterial({ color: theme.ground, roughness: 0.9 }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(0, 0, baseZ - 35);
      this.scene.add(ground);

      const lamp = new THREE.PointLight(theme.light, 2.2, 55);
      lamp.position.set(0, 7, baseZ - 24);
      this.scene.add(lamp);

      if (story.slug === 'trenesmanzanas') {
        this.addRails(baseZ);
        this.addApple(baseZ - 12);
      } else if (story.slug === 'elultimodiaenbogota') {
        this.addBuildings(baseZ, theme.light);
        this.addRose(baseZ - 14);
      } else if (story.slug === 'el-ultimo-regalo') {
        this.addHarbor(baseZ);
        const mark = new THREE.Mesh(
          new THREE.PlaneGeometry(3, 3),
          new THREE.MeshBasicMaterial({
            map: loader.load(`/motifs/${story.slug}.svg`),
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
        );
        mark.position.set(0, 3.2, baseZ - 48);
        this.scene.add(mark);
      }
    });
  }

  private addRails(baseZ: number): void {
    for (const x of [-1.4, 1.4]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, 64),
        new THREE.MeshStandardMaterial({ color: 0x6c7378, metalness: 0.6, roughness: 0.4 }),
      );
      rail.position.set(x, 0.08, baseZ - 32);
      this.scene.add(rail);
    }
  }

  private addApple(z: number): void {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.9, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x6b4228 }),
    );
    crate.position.set(-3.4, 0.45, z);
    this.scene.add(crate);
    const apple = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0xa32f35, roughness: 0.5 }),
    );
    apple.position.set(-3.4, 1.15, z);
    this.scene.add(apple);
  }

  private addBuildings(baseZ: number, glow: number): void {
    const material = new THREE.MeshStandardMaterial({ color: 0x1b1713, roughness: 0.9 });
    const windowMaterial = new THREE.MeshBasicMaterial({ color: glow });
    for (let index = 0; index < 8; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const building = new THREE.Mesh(new THREE.BoxGeometry(5, 6 + index, 7), material);
      building.position.set(side * 7, (6 + index) / 2, baseZ - 8 - index * 7);
      this.scene.add(building);
      const window = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), windowMaterial);
      window.position.set(side * 4.4, 2.6, baseZ - 8 - index * 7);
      window.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(window);
    }
  }

  private addRose(z: number): void {
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 1.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x2e7d32 }),
    );
    stem.position.set(3.4, 0.8, z);
    this.scene.add(stem);
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.6 }),
    );
    bloom.position.set(3.4, 1.8, z);
    this.scene.add(bloom);
  }

  private addHarbor(baseZ: number): void {
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(50, 70),
      new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.35, metalness: 0.2 }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.02, baseZ - 35);
    this.scene.add(water);
    for (let index = 0; index < 6; index += 1) {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 1.4, 1.8),
        new THREE.MeshStandardMaterial({ color: 0x3a2a22 }),
      );
      crate.position.set(index % 2 === 0 ? -3.8 : 3.8, 0.7, baseZ - 12 - index * 8);
      this.scene.add(crate);
    }
  }

  setProgress(progress: number): void {
    this.progress = Math.max(0, Math.min(progress, 1));
    const index = Math.min(
      Math.floor(this.progress * this.stories.length),
      Math.max(this.stories.length - 1, 0),
    );
    const theme = themeFor(this.stories[index]?.slug ?? '_default');
    (this.scene.background as THREE.Color).setHex(theme.background);
    if (this.scene.fog) (this.scene.fog as THREE.FogExp2).color.setHex(theme.fog);
  }

  setPointer(x: number, y: number): void {
    this.pointer.set(x, y);
  }

  resize(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.cameraInstance.aspect = width / height;
    this.cameraInstance.updateProjectionMatrix();
  }

  update(delta: number): void {
    this.elapsed += delta;
    const sway = Math.sin(this.elapsed * 0.25) * 0.35;
    this.target.set(
      this.pointer.x * 0.9 + sway,
      1.7 + this.pointer.y * 0.25,
      -this.progress * this.length,
    );
    this.cameraInstance.position.lerp(this.target, 0.07);
    this.lookTarget.lerp(new THREE.Vector3(0, 1.7, this.cameraInstance.position.z - 12), 0.1);
    this.cameraInstance.lookAt(this.lookTarget);
    this.renderer.render(this.scene, this.camera);
  }
}
```

- [ ] **Step 2: Run the full app test**

Run: `node scripts/check-app.mjs`
Expected: PASS with `OK: diorama shell builds with anchored text layer` and no TypeScript errors.

- [ ] **Step 3: Restart the dev server and smoke-check**

Run:
```bash
if [ -f /tmp/lector-dev.pid ]; then kill "$(cat /tmp/lector-dev.pid)" 2>/dev/null || true; fi
cd /home/andresh/lector-otros-cuentos
(nohup npm run dev -- --host 127.0.0.1 --port 5173 > /tmp/lector-dev.log 2>&1 & echo $! > /tmp/lector-dev.pid)
sleep 4
curl -fsS -o /dev/null -w 'HTTP %{http_code}\n' http://127.0.0.1:5173/
```
Expected: `HTTP 200` with the dev server left running.

- [ ] **Step 4: Visual QA note**

Open `http://127.0.0.1:5173/` in a browser. Confirm the three dioramas, anchored sheets, scroll navigation, and reduced-motion fallback. Visual QA must be reported as pending user confirmation, not claimed from this environment.

- [ ] **Step 5: Commit and mark the plan complete**

```bash
python3 - <<'PY'
from pathlib import Path
p = Path('docs/superpowers/plans/2026-11-26-diorama-reader-redesign.md')
s = p.read_text(encoding='utf-8')
p.write_text(s.replace('- [ ]', '- [x]'), encoding='utf-8')
PY
git add src/scene.ts docs/superpowers/plans/2026-11-26-diorama-reader-redesign.md
git commit -m "feat: replace space scene with walkable dioramas"
```
