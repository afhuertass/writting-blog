import { useEffect, useRef } from 'react';

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  alpha: number;
}

export function SnowLayer() {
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
    let raf = 0;
    let running = true;
    let last = performance.now();

    const makeFlake = (initial: boolean): Flake => ({
      x: Math.random() * width,
      y: initial ? Math.random() * height : -8,
      r: 0.9 + Math.random() * 2.2,
      vy: 10 + Math.random() * 22,
      vx: -5 + Math.random() * 10,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.22 + Math.random() * 0.32,
    });

    const draw = (): void => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';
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
      const count = Math.max(50, Math.min(120, Math.round((width * height) / 12000)));
      flakes = Array.from({ length: count }, () => makeFlake(true));
      draw();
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
      draw();
      raf = window.requestAnimationFrame(tick);
    };

    const onMotionChange = (event: MediaQueryListEvent): void => {
      reduced = event.matches;
      if (reduced) {
        running = false;
        window.cancelAnimationFrame(raf);
        draw();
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
  }, []);

  return <canvas className="snow-layer" ref={canvasRef} aria-hidden="true" />;
}
