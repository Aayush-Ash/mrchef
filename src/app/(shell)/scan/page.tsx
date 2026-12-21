import type { Metadata } from 'next';
import ScanMeal from '@/views/ScanMeal';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Scan a Meal',
  description: 'Snap or upload a meal photo to identify the dish, estimate calories and macros, log it to today, and generate a healthier version.',
  path: '/scan',
});

export default function Page() {
  return <ScanMeal />;
}
