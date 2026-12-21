import type { Metadata } from 'next';
import SavedRecipes from '@/views/SavedRecipes';

export const metadata: Metadata = { title: 'Saved recipes' };

export default function Page() {
  return <SavedRecipes />;
}
