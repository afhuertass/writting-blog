import * as THREE from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { buildWaypoints } from './themes';
import type { Story } from './types';

export class SheetLayer {
  private readonly renderer = new CSS3DRenderer();
  private readonly scene = new THREE.Scene();
  private readonly objects: CSS3DObject[] = [];

  constructor(
    container: HTMLElement,
    stories: Story[],
    onSelect: (index: number) => void,
  ) {
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.inset = '0';
    this.renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(this.renderer.domElement);

    const waypoints = buildWaypoints(stories);
    waypoints.forEach((waypoint, index) => {
      const story = stories.find((candidate) => candidate.slug === waypoint.slug);
      if (!story) return;
      const element = document.createElement('article');
      element.className = 'sheet';
      element.tabIndex = 0;

      const kicker = document.createElement('p');
      kicker.className = 'sheet-kicker';
      kicker.textContent = `${story.title} · ${waypoint.paragraphIndex + 1}/${story.paragraphs.length}`;
      const paragraph = document.createElement('p');
      paragraph.className = 'sheet-text';
      paragraph.textContent = story.paragraphs[waypoint.paragraphIndex];
      element.append(kicker, paragraph);

      element.addEventListener('click', () => onSelect(index));
      element.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(index);
        }
      });

      const object = new CSS3DObject(element);
      object.position.set(...waypoint.position);
      object.rotation.y = waypoint.position[0] < 0 ? 0.32 : -0.32;
      object.scale.setScalar(0.01);
      object.userData.index = index;
      this.objects.push(object);
      this.scene.add(object);
    });
  }

  setProgress(progress: number): void {
    const total = this.objects.length;
    if (total === 0) return;
    const current = Math.min(Math.round(progress * (total - 1)), total - 1);
    this.objects.forEach((object, index) => {
      const element = object.element as HTMLElement;
      const distance = Math.abs(index - current);
      element.classList.toggle('active', distance === 0);
      element.style.opacity = distance === 0 ? '1' : String(Math.max(0.22, 0.75 - distance * 0.12));
    });
  }

  render(camera: THREE.Camera): void {
    this.renderer.render(this.scene, camera);
  }

  resize(width: number, height: number): void {
    this.renderer.setSize(width, height);
  }
}
