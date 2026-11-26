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
if (!/\.reader-controls\s*\{[^}]*position:\s*sticky/.test(cssSource)) throw new Error('reader controls are not sticky');
const readerSource = fs.readFileSync('src/components/StoryReader.tsx', 'utf8');
if (!readerSource.includes('outgoing')) throw new Error('outgoing paragraph is not rendered');
if (!readerSource.includes('goTo')) throw new Error('navigation does not use goTo');
const appSource = fs.readFileSync('src/App.tsx', 'utf8');
if (!appSource.includes('theme=')) throw new Error('per-story themes are not supplied');
if (!cssSource.includes('@keyframes page-out')) throw new Error('page-out animation is missing');
if (!cssSource.includes('var(--glow)')) throw new Error('story background glow is missing');

console.log('OK: editorial React reader builds cleanly');
