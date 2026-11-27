# Focus Reading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add a focus mode, refined typography, and a minutes-remaining cue to the scroll reader.

**Tech Stack:** React 19, TypeScript, CSS. No new dependencies.

## Global Constraints

- No changes to story data, scroll behavior, index, motifs, or reduced-motion support.
- Focus mode is presentational and toggleable with `F` / Escape.
- `npm run build` and `node scripts/check-app.mjs` must pass.

---

### Task 1: Focus mode and typography

**Files:** Modify `src/components/StoryReader.tsx`, `src/styles.css`, `scripts/check-app.mjs`

- [x] **Step 1: Add failing assertions**

Insert before `console.log('OK: editorial React reader builds cleanly')` in `scripts/check-app.mjs`:

```js
if (!readerSource.includes('Foco')) throw new Error('focus toggle is missing');
if (!readerSource.includes('minutesLeft')) throw new Error('time-remaining cue is missing');
if (!cssSource.includes('focus-mode')) throw new Error('focus mode styles are missing');
if (!cssSource.includes('::first-letter')) throw new Error('drop cap is missing');
```

- [x] **Step 2: Run to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, `focus toggle is missing`.

- [x] **Step 3: Replace `src/components/StoryReader.tsx`**

```tsx
import { useEffect, useRef, useState, type CSSProperties } from 'react';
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
  const [progress, setProgress] = useState(0);
  const [focus, setFocus] = useState(false);
  const articleRef = useRef<HTMLElement | null>(null);
  const reduced = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches).current;
  const last = story.paragraphs.length - 1;

  const wordsLeft = story.paragraphs
    .slice(progress >= 0.999 ? last + 1 : Math.floor(progress * story.paragraphs.length))
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
  const minutesLeft = Math.max(1, Math.round(wordsLeft / 180));

  useEffect(() => {
    window.scrollTo(0, 0);
    setProgress(0);
    setFocus(false);
  }, [story.slug]);

  useEffect(() => {
    const onScroll = (): void => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [story.slug]);

  useEffect(() => {
    const article = articleRef.current;
    if (!article || reduced || focus) return;
    article.classList.add('js-reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.04 },
    );
    article.querySelectorAll('.story-paragraph').forEach((node) => observer.observe(node));
    return () => {
      observer.disconnect();
      article.classList.remove('js-reveal');
    };
  }, [story.slug, reduced, focus]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent): void => {
      if (event.key === 'f' || event.key === 'F') {
        setFocus((current) => !current);
      } else if (event.key === 'Escape') {
        if (focus) setFocus(false);
        else onBack();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [focus, onBack]);

  const style = {
    '--accent': theme.accent,
    '--paper': theme.paper,
    '--glow': theme.glow,
    '--scroll': reduced || focus ? '0' : progress.toFixed(3),
    '--parallax-x': reduced || focus ? '0px' : `${(-40 * progress).toFixed(1)}px`,
    '--parallax-y': reduced || focus ? '0px' : `${(60 * progress).toFixed(1)}px`,
    '--parallax-x-b': reduced || focus ? '0px' : `${(30 * progress).toFixed(1)}px`,
    '--parallax-y-b': reduced || focus ? '0px' : `${(-50 * progress).toFixed(1)}px`,
  } as CSSProperties;

  return (
    <main className={`reader-page${focus ? ' focus-mode' : ''}`} style={style}>
      <div className="atmosphere" aria-hidden="true">
        <img
          className={`motif-backdrop motif-${story.slug}`}
          src={`/motifs/${story.slug}.svg`}
          alt=""
        />
        <div className="glow glow-a" />
        <div className="glow glow-b" />
        <div className="atmosphere-grain" />
      </div>

      <header className="reader-header">
        <button type="button" className="back-button" onClick={onBack}>← Volver</button>
        <button
          type="button"
          className="focus-toggle"
          aria-pressed={focus}
          onClick={() => setFocus((current) => !current)}
        >
          {focus ? 'Salir de foco' : 'Foco'}
        </button>
        <span className="reader-title">{story.title}</span>
        <span className="reader-author">{author}</span>
        <span className="reader-time">≈ {minutesLeft} min restantes</span>
      </header>

      <div className="reader-progress" aria-hidden="true">
        <div className="reader-progress-fill" style={{ width: `${(progress * 100).toFixed(2)}%` }} />
      </div>

      <article className="story-article" ref={articleRef}>
        <p className="story-label">{story.title}</p>
        {story.paragraphs.map((paragraph, index) => (
          <p className="story-paragraph" key={`${story.slug}-${index}`}>{paragraph}</p>
        ))}
      </article>

      <footer className="article-end">
        <span>Fin · {story.title}</span>
        <button type="button" onClick={onBack}>Volver al índice</button>
      </footer>
    </main>
  );
}
```

- [x] **Step 4: Patch `src/styles.css`**

Replace the header rule with:

```css
.reader-header {
  position: sticky;
  top: 0;
  z-index: 3;
  display: grid;
  grid-template-columns: auto auto 1fr auto auto;
  align-items: center;
  gap: 1rem;
  padding: 1rem 0;
  background: var(--paper);
  border-bottom: 1px solid var(--rule);
  font-size: 0.85rem;
}
.focus-toggle {
  border: 1px solid var(--accent);
  border-radius: 999px;
  background: transparent;
  color: var(--accent);
  padding: 0.4rem 0.9rem;
  font-size: 0.78rem;
}
.reader-time { font-size: 0.72rem; letter-spacing: 0.08em; color: var(--muted); }
```

Add after `.story-paragraph`:

```css
.story-article .story-label + .story-paragraph::first-letter {
  float: left;
  font-size: 3.4em;
  line-height: 0.82;
  padding-right: 0.12em;
  color: var(--accent);
}
```

Add focus-mode rules near the end:

```css
.reader-page.focus-mode {
  background: #f4efe6;
}
.reader-page.focus-mode .atmosphere,
.reader-page.focus-mode .reader-progress,
.reader-page.focus-mode .back-button,
.reader-page.focus-mode .reader-title,
.reader-page.focus-mode .reader-author,
.reader-page.focus-mode .reader-time,
.reader-page.focus-mode .article-end {
  display: none;
}
.reader-page.focus-mode .reader-header {
  grid-template-columns: 1fr;
  background: transparent;
  border-bottom: 0;
}
.reader-page.focus-mode .focus-toggle { justify-self: end; }
.reader-page.focus-mode .story-article {
  max-width: 62ch;
  margin-top: 12vh;
}
.reader-page.focus-mode .story-paragraph {
  font-size: clamp(1.25rem, 2.2vw, 1.62rem);
  line-height: 1.8;
  margin-bottom: 1.9em;
}
```

Update the mobile media query header columns to `auto auto 1fr` and hide `.reader-time` on small screens.

- [x] **Step 5: Verify and commit**

Run:
```bash
node scripts/check-app.mjs
```
Expected: PASS.

```bash
python3 - <<'PY'
from pathlib import Path
p = Path('docs/superpowers/plans/2026-11-28-focus-reading.md')
s = p.read_text(encoding='utf-8')
p.write_text(s.replace('- [x]', '- [x]'), encoding='utf-8')
PY
git add -A
git commit -m "feat: add focus reading mode"
```
