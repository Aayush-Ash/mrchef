'use client';

import { Leaf } from 'lucide-react'
import { Link } from '@/lib/navigation'

const COLUMNS = [
  ['Product', [['Create recipe', '/create'], ['Scan a meal', '/scan'], ['Meal planner', '/meal-planner']]],
  ['Learn', [['How it works', '/how-it-works'], ['Blog', '/blog'], ['Pricing', '/pricing']]],
]

export default function SiteFooter() {
  return (
    <footer className="flex flex-wrap gap-10 border-t border-cream-300 pt-8 text-[13px] text-ink-soft">
      <div className="min-w-48 flex-[2] space-y-2">
        <p className="flex items-center gap-2 font-bold text-ink">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-olive-soft text-olive-dark">
            <Leaf className="h-4 w-4" />
          </span>
          LeanMenu
        </p>
        <p>Healthier versions of the food you love.</p>
      </div>
      {COLUMNS.map(([heading, links]) => (
        <div key={heading} className="min-w-28 flex-1 space-y-2">
          <p className="font-bold text-ink">{heading}</p>
          {links.map(([label, to]) => (
            <Link key={label} to={to} className="block hover:text-ink">
              {label}
            </Link>
          ))}
        </div>
      ))}
    </footer>
  )
}
