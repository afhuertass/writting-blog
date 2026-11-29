import { useEffect, useRef } from 'react';
import type { Scene } from '../scenes';

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  alpha: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  phase: number;
}

interface Tree {
  x: number;
  h: number;
  w: number;
  alpha: number;
}

interface Mist {
  x: number;
  y: number;
  rx: number;
  ry: number;
  alpha: number;
}

interface Props {
  scene: Scene;
}

export function SnowLayer({ scene }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = motionQuery.matches;
    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let stars: Star[] = [];
    let trees: Tree[] = [];
    let mist: Mist[] = [];
    let raf = 0;
    let running = true;
    let last = performance.now();

    const makeFlake = (initial: boolean): Flake => ({
      x: Math.random() * width,
      y: initial ? Math.random() * height : -8,
      r: 1.4 + Math.random() * 2.4,
      vy: 10 + Math.random() * 22,
      vx: -5 + Math.random() * 10,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.14 + Math.random() * 0.24,
    });

    const draw = (now: number): void => {
      ctx.clearRect(0, 0, width, height);

      if (scene === 'space' || scene === 'mixed') {
        ctx.strokeStyle = 'rgba(30, 23, 18, 0.07)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(width * 0.72, height * 0.24, width * 0.42, height * 0.16, -0.24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(width * 0.22, height * 0.67, width * 0.34, height * 0.13, 0.2, Math.PI, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#1e1712';
        for (const star of stars) {
          const twinkle = 0.65 + Math.sin(now / 1700 + star.phase) * 0.35;
          ctx.globalAlpha = star.alpha * twinkle;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (scene === 'forest' || scene === 'mixed') {
        const shift = Math.sin(now / 9000) * 18;
        ctx.fillStyle = '#5f574d';
        for (const band of mist) {
          ctx.globalAlpha = band.alpha;
          ctx.beginPath();
          ctx.ellipse(band.x + shift, band.y, band.rx, band.ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#1e1712';
        for (const tree of trees) {
          ctx.globalAlpha = tree.alpha;
          ctx.beginPath();
          ctx.moveTo(tree.x, height - tree.h);
          ctx.lineTo(tree.x - tree.w, height);
          ctx.lineTo(tree.x + tree.w, height);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.fillStyle = '#1e1712';
      for (const flake of flakes) {
        ctx.globalAlpha = flake.alpha;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const resize = (): void => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const flakeCount = Math.max(50, Math.min(120, Math.round((width * height) / 12000)));
      flakes = Array.from({ length: flakeCount }, () => makeFlake(true));
      stars = scene === 'forest' ? [] : Array.from({ length: 55 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * 0.85,
        r: 0.5 + Math.random() * 1.1,
        alpha: 0.06 + Math.random() * 0.06,
        phase: Math.random() * Math.PI * 2,
      }));
      trees = scene === 'space' ? [] : Array.from({ length: 9 }, (_, index) => ({
        x: (index / 8) * width,
        h: height * (0.08 + Math.random() * 0.1),
        w: 26 + Math.random() * 36,
        alpha: 0.06 + Math.random() * 0.05,
      }));
      mist = scene === 'space' ? [] : Array.from({ length: 3 }, (_, index) => ({
        x: width * (0.2 + index * 0.3),
        y: height * (0.35 + index * 0.2),
        rx: width * 0.28,
        ry: height * 0.05,
        alpha: 0.06 + index * 0.015,
      }));
      draw(performance.now());
    };

    const tick = (now: number): void => {
      if (!running) return;
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      for (const flake of flakes) {
        flake.y += flake.vy * delta;
        flake.x += (flake.vx + Math.sin((now / 1000) * 0.6 + flake.phase) * 4) * delta;
        if (flake.y > height + 8) Object.assign(flake, makeFlake(false));
        if (flake.x < -8) flake.x = width + 8;
        if (flake.x > width + 8) flake.x = -8;
      }
      draw(now);
      raf = window.requestAnimationFrame(tick);
    };

    const onMotionChange = (event: MediaQueryListEvent): void => {
      reduced = event.matches;
      if (reduced) {
        running = false;
        window.cancelAnimationFrame(raf);
        draw(performance.now());
      } else if (!document.hidden) {
        running = true;
        last = performance.now();
        raf = window.requestAnimationFrame(tick);
      }
    };

    const onVisibility = (): void => {
      if (document.hidden) {
        running = false;
        window.cancelAnimationFrame(raf);
      } else if (!reduced) {
        running = true;
        last = performance.now();
        raf = window.requestAnimationFrame(tick);
      }
    };

    resize();
    if (!reduced) raf = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    motionQuery.addEventListener('change', onMotionChange);

    return () => {
      running = false;
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery.removeEventListener('change', onMotionChange);
    };
  }, [scene]);

  return <canvas className="snow-layer" ref={canvasRef} aria-hidden="true" />;
}
