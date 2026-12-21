import type { Metadata } from 'next';
import ShoppingList from '@/views/ShoppingList';

export const metadata: Metadata = { title: 'Shopping list' };

export default function Page() {
  return <ShoppingList />;
}
