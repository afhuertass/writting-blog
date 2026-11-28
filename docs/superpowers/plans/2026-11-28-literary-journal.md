# Literary Journal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Rebuild the reader as a literary-journal site using story frontmatter metadata, with an issue-style index and article pages that link to the next story.

**Tech Stack:** React 19, TypeScript, CSS, synced JSON from `vauls/cuentos/build.py`.

## Global Constraints

- No 3D, new dependencies, backend, or markdown changes.
- Metadata must come from frontmatter and survive into `stories.json`.
- Focus mode, scroll reading, motifs, and reduced-motion support remain functional.
- `npm run build` and `node scripts/check-app.mjs` must pass.

---

### Task 1: Preserve metadata in generated data

**Files (in `/home/andresh/vauls`):** Modify `cuentos/build.py`, `cuentos/tests/check_data.sh`

- [x] **Step 1: Add failing metadata assertion**

In `cuentos/tests/check_data.sh`, inside the story loop add:

```python
    assert "system" in story
    assert "anchor" in story
    assert "summary" in story
    assert "order" in story
```

- [x] **Step 2: Run to verify it fails**

Run: `bash /home/andresh/vauls/cuentos/tests/check_data.sh`
Expected: FAIL with `AssertionError`.

- [x] **Step 3: Patch the JSON payload**

In `cuentos/build.py`, add `metadata_by_slug: dict[str, dict[str, str]] = {}` before the discovery loop, store `metadata_by_slug[slug] = metadata` after slug assignment, and replace the story dict comprehension with:

```python
        "stories": [
            {
                "slug": slug,
                "title": title,
                "system": metadata_by_slug[slug].get("system"),
                "anchor": metadata_by_slug[slug].get("anchor"),
                "summary": metadata_by_slug[slug].get("summary"),
                "order": (
                    int(metadata_by_slug[slug]["order"])
                    if str(metadata_by_slug[slug].get("order", "")).isdigit()
                    else None
                ),
                "paragraphs": paragraphs,
            }
            for slug, title, paragraphs in entries
        ],
```

- [x] **Step 4: Run to verify it passes**

Run: `bash cuentos/build.sh >/dev/null && bash cuentos/tests/check_data.sh`
Expected: PASS.

- [x] **Step 5: Commit in `vauls`**

```bash
cd /home/andresh/vauls
git add cuentos/build.py cuentos/tests/check_data.sh cuentos/data/stories.json
git commit -m "feat: preserve story metadata in generated JSON"
```

---

### Task 2: Journal index and article

**Files (in `/home/andresh/lector-otros-cuentos`):** Modify `src/types.ts`, `src/App.tsx`, `src/components/StoryIndex.tsx`, `src/components/StoryReader.tsx`, `src/styles.css`, `scripts/check-app.mjs`

- [x] **Step 1: Add failing assertions**

Insert before `console.log('OK: editorial React reader builds cleanly')`:

```js
const indexSource = fs.readFileSync('src/components/StoryIndex.tsx', 'utf8');
if (!indexSource.includes('toc-row')) throw new Error('table of contents is missing');
if (!indexSource.includes('toc-summary')) throw new Error('story summaries are missing');
if (!readerSource.includes('nextStory')) throw new Error('next-story link is missing');
if (!readerSource.includes('story-kicker')) throw new Error('article metadata kicker is missing');
const typesSource = fs.readFileSync('src/types.ts', 'utf8');
if (!typesSource.includes('summary?')) throw new Error('story metadata types are missing');
```

- [x] **Step 2: Run to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, `story metadata types are missing`.

- [x] **Step 3: Replace `src/types.ts`**

```ts
export interface Story {
  slug: string;
  title: string;
  system?: string | null;
  anchor?: string | null;
  summary?: string | null;
  order?: number | null;
  paragraphs: string[];
}

export interface BookData {
  title: string;
  author: string;
  language: string;
  stories: Story[];
}
```

- [x] **Step 4: Replace `src/App.tsx`**

```tsx
import { useState } from 'react';
import { StoryIndex } from './components/StoryIndex';
import { StoryReader } from './components/StoryReader';
import book from './data/stories.json';
import type { BookData, Story } from './types';

const data = book as BookData;
const stories = [...data.stories].sort(
  (a, b) => (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title, 'es'),
);
const orderedBook: BookData = { ...data, stories };

const accents: Record<string, ReaderTheme> = {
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

interface ReaderTheme {
  paper: string;
  glow: string;
  accent: string;
}

export default function App() {
  const [selected, setSelected] = useState<Story | null>(null);

  if (!selected) {
    return <StoryIndex data={orderedBook} onSelect={setSelected} />;
  }

  const index = stories.findIndex((story) => story.slug === selected.slug);
  const nextStory = stories[index + 1] ?? null;
  const theme =
    accents[selected.slug] ??
    ({ paper: '#f4efe6', glow: 'rgba(109, 32, 38, 0.16)', accent: '#6d2026' } as ReaderTheme);

  return (
    <StoryReader
      story={selected}
      author={data.author}
      theme={theme}
      nextStory={nextStory}
      onBack={() => setSelected(null)}
      onNext={() => nextStory && setSelected(nextStory)}
    />
  );
}
```

- [x] **Step 5: Replace `src/components/StoryIndex.tsx`**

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
      <header className="masthead">
        <p className="issue-label">Nº 1 · {data.stories.length} cuentos</p>
        <h1>{data.title}</h1>
        <p className="masthead-author">{data.author}</p>
        <p className="issue-note">
          Relatos de tránsito, memoria y vacío cósmico. Una edición para leer despacio.
        </p>
      </header>

      <section className="contents">
        <div className="contents-heading">
          <h2>Índice</h2>
          <span>Edición 01</span>
        </div>
        <ol className="toc-list">
          {data.stories.map((story, index) => (
            <li key={story.slug}>
              <button type="button" className="toc-row" onClick={() => onSelect(story)}>
                <img className="toc-plate" src={`/motifs/${story.slug}.svg`} alt="" />
                <div className="toc-body">
                  <span className="toc-number">{String(index + 1).padStart(2, '0')}</span>
                  <span className="toc-title">{story.title}</span>
                  <span className="toc-tags">
                    {story.system ? `Sistema ${story.system}` : 'Cuento'}
                    {story.anchor ? ` · Ancla ${story.anchor}` : ''}
                  </span>
                  <span className="toc-summary">{story.summary ?? ''}</span>
                  <span className="toc-meta">{readingMinutes(story)} min de lectura</span>
                </div>
                <span className="toc-arrow" aria-hidden="true">→</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <footer className="issue-footer">
        <span>{data.author}</span>
        <span>Archivo de ficción · Edición 01</span>
      </footer>
    </main>
  );
}
```

- [x] **Step 6: Patch `StoryReader.tsx` props and article header**

Add to `Props`:

```tsx
  nextStory: Story | null;
  onNext: () => void;
```

Destructure them, then replace the `<article>` header start with:

```tsx
      <article className="story-article" ref={articleRef}>
        <p className="story-kicker">
          {story.system ? `Sistema ${story.system}` : 'Cuento'}
          {story.anchor ? ` · Ancla ${story.anchor}` : ''}
        </p>
        <h1 className="article-title">{story.title}</h1>
        <p className="article-byline">{author}</p>
        {story.summary && <p className="article-standfirst">{story.summary}</p>}
```

Replace the footer with:

```tsx
      <footer className="article-end">
        <span>Fin · {story.title}</span>
        <div className="article-end-actions">
          <button type="button" onClick={onBack}>Índice</button>
          {nextStory && (
            <button type="button" onClick={onNext}>Siguiente: {nextStory.title} →</button>
          )}
        </div>
      </footer>
```

- [x] **Step 7: Patch CSS**

Replace `.index-page`, `.index-header`, `.eyebrow`, `.story-list`, `.story-row`, `.story-number`, `.story-name`, `.story-meta`, `.story-arrow` block with journal styles:

```css
.index-page {
  max-width: 1080px;
  margin: 0 auto;
  padding: clamp(2.5rem, 7vh, 6rem) clamp(1.2rem, 5vw, 4rem) 5rem;
}
.masthead { border-top: 6px solid var(--ink); padding-top: 1.4rem; margin-bottom: 4rem; }
.issue-label { margin: 0 0 1.2rem; font-size: 0.72rem; letter-spacing: 0.28em; text-transform: uppercase; color: var(--accent); }
.masthead h1 { margin: 0; font-size: clamp(3rem, 11vw, 8rem); font-weight: 400; line-height: 0.9; letter-spacing: -0.04em; }
.masthead-author { margin: 1.2rem 0 0; font-style: italic; color: var(--muted); }
.issue-note { max-width: 46ch; margin: 2rem 0 0; font-size: 1.05rem; line-height: 1.6; }
.contents-heading { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid var(--ink); padding-bottom: 0.6rem; margin-bottom: 1.5rem; }
.contents-heading h2 { margin: 0; font-size: 1.3rem; font-weight: 400; letter-spacing: 0.12em; text-transform: uppercase; }
.contents-heading span { font-size: 0.75rem; color: var(--muted); letter-spacing: 0.1em; }
.toc-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 3rem; }
.toc-row { width: 100%; display: grid; grid-template-columns: 56px 1fr auto; gap: 1rem; padding: 1.5rem 0; border: 0; border-bottom: 1px solid var(--rule); background: transparent; text-align: left; align-items: start; }
.toc-plate { width: 52px; height: 52px; object-fit: contain; opacity: 0.75; }
.toc-body { display: flex; flex-direction: column; gap: 0.35rem; }
.toc-number { font-size: 0.7rem; letter-spacing: 0.16em; color: var(--accent); }
.toc-title { font-size: clamp(1.25rem, 2.5vw, 1.8rem); line-height: 1.15; }
.toc-tags { font-size: 0.68rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); }
.toc-summary { font-size: 0.82rem; line-height: 1.45; color: var(--muted); }
.toc-meta { font-size: 0.7rem; color: var(--muted); }
.toc-arrow { color: var(--accent); font-size: 1.2rem; }
.issue-footer { display: flex; justify-content: space-between; border-top: 1px solid var(--rule); padding-top: 1.2rem; margin-top: 4rem; font-size: 0.75rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); }
```

Add article styles:

```css
.story-kicker { margin: 0 0 0.6rem; font-size: 0.68rem; letter-spacing: 0.2em; text-transform: uppercase; color: var(--accent); }
.article-title { margin: 0; font-size: clamp(2rem, 5vw, 3.6rem); font-weight: 400; line-height: 1.05; }
.article-byline { margin: 0.8rem 0 0; font-style: italic; color: var(--muted); }
.article-standfirst { margin: 1.8rem 0 2.4rem; font-size: 1.1rem; line-height: 1.55; color: var(--muted); }
.article-end-actions { display: flex; gap: 0.6rem; flex-wrap: wrap; }
```

Update mobile media query: `.toc-list { grid-template-columns: 1fr; }` and `.issue-footer { flex-direction: column; gap: 0.4rem; }`.

- [x] **Step 8: Verify and commit**

Run:
```bash
cd /home/andresh/lector-otros-cuentos
npm run sync
node scripts/check-sync.mjs
node scripts/check-app.mjs
```
Expected: all pass.

```bash
python3 - <<'PY'
from pathlib import Path
p = Path('docs/superpowers/plans/2026-11-28-literary-journal.md')
s = p.read_text(encoding='utf-8')
p.write_text(s.replace('- [x]', '- [x]'), encoding='utf-8')
PY
git add -A
git commit -m "feat: rebuild reader as literary journal"
```
