# Editorial Reader Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add a smooth outgoing/incoming page-turn transition and subtle per-story CSS backgrounds to the React reader.

**Architecture:** `App.tsx` supplies a per-story theme object; `StoryReader.tsx` tracks current and outgoing paragraph indices and drives both with one `goTo` function; CSS animations handle the visual transition.

**Tech Stack:** React 19, TypeScript, CSS. No new dependencies.

## Global Constraints

- No Three.js, SVG motifs, images, or new packages.
- Buttons and arrow keys use the same navigation path.
- Reduced motion removes animation but keeps navigation functional.
- `npm run build` and `node scripts/check-app.mjs` must pass.

---

### Task 1: Transition and themes

**Files:** Modify `src/App.tsx`, `src/components/StoryReader.tsx`, `src/styles.css`, `scripts/check-app.mjs`

**Interfaces:**
- `StoryReader` consumes `theme: { paper: string; glow: string; accent: string }`.
- `App` supplies themes keyed by story slug.

- [x] **Step 1: Add failing assertions**

Before `console.log('OK: editorial React reader builds cleanly')` in `scripts/check-app.mjs`, insert:

```js
const readerSource = fs.readFileSync('src/components/StoryReader.tsx', 'utf8');
if (!readerSource.includes('outgoing')) throw new Error('outgoing paragraph is not rendered');
if (!readerSource.includes('goTo')) throw new Error('navigation does not use goTo');
const appSource = fs.readFileSync('src/App.tsx', 'utf8');
if (!appSource.includes('theme:')) throw new Error('per-story themes are not supplied');
const cssSource = fs.readFileSync('src/styles.css', 'utf8');
if (!cssSource.includes('@keyframes page-out')) throw new Error('page-out animation is missing');
if (!cssSource.includes('var(--glow)')) throw new Error('story background glow is missing');
```

- [x] **Step 2: Run the test to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, `outgoing paragraph is not rendered`.

- [x] **Step 3: Replace `src/App.tsx`**

```tsx
import { useState } from 'react';
import { StoryIndex } from './components/StoryIndex';
import { StoryReader } from './components/StoryReader';
import book from './data/stories.json';
import type { BookData, Story } from './types';

const data = book as BookData;

interface ReaderTheme {
  paper: string;
  glow: string;
  accent: string;
}

const themes: Record<string, ReaderTheme> = {
  'el-ultimo-regalo': {
    paper: '#f0e7e5',
    glow: 'rgba(120, 35, 45, 0.16)',
    accent: '#6d2026',
  },
  elultimodiaenbogota: {
    paper: '#f3e7d9',
    glow: 'rgba(190, 120, 45, 0.18)',
    accent: '#8a5a1d',
  },
  trenesmanzanas: {
    paper: '#e9eef1',
    glow: 'rgba(72, 105, 126, 0.18)',
    accent: '#3e5c6b',
  },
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
      theme={themes[selected.slug] ?? themes['el-ultimo-regalo']}
      onBack={() => setSelected(null)}
    />
  );
}
```

- [x] **Step 4: Replace `src/components/StoryReader.tsx`**

```tsx
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Story } from '../types';

export interface ReaderTheme {
  paper: string;
  glow: string;
  accent: string;
}

interface Props {
  story: Story;
  author: string;
  theme: ReaderTheme;
  onBack: () => void;
}

export function StoryReader({ story, author, theme, onBack }: Props) {
  const [index, setIndex] = useState(0);
  const [outgoing, setOutgoing] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  const reduced = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches).current;
  const last = story.paragraphs.length - 1;

  const goTo = useCallback(
    (target: number) => {
      const next = Math.max(0, Math.min(target, last));
      if (next === index) return;
      if (timer.current !== null) window.clearTimeout(timer.current);
      if (reduced) {
        setOutgoing(null);
        setIndex(next);
        return;
      }
      setOutgoing(index);
      setIndex(next);
      timer.current = window.setTimeout(() => setOutgoing(null), 340);
    },
    [index, last, reduced],
  );

  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  useEffect(() => {
    setIndex(0);
    setOutgoing(null);
  }, [story.slug]);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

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
  const style = {
    '--accent': theme.accent,
    '--paper': theme.paper,
    '--glow': theme.glow,
  } as CSSProperties;

  return (
    <main className="reader-page" style={style}>
      <header className="reader-header">
        <button type="button" className="back-button" onClick={onBack}>← Volver</button>
        <span className="reader-title">{story.title}</span>
        <span className="reader-author">{author}</span>
      </header>

      <div className="reader-progress" aria-hidden="true">
        <div className="reader-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="reading-stage">
        {outgoing !== null && (
          <article className="reading-surface outgoing" aria-hidden="true">
            <p className="paragraph-label">
              {story.title} · {outgoing + 1}/{story.paragraphs.length}
            </p>
            <p className="paragraph-text">{story.paragraphs[outgoing]}</p>
          </article>
        )}
        <article className="reading-surface incoming" key={index}>
          <p className="paragraph-label">
            {story.title} · {index + 1}/{story.paragraphs.length}
          </p>
          <p className="paragraph-text">{story.paragraphs[index]}</p>
        </article>
      </div>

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

- [x] **Step 5: Patch `src/styles.css`**

Replace the `.reader-page`, `.reading-surface`, and keyframes blocks with:

```css
.reader-page {
  min-height: 100vh;
  padding: 0 clamp(1.2rem, 5vw, 4rem) 5rem;
  background:
    radial-gradient(circle at 18% 12%, var(--glow), transparent 46%),
    var(--paper);
}

.reading-stage {
  position: relative;
  max-width: 68ch;
  margin: clamp(3rem, 9vh, 6rem) auto;
  min-height: 42vh;
}

.reading-surface {
  max-width: 68ch;
}

.reading-surface.outgoing {
  position: absolute;
  inset: 0;
  animation: page-out 320ms ease both;
}

.reading-surface.incoming {
  position: relative;
  animation: page-in 320ms ease both;
}

@keyframes page-in {
  from { opacity: 0; transform: translateY(14px); filter: blur(2px); }
  to { opacity: 1; transform: translateY(0); filter: blur(0); }
}

@keyframes page-out {
  from { opacity: 0.85; transform: translateY(0); filter: blur(0); }
  to { opacity: 0; transform: translateY(-18px); filter: blur(3px); }
}
```

Keep the existing `.paragraph-label`, `.paragraph-text`, `.reader-controls`, responsive rules, and reduced-motion block.

- [x] **Step 6: Verify**

Run:
```bash
node scripts/check-app.mjs
```
Expected: PASS with `OK: editorial React reader builds cleanly`.

- [x] **Step 7: Commit and mark complete**

```bash
python3 - <<'PY'
from pathlib import Path
p = Path('docs/superpowers/plans/2026-11-26-reader-polish.md')
s = p.read_text(encoding='utf-8')
p.write_text(s.replace('- [x]', '- [x]'), encoding='utf-8')
PY
git add -A
git commit -m "polish: animate page turns and add story backgrounds"
```
