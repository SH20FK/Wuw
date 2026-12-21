'use client';

import { useRef, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { spring, stagger } from '@/lib/animations';
import { Magnetic } from '@/components/ui/Magnetic';
import { ScrambleText } from '@/components/ui/ScrambleText';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import useScrollStore from '@/store/useScrollStore';

const HeroCanvas = dynamic(() => import('@/components/three/HeroCanvas'), { ssr: false });

function SectionLink({ href, label, primary = false }: { href: string; label: string; primary?: boolean }) {
  return (
    <Magnetic>
      <Link
        href={href}
        className={`group inline-flex items-center gap-3 whitespace-nowrap transition-all duration-300 active:scale-[0.98] ${
          primary
            ? 'rounded-full bg-accent px-6 py-3 text-bg hover:bg-accent/90'
            : 'py-1.5 text-text hover:text-accent'
        }`}
      >
        <span className="font-display text-sm sm:text-base font-black uppercase leading-none tracking-tight">
          <ScrambleText text={label} durationMs={260} />
        </span>
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full transition-all duration-300 ${
            primary
              ? 'bg-bg/15 text-bg group-hover:bg-bg/25'
              : 'border border-[rgba(184,173,158,0.28)] text-text-muted group-hover:border-accent group-hover:bg-accent group-hover:text-bg'
          }`}
        >
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-45" strokeWidth={1.7} />
        </span>
      </Link>
    </Magnetic>
  );
}

function isWebGLAvailable() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function Hero() {
  const h1Ref = useRef<HTMLHeadingElement>(null);
  const [hasWebGL, setHasWebGL] = useState(true);
  const reduce = useReducedMotion();

  useEffect(() => {
    setHasWebGL(isWebGLAvailable());
  }, []);

  useEffect(() => {
    const el = h1Ref.current;
    if (!el || reduce) return;

    let raf = 0;
    let skew = 0;

    const tick = () => {
      const velocity = useScrollStore.getState().velocity;
      const target = Math.max(-8, Math.min(8, velocity * -6.5));
      skew += (target - skew) * 0.14;
      el.style.transform = `skewX(${skew.toFixed(2)}deg)`;

      if (Math.abs(velocity) < 0.001 && Math.abs(skew) < 0.02) {
        el.style.transform = '';
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const unsubscribe = useScrollStore.subscribe(() => {
      if (!raf) raf = requestAnimationFrame(tick);
    });

    return () => {
      unsubscribe();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduce]);

  return (
    <section className="relative flex min-h-[100dvh] w-full flex-col overflow-hidden">
      {hasWebGL && <HeroCanvas />}

      <div className="relative z-10 mx-auto flex w-full max-w-[75rem] flex-1 flex-col justify-center px-6 pb-12 pt-24">
        <div className="grid w-full grid-cols-1 items-center lg:grid-cols-12">
          <motion.div
            variants={{ hidden: {}, visible: { transition: stagger.container } }}
            initial={reduce ? false : 'hidden'}
            animate="visible"
            className="flex flex-col items-start text-left lg:col-span-8 xl:col-span-7"
          >
            <motion.p
              variants={{
                hidden: { opacity: 0, y: 14 },
                visible: { opacity: 1, y: 0, transition: { ...spring.default, delay: 0.05 } },
              }}
              className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-accent"
            >
              Frontend Developer / Creative Dev
            </motion.p>

            <motion.h1
              ref={h1Ref}
              variants={{
                hidden: { opacity: 0, y: 32 },
                visible: { opacity: 1, y: 0, transition: { ...spring.slow, delay: 0.12 } },
              }}
              className="mt-4 origin-left cursor-default select-none font-brand text-[clamp(3.25rem,10.5vw,7.5rem)] font-black leading-[0.92] tracking-tighter text-text"
            >
              SH20FK
            </motion.h1>

            <motion.p
              variants={{
                hidden: { opacity: 0, y: 18 },
                visible: { opacity: 1, y: 0, transition: { ...spring.default, delay: 0.25 } },
              }}
              className="mt-6 max-w-[36ch] font-body text-base leading-relaxed text-text-dim sm:text-lg"
            >
              Собираю интерфейсы, приложения и игровые моды с живой физикой, шейдерами и точным откликом на каждое движение.
            </motion.p>

            <motion.div
              variants={{
                hidden: { opacity: 0, y: 18 },
                visible: { opacity: 1, y: 0, transition: { ...spring.default, delay: 0.38 } },
              }}
              className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4"
            >
              <SectionLink href="/work" label="Работы" primary />
              <SectionLink href="/music" label="Музыка" />
            </motion.div>
          </motion.div>

          <div className="hidden lg:col-span-4 lg:block xl:col-span-5" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
