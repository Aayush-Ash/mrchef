import type { Metadata } from 'next';
import { Suspense } from 'react';
import CreateRecipe from '@/views/CreateRecipe';

export const metadata: Metadata = { title: 'Create a recipe' };

/** Full-screen wizard, outside the sidebar shell. */
export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-cream" />}>
      <CreateRecipe />
    </Suspense>
  );
}
