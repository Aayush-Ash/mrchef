import type { Metadata } from 'next';
import RecipeDetails from '@/views/RecipeDetails';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Recipe',
  description: 'View your personalized, allergy-checked LeanMenu recipe with ingredient swaps and calculated nutrition.',
  path: '/recipe',
  noIndex: true,
});

/** The recipe is loaded in the browser from /api/recipes/:id, which checks that it belongs to you. */
export default function Page() {
  return <RecipeDetails />;
}
