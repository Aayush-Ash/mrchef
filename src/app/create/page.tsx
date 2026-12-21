import type { Metadata } from 'next';
import { Suspense } from 'react';
import CreateRecipe from '@/views/CreateRecipe';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Create a Recipe',
  description: 'Build a healthier custom recipe from any dish, your fridge ingredients, leftovers, or superfoods — checked against your allergies and goals.',
  path: '/create',
});

/** Full-screen wizard, outside the sidebar shell. */
export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-cream" />}>
      <CreateRecipe />
    </Suspense>
  );
}
