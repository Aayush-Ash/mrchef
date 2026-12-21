import type { Metadata } from 'next';
import ScanMeal from '@/views/ScanMeal';

export const metadata: Metadata = { title: 'Scan a meal' };

export default function Page() {
  return <ScanMeal />;
}
