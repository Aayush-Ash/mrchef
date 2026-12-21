import type { Metadata } from 'next';
import HowItWorks from '@/views/HowItWorks';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'How It Works',
  description: 'See how LeanMenu turns any dish, ingredient list, or meal photo into a healthier recipe checked against your allergies and nutrition goals.',
  path: '/how-it-works',
});

export default function Page() {
  return <HowItWorks />;
}
