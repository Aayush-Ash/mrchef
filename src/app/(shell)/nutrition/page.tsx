import type { Metadata } from 'next';
import Nutrition from '@/views/Nutrition';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Nutrition',
  description: 'Track daily calories, protein, fat, and fiber from logged meals and ask the LeanMenu nutrition assistant.',
  path: '/nutrition',
  noIndex: true,
});

export default function Page() {
  return <Nutrition />;
}
