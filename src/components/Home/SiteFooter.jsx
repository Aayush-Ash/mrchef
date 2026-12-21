'use client';

import { Leaf } from 'lucide-react';
import { openCookieSettings } from '@/lib/analytics';
import { Link } from '@/lib/navigation';

const COLUMNS = [
  ['Product', [['Create recipe', '/create'], ['Scan a meal', '/scan'], ['Meal planner', '/meal-planner'], ['Shopping list', '/shopping-list']]],
  ['Learn', [['How it works', '/how-it-works'], ['Blog', '/blog'], ['Pricing', '/pricing'], ['FAQ', '/faq']]],
  ['Legal', [['Privacy policy', '/privacy'], ['Terms of service', '/terms']]],
];

export default function SiteFooter() {
  return (
    <footer className="space-y-8 border-t border-cream-300 pt-8 text-[13px] text-ink-soft">
      <div className="flex flex-wrap gap-8 sm:gap-10">
        <div className="min-w-48 flex-[2] space-y-2">
          <p className="flex items-center gap-2 font-bold text-ink">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-olive-soft text-olive-dark">
              <Leaf className="h-4 w-4" aria-hidden="true" />
            </span>
            LeanMenu
          </p>
          <p className="max-w-xs leading-relaxed">
            Healthier versions of the food you love, checked against your allergies with real nutrition math.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-[3] flex-wrap gap-8 sm:gap-10">
          {COLUMNS.map(([heading, links]) => (
            <div key={heading} className="min-w-28 flex-1 space-y-2">
              <p className="font-bold text-ink">{heading}</p>
              {links.map(([label, to]) => (
                <Link key={label} to={to} className="block py-0.5 hover:text-ink hover:underline">
                  {label}
                </Link>
              ))}
              {heading === 'Legal' && (
                <button
                  type="button"
                  onClick={openCookieSettings}
                  className="block py-0.5 text-left hover:text-ink hover:underline"
                >
                  Cookie settings
                </button>
              )}
            </div>
          ))}
        </nav>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cream-200 pt-5 text-[12px] text-ink-muted">
        <p>&copy; {new Date().getFullYear()} LeanMenu. All rights reserved.</p>
        <p>Not medical advice — always verify packaged ingredient labels.</p>
      </div>
    </footer>
  );
}
