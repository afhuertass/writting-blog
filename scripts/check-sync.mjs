import fs from 'node:fs';

const data = JSON.parse(fs.readFileSync('src/data/stories.json', 'utf8'));
if (data.title !== 'Otros cuentos' || data.author !== 'Andrés Huertas') {
  throw new Error('unexpected book metadata');
}
if (!Array.isArray(data.stories) || data.stories.length === 0) {
  throw new Error('no stories in synced data');
}
for (const story of data.stories) {
  if (!story.slug || !story.title || !Array.isArray(story.paragraphs) || story.paragraphs.length === 0) {
    throw new Error(`bad story entry: ${story.slug}`);
  }
}
console.log('OK: synced story data');
