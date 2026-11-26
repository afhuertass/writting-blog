import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });

const html = fs.readFileSync('dist/index.html', 'utf8');
for (const id of ['scene', 'css3d', 'intro', 'all-text', 'story-nav', 'progress-fill']) {
  if (!html.includes(`id="${id}"`)) throw new Error(`missing element: ${id}`);
}
if (html.includes('id="story-panel"')) throw new Error('fixed reader panel still present');
const assets = fs.readdirSync('dist/assets').filter((file) => file.endsWith('.js'));
if (assets.length === 0) throw new Error('no JS bundle in dist/assets');
const data = JSON.parse(fs.readFileSync('src/data/stories.json', 'utf8'));
for (const story of data.stories) {
  if (!fs.existsSync(`dist/motifs/${story.slug}.svg`)) {
    throw new Error(`missing built motif: ${story.slug}`);
  }
}
const appSource = fs.readFileSync('src/main.ts', 'utf8');
if (!appSource.includes('sheets.render')) throw new Error('CSS3D sheets are not rendered');
if (!appSource.includes('orderedStories')) throw new Error('stories are not thematically ordered');
if (!/addEventListener\(\s*['"]wheel['"]/.test(appSource)) throw new Error('scroll does not navigate');
if (!/addEventListener\(\s*['"]touchmove['"]/.test(appSource)) throw new Error('touch swipe does not navigate');
const sheetSource = fs.readFileSync('src/sheets.ts', 'utf8');
if (!sheetSource.includes('distance > 0')) throw new Error('distant sheets are not hidden');
if (!sheetSource.includes('progress * total')) throw new Error('sheet index mapping is wrong');
if (!sheetSource.includes('multiplyScalar(100)')) throw new Error('CSS3D coordinate scale is not synced');
if (!sheetSource.includes('scale.setScalar(0.5)')) throw new Error('sheet scale is too large');
if (!sheetSource.includes('+ 260')) throw new Error('sheet horizontal offset is missing');

console.log('OK: diorama shell builds with anchored text layer');
