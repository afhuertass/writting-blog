# Global Snow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add a subtle global falling-snow canvas behind the site UI.

**Tech Stack:** React 19, TypeScript, Canvas 2D, CSS. No new dependencies.

## Global Constraints

- Snow is subtle, global, and never intercepts input.
- Reduced motion disables animation; focus mode hides snow.
- One RAF loop, DPR capped at 2, paused when the tab is hidden.
- `npm run build` and `node scripts/check-app.mjs` must pass.

---

### Task 1: Snow layer

**Files:** Create `src/components/SnowLayer.tsx`; modify `src/App.tsx`, `src/components/StoryReader.tsx`, `src/styles.css`, `scripts/check-app.mjs`

- [x] **Step 1: Add failing assertions**

Insert before `console.log('OK: editorial React reader builds cleanly')`:

```js
if (!fs.existsSync('src/components/SnowLayer.tsx')) throw new Error('snow layer is missing');
if (!appSource.includes('SnowLayer')) throw new Error('snow layer is not mounted');
const snowSource = fs.readFileSync('src/components/SnowLayer.tsx', 'utf8');
if (!snowSource.includes('requestAnimationFrame')) throw new Error('snow does not animate');
if (!snowSource.includes('visibilitychange')) throw new Error('snow does not pause on hidden tabs');
if (!snowSource.includes('prefers-reduced-motion')) throw new Error('reduced motion is not handled');
if (!cssSource.includes('.snow-layer')) throw new Error('snow canvas is not styled');
```

- [x] **Step 2: Run to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, `snow layer is missing`.

- [x] **Step 3: Create `src/components/SnowLayer.tsx`**

```tsx
import { useEffect, useRef } from 'react';

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  alpha: number;
}

export function SnowLayer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let raf = 0;
    let running = true;
    let last = performance.now();

    const makeFlake = (initial: boolean): Flake => ({
      x: Math.random() * width,
      y: initial ? Math.random() * height : -8,
      r: 0.9 + Math.random() * 2.2,
      vy: 10 + Math.random() * 22,
      vx: -5 + Math.random() * 10,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.22 + Math.random() * 0.32,
    });

    const draw = (): void => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';
      for (const flake of flakes) {
        ctx.globalAlpha = flake.alpha;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const resize = (): void => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(50, Math.min(120, Math.round((width * height) / 12000)));
      flakes = Array.from({ length: count }, () => makeFlake(true));
      draw();
    };

    const tick = (now: number): void => {
      if (!running) return;
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      for (const flake of flakes) {
        flake.y += flake.vy * delta;
        flake.x += (flake.vx + Math.sin(now / 1000 * 0.6 + flake.phase) * 4) * delta;
        if (flake.y > height + 8) Object.assign(flake, makeFlake(false));
        if (flake.x < -8) flake.x = width + 8;
        if (flake.x > width + 8) flake.x = -8;
      }
      draw();
      raf = window.requestAnimationFrame(tick);
    };

    const onVisibility = (): void => {
      if (document.hidden) {
        running = false;
        window.cancelAnimationFrame(raf);
      } else if (!reduced) {
        running = true;
        last = performance.now();
        raf = window.requestAnimationFrame(tick);
      }
    };

    resize();
    if (!reduced) raf = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      running = false;
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas className="snow-layer" ref={canvasRef} aria-hidden="true" />;
}
```

- [x] **Step 4: Mount in `src/App.tsx`**

Add import:

```tsx
import { SnowLayer } from './components/SnowLayer';
```

Replace the two return branches with a single fragment:

```tsx
  return (
    <>
      <SnowLayer />
      {!selected ? (
        <StoryIndex data={orderedBook} onSelect={openStory} />
      ) : (
        <StoryReader
          story={selected}
          author={data.author}
          theme={theme}
          nextStory={nextStory}
          onBack={goIndex}
          onNext={() => nextStory && openStory(nextStory)}
        />
      )}
    </>
  );
```

This requires computing `index`, `nextStory`, and `theme` before the return even when `selected` is null; use null-safe fallbacks:

```tsx
  const index = selected ? stories.findIndex((story) => story.slug === selected.slug) : -1;
  const nextStory = selected ? stories[index + 1] ?? null : null;
  const theme: ReaderTheme = selected
    ? accents[selected.slug] ?? {
        paper: '#f4efe6',
        glow: 'rgba(109, 32, 38, 0.16)',
        accent: '#6d2026',
      }
    : {
        paper: '#f4efe6',
        glow: 'rgba(109, 32, 38, 0.16)',
        accent: '#6d2026',
      };
```

- [x] **Step 5: Hide snow in focus mode**

In `src/components/StoryReader.tsx`, add after the focus state:

```tsx
  useEffect(() => {
    document.body.classList.toggle('focus-active', focus);
    return () => document.body.classList.remove('focus-active');
  }, [focus]);
```

- [x] **Step 6: Add CSS**

```css
.snow-layer {
  position: fixed;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}

.index-page {
  position: relative;
  z-index: 2;
}

.story-article,
.article-end {
  position: relative;
  z-index: 2;
}

body.focus-active .snow-layer {
  display: none;
}
```

Keep existing rules; only add `position/z-index` where missing.

- [x] **Step 7: Verify and commit**

Run:
```bash
node scripts/check-app.mjs
```
Expected: PASS.

```bash
python3 - <<'PY'
from pathlib import Path
p = Path('docs/superpowers/plans/2026-11-29-global-snow.md')
s = p.read_text(encoding='utf-8')
p.write_text(s.replace('- [x]', '- [x]'), encoding='utf-8')
PY
git add -A
git commit -m "feat: add subtle global snow effect"
```
