import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import AnalyticsProvider from '@/components/Analytics/AnalyticsProvider';
import CookieConsent from '@/components/CookieConsent/CookieConsent';
import { SavedRecipesProvider } from '@/context/SavedRecipesContext';
import { DEFAULT_DESCRIPTION, SITE_NAME, getSiteUrl } from '@/lib/site';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: { default: `${SITE_NAME} — Healthier recipes, made simple`, template: `%s · ${SITE_NAME}` },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.svg',
    apple: '/apple-icon',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Healthier recipes, made simple`,
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — Healthier recipes, made simple`,
    description: DEFAULT_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#faf6ec',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <SavedRecipesProvider>{children}</SavedRecipesProvider>
        <CookieConsent />
        <AnalyticsProvider />
      </body>
    </html>
  );
}
