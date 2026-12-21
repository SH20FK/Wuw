'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+#*';

interface ScrambleTextProps {
  text: string;
  className?: string;
  triggerOnHover?: boolean;
  triggerOnMount?: boolean;
  durationMs?: number;
}

export function ScrambleText({
  text,
  className = '',
  triggerOnHover = true,
  triggerOnMount = false,
  durationMs = 340,
}: ScrambleTextProps) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(text);
  const rafRef = useRef<number>(0);

  const runScramble = useCallback(() => {
    if (reduce) {
      setDisplay(text);
      return;
    }
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const start = performance.now();
    const chars = Array.from(text);

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const lockedCount = Math.floor(progress * chars.length);

      const next = chars
        .map((ch, idx) => {
          if (ch === ' ' || ch === '.' || ch === '/' || ch === '-') return ch;
          if (idx < lockedCount) return ch;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join('');

      setDisplay(next);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setDisplay(text);
        rafRef.current = 0;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [text, reduce, durationMs]);

  useEffect(() => {
    setDisplay(text);
    if (triggerOnMount && !reduce) {
      runScramble();
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [text, triggerOnMount, reduce, runScramble]);

  return (
    <span
      className={className}
      onMouseEnter={triggerOnHover ? runScramble : undefined}
      onFocus={triggerOnHover ? runScramble : undefined}
    >
      {display}
    </span>
  );
}
