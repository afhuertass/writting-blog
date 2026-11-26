import './styles.css';
import book from './data/stories.json';
import { Reader } from './reader';
import { StoryScene } from './scene';
import type { BookData } from './types';

const data = book as BookData;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const container = document.getElementById('scene');
if (!container) throw new Error('missing #scene');

const scene = new StoryScene(container, data.stories);
const reader = new Reader(data, (progress) => scene.setProgress(progress), reduced);

window.addEventListener('resize', () => scene.resize());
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
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
} else {
  document.body.classList.add('reduced-motion');
}
