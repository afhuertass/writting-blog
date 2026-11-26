import fs from 'node:fs';
import path from 'node:path';

const sourceRoot = path.resolve(process.env.STORY_SOURCE ?? '/home/andresh/vauls/cuentos');
const sourceData = path.join(sourceRoot, 'data', 'stories.json');
const motifSource = path.join(sourceRoot, 'motifs');
const targetData = path.resolve('src/data/stories.json');
const targetMotifs = path.resolve('public/motifs');

function svgFromTypst(text) {
  const line = text.split('\n').find((candidate) => candidate.includes('let svg = '));
  if (!line) throw new Error('Typst motif has no svg expression');
  const expression = line
    .slice(line.indexOf('let svg = ') + 'let svg = '.length)
    .replaceAll('ink', '"#6d2026"')
    .replaceAll('alpha', '"1"');
  const parts = [...expression.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((match) => match[1]);
  if (parts.length === 0) throw new Error('Typst motif has no string literal');
  let svg = parts.join('').replace(/\\"/g, '"');
  const viewBox = svg.match(/viewBox='0 0 ([\d.]+) ([\d.]+)'/);
  if (viewBox) {
    svg = svg.replace('<svg ', `<svg width='${viewBox[1]}' height='${viewBox[2]}' `);
  }
  return svg;
}

function main() {
  if (!fs.existsSync(sourceData)) throw new Error(`missing ${sourceData}`);
  const data = JSON.parse(fs.readFileSync(sourceData, 'utf8'));
  fs.mkdirSync(path.dirname(targetData), { recursive: true });
  fs.mkdirSync(targetMotifs, { recursive: true });
  fs.writeFileSync(targetData, `${JSON.stringify(data, null, 2)}\n`);

  const slugs = [...data.stories.map((story) => story.slug), '_default'];
  for (const slug of slugs) {
    const source = path.join(motifSource, `${slug}.typ`);
    if (!fs.existsSync(source)) throw new Error(`missing motif source: ${source}`);
    fs.writeFileSync(path.join(targetMotifs, `${slug}.svg`), svgFromTypst(fs.readFileSync(source, 'utf8')));
  }
  console.log(`Synced ${data.stories.length} stories and ${slugs.length} motifs`);
}

main();
