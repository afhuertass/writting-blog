import fs from 'node:fs';
import path from 'node:path';

const source = path.resolve(
  process.env.STORY_SOURCE ?? '/home/andresh/vauls/cuentos/data/stories.json',
);
const target = path.resolve('src/data/stories.json');

if (!fs.existsSync(source)) throw new Error(`missing ${source}`);
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.copyFileSync(source, target);
const data = JSON.parse(fs.readFileSync(target, 'utf8'));
console.log(`Synced ${data.stories.length} stories`);
