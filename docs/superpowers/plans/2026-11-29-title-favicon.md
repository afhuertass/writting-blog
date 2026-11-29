# Tab Title and Favicon Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Set the browser title to `Blog Literario -- Andres H.` and add authored SVG/PNG icons.

**Tech Stack:** HTML, SVG, ImageMagick, Vite. No runtime dependencies.

## Global Constraints

- Masthead copy stays unchanged.
- Exact title string: `Blog Literario -- Andres H.`.
- `npm run build` and `node scripts/check-app.mjs` must pass.

---

### Task 1: Title and icons

**Files:** Modify `index.html`; create `public/favicon.svg`, `public/apple-touch-icon.png`; modify `scripts/check-app.mjs`

- [x] **Step 1: Add failing assertions**

Insert before `console.log('OK: editorial React reader builds cleanly')`:

```js
if (!html.includes('<title>Blog Literario -- Andres H.</title>')) throw new Error('browser title is wrong');
if (!html.includes('rel="icon"')) throw new Error('favicon link is missing');
if (!html.includes('rel="apple-touch-icon"')) throw new Error('touch icon link is missing');
if (!fs.existsSync('public/favicon.svg')) throw new Error('favicon.svg is missing');
if (!fs.existsSync('public/apple-touch-icon.png')) throw new Error('apple-touch-icon.png is missing');
```

- [x] **Step 2: Run to verify it fails**

Run: `node scripts/check-app.mjs`
Expected: FAIL, `browser title is wrong`.

- [x] **Step 3: Update `index.html`**

Replace `<title>Blog literario — lector</title>` with:

```html
    <title>Blog Literario -- Andres H.</title>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
```

- [x] **Step 4: Create `public/favicon.svg`**

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="10" fill="#f4efe6"/>
  <g fill="none" stroke="#1e1712" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
    <path d="M18 49 L32 15 L46 49"/>
    <path d="M23 37 H41"/>
  </g>
  <path d="M20 55 H44" stroke="#6d2026" stroke-width="3" stroke-linecap="round"/>
</svg>
```

- [x] **Step 5: Generate the touch icon**

Run:

```bash
magick -background '#f4efe6' public/favicon.svg -alpha remove -alpha off \
  -resize 180x180 public/apple-touch-icon.png
```

Expected: creates a 180×180 PNG with the paper background and ink A.

- [x] **Step 6: Verify and commit**

Run:
```bash
node scripts/check-app.mjs
npm run build
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:5173/favicon.svg
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:5173/apple-touch-icon.png
```
Expected: checks pass and both assets return `200`.

```bash
python3 - <<'PY'
from pathlib import Path
p = Path('docs/superpowers/plans/2026-11-29-title-favicon.md')
s = p.read_text(encoding='utf-8')
p.write_text(s.replace('- [x]', '- [x]'), encoding='utf-8')
PY
git add -A
git commit -m "feat: set browser title and add authored favicon"
```
