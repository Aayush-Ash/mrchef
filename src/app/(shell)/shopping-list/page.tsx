import type { Metadata } from 'next';
import ShoppingList from '@/views/ShoppingList';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Shopping List',
  description: 'Organize ingredients for the week in your LeanMenu shopping list.',
  path: '/shopping-list',
  noIndex: true,
});

export default function Page() {
  return <ShoppingList />;
}
