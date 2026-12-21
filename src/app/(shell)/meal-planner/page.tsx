import type { Metadata } from 'next';
import MealPlanner from '@/views/MealPlanner';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Meal Planner',
  description: 'Schedule your saved healthier recipes across the week.',
  path: '/meal-planner',
  noIndex: true,
});

export default function Page() {
  return <MealPlanner />;
}
