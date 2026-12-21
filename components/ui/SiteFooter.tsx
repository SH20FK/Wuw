'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Radio } from 'lucide-react';
import useMusicStore from '@/store/useMusicStore';
import { ScrambleText } from '@/components/ui/ScrambleText';

const FOOTER_LINKS = [
  { label: 'Главная', href: '/' },
  { label: 'Работы', href: '/work' },
  { label: 'Музыка', href: '/music' },
  { label: 'Контакты', href: '/contact' },
];

export function SiteFooter() {
  const pathname = usePathname();
  const nowPlaying = useMusicStore((s) => s.nowPlaying);

  if (pathname?.startsWith('/stand')) return null;

  const isContact = pathname === '/contact';

  return (
    <footer className="relative w-full border-t border-[rgba(184,173,158,0.1)] bg-bg">
      <div className="mx-auto flex w-full max-w-[75rem] flex-col gap-10 px-6 pb-24 pt-14 md:pt-16">
        {!isContact && (
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-[clamp(1.75rem,4.5vw,3.4rem)] font-black uppercase leading-[0.96] tracking-tight text-text">
                Есть задача?
              </h2>
              <p className="mt-3 max-w-[46ch] font-body text-sm leading-relaxed text-text-dim">
                Отвечаю обычно в тот же день. Можно написать через форму на сайте или напрямую в Telegram.
              </p>
            </div>

            <Link
              href="/contact"
              className="group inline-flex shrink-0 items-center gap-3 self-start whitespace-nowrap rounded-full border border-accent/40 bg-accent px-6 py-3 font-display text-sm font-black uppercase tracking-wide text-bg transition-all duration-300 hover:bg-accent/90 active:scale-[0.98] sm:self-end"
            >
              <ScrambleText text="Написать" durationMs={260} />
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                strokeWidth={1.8}
              />
            </Link>
          </div>
        )}

        <div className="flex flex-col gap-6 border-t border-[rgba(184,173,158,0.08)] pt-7 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {FOOTER_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`font-mono text-xs uppercase tracking-[0.16em] transition-colors ${
                  pathname === item.href ? 'text-accent' : 'text-text-dim hover:text-text'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {nowPlaying && (
              <Link
                href="/music"
                className="inline-flex max-w-[16rem] items-center gap-2 rounded-full border border-[rgba(184,173,158,0.12)] bg-surface/60 px-3 py-1.5 font-mono text-[0.6875rem] text-text-dim transition-colors hover:border-accent/40 hover:text-text"
              >
                <Radio
                  className={`h-3 w-3 shrink-0 ${nowPlaying.isPlaying ? 'text-accent' : 'text-text-muted'}`}
                  strokeWidth={1.5}
                />
                <span className="truncate">{nowPlaying.name}</span>
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[0.6875rem] text-text-muted">
          <span>SH20FK / Александр Саламатин</span>
          <a
            href="https://github.com/SH20FK"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-text-dim transition-colors hover:text-accent"
          >
            GitHub
            <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
          </a>
        </div>
      </div>
    </footer>
  );
}
