'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';
import { CONSENT_UPDATED_EVENT, readConsent, type ConsentPreference } from '@/lib/analytics';

const GA_ID = process.env.NEXT_PUBLIC_GA_ID?.trim();
const PLAUSIBLE_DOMAIN = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN?.trim();

/**
 * Loads optional analytics scripts ONLY after explicit cookie consent.
 * Configure NEXT_PUBLIC_GA_ID and/or NEXT_PUBLIC_PLAUSIBLE_DOMAIN in Vercel.
 */
export default function AnalyticsProvider() {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const sync = (pref: ConsentPreference | null) => setAllowed(Boolean(pref?.analytics));
    sync(readConsent());

    const onUpdate = (event: Event) => {
      const detail = (event as CustomEvent<ConsentPreference>).detail;
      sync(detail ?? readConsent());
    };
    window.addEventListener(CONSENT_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(CONSENT_UPDATED_EVENT, onUpdate);
  }, []);

  if (!allowed) return null;

  return (
    <>
      {GA_ID && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', ${JSON.stringify(GA_ID)}, { anonymize_ip: true });`}
          </Script>
        </>
      )}
      {PLAUSIBLE_DOMAIN && (
        <Script
          defer
          data-domain={PLAUSIBLE_DOMAIN}
          src="https://plausible.io/js/script.js"
          strategy="afterInteractive"
        />
      )}
    </>
  );
}
