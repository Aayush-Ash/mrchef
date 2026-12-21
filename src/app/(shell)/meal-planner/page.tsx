import type { Metadata } from 'next';
import MealPlanner from '@/views/MealPlanner';

export const metadata: Metadata = { title: 'Meal planner' };

export default function Page() {
  return <MealPlanner />;
}
