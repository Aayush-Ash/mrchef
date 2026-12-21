'use client';

import { Link } from '@/lib/navigation'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** Small promo strip that points to the planner, shopping list and nutrition. */
export default function PlanTrack() {
  return (
    <section className="flex flex-col gap-6 rounded-xl border border-cream-300 bg-white p-6 sm:p-8 lg:flex-row lg:items-center">
      <div className="flex-1 space-y-3">
        <p className="type-eyebrow-muted">Plan &amp; track</p>
        <h2 className="text-[22px] font-bold tracking-tight text-ink">Plan your week in a few clicks</h2>
        <p className="max-w-md text-[14px] leading-relaxed text-ink-soft">
          Drop recipes into your meal planner, get one shopping list for the week, and see your nutrition add up.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link to="/meal-planner" className="rounded-xl bg-olive-dark px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-olive-deep">
            Open meal planner
          </Link>
          <Link to="/shopping-list" className="rounded-xl border border-cream-300 px-5 py-2.5 text-[14px] font-semibold text-ink hover:bg-cream-100">
            Shopping list
          </Link>
        </div>
      </div>
      <div className="grid flex-1 grid-cols-7 gap-1.5" aria-hidden="true">
        {DAYS.map((d, i) => (
          <div key={d} className="space-y-1.5">
            <p className="text-center text-[11px] font-semibold text-ink-soft">{d}</p>
            <div className="h-8 rounded-md bg-cream-200" />
            <div className={'h-8 rounded-md ' + (i % 3 === 1 ? 'border border-dashed border-cream-300' : 'bg-cream-200')} />
            <div className="h-8 rounded-md bg-cream-200" />
          </div>
        ))}
      </div>
    </section>
  )
}
