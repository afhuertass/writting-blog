import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });

const html = fs.readFileSync('dist/index.html', 'utf8');
if (!html.includes('<div id="root"></div>')) throw new Error('missing React root');

for (const file of ['src/App.tsx', 'src/components/StoryIndex.tsx', 'src/components/StoryReader.tsx']) {
  if (!fs.existsSync(file)) throw new Error(`missing ${file}`);
}
for (const file of ['src/scene.ts', 'src/sheets.ts', 'src/themes.ts']) {
  if (fs.existsSync(file)) throw new Error(`old 3D file remains: ${file}`);
}
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
if (pkg.dependencies?.three) throw new Error('three is still a dependency');

const data = JSON.parse(fs.readFileSync('src/data/stories.json', 'utf8'));
if (!Array.isArray(data.stories) || data.stories.length === 0) throw new Error('no stories');
for (const story of data.stories) {
  if (!story.paragraphs?.length) throw new Error(`no paragraphs for ${story.slug}`);
}

const assets = fs.readdirSync('dist/assets').filter((file) => file.endsWith('.js'));
if (assets.length === 0) throw new Error('no JS bundle');
const cssSource = fs.readFileSync('src/styles.css', 'utf8');
const readerSource = fs.readFileSync('src/components/StoryReader.tsx', 'utf8');
if (!readerSource.includes('story-article')) throw new Error('continuous article is missing');
if (!readerSource.includes('motif-backdrop')) throw new Error('motif backdrop is missing');
if (!readerSource.includes('IntersectionObserver')) throw new Error('reveal observer is missing');
if (!readerSource.includes("addEventListener('scroll'")) throw new Error('scroll progress is missing');
if (readerSource.includes('outgoing')) throw new Error('paging state remains');
const appSource = fs.readFileSync('src/App.tsx', 'utf8');
if (!appSource.includes('theme=')) throw new Error('per-story themes are not supplied');
if (!cssSource.includes('var(--glow)')) throw new Error('story background glow is missing');

if (!readerSource.includes('atmosphere')) throw new Error('atmosphere layer is missing');
if (!readerSource.includes("'--scroll'")) throw new Error('scroll progress is not exposed to CSS');
if (!readerSource.includes("'--parallax-x'")) throw new Error('parallax offsets are not precomputed');
if (!cssSource.includes('@keyframes drift-a')) throw new Error('glow drift animation is missing');
if (!cssSource.includes('@keyframes grain-shift')) throw new Error('grain animation is missing');

const indexSource = fs.readFileSync('src/components/StoryIndex.tsx', 'utf8');
if (indexSource.includes('Tres cuentos')) throw new Error('story count is hardcoded');
if (!indexSource.includes('data.stories.length')) throw new Error('story count is not dynamic');
if (!readerSource.includes('Foco')) throw new Error('focus toggle is missing');
if (!readerSource.includes('minutesLeft')) throw new Error('time-remaining cue is missing');
if (!cssSource.includes('focus-mode')) throw new Error('focus mode styles are missing');
if (!cssSource.includes('::first-letter')) throw new Error('drop cap is missing');
if (!indexSource.includes('toc-row')) throw new Error('table of contents is missing');
if (!indexSource.includes('toc-summary')) throw new Error('story summaries are missing');
if (!readerSource.includes('nextStory')) throw new Error('next-story link is missing');
if (!readerSource.includes('story-kicker')) throw new Error('article metadata kicker is missing');
const typesSource = fs.readFileSync('src/types.ts', 'utf8');
if (!typesSource.includes('summary?')) throw new Error('story metadata types are missing');
if (!cssSource.includes('max-width: min(68rem, 90vw)')) throw new Error('reading column is still narrow');
if (!indexSource.includes('masthead-meta')) throw new Error('issue label was not moved');
if (indexSource.includes('issue-label')) throw new Error('eyebrow above masthead remains');
if (!indexSource.includes('keydown')) throw new Error('number shortcuts are missing');
if (!cssSource.includes('--muted: #5f574d')) throw new Error('muted text contrast is not fixed');
if (!cssSource.includes('grid-template-columns: 44px 1fr')) throw new Error('mobile TOC is not stacked');
const storiesData = JSON.parse(fs.readFileSync('src/data/stories.json', 'utf8'));
if (storiesData.title !== 'Blog literario') throw new Error('site title was not renamed');
if (html.includes('Otros cuentos')) throw new Error('old title remains in HTML');
if (!/\.masthead-author\s*\{[^}]*font-size:\s*clamp\(1\.3rem/.test(cssSource)) throw new Error('author name is not prominent');
if (!appSource.includes('pushState')) throw new Error('URL state is not pushed');
if (!appSource.includes('popstate')) throw new Error('browser back/forward is not handled');
if (!readerSource.includes('Copiar enlace')) throw new Error('copy-link button is missing');
if (!readerSource.includes('navigator.clipboard')) throw new Error('clipboard copy is missing');
if (!fs.existsSync('src/components/SnowLayer.tsx')) throw new Error('snow layer is missing');
if (!appSource.includes('SnowLayer')) throw new Error('snow layer is not mounted');
const snowSource = fs.readFileSync('src/components/SnowLayer.tsx', 'utf8');
if (!snowSource.includes('requestAnimationFrame')) throw new Error('snow does not animate');
if (!snowSource.includes('visibilitychange')) throw new Error('snow does not pause on hidden tabs');
if (!snowSource.includes("ctx.fillStyle = '#1e1712'")) throw new Error('snow flakes are not dark');
if (!snowSource.includes('r: 1.4 + Math.random() * 2.4')) throw new Error('snow flakes are not larger');
if (!snowSource.includes('prefers-reduced-motion')) throw new Error('reduced motion is not handled');
if (!snowSource.includes("addEventListener('change'")) throw new Error('reduced-motion changes are not handled');
if (!cssSource.includes('.snow-layer')) throw new Error('snow canvas is not styled');
if (!html.includes('<title>Blog Literario -- Andres H.</title>')) throw new Error('browser title is wrong');
if (!html.includes('rel="icon"')) throw new Error('favicon link is missing');
if (!html.includes('rel="apple-touch-icon"')) throw new Error('touch icon link is missing');
if (!fs.existsSync('public/favicon.svg')) throw new Error('favicon.svg is missing');
const faviconSource = fs.readFileSync('public/favicon.svg', 'utf8');
if (faviconSource.includes('<g')) throw new Error('favicon group paths may not render');
if (!fs.existsSync('public/apple-touch-icon.png')) throw new Error('apple-touch-icon.png is missing');
if (!fs.existsSync('src/scenes.ts')) throw new Error('scene map is missing');
if (!snowSource.includes('scene:')) throw new Error('snow layer has no scene prop');
if (!snowSource.includes('ctx.ellipse')) throw new Error('space scene is missing');
if (!snowSource.includes('forest')) throw new Error('forest scene is missing');
if (!appSource.includes('sceneForSlug')) throw new Error('story scenes are not selected');
if (!appSource.includes('const [snow, setSnow] = useState(false)')) throw new Error('snow is not off by default');
if (!appSource.includes('SnowToggle')) throw new Error('snow toggle is not mounted');
if (!readerSource.includes('reader-actions')) throw new Error('bottom action bar is missing');
if (!cssSource.includes('.snow-toggle')) throw new Error('snow toggle is not styled');
if (!cssSource.includes('.reader-actions')) throw new Error('bottom action bar is not styled');
if (cssSource.includes('.back-button')) throw new Error('old top back button remains');
console.log('OK: editorial React reader builds cleanly');
