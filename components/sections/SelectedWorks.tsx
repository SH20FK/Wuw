'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { PROJECTS } from '@/lib/projects';
import { VectorField } from '@/components/ui/VectorField';
import { TechChip } from '@/components/ui/TechChip';

export function SelectedWorks() {
  const reduce = useReducedMotion();
  const [featured, ...rest] = PROJECTS;

  return (
    <section
      aria-labelledby="selected-works-heading"
      className="relative w-full border-t border-[rgba(184,173,158,0.08)] py-[clamp(4.5rem,9vw,7.5rem)]"
    >
      <div className="mx-auto w-full max-w-[75rem] px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2
            id="selected-works-heading"
            className="font-display text-[clamp(2rem,5.5vw,4rem)] font-black uppercase leading-[0.94] tracking-tight text-text"
          >
            Избранные проекты
          </h2>
          <Link
            href="/work"
            className="group inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-text-dim transition-colors hover:text-accent"
          >
            Все кейсы
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              strokeWidth={1.6}
            />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7"
          >
            <div className="group relative flex h-full min-h-[21rem] flex-col justify-between overflow-hidden rounded-2xl border border-[rgba(184,173,158,0.12)] bg-surface/55 p-6 transition-colors duration-300 hover:border-[rgba(184,173,158,0.24)] sm:p-8">
              <div className="pointer-events-none absolute inset-0 opacity-45">
                <VectorField spacing={30} needleLength={11} />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121017] via-[#121017]/65 to-transparent"
              />

              <div className="relative z-10 flex items-center justify-between gap-3">
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-accent">
                  {featured.type}
                </span>
                <span className="font-mono text-xs text-text-muted">{featured.year}</span>
              </div>

              <div className="relative z-10 mt-14">
                <h3 className="font-display text-[clamp(2rem,4vw,3.25rem)] font-black uppercase leading-none tracking-tight text-text">
                  {featured.title}
                </h3>
                <p className="mt-3 max-w-[46ch] font-body text-sm leading-relaxed text-text-dim sm:text-base">
                  {featured.summary}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-1.5">
                    {featured.tags.map((tag) => (
                      <TechChip key={tag}>{tag}</TechChip>
                    ))}
                  </div>
                  <Link
                    href={`/work#${featured.slug}`}
                    className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.16em] text-text transition-colors hover:text-accent"
                  >
                    Разбор
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 gap-4 lg:col-span-5">
            {rest.map((project, idx) => (
              <motion.div
                key={project.id}
                initial={reduce ? false : { opacity: 0, y: 24 }}
                whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: 0.08 * (idx + 1), ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[rgba(184,173,158,0.1)] bg-surface/40 p-6 transition-colors duration-300 hover:border-[rgba(184,173,158,0.22)]">
                  <div className="relative z-10 flex items-center justify-between gap-3">
                    <span className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-text-muted">
                      {project.type}
                    </span>
                    <span className="font-mono text-[0.6875rem] text-text-muted">{project.year}</span>
                  </div>

                  <div className="relative z-10 mt-6">
                    <h3 className="font-display text-2xl font-black uppercase leading-none tracking-tight text-text transition-colors group-hover:text-accent">
                      {project.title}
                    </h3>
                    <p className="mt-2.5 font-body text-sm leading-relaxed text-text-dim">
                      {project.summary}
                    </p>
                  </div>

                  <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {project.tags.slice(0, 3).map((tag) => (
                        <TechChip key={tag}>{tag}</TechChip>
                      ))}
                    </div>
                    <Link
                      href={`/work#${project.slug}`}
                      className="inline-flex items-center gap-1 font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-text-dim transition-colors hover:text-accent"
                    >
                      Детали
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
