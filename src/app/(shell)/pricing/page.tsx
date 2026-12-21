import type { Metadata } from 'next';
import Placeholder from '@/views/Placeholder';

export const metadata: Metadata = { title: 'Pricing' };

export default function Page() {
  return <Placeholder title="Pricing" message="LeanMenu is free while it's in early access." />;
}
