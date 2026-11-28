# Main Page Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Fix the critique findings on the journal index: mobile clipping, low contrast, undersized metadata, duplicated issue copy, and missing keyboard shortcuts.

**Tech Stack:** React 19, TypeScript, CSS.

## Global Constraints

- Keep the warm paper palette and literary-journal identity.
- No new dependencies, no dark mode, no search box.
- `npm run build` and `node scripts/check-app.mjs` must pass.

---

### Task 1: Index fixes

**Files:** Modify `src/components/StoryIndex.tsx`, `src/styles.css`, `scripts/check-app.mjs`

- [x] **Step 1: Add failing assertions**

Insert before `console.log('OK: editorial React reader builds cleanly')`:

```js
if (!indexSource.includes('masthead-meta')) throw new Error('issue label was not moved');
if (indexSource.includes('issue-label')) throw new Error('eyebrow above masthead remains');
if (!indexSource.includes('keydown')) throw new Error('number shortcuts are missing');
if (!cssSource.includes('--muted: #5f574d')) throw new Error('muted text contrast is not fixed');
if (!cssSource.includes('grid-template-columns: 44px 1fr')) throw new Error('mobile TOC is not stacked');
```

- [x] **Step 2: Run to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, `issue label was not moved`.

- [x] **Step 3: Replace `src/components/StoryIndex.tsx`**

```tsx
import { useEffect } from 'react';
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
  useEffect(() => {
    const handleKey = (event: KeyboardEvent): void => {
      const index = Number(event.key) - 1;
      if (index >= 0 && index < data.stories.length) onSelect(data.stories[index]);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [data.stories, onSelect]);

  return (
    <main className="index-page">
      <header className="masthead">
        <h1>{data.title}</h1>
        <p className="masthead-author">{data.author}</p>
        <p className="masthead-meta">Nº 1 · {data.stories.length} cuentos · Archivo 2026</p>
        <p className="issue-note">
          {data.stories.length} relatos entre estaciones, naves y bares: cartas que no llegan,
          ciclos que se repiten y despedias que nadie pronuncia del todo.
        </p>
      </header>

      <section className="contents">
        <div className="contents-heading">
          <h2>Índice</h2>
          <span>Pulsa 1–{data.stories.length} para abrir</span>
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
        <span>Archivo de ficción · 2026</span>
      </footer>
    </main>
  );
}
```

Note: fix `despedias` to `despedidas` in the copy above when writing the file.

- [x] **Step 4: Patch `src/styles.css`**

Replace:

```css
  --muted: #7a7268;
```

with:

```css
  --muted: #5f574d;
```

Remove the `.issue-label` rule and add after `.masthead h1`:

```css
.masthead-meta { margin: 1.2rem 0 0; font-size: 0.75rem; letter-spacing: 0.18em; text-transform: uppercase; color: var(--accent); }
```

Update these rules:

```css
.contents-heading span { font-size: 0.75rem; ... }
.toc-tags { font-size: 0.75rem; ... }
.toc-meta { font-size: 0.75rem; ... }
```

Replace the mobile block with:

```css
@media (max-width: 700px) {
  .index-page { padding-left: 1rem; padding-right: 1rem; }
  .toc-list { grid-template-columns: 1fr; }
  .toc-row { grid-template-columns: 44px 1fr; gap: 0.75rem; }
  .toc-plate { width: 40px; height: 40px; }
  .toc-arrow { display: none; }
  .toc-summary, .toc-tags { overflow-wrap: anywhere; }
  .issue-footer { flex-direction: column; gap: 0.4rem; }
  .reader-header { grid-template-columns: auto auto 1fr; }
  .reader-author, .reader-time { display: none; }
  .story-paragraph { font-size: 1.1rem; text-align: left; }
  .article-end { flex-direction: column; align-items: flex-start; }
}
```

Add browser-surface styling near the top:

```css
::selection { background: rgba(109, 32, 38, 0.18); color: var(--ink); }
* { scrollbar-color: var(--muted) transparent; scrollbar-width: thin; }
```

- [x] **Step 5: Verify and commit**

Run:
```bash
node scripts/check-app.mjs
```
Expected: PASS.

```bash
python3 - <<'PY'
from pathlib import Path
p = Path('docs/superpowers/plans/2026-11-28-main-page-polish.md')
s = p.read_text(encoding='utf-8')
p.write_text(s.replace('- [x]', '- [x]'), encoding='utf-8')
PY
git add -A
git commit -m "polish: fix main page legibility and mobile layout"
```
