'use client';

import { useEffect, useRef } from 'react';
import useMusicStore from '@/store/useMusicStore';
import useScrollStore from '@/store/useScrollStore';

interface VectorFieldProps {
  className?: string;
  spacing?: number;
  needleLength?: number;
  interactive?: boolean;
}

export function VectorField({
  className = '',
  spacing = 28,
  needleLength = 10,
  interactive = true,
}: VectorFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let visible = true;
    let rafId = 0;
    let time = 0;
    let lastTs = performance.now();

    const pointer = { x: -9999, y: -9999, active: false, smoothX: -9999, smoothY: -9999 };
    let accentRgb = '217, 119, 87';

    const syncAccent = () => {
      const raw = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim();
      if (raw) {
        accentRgb = raw.split(/\s+/).join(', ');
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      syncAccent();
      if (reduceMotion) draw(0);
    };

    const draw = (dt: number) => {
      const isPlaying = useMusicStore.getState().nowPlaying?.isPlaying === true;
      const scrollVelocity = useScrollStore.getState().velocity;
      const speed = isPlaying ? 1.15 : 0.45;
      time += dt * speed;

      if (pointer.active) {
        if (pointer.smoothX < -5000) {
          pointer.smoothX = pointer.x;
          pointer.smoothY = pointer.y;
        } else {
          pointer.smoothX += (pointer.x - pointer.smoothX) * 0.16;
          pointer.smoothY += (pointer.y - pointer.smoothY) * 0.16;
        }
      }

      ctx.clearRect(0, 0, width, height);

      const cols = Math.max(2, Math.floor(width / spacing));
      const rows = Math.max(2, Math.floor(height / spacing));
      const offsetX = (width - (cols - 1) * spacing) / 2;
      const offsetY = (height - (rows - 1) * spacing) / 2;
      const influenceRadius = Math.max(130, Math.min(220, width * 0.35));

      for (let r = 0; r < rows; r++) {
        const y = offsetY + r * spacing;
        for (let c = 0; c < cols; c++) {
          const x = offsetX + c * spacing;

          const wave =
            Math.sin(x * 0.016 + time * 1.1) * 0.65 +
            Math.cos(y * 0.018 - time * 0.85) * 0.55 +
            scrollVelocity * 0.45;

          let angle = wave;
          let intensity = isPlaying ? 0.28 + 0.12 * Math.sin(time * 2 + c * 0.3) : 0.18;
          let len = needleLength * (0.72 + (isPlaying ? 0.14 : 0));

          if (interactive && pointer.active) {
            const dx = pointer.smoothX - x;
            const dy = pointer.smoothY - y;
            const dist = Math.hypot(dx, dy);
            if (dist < influenceRadius) {
              const t = 1 - dist / influenceRadius;
              const eased = t * t * (3 - 2 * t);
              const targetAngle = Math.atan2(dy, dx);
              const diff = Math.atan2(Math.sin(targetAngle - angle), Math.cos(targetAngle - angle));
              angle += diff * eased * 0.92;
              intensity += eased * 0.72;
              len += eased * needleLength * 0.45;
            }
          }

          const half = len * 0.5;
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);

          ctx.beginPath();
          ctx.moveTo(x - cos * half, y - sin * half);
          ctx.lineTo(x + cos * half, y + sin * half);
          ctx.strokeStyle = `rgba(${accentRgb}, ${Math.min(0.95, intensity).toFixed(3)})`;
          ctx.lineWidth = intensity > 0.48 ? 1.5 : 1.05;
          ctx.lineCap = 'round';
          ctx.stroke();

          if (intensity > 0.52) {
            ctx.beginPath();
            ctx.arc(x + cos * half, y + sin * half, 1.35, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${accentRgb}, ${Math.min(1, intensity + 0.1).toFixed(3)})`;
            ctx.fill();
          }
        }
      }
    };

    const tick = (now: number) => {
      if (!visible || reduceMotion) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      draw(dt);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!reduceMotion && visible && !rafId) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const inside = x >= -40 && y >= -40 && x <= rect.width + 40 && y <= rect.height + 40;
      pointer.active = inside;
      if (inside) {
        pointer.x = x;
        pointer.y = y;
      }
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.smoothX = -9999;
      pointer.smoothY = -9999;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) startLoop();
      },
      { rootMargin: '100px' }
    );
    io.observe(canvas);

    const unsubscribeMusic = useMusicStore.subscribe((state, prev) => {
      if (state.accentColor !== prev.accentColor) {
        syncAccent();
        if (reduceMotion) draw(0);
      }
    });

    if (interactive) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      canvas.addEventListener('pointerleave', onPointerLeave);
    }

    resize();
    startLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      unsubscribeMusic();
      if (interactive) {
        window.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [spacing, needleLength, interactive]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block h-full w-full pointer-events-none ${className}`}
    />
  );
}
