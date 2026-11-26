import * as THREE from 'three';
import { themeFor, totalLength } from './themes';
import type { Story } from './types';

export class StoryScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly cameraInstance = new THREE.PerspectiveCamera(52, 1, 0.1, 500);
  private readonly target = new THREE.Vector3(0, 1.7, 0);
  private readonly lookTarget = new THREE.Vector3(0, 1.7, -10);
  private readonly pointer = new THREE.Vector2();
  private progress = 0;
  private elapsed = 0;
  private length = 1;

  constructor(
    private readonly container: HTMLElement,
    private readonly stories: Story[],
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);
    this.length = totalLength(stories);

    const theme = themeFor(stories[0]?.slug ?? '_default');
    this.scene.background = new THREE.Color(theme.background);
    this.scene.fog = new THREE.FogExp2(theme.fog, 0.018);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.55));

    this.buildDioramas();
    this.resize();
  }

  get camera(): THREE.Camera {
    return this.cameraInstance;
  }

  private buildDioramas(): void {
    const loader = new THREE.TextureLoader();
    this.stories.forEach((story, storyIndex) => {
      const theme = themeFor(story.slug);
      const baseZ = -storyIndex * 70;

      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(50, 70),
        new THREE.MeshStandardMaterial({ color: theme.ground, roughness: 0.9 }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(0, 0, baseZ - 35);
      this.scene.add(ground);

      const lamp = new THREE.PointLight(theme.light, 2.2, 55);
      lamp.position.set(0, 7, baseZ - 24);
      this.scene.add(lamp);

      if (story.slug === 'trenesmanzanas') {
        this.addRails(baseZ);
        this.addApple(baseZ - 12);
      } else if (story.slug === 'elultimodiaenbogota') {
        this.addBuildings(baseZ, theme.light);
        this.addRose(baseZ - 14);
      } else if (story.slug === 'el-ultimo-regalo') {
        this.addHarbor(baseZ);
        const mark = new THREE.Mesh(
          new THREE.PlaneGeometry(3, 3),
          new THREE.MeshBasicMaterial({
            map: loader.load(`/motifs/${story.slug}.svg`),
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
        );
        mark.position.set(0, 3.2, baseZ - 48);
        this.scene.add(mark);
      }
    });
  }

  private addRails(baseZ: number): void {
    for (const x of [-1.4, 1.4]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, 64),
        new THREE.MeshStandardMaterial({ color: 0x6c7378, metalness: 0.6, roughness: 0.4 }),
      );
      rail.position.set(x, 0.08, baseZ - 32);
      this.scene.add(rail);
    }
  }

  private addApple(z: number): void {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.9, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x6b4228 }),
    );
    crate.position.set(-3.4, 0.45, z);
    this.scene.add(crate);
    const apple = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0xa32f35, roughness: 0.5 }),
    );
    apple.position.set(-3.4, 1.15, z);
    this.scene.add(apple);
  }

  private addBuildings(baseZ: number, glow: number): void {
    const material = new THREE.MeshStandardMaterial({ color: 0x1b1713, roughness: 0.9 });
    const windowMaterial = new THREE.MeshBasicMaterial({ color: glow });
    for (let index = 0; index < 8; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const building = new THREE.Mesh(new THREE.BoxGeometry(5, 6 + index, 7), material);
      building.position.set(side * 7, (6 + index) / 2, baseZ - 8 - index * 7);
      this.scene.add(building);
      const window = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), windowMaterial);
      window.position.set(side * 4.4, 2.6, baseZ - 8 - index * 7);
      window.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(window);
    }
  }

  private addRose(z: number): void {
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 1.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x2e7d32 }),
    );
    stem.position.set(3.4, 0.8, z);
    this.scene.add(stem);
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.6 }),
    );
    bloom.position.set(3.4, 1.8, z);
    this.scene.add(bloom);
  }

  private addHarbor(baseZ: number): void {
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(50, 70),
      new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.35, metalness: 0.2 }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.02, baseZ - 35);
    this.scene.add(water);
    for (let index = 0; index < 6; index += 1) {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 1.4, 1.8),
        new THREE.MeshStandardMaterial({ color: 0x3a2a22 }),
      );
      crate.position.set(index % 2 === 0 ? -3.8 : 3.8, 0.7, baseZ - 12 - index * 8);
      this.scene.add(crate);
    }
  }

  setProgress(progress: number): void {
    this.progress = Math.max(0, Math.min(progress, 1));
    const index = Math.min(
      Math.floor(this.progress * this.stories.length),
      Math.max(this.stories.length - 1, 0),
    );
    const theme = themeFor(this.stories[index]?.slug ?? '_default');
    (this.scene.background as THREE.Color).setHex(theme.background);
    if (this.scene.fog) (this.scene.fog as THREE.FogExp2).color.setHex(theme.fog);
  }

  setPointer(x: number, y: number): void {
    this.pointer.set(x, y);
  }

  resize(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.cameraInstance.aspect = width / height;
    this.cameraInstance.updateProjectionMatrix();
  }

  update(delta: number): void {
    this.elapsed += delta;
    const sway = Math.sin(this.elapsed * 0.25) * 0.35;
    this.target.set(
      this.pointer.x * 0.9 + sway,
      1.7 + this.pointer.y * 0.25,
      -this.progress * this.length,
    );
    this.cameraInstance.position.lerp(this.target, 0.07);
    this.lookTarget.lerp(new THREE.Vector3(0, 1.7, this.cameraInstance.position.z - 12), 0.1);
    this.cameraInstance.lookAt(this.lookTarget);
    this.renderer.render(this.scene, this.cameraInstance);
  }
}
