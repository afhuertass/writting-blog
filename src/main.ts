import './styles.css';
import book from './data/stories.json';
import { Reader } from './reader';
import { SheetLayer } from './sheets';
import { StoryScene } from './scene';
import { orderedStories } from './themes';
import type { BookData } from './types';

const data = book as BookData;
data.stories = orderedStories(data.stories);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sceneHost = document.getElementById('scene');
const sheetHost = document.getElementById('css3d');
if (!sceneHost || !sheetHost) throw new Error('missing scene or CSS3D host');

const scene = new StoryScene(sceneHost, data.stories);
let reader: Reader;
const sheets = new SheetLayer(sheetHost, data.stories, (index) => reader.gotoParagraph(index));
reader = new Reader(
  data,
  (progress) => {
    scene.setProgress(progress);
    sheets.setProgress(progress);
  },
  reduced,
);

function resize(): void {
  scene.resize();
  sheets.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

window.addEventListener('pointermove', (event) => {
  scene.setPointer(
    (event.clientX / window.innerWidth) * 2 - 1,
    -((event.clientY / window.innerHeight) * 2 - 1),
  );
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown' || event.key === 'ArrowRight' || event.key === ' ') {
    event.preventDefault();
    reader.next();
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
    event.preventDefault();
    reader.prev();
  } else if (event.key === 'Home') {
    reader.gotoStory(0);
  } else if (event.key === 'End') {
    reader.gotoStory(data.stories.length - 1);
  }
});

if (!reduced) {
  let previous = performance.now();
  const frame = (now: number): void => {
    const delta = Math.min((now - previous) / 1000, 0.1);
    previous = now;
    scene.update(delta);
    sheets.render(scene.camera);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
} else {
  document.body.classList.add('reduced-motion');
}
