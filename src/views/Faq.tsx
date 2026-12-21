'use client';

import { ChevronDown, ArrowRight } from 'lucide-react';
import { FAQ_ITEMS } from '@/data/faq';
import { Link } from '@/lib/navigation';

export default function FaqView() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-10 px-5 pb-20 pt-8 sm:px-8">
      <header className="space-y-3 text-center">
        <p className="type-eyebrow">FAQ</p>
        <h1 className="text-[32px] font-bold leading-tight tracking-tight text-ink sm:text-[42px]">
          Frequently asked questions
        </h1>
        <p className="mx-auto max-w-xl text-[15px] leading-relaxed text-ink-soft">
          Quick answers on allergy checks, nutrition math, privacy, and how LeanMenu works.
        </p>
      </header>

      <div className="space-y-3">
        {FAQ_ITEMS.map(({ q, a }) => (
          <details
            key={q}
            className="group rounded-2xl border border-cream-300 bg-white open:bg-cream-100/70 open:shadow-soft"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold text-ink marker:hidden sm:text-[16px]">
              <span>{q}</span>
              <ChevronDown
                className="h-4.5 w-4.5 shrink-0 text-ink-muted transition-transform duration-200 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="border-t border-cream-200 px-5 pb-5 pt-3 text-[14px] leading-relaxed text-ink-soft sm:text-[15px]">
              {a}
            </div>
          </details>
        ))}
      </div>

      <section className="flex flex-col items-center gap-4 rounded-3xl border border-cream-300 bg-cream-100 px-6 py-10 text-center">
        <h2 className="text-[22px] font-bold tracking-tight text-ink">
          Ready to try it in your kitchen?
        </h2>
        <p className="max-w-md text-sm text-ink-soft">
          Generate your first healthier recipe in under a minute, tailored to your goals and allergies.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            to="/create"
            className="inline-flex items-center gap-2 rounded-full bg-olive-dark px-6 py-2.5 text-sm font-semibold text-white hover:bg-olive-deep"
          >
            Create a recipe
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 rounded-full border border-cream-300 bg-white px-6 py-2.5 text-sm font-semibold text-ink hover:bg-cream-200"
          >
            Set allergy preferences
          </Link>
        </div>
      </section>
    </div>
  );
}
