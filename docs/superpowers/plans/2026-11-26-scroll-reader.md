# Continuous Scroll Reader Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Replace the paged reader with a continuous-scroll article while keeping React, editorial typography, and per-story backgrounds.

**Tech Stack:** React 19, TypeScript, CSS, IntersectionObserver.

## Global Constraints

- No paging controls, outgoing state, motifs, WebGL, or new dependencies.
- Text must remain visible if JS reveal fails; reduced motion disables reveal.
- `npm run build` and `node scripts/check-app.mjs` must pass.

---

### Task 1: Replace paging with scroll

**Files:** Modify `src/components/StoryReader.tsx`, `src/styles.css`, `scripts/check-app.mjs`

- [x] **Step 1: Update failing assertions**

Replace the polish-specific assertions in `scripts/check-app.mjs` with:

```js
const readerSource = fs.readFileSync('src/components/StoryReader.tsx', 'utf8');
if (!readerSource.includes('story-article')) throw new Error('continuous article is missing');
if (!readerSource.includes('IntersectionObserver')) throw new Error('reveal observer is missing');
if (!readerSource.includes("addEventListener('scroll'")) throw new Error('scroll progress is missing');
if (readerSource.includes('outgoing')) throw new Error('paging state remains');
if (readerSource.includes('Siguiente')) throw new Error('Next button remains');
```

- [x] **Step 2: Run to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, `paging state remains` or `continuous article is missing`.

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
  const articleRef = useRef<HTMLElement | null>(null);
  const reduced = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches).current;

  useEffect(() => {
    window.scrollTo(0, 0);
    setProgress(0);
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
    if (!article || reduced) return;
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
  }, [story.slug, reduced]);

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

- [x] **Step 4: Replace paging CSS in `src/styles.css`**

Replace the `.reading-stage`, `.reading-surface`, `.paragraph-label`, `.paragraph-text`, `.reader-controls`, and page-turn keyframes blocks with:

```css
.story-article {
  max-width: 68ch;
  margin: clamp(3rem, 9vh, 6rem) auto;
}

.story-label {
  margin: 0 0 2.5rem;
  font-size: 0.72rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--accent);
}

.story-paragraph {
  margin: 0 0 1.7em;
  font-size: clamp(1.2rem, 2.1vw, 1.55rem);
  line-height: 1.65;
  text-align: justify;
  hyphens: auto;
}

.js-reveal .story-paragraph {
  opacity: 0;
  transform: translateY(18px);
  transition: opacity 500ms ease, transform 500ms ease;
}

.js-reveal .story-paragraph.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.article-end {
  max-width: 68ch;
  margin: 0 auto 4rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--rule);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  font-size: 0.85rem;
  color: var(--muted);
}

.article-end button {
  border: 1px solid var(--accent);
  border-radius: 999px;
  background: transparent;
  color: var(--accent);
  padding: 0.55rem 1.3rem;
}
.article-end button:hover { background: var(--accent); color: var(--paper); }
```

Remove `@keyframes page-in` and `@keyframes page-out`. Keep the rest of the stylesheet, including responsive and reduced-motion rules; in the reduced-motion block add `.js-reveal .story-paragraph { opacity: 1; transform: none; }`.

- [x] **Step 5: Verify and commit**

Run:
```bash
node scripts/check-app.mjs
```
Expected: PASS.

```bash
python3 - <<'PY'
from pathlib import Path
p = Path('docs/superpowers/plans/2026-11-26-scroll-reader.md')
s = p.read_text(encoding='utf-8')
p.write_text(s.replace('- [x]', '- [x]'), encoding='utf-8')
PY
git add -A
git commit -m "feat: switch reader to continuous scroll"
```
