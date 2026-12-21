import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Pricing',
  description: 'LeanMenu is free while in early access — generate allergy-checked healthier recipes, scan meals, and plan your week at no cost.',
  path: '/pricing',
});

const INCLUDED = [
  'Unlimited healthier recipe generation',
  'Server-side allergy & diet checks',
  'Real ingredient-weight nutrition math',
  'Meal photo scanner & nutrition log',
  'Weekly meal planner & shopping list',
  'PDF recipe export & saved bookmarks',
];

export default function Page() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-10 px-5 pb-20 pt-10 sm:px-8">
      <header className="space-y-3 text-center">
        <p className="type-eyebrow">Pricing</p>
        <h1 className="text-[32px] font-bold leading-tight tracking-tight text-ink sm:text-[42px]">
          Free while in early access
        </h1>
        <p className="mx-auto max-w-xl text-[15px] leading-relaxed text-ink-soft">
          Start cooking healthier right away — no credit card required, and no account needed to try every feature.
        </p>
      </header>

      <section className="mx-auto max-w-lg rounded-3xl border border-olive/40 bg-cream-100 p-7 shadow-card sm:p-9">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-olive-soft px-3 py-1 text-xs font-semibold text-olive-deep">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Early Access
          </span>
          <p className="text-3xl font-bold text-ink">
            $0 <span className="text-sm font-normal text-ink-muted">/ month</span>
          </p>
        </div>

        <ul className="mt-6 space-y-3 text-sm text-ink-soft">
          {INCLUDED.map((item) => (
            <li key={item} className="flex items-center gap-2.5">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-olive-soft text-olive-dark">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/create"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-olive-dark px-6 py-3 text-sm font-semibold text-white hover:bg-olive-deep"
          >
            Start cooking free
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/faq"
            className="inline-flex items-center justify-center rounded-full border border-cream-300 bg-white px-6 py-3 text-sm font-semibold text-ink hover:bg-cream-200"
          >
            Read FAQ
          </Link>
        </div>
      </section>
    </div>
  );
}
