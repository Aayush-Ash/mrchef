'use client';

import { useState } from 'react'
import { useNavigate } from '@/lib/navigation'
import { Bell, Menu, Search } from 'lucide-react'

/**
 * Simple top bar: sidebar toggle (desktop only), a search box that starts a
 * new recipe, and a notifications button.
 */
export default function Navbar({
  onMenuClick,
  menuOpen = false,
  menuControls = 'app-sidebar',
  menuButtonRef,
}) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const submit = (e) => {
    e.preventDefault()
    const dish = query.trim()
    if (!dish) return
    navigate('/create', { state: { dish } })
    setQuery('')
  }

  return (
    <header className="flex items-center gap-3 px-5 py-4 sm:px-8">
      <button
        type="button"
        ref={menuButtonRef}
        onClick={onMenuClick}
        aria-label={menuOpen ? 'Hide menu' : 'Show menu'}
        aria-expanded={menuOpen}
        aria-controls={menuControls}
        className="hidden h-10 w-10 shrink-0 place-items-center rounded-lg border border-cream-300 text-ink-soft hover:bg-cream-100 lg:grid"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex-1 lg:hidden">
        <span className="text-[18px] font-bold tracking-tight text-ink">LeanMenu</span>
      </div>

      <form onSubmit={submit} className="ml-auto hidden w-full max-w-sm sm:block">
        <label className="flex h-10 items-center gap-2 rounded-lg border border-cream-300 px-3 text-ink-muted focus-within:border-olive">
          <Search className="h-4 w-4 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a dish to make healthier…"
            aria-label="Search a dish"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-muted"
          />
        </label>
      </form>

      <button
        type="button"
        aria-label="Notifications"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-cream-300 text-ink-soft hover:bg-cream-100"
      >
        <Bell className="h-4.5 w-4.5" />
      </button>
    </header>
  )
}
