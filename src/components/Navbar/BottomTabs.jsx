'use client';

import { NavLink } from '@/lib/navigation'
import clsx from 'clsx'
import { Bookmark, Camera, Home, Menu, Plus } from 'lucide-react'

const TABS = [
  { label: 'Home', icon: Home, to: '/' },
  { label: 'Create', icon: Plus, to: '/create' },
  { label: 'Scan', icon: Camera, to: '/scan' },
  { label: 'Saved', icon: Bookmark, to: '/saved' },
]

/** Mobile bottom tab bar. "More" opens the full menu drawer. */
export default function BottomTabs({ onMore, moreOpen }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-cream-300 bg-cream-100 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {TABS.map(({ label, icon: Icon, to }) => (
        <NavLink
          key={label}
          to={to}
          end
          className={({ isActive }) =>
            clsx(
              'flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]',
              isActive ? 'font-bold text-ink' : 'text-ink-muted',
            )
          }
        >
          <Icon className="h-5 w-5" strokeWidth={2} />
          {label}
        </NavLink>
      ))}
      <button
        type="button"
        onClick={onMore}
        aria-expanded={moreOpen}
        aria-controls="mobile-sidebar"
        className={clsx(
          'flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]',
          moreOpen ? 'font-bold text-ink' : 'text-ink-muted',
        )}
      >
        <Menu className="h-5 w-5" strokeWidth={2} />
        More
      </button>
    </nav>
  )
}
