import type { Metadata } from 'next';
import History from '@/views/History';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'History',
  description: 'Reopen recipes you previously generated on LeanMenu.',
  path: '/history',
  noIndex: true,
});

export default function Page() {
  return <History />;
}
