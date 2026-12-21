'use client';

import { useEffect, useRef, useState } from 'react';
import useMusicStore from '@/store/useMusicStore';
import { accentVars, applyAccent } from '@/lib/accent';

type PixelWave = {
  id: number;
  color: string;
};

const SWAP_AT_MS = 460;
const TOTAL_MS = 1950;

function easeOutQuart(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(1 - t, 4);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function cellHash(col: number, row: number, seed: number): number {
  const n = Math.sin(col * 127.1 + row * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function parseRgbTuple(color: string): [number, number, number] {
  const parts = accentVars(color).rgb.split(' ').map(Number);
  return [parts[0] || 217, parts[1] || 119, parts[2] || 87];
}

export function AccentSplash() {
  const accentColor = useMusicStore((state) => state.accentColor);
  const applied = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [wave, setWave] = useState<PixelWave | null>(null);

  useEffect(() => {
    const palette = ['#D97757', '#5EEAD4', '#C084FC', '#F43F5E', '#FBBF24', '#60A5FA'];
    let idx = 0;
    (window as unknown as Record<string, unknown>).__accentPreview = (color?: string) => {
      const next = color || palette[(++idx) % palette.length];
      useMusicStore.getState().setAccentColor(next);
    };
  }, []);

  useEffect(() => {
    if (applied.current === null) {
      applied.current = accentColor;
      applyAccent(accentColor);
      return;
    }
    if (applied.current === accentColor) return;
    applied.current = accentColor;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      applyAccent(accentColor);
      return;
    }

    setWave({ id: Date.now(), color: accentColor });
  }, [accentColor]);

  useEffect(() => {
    if (!wave) return;
    const canvas = canvasRef.current;
    if (!canvas) {
      applyAccent(wave.color);
      setWave(null);
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      applyAccent(wave.color);
      setWave(null);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Square ambient grid embedded behind the page content
    const tile = Math.max(56, Math.min(96, Math.round(Math.min(w, h) / 9)));
    const cols = Math.ceil(w / tile);
    const rows = Math.ceil(h / tile);
    const gap = 2;

    // Radiate outward from the NowPlayingFAB corner (bottom-right)
    const originX = w - 44;
    const originY = h - 44;
    const maxDist = Math.hypot(originX, originY) || 1;
    const seed = (wave.id % 997) * 0.13;

    const [r, g, b] = parseRgbTuple(wave.color);

    type Cell = {
      x: number;
      y: number;
      inStart: number;
      inDur: number;
      outStart: number;
      outDur: number;
      intensity: number; // pure monochrome alpha weight (0..1)
    };

    const cells: Cell[] = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = col * tile;
        const y = row * tile;
        const cx = x + tile * 0.5;
        const cy = y + tile * 0.5;
        const dist = Math.hypot(cx - originX, cy - originY) / maxDist;
        const h1 = cellHash(col, row, seed);
        const h2 = cellHash(col + 19, row + 37, seed + 3.1);
        const h3 = cellHash(col + 53, row + 11, seed + 7.7);

        const inStart = dist * 500 + h1 * 180;
        const inDur = 300 + h2 * 80;
        const outStart = 920 + dist * 480 + h3 * 180;
        const outDur = 320 + h1 * 80;

        // Smooth luminance variation using ONLY the track's accent color
        const intensity = h2 > 0.72 ? 1.0 : h2 > 0.35 ? 0.58 : 0.28;

        cells.push({ x, y, inStart, inDur, outStart, outDur, intensity });
      }
    }

    let rafId = 0;
    let swapped = false;
    const start = performance.now();

    const draw = (now: number) => {
      const elapsed = now - start;

      if (!swapped && elapsed >= SWAP_AT_MS) {
        swapped = true;
        applyAccent(wave.color);
      }

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        if (elapsed < cell.inStart) continue;

        let alpha = 0;
        let scale = 1;

        if (elapsed < cell.inStart + cell.inDur) {
          const p = easeOutQuart((elapsed - cell.inStart) / cell.inDur);
          alpha = p;
          scale = 0.84 + 0.16 * p;
        } else if (elapsed < cell.outStart) {
          alpha = 1;
          scale = 1;
        } else if (elapsed < cell.outStart + cell.outDur) {
          const p = easeInOutCubic((elapsed - cell.outStart) / cell.outDur);
          alpha = 1 - p;
          scale = 1 - 0.14 * p;
        } else {
          continue;
        }

        if (alpha <= 0.01) continue;

        const maxSize = tile - gap;
        const size = maxSize * scale;
        const pad = (tile - size) * 0.5;
        const rx = cell.x + pad;
        const ry = cell.y + pad;

        // Pure track accent fill at restrained backdrop opacity (0.05..0.20)
        const fillAlpha = alpha * (0.04 + cell.intensity * 0.16);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${fillAlpha.toFixed(3)})`;
        ctx.fillRect(rx, ry, size, size);

        // Clean hairline accent grid border (0.10..0.32)
        const strokeAlpha = alpha * (0.08 + cell.intensity * 0.24);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${strokeAlpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(rx + 0.5, ry + 0.5, size - 1, size - 1);
      }

      if (elapsed < TOTAL_MS) {
        rafId = requestAnimationFrame(draw);
      } else {
        if (!swapped) applyAccent(wave.color);
        setWave(null);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      if (!swapped) applyAccent(wave.color);
    };
  }, [wave]);

  if (!wave) return null;

  return (
    <canvas
      ref={canvasRef}
      key={wave.id}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
