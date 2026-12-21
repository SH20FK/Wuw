'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { PROJECTS } from '@/lib/projects';
import { TechChip } from '@/components/ui/TechChip';
import { ScrambleText } from '@/components/ui/ScrambleText';
import { spring } from '@/lib/animations';

export default function WorkPage() {
  const reduce = useReducedMotion();

  return (
    <main className="relative flex min-h-[100dvh] w-full flex-col overflow-hidden bg-bg pb-20 pt-28 md:pt-36">
      <div className="pointer-events-none absolute left-1/3 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/[0.03] blur-[130px]" />

      <div className="relative z-10 mx-auto w-full max-w-[75rem] px-6">
        <div className="max-w-[54ch]">
          <h1 className="font-display text-[clamp(2.5rem,7vw,5.2rem)] font-black uppercase leading-[0.92] tracking-tight text-text">
            Работы и кейсы
          </h1>
          <p className="mt-5 font-body text-base leading-relaxed text-text-dim sm:text-lg">
            Мобильные приложения, игровые моды и веб-интерфейсы, где важны живая физика, чистый рендер и скорость отклика.
          </p>
        </div>

        <div className="mt-14 border-t border-[rgba(184,173,158,0.1)]">
          {PROJECTS.map((project, index) => (
            <motion.article
              key={project.id}
              id={project.slug}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...spring.default, delay: 0.05 + index * 0.08 }}
              className="group grid gap-6 border-b border-[rgba(184,173,158,0.1)] py-10 transition-colors duration-300 hover:bg-surface/25 md:grid-cols-12 md:gap-8 md:px-4 md:py-14"
            >
              <div className="md:col-span-7">
                <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.16em] text-text-muted">
                  <span className="text-accent">{project.year}</span>
                  <span>{project.type}</span>
                  <span>{project.status}</span>
                </div>

                <h2 className="mt-3 font-display text-[clamp(2.1rem,5.5vw,4.6rem)] font-black uppercase leading-[0.96] tracking-tight text-text transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-2 group-hover:text-accent">
                  <ScrambleText text={project.title} durationMs={260} />
                </h2>

                <div className="mt-5 flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <TechChip key={tag}>{tag}</TechChip>
                  ))}
                </div>
              </div>

              <div className="flex flex-col justify-between gap-5 md:col-span-5">
                <div>
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-text-muted">
                    {project.role}
                  </span>
                  <p className="mt-3 font-body text-sm leading-relaxed text-text-dim sm:text-base">
                    {project.summary}
                  </p>
                </div>

                {project.href && (
                  <Link
                    href={project.href}
                    className="inline-flex items-center gap-2 self-start font-mono text-xs uppercase tracking-[0.16em] text-accent transition-opacity hover:opacity-80"
                  >
                    {project.hrefLabel || 'Открыть'}
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </Link>
                )}
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </main>
  );
}
