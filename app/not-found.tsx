import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { AsciiSignalCanvas } from '@/components/three/AsciiSignalCanvas';

export default function NotFound() {
  return (
    <main className="relative flex min-h-[100dvh] w-full flex-col justify-center overflow-hidden bg-bg px-6 pt-20">
      <div className="pointer-events-none absolute inset-0 opacity-65">
        <AsciiSignalCanvas />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(14,12,15,0.88)_0%,rgba(14,12,15,0.58)_55%,rgba(14,12,15,0.85)_100%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-[75rem]">
        <span className="font-mono text-xs uppercase tracking-[0.22em] text-accent">
          404
        </span>
        <h1 className="mt-4 font-brand text-[clamp(3.2rem,11vw,8rem)] font-black uppercase leading-[0.9] tracking-tighter text-text">
          Страница не найдена
        </h1>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-full bg-accent px-6 py-3 font-display text-sm font-black uppercase tracking-wide text-bg transition-colors hover:bg-accent/90 active:scale-[0.98]"
          >
            На главную
            <ArrowUpRight className="h-4 w-4" strokeWidth={1.8} />
          </Link>
          <Link
            href="/work"
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[rgba(184,173,158,0.2)] bg-bg/70 px-5 py-3 font-mono text-xs uppercase tracking-[0.16em] text-text backdrop-blur-md transition-colors hover:border-accent/50 hover:text-accent"
          >
            К работам
          </Link>
        </div>
      </div>
    </main>
  );
}
