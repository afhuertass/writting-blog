import * as THREE from 'three';
import { themeFor } from './themes';
import type { Story } from './types';

export class StoryScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(48, 1, 0.1, 400);
  private readonly curve: THREE.CatmullRomCurve3;
  private readonly particles: THREE.Points;
  private readonly motifs: THREE.Mesh[] = [];
  private readonly target = new THREE.Vector3();
  private readonly lookTarget = new THREE.Vector3();
  private readonly pointer = new THREE.Vector2();
  private progress = 0;
  private elapsed = 0;

  constructor(
    private readonly container: HTMLElement,
    private readonly stories: Story[],
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    const firstTheme = themeFor(stories[0]?.slug ?? '_default');
    this.scene.background = new THREE.Color(firstTheme.background);
    this.scene.fog = new THREE.FogExp2(firstTheme.fog, 0.028);

    const points = [
      new THREE.Vector3(0, 0, 8),
      ...stories.map((_, index) => new THREE.Vector3(Math.sin(index * 1.7) * 2.4, 0, -index * 20)),
      new THREE.Vector3(0, 0, -stories.length * 20 - 12),
    ];
    this.curve = new THREE.CatmullRomCurve3(points);

    const thread = new THREE.Mesh(
      new THREE.TubeGeometry(this.curve, 240, 0.035, 8, false),
      new THREE.MeshBasicMaterial({ color: firstTheme.accent, transparent: true, opacity: 0.7 }),
    );
    this.scene.add(thread);

    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      const point = this.curve.getPoint(Math.random());
      positions[index * 3] = point.x + (Math.random() - 0.5) * 16;
      positions[index * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[index * 3 + 2] = point.z + (Math.random() - 0.5) * 16;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particles = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: firstTheme.particle,
        size: firstTheme.particleSize,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.scene.add(this.particles);

    const loader = new THREE.TextureLoader();
    stories.forEach((story, index) => {
      const theme = themeFor(story.slug);
      const texture = loader.load(`/motifs/${story.slug}.svg`);
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
      const anchor = this.curve.getPoint((index + 1) / (stories.length + 1));
      mesh.position.copy(anchor).add(new THREE.Vector3(0, 1.5, 0));
      mesh.scale.set(theme.motifHeight * theme.motifRatio, theme.motifHeight, 1);
      mesh.userData.baseY = mesh.position.y;
      mesh.userData.index = index;
      this.motifs.push(mesh);
      this.scene.add(mesh);

      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          color: theme.accent,
          transparent: true,
          opacity: 0.13,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      glow.position.copy(mesh.position);
      glow.position.z -= 0.05;
      glow.scale.copy(mesh.scale).multiplyScalar(1.6);
      this.scene.add(glow);
    });

    this.camera.position.copy(this.curve.getPoint(0));
    this.lookTarget.copy(this.curve.getPoint(0.02));
    this.resize();
  }

  setProgress(progress: number): void {
    this.progress = Math.max(0, Math.min(progress, 1));
    const scaled = this.progress * this.stories.length;
    const index = Math.min(Math.floor(scaled), Math.max(this.stories.length - 1, 0));
    const theme = themeFor(this.stories[index]?.slug ?? '_default');
    (this.scene.background as THREE.Color).setHex(theme.background);
    if (this.scene.fog) (this.scene.fog as THREE.FogExp2).color.setHex(theme.fog);
    (this.particles.material as THREE.PointsMaterial).color.setHex(theme.particle);
  }

  setPointer(x: number, y: number): void {
    this.pointer.set(x, y);
  }

  resize(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  update(delta: number): void {
    this.elapsed += delta;
    const here = this.curve.getPoint(this.progress);
    const ahead = this.curve.getPoint(Math.min(this.progress + 0.025, 1));
    this.target.copy(here).add(new THREE.Vector3(this.pointer.x * 1.1, this.pointer.y * 0.7, 0));
    this.camera.position.lerp(this.target, 0.055);
    this.lookTarget.lerp(ahead, 0.09);
    this.camera.lookAt(this.lookTarget);

    const currentIndex = Math.min(
      Math.floor(this.progress * this.stories.length),
      this.stories.length - 1,
    );
    const theme = themeFor(this.stories[currentIndex]?.slug ?? '_default');
    this.particles.rotation.z = Math.sin(this.elapsed * theme.drift * 0.1) * 0.04;
    this.motifs.forEach((mesh) => {
      const index = mesh.userData.index as number;
      mesh.rotation.y = Math.sin(this.elapsed * 0.35 + index) * 0.18;
      mesh.position.y = (mesh.userData.baseY as number) + Math.sin(this.elapsed * 0.7 + index) * 0.1;
      const distance = Math.abs(index / Math.max(this.stories.length - 1, 1) - this.progress);
      mesh.visible = distance < 0.32 || this.progress < 0.04;
    });

    this.renderer.render(this.scene, this.camera);
  }
}
