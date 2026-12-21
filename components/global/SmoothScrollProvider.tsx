'use client';

import { ReactNode, useEffect } from 'react';
import Lenis from 'lenis';
import Tempus from 'tempus';
import useScrollStore from '@/store/useScrollStore';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function SmoothScrollProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    });

    const setVelocity = useScrollStore.getState().setVelocity;
    let currentVelocity = 0;
    let publishedVelocity = 0;

    lenis.on('scroll', (e: { velocity: number }) => {
      ScrollTrigger.update();
      const computedVelocity = Math.min(Math.abs(e.velocity) / 30, 2.0);
      if (computedVelocity > currentVelocity) {
        currentVelocity = computedVelocity;
      }
    });

    gsap.ticker.remove(gsap.updateRoot);
    gsap.ticker.lagSmoothing(0);

    const removeLenis = Tempus.add(
      ({ time }) => {
        lenis.raf(time);
        currentVelocity += (0.0 - currentVelocity) * 0.08;
        if (currentVelocity < 0.001) {
          currentVelocity = 0.0;
        }
        if (Math.abs(currentVelocity - publishedVelocity) > 0.002) {
          publishedVelocity = currentVelocity;
          setVelocity(currentVelocity);
        }
      },
      { order: -1, label: 'lenis-scroll' }
    );

    const removeGsap = Tempus.add(
      ({ time }) => {
        gsap.updateRoot(time / 1000);
      },
      { order: 0, label: 'gsap-root' }
    );

    return () => {
      removeLenis?.();
      removeGsap?.();
      lenis.destroy();
      gsap.ticker.add(gsap.updateRoot);
    };
  }, []);

  return <>{children}</>;
}
