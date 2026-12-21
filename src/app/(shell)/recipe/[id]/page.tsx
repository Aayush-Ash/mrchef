import type { Metadata } from 'next';
import RecipeDetails from '@/views/RecipeDetails';

export const metadata: Metadata = { title: 'Recipe' };

/** The recipe is loaded in the browser from /api/recipes/:id, which checks that it belongs to you. */
export default function Page() {
  return <RecipeDetails />;
}
