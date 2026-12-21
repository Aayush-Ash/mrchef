import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { SavedRecipesProvider } from '@/context/SavedRecipesContext';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'LeanMenu — Healthier recipes, made simple', template: '%s · LeanMenu' },
  description:
    'Tell LeanMenu what you feel like eating. It writes a healthier recipe, checks it against your allergies and diet, and works out the nutrition from real ingredient weights.',
  icons: { icon: '/favicon.svg' },
};

export const viewport: Viewport = { themeColor: '#f7f3ea' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <SavedRecipesProvider>{children}</SavedRecipesProvider>
      </body>
    </html>
  );
}
