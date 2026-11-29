# Shareable Links Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add `/cuento/<slug>` URLs, browser back/forward support, and a copy-link button.

**Tech Stack:** React 19, TypeScript, History API, Clipboard API. No new dependencies.

## Global Constraints

- Index stays `/`; unknown story paths show the index without rewriting the URL.
- Direct visits to story paths must render that story.
- Vercel rewrite already covers these routes.
- `npm run build` and `node scripts/check-app.mjs` must pass.

---

### Task 1: URL state and copy button

**Files:** Modify `src/App.tsx`, `src/components/StoryReader.tsx`, `src/styles.css`, `scripts/check-app.mjs`

- [x] **Step 1: Add failing assertions**

Insert before `console.log('OK: editorial React reader builds cleanly')`:

```js
const appSource = fs.readFileSync('src/App.tsx', 'utf8');
if (!appSource.includes('pushState')) throw new Error('URL state is not pushed');
if (!appSource.includes('popstate')) throw new Error('browser back/forward is not handled');
if (!readerSource.includes('Copiar enlace')) throw new Error('copy-link button is missing');
if (!readerSource.includes('navigator.clipboard')) throw new Error('clipboard copy is missing');
```

- [x] **Step 2: Run to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, `URL state is not pushed`.

- [x] **Step 3: Replace `src/App.tsx`**

```tsx
import { useEffect, useState } from 'react';
import { StoryIndex } from './components/StoryIndex';
import { StoryReader, type ReaderTheme } from './components/StoryReader';
import book from './data/stories.json';
import type { BookData, Story } from './types';

const data = book as BookData;
const stories = [...data.stories].sort(
  (a, b) => (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title, 'es'),
);
const orderedBook: BookData = { ...data, stories };

const accents: Record<string, ReaderTheme> = {
  'el-ultimo-regalo': { paper: '#f2e5e3', glow: 'rgba(120, 35, 45, 0.24)', accent: '#6d2026' },
  elultimodiaenbogota: { paper: '#f4e6d5', glow: 'rgba(190, 120, 45, 0.26)', accent: '#8a5a1d' },
  trenesmanzanas: { paper: '#e8eef1', glow: 'rgba(72, 105, 126, 0.28)', accent: '#3e5c6b' },
};

function storyFromPath(): Story | null {
  const match = window.location.pathname.match(/^\/cuento\/([^/]+)\/?$/);
  if (!match) return null;
  return stories.find((story) => story.slug === match[1]) ?? null;
}

export default function App() {
  const [selected, setSelected] = useState<Story | null>(() => storyFromPath());

  useEffect(() => {
    const handlePopState = (): void => setSelected(storyFromPath());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openStory = (story: Story): void => {
    window.history.pushState({}, '', `/cuento/${story.slug}`);
    setSelected(story);
  };

  const goIndex = (): void => {
    window.history.pushState({}, '', '/');
    setSelected(null);
  };

  if (!selected) {
    return <StoryIndex data={orderedBook} onSelect={openStory} />;
  }

  const index = stories.findIndex((story) => story.slug === selected.slug);
  const nextStory = stories[index + 1] ?? null;
  const theme: ReaderTheme = accents[selected.slug] ?? {
    paper: '#f4efe6',
    glow: 'rgba(109, 32, 38, 0.16)',
    accent: '#6d2026',
  };

  return (
    <StoryReader
      story={selected}
      author={data.author}
      theme={theme}
      nextStory={nextStory}
      onBack={goIndex}
      onNext={() => nextStory && openStory(nextStory)}
    />
  );
}
```

- [x] **Step 4: Patch `src/components/StoryReader.tsx`**

Add copy state after focus state:

```tsx
  const [copied, setCopied] = useState(false);
```

Add handler after `minutesLeft`:

```tsx
  const copyLink = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt('Copia este enlace', window.location.href);
    }
  };
```

Add the button in the reader header after the focus toggle:

```tsx
        <button type="button" className="copy-link" onClick={copyLink}>
          {copied ? 'Copiado' : 'Copiar enlace'}
        </button>
```

- [x] **Step 5: Add CSS**

```css
.copy-link {
  border: 1px solid var(--accent);
  border-radius: 999px;
  background: transparent;
  color: var(--accent);
  padding: 0.4rem 0.9rem;
  font-size: 0.78rem;
}
.reader-page.focus-mode .copy-link { display: none; }
```

Update mobile header columns to `auto auto auto 1fr` and hide `.reader-author, .reader-time, .copy-link` on small screens.

- [x] **Step 6: Verify and commit**

Run:
```bash
node scripts/check-app.mjs
```
Expected: PASS.

```bash
python3 - <<'PY'
from pathlib import Path
p = Path('docs/superpowers/plans/2026-11-29-shareable-links.md')
s = p.read_text(encoding='utf-8')
p.write_text(s.replace('- [x]', '- [x]'), encoding='utf-8')
PY
git add -A
git commit -m "feat: add shareable story URLs and copy-link button"
```
