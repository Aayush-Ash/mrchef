'use client';

import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from '@/lib/navigation';
import { Bell, Menu, Search, ShieldCheck } from 'lucide-react';

/**
 * Simple top bar: sidebar toggle (desktop only), a search box that starts a
 * new recipe, and a notices popover with allergy & early-access reminders.
 */
export default function Navbar({
  onMenuClick,
  menuOpen = false,
  menuControls = 'app-sidebar',
  menuButtonRef,
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [noticesOpen, setNoticesOpen] = useState(false);
  const noticesRef = useRef(null);

  useEffect(() => {
    if (!noticesOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setNoticesOpen(false);
    };
    const onClick = (e) => {
      if (noticesRef.current && !noticesRef.current.contains(e.target)) {
        setNoticesOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [noticesOpen]);

  const submit = (e) => {
    e.preventDefault();
    const dish = query.trim();
    if (!dish) return;
    navigate('/create', { state: { dish } });
    setQuery('');
  };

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
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      <div className="flex-1 lg:hidden">
        <Link to="/" className="text-[18px] font-bold tracking-tight text-ink">
          LeanMenu
        </Link>
      </div>

      <form onSubmit={submit} className="ml-auto hidden w-full max-w-sm sm:block">
        <label className="flex h-10 items-center gap-2 rounded-lg border border-cream-300 px-3 text-ink-muted focus-within:border-olive">
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={120}
            placeholder="Search a dish to make healthier…"
            aria-label="Search a dish"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none focus-visible:outline-none placeholder:text-ink-muted"
          />
        </label>
      </form>

      <div className="relative" ref={noticesRef}>
        <button
          type="button"
          onClick={() => setNoticesOpen((open) => !open)}
          aria-label="Updates and reminders"
          aria-expanded={noticesOpen}
          aria-haspopup="dialog"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-cream-300 text-ink-soft hover:bg-cream-100"
        >
          <Bell className="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        {noticesOpen && (
          <div
            role="dialog"
            aria-label="Updates and reminders"
            className="absolute right-0 top-12 z-40 w-72 rounded-2xl border border-cream-300 bg-white p-4 shadow-lift"
          >
            <p className="text-sm font-bold text-ink">Updates</p>
            <div className="mt-3 space-y-3 text-xs leading-relaxed text-ink-soft">
              <div className="flex items-start gap-2.5 rounded-xl bg-cream-100 p-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-olive-dark" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-ink">Allergy checks active</p>
                  <p className="mt-0.5">
                    Add your allergies in{' '}
                    <Link
                      to="/profile"
                      onClick={() => setNoticesOpen(false)}
                      className="font-semibold text-olive-dark underline"
                    >
                      Profile
                    </Link>{' '}
                    so every recipe and scan checks them automatically.
                  </p>
                </div>
              </div>
              <p className="px-1 text-ink-muted">
                LeanMenu is free during early access.{' '}
                <Link
                  to="/faq"
                  onClick={() => setNoticesOpen(false)}
                  className="font-semibold text-ink hover:underline"
                >
                  Read FAQ
                </Link>
              </p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
