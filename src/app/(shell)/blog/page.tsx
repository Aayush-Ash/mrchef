import type { Metadata } from 'next';
import Blog from '@/views/Blog';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Blog',
  description: 'Short, practical reads on healthy ingredient swaps, protein, fibre, millets, and realistic weekly meal prep from LeanMenu.',
  path: '/blog',
});

export default function Page() {
  return <Blog />;
}
