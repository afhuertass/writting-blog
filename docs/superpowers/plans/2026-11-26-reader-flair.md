# Reader Flair Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add CSS-only drifting glows, grain, and scroll-linked parallax to the scroll reader.

**Tech Stack:** React 19, TypeScript, CSS custom properties.

## Global Constraints

- No JavaScript animation loop; scroll handler only updates a CSS variable.
- No new dependencies, images, WebGL, or motifs.
- Reduced motion disables animation and parallax.
- `npm run build` and `node scripts/check-app.mjs` must pass.

---

### Task 1: Atmosphere layer

**Files:** Modify `src/components/StoryReader.tsx`, `src/styles.css`, `scripts/check-app.mjs`

- [x] **Step 1: Add failing assertions**

Insert before `console.log('OK: editorial React reader builds cleanly')` in `scripts/check-app.mjs`:

```js
if (!readerSource.includes('atmosphere')) throw new Error('atmosphere layer is missing');
if (!readerSource.includes("'--scroll'")) throw new Error('scroll progress is not exposed to CSS');
if (!cssSource.includes('@keyframes drift-a')) throw new Error('glow drift animation is missing');
if (!cssSource.includes('@keyframes grain-shift')) throw new Error('grain animation is missing');
```

- [x] **Step 2: Run to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, `atmosphere layer is missing`.

- [x] **Step 3: Patch `src/components/StoryReader.tsx`**

Replace the `style` constant and add the atmosphere markup:

```tsx
  const style = {
    '--accent': theme.accent,
    '--paper': theme.paper,
    '--glow': theme.glow,
    '--scroll': reduced ? '0' : progress.toFixed(3),
  } as CSSProperties;

  return (
    <main className="reader-page" style={style}>
      <div className="atmosphere" aria-hidden="true">
        <div className="glow glow-a" />
        <div className="glow glow-b" />
        <div className="atmosphere-grain" />
      </div>
```

Keep the existing header, progress bar, `<article className="story-article" ...>`, and footer unchanged.

- [x] **Step 4: Add atmosphere CSS to `src/styles.css`**

Insert after the `.reader-page` rule:

```css
.atmosphere {
  position: fixed;
  inset: -12%;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}

.glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(60px);
  will-change: transform;
}

.glow-a {
  width: 46vw;
  height: 46vw;
  left: -8%;
  top: 6%;
  background: radial-gradient(circle, var(--glow), transparent 68%);
  transform: translate3d(calc(var(--scroll) * -40px), calc(var(--scroll) * 60px), 0);
  animation: drift-a 22s ease-in-out infinite alternate;
}

.glow-b {
  width: 38vw;
  height: 38vw;
  right: -6%;
  bottom: 2%;
  background: radial-gradient(circle, var(--glow), transparent 72%);
  opacity: 0.6;
  transform: translate3d(calc(var(--scroll) * 30px), calc(var(--scroll) * -50px), 0);
  animation: drift-b 28s ease-in-out infinite alternate;
}

.atmosphere-grain {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(30, 23, 18, 0.05) 0.6px, transparent 0.6px);
  background-size: 4px 4px;
  opacity: 0.45;
  animation: grain-shift 12s linear infinite;
}

@keyframes drift-a {
  from { left: -8%; top: 6%; }
  to { left: -4%; top: 11%; }
}

@keyframes drift-b {
  from { right: -6%; bottom: 2%; }
  to { right: -2%; bottom: 7%; }
}

@keyframes grain-shift {
  from { background-position: 0 0; }
  to { background-position: 16px 12px; }
}
```

Add `position: relative; z-index: 1;` to `.story-article` and `.article-end`. Ensure the reduced-motion block includes:

```css
  .glow, .atmosphere-grain { animation: none !important; }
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
p = Path('docs/superpowers/plans/2026-11-26-reader-flair.md')
s = p.read_text(encoding='utf-8')
p.write_text(s.replace('- [x]', '- [x]'), encoding='utf-8')
PY
git add -A
git commit -m "polish: add subtle atmospheric background motion"
```
