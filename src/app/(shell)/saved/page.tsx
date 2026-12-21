import type { Metadata } from 'next';
import SavedRecipes from '@/views/SavedRecipes';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Saved Recipes',
  description: 'View and manage every healthier recipe you have bookmarked on LeanMenu.',
  path: '/saved',
  noIndex: true,
});

export default function Page() {
  return <SavedRecipes />;
}
