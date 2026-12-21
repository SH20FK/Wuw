'use client';
import { useEffect, useRef, useState } from 'react';
import useMusicStore from '@/store/useMusicStore';
import { accentRgba, applyAccent } from '@/lib/accent';

export function AccentSplash() {
  const accentColor = useMusicStore((state) => state.accentColor);
  const applied = useRef<string | null>(null);
  const [splash, setSplash] = useState<{ id: number; color: string } | null>(null);

  useEffect(() => {
    (window as unknown as Record<string, unknown>).__accentPreview = (color?: string) => {
      const next = color || `hsl(${Math.round(Math.random() * 360)} 55% 58%)`;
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

    applyAccent(accentColor);

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    setSplash({ id: Date.now(), color: accentColor });
    const timer = setTimeout(() => setSplash(null), 1300);
    return () => clearTimeout(timer);
  }, [accentColor]);

  if (!splash) return null;

  return (
    <div
      key={splash.id}
      aria-hidden="true"
      className="accent-splash"
      style={{
        background: `radial-gradient(circle closest-side, transparent 52%, ${accentRgba(
          splash.color,
          0.4
        )} 76%, ${accentRgba(splash.color, 0.95)} 89%, transparent 100%)`,
      }}
    />
  );
}