'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, useMotionValueEvent, useScroll } from 'framer-motion';
import NumberFlow, { NumberFlowGroup } from '@number-flow/react';
import { spring } from '@/lib/animations';
import { useEffect, useState } from 'react';

const LINKS = [
  { name: 'About', href: '/#about' },
  { name: 'Work', href: '/work' },
  { name: 'Music', href: '/music' },
  { name: 'Contact', href: '/contact' },
];

function getYekaterinburgParts(): { hours: number; minutes: number } | null {
  try {
    const parts = new Intl.DateTimeFormat('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZone: 'Asia/Yekaterinburg',
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === 'hour')?.value);
    const m = Number(parts.find((p) => p.type === 'minute')?.value);
    if (Number.isFinite(h) && Number.isFinite(m)) return { hours: h, minutes: m };
  } catch {
    return null;
  }
  return null;
}

export function NavBar() {
  const pathname = usePathname();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [clock, setClock] = useState<{ hours: number; minutes: number } | null>(null);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const next = latest > 40;
    setScrolled((prev) => (prev === next ? prev : next));
  });

  useEffect(() => {
    const update = () => setClock(getYekaterinburgParts());
    update();
    const id = window.setInterval(update, 15_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,backdrop-filter] duration-500 ease-out ${
        scrolled
          ? 'border-[rgba(184,173,158,0.08)] bg-[rgba(14,12,15,0.78)] backdrop-blur-xl'
          : 'border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[75rem] items-center justify-between gap-4 px-6 sm:h-[4.25rem]">
        <Link
          href="/"
          aria-label="SH20FK, на главную"
          className="shrink-0 font-brand text-[0.8125rem] font-black tracking-tight text-accent transition-opacity hover:opacity-85"
        >
          [SH20FK]
        </Link>

        <nav aria-label="Основная навигация">
          <ul className="flex items-center gap-4 sm:gap-7">
            {LINKS.map((link) => {
              const active =
                pathname === link.href || (pathname === '/' && link.href === '/#about' && scrolled);

              return (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    className={`relative inline-flex items-baseline gap-1.5 whitespace-nowrap font-body text-[0.8125rem] leading-none transition-colors duration-300 ${
                      active ? 'text-accent' : 'text-text-dim hover:text-text'
                    }`}
                  >
                    <span>{link.name}</span>
                    {active && (
                      <motion.span
                        layoutId="nav-underline"
                        className="absolute -bottom-[0.4375rem] left-0 right-0 h-px bg-accent"
                        transition={spring.snappy}
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="hidden items-center gap-2 font-mono text-[0.6875rem] tracking-[0.14em] text-text-muted sm:flex">
          <span className="uppercase">Челябинск</span>
          <span className="h-3 w-px bg-[rgba(184,173,158,0.18)]" aria-hidden="true" />
          <span
            className="inline-flex items-center text-text-dim tabular-nums"
            aria-label={
              clock
                ? `Местное время в Челябинске: ${String(clock.hours).padStart(2, '0')}:${String(clock.minutes).padStart(2, '0')}`
                : undefined
            }
          >
            {clock ? (
              <NumberFlowGroup>
                <NumberFlow value={clock.hours} format={{ minimumIntegerDigits: 2 }} />
                <span className="mx-0.5 text-text-muted">:</span>
                <NumberFlow value={clock.minutes} format={{ minimumIntegerDigits: 2 }} />
              </NumberFlowGroup>
            ) : (
              '--:--'
            )}
          </span>
        </div>
      </div>
    </header>
  );
}
