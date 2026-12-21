'use client';

import { useState } from 'react';
import { ChelyabinskMark } from '@/components/ui/ChelyabinskMark';
import { VectorField } from '@/components/ui/VectorField';
import { motion, useReducedMotion } from 'framer-motion';
import { Pause, Play } from 'lucide-react';

const INTERESTS = ['Minecraft Modding', 'Russian Rap', 'Anime'];

const MARQUEE = [
  'Frontend',
  'Three.js',
  'GSAP',
  'React',
  'Next.js',
  'TypeScript',
  'Tailwind',
  'Flutter',
  'Minecraft Modding',
];

export function About() {
  const reduce = useReducedMotion();
  const [marqueePaused, setMarqueePaused] = useState(false);

  const reveal = (i: number) => ({
    initial: reduce ? undefined : { opacity: 0, y: 24 },
    whileInView: reduce ? undefined : { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.6, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] as const },
  });

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative w-full overflow-hidden border-t border-[rgba(184,173,158,0.08)] py-[clamp(4.5rem,9vw,8rem)]"
    >
      <div className="mx-auto w-full max-w-[75rem] px-6">
        <motion.h2
          id="about-heading"
          {...reveal(0)}
          className="font-display text-[clamp(2.4rem,7vw,5.2rem)] font-black uppercase leading-[0.88] tracking-tight text-text"
        >
          Александр
          <br />
          Саламатин
        </motion.h2>
        <motion.p {...reveal(1)} className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-accent">
          @SH20FK / Челябинск
        </motion.p>
      </div>

      <div className="relative mt-10 w-full overflow-hidden border-y border-[rgba(184,173,158,0.08)] py-4 md:mt-14 md:py-5">
        <div
          className="marquee-track flex w-max"
          style={marqueePaused ? { animationPlayState: 'paused' } : undefined}
        >
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center gap-8 pr-8 md:gap-12 md:pr-12" aria-hidden={copy === 1}>
              {MARQUEE.map((word) => (
                <span key={word} className="flex items-center gap-8 md:gap-12">
                  <span className="whitespace-nowrap font-display text-[clamp(1.05rem,2vw,1.65rem)] font-black uppercase text-text-muted">
                    {word}
                  </span>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent/70" aria-hidden="true" />
                </span>
              ))}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setMarqueePaused((p) => !p)}
          aria-label={marqueePaused ? 'Возобновить бегущую строку технологий' : 'Остановить бегущую строку технологий'}
          className="absolute right-4 top-1/2 z-10 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-full border border-[rgba(184,173,158,0.16)] bg-bg/90 px-3 py-1.5 font-mono text-[0.625rem] uppercase tracking-[0.14em] text-text-dim backdrop-blur-md transition-colors hover:border-accent/50 hover:text-text"
        >
          {marqueePaused ? (
            <>
              <Play className="h-3 w-3 text-accent" strokeWidth={1.6} aria-hidden="true" />
              <span>Пуск</span>
            </>
          ) : (
            <>
              <Pause className="h-3 w-3 text-accent" strokeWidth={1.6} aria-hidden="true" />
              <span>Пауза</span>
            </>
          )}
        </button>
      </div>

      <div className="mx-auto mt-6 w-full max-w-[75rem] px-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <motion.div {...reveal(2)} className="md:col-span-7">
            <div className="flex h-full flex-col justify-between gap-8 rounded-2xl border border-[rgba(184,173,158,0.1)] bg-surface/45 p-6 sm:p-8">
              <p className="max-w-[52ch] font-body text-base leading-relaxed text-text-dim sm:text-lg lg:text-xl">
                Привет, я Александр. Создаю сайты, приложения и игровые моды. Люблю, когда всё двигается плавно и с
                физикой: интерфейс должен отзываться на курсор, скролл и клавиши, а не просто лежать на экране.
              </p>
            </div>
          </motion.div>

          <motion.div {...reveal(3)} className="md:col-span-5">
            <div className="flex h-full flex-col justify-between gap-8 rounded-2xl border border-accent/25 bg-accent/[0.06] p-6 sm:p-8">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Статус</span>
              <div>
                <div className="font-display text-[clamp(1.75rem,3.4vw,2.75rem)] font-black uppercase leading-none text-text">
                  Доступен
                </div>
                <div className="mt-4 flex items-center gap-2.5 font-mono text-xs text-text-dim">
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
                  </span>
                  Открыт для проектов
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div {...reveal(4)} className="md:col-span-5">
            <div className="flex h-full flex-col justify-between gap-6 rounded-2xl border border-[rgba(184,173,158,0.1)] bg-surface/35 p-6 sm:p-8">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
                Вне кода
              </span>
              <div className="flex flex-col">
                {INTERESTS.map((item) => (
                  <motion.span
                    key={item}
                    whileHover={reduce ? undefined : { x: 6 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                    className="cursor-default py-2 font-display text-[clamp(1.25rem,3vw,1.5rem)] font-black uppercase leading-tight text-text transition-colors duration-300 hover:text-accent"
                  >
                    {item}
                  </motion.span>
                ))}
              </div>
            </div>
          </motion.div>

          <motion.div {...reveal(5)} className="md:col-span-7">
            <div className="relative min-h-[12.5rem] overflow-hidden rounded-2xl border border-[rgba(184,173,158,0.1)] bg-surface/40">
              <div className="pointer-events-none absolute inset-0 opacity-85">
                <VectorField spacing={26} needleLength={11} />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-45"
                style={{ background: 'radial-gradient(110% 90% at 10% 110%, var(--color-accent), transparent 70%)' }}
              />
              <ChelyabinskMark className="pointer-events-none absolute -right-2 bottom-0 hidden h-[116%] w-auto text-accent/80 sm:block lg:right-3" />
              <div className="relative z-10 flex h-full min-h-[12.5rem] flex-col justify-between gap-6 p-6 sm:p-8">
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-text-muted">Координаты</span>
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-sm text-text">55.16° N</span>
                  <span className="font-mono text-sm text-text">61.43° E</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
