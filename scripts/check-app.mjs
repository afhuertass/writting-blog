import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });

const html = fs.readFileSync('dist/index.html', 'utf8');
for (const id of ['scene', 'intro', 'story-panel', 'all-text', 'story-nav', 'progress-fill']) {
  if (!html.includes(`id="${id}"`)) throw new Error(`missing element: ${id}`);
}
const assets = fs.readdirSync('dist/assets').filter((file) => file.endsWith('.js'));
if (assets.length === 0) throw new Error('no JS bundle in dist/assets');
const data = JSON.parse(fs.readFileSync('src/data/stories.json', 'utf8'));
for (const story of data.stories) {
  if (!fs.existsSync(`dist/motifs/${story.slug}.svg`)) {
    throw new Error(`missing built motif: ${story.slug}`);
  }
}
console.log('OK: production build with reader shell and motif assets');
