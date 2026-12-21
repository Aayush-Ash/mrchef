/**
 * Consent-gated client analytics helpers.
 * No third-party scripts load and no events fire unless the user has
 * explicitly opted in to analytics cookies via the consent banner.
 */

export const CONSENT_STORAGE_KEY = 'leanmenu_cookie_consent';
export const CONSENT_UPDATED_EVENT = 'leanmenu:consent-updated';
export const COOKIE_SETTINGS_EVENT = 'leanmenu:open-cookie-settings';

export type ConsentPreference = {
  essential: true;
  analytics: boolean;
  updatedAt: string;
};

export function readConsent(): ConsentPreference | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentPreference>;
    if (typeof parsed.analytics !== 'boolean') return null;
    return {
      essential: true,
      analytics: parsed.analytics,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveConsent(analytics: boolean): ConsentPreference {
  const value: ConsentPreference = {
    essential: true,
    analytics,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(value));
    } catch {
      // Storage may be unavailable in restricted browsing modes.
    }
    window.dispatchEvent(new CustomEvent(CONSENT_UPDATED_EVENT, { detail: value }));
  }
  return value;
}

export function openCookieSettings() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT));
  }
}

type GtagFn = (...args: unknown[]) => void;

export function trackEvent(name: string, params?: Record<string, string | number | boolean>) {
  if (typeof window === 'undefined') return;
  const consent = readConsent();
  if (!consent?.analytics) return;

  const w = window as unknown as { gtag?: GtagFn; plausible?: (event: string, opts?: { props?: Record<string, string | number | boolean> }) => void };
  if (typeof w.gtag === 'function') {
    w.gtag('event', name, params ?? {});
  }
  if (typeof w.plausible === 'function') {
    w.plausible(name, params ? { props: params } : undefined);
  }
}
