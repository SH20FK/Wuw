'use client';

import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import Tempus from 'tempus';
import { Sphere } from './Sphere';

function TempusFrameDriver() {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const remove = Tempus.add(
      () => {
        invalidate();
      },
      { fps: 60, order: 1, label: 'hero-webgl' }
    );
    return () => {
      remove?.();
    };
  }, [invalidate]);

  return null;
}

export default function HeroCanvas() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: '150px',
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={wrapRef}
      className="absolute inset-0 w-full h-full pointer-events-none select-none z-0"
      style={{
        maskImage: 'linear-gradient(to bottom, transparent 0%, black 15%, black 85%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 15%, black 85%, transparent 100%)',
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 6.5], fov: 45 }}
        gl={{ preserveDrawingBuffer: false, antialias: true, alpha: true, powerPreference: 'high-performance' }}
        dpr={[1, 2]}
        frameloop={inView ? 'demand' : 'never'}
        style={{ pointerEvents: 'none' }}
        className="w-full h-full"
      >
        {inView && <TempusFrameDriver />}
        <Sphere />
      </Canvas>
    </div>
  );
}
