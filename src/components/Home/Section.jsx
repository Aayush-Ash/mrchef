'use client';

import { Link } from '@/lib/navigation'
import { ChevronRight } from 'lucide-react'

/** Shared heading row used by every home section. */
export default function Section({ title, subtitle, linkTo, linkLabel, children }) {
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-bold tracking-tight text-ink">{title}</h2>
          {subtitle && <p className="mt-1 text-[14px] text-ink-soft">{subtitle}</p>}
        </div>
        {linkTo && (
          <Link to={linkTo} className="flex items-center gap-1 text-[13px] font-medium text-ink-soft hover:text-ink">
            {linkLabel}
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}
