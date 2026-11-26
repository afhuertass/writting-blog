import fs from 'node:fs';

const data = JSON.parse(fs.readFileSync('src/data/stories.json', 'utf8'));
if (data.title !== 'Otros cuentos' || data.author !== 'Andrés Huertas') {
  throw new Error('unexpected book metadata');
}
if (!Array.isArray(data.stories) || data.stories.length < 1) {
  throw new Error('no stories in synced data');
}
for (const story of data.stories) {
  if (!story.slug || !story.title || !Array.isArray(story.paragraphs) || story.paragraphs.length === 0) {
    throw new Error(`bad story entry: ${story.slug}`);
  }
  const svgPath = `public/motifs/${story.slug}.svg`;
  if (!fs.existsSync(svgPath)) throw new Error(`missing motif: ${svgPath}`);
  const svg = fs.readFileSync(svgPath, 'utf8');
  if (!svg.includes('<svg') || !svg.includes('viewBox=')) {
    throw new Error(`invalid motif SVG: ${svgPath}`);
  }
}
if (!fs.existsSync('public/motifs/_default.svg')) {
  throw new Error('missing default motif');
}
console.log('OK: synced story data and motifs');
