'use client';

import { Cookie, Settings2, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { COOKIE_SETTINGS_EVENT, readConsent, saveConsent } from '@/lib/analytics';

/**
 * Accessible cookie consent banner anchored above the mobile bottom tab bar.
 * Essential cookies stay enabled (guest session cookie); analytics is opt-in.
 */
export default function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    const existing = readConsent();
    if (!existing) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- show banner after reading localStorage
      setOpen(true);
    } else {
      setAnalyticsEnabled(existing.analytics);
    }

    const onOpen = () => {
      const latest = readConsent();
      setAnalyticsEnabled(Boolean(latest?.analytics));
      setShowDetails(true);
      setOpen(true);
    };
    window.addEventListener(COOKIE_SETTINGS_EVENT, onOpen);
    return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, onOpen);
  }, []);

  if (!open) return null;

  const choose = (analytics: boolean) => {
    saveConsent(analytics);
    setAnalyticsEnabled(analytics);
    setShowDetails(false);
    setOpen(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookie preferences"
      className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-xl rounded-2xl border border-cream-300 bg-cream-100/98 p-4 shadow-lift backdrop-blur sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[420px] lg:bottom-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-olive-soft text-olive-dark">
            <Cookie className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-ink">Cookie preferences</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              We use an essential cookie to keep your guest session and recipes working. Optional analytics help us improve LeanMenu.{' '}
              <Link href="/privacy" className="font-semibold text-olive-dark underline hover:text-olive-deep">
                Privacy Policy
              </Link>
            </p>
          </div>
        </div>
        {readConsent() && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close cookie preferences"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-ink-muted hover:bg-cream-200 hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {showDetails && (
        <div className="mt-3 space-y-2 rounded-xl border border-cream-300 bg-white p-3 text-xs">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-ink">Essential cookies</p>
              <p className="text-ink-muted">Required for your session, saved recipes, and allergy profile.</p>
            </div>
            <span className="shrink-0 rounded-full bg-cream-200 px-2.5 py-0.5 font-semibold text-ink-soft">
              Always on
            </span>
          </div>
          <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-cream-200 pt-2">
            <div>
              <p className="font-semibold text-ink">Analytics</p>
              <p className="text-ink-muted">Privacy-friendly usage metrics (disabled unless accepted).</p>
            </div>
            <input
              type="checkbox"
              checked={analyticsEnabled}
              onChange={(e) => setAnalyticsEnabled(e.target.checked)}
              className="h-4 w-4 accent-olive-dark"
            />
          </label>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => choose(true)}
          className="rounded-full bg-olive-dark px-4 py-2 text-xs font-semibold text-white hover:bg-olive-deep"
        >
          Accept all
        </button>
        <button
          type="button"
          onClick={() => choose(false)}
          className="rounded-full border border-cream-300 bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-cream-200"
        >
          Essential only
        </button>
        {showDetails ? (
          <button
            type="button"
            onClick={() => choose(analyticsEnabled)}
            className="ml-auto rounded-full px-3 py-2 text-xs font-semibold text-olive-dark hover:bg-cream-200"
          >
            Save choice
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowDetails(true)}
            className="ml-auto inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-ink-soft hover:bg-cream-200 hover:text-ink"
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            Manage
          </button>
        )}
      </div>
    </div>
  );
}
