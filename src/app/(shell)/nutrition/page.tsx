import type { Metadata } from 'next';
import Nutrition from '@/views/Nutrition';

export const metadata: Metadata = { title: 'Nutrition' };

export default function Page() {
  return <Nutrition />;
}
