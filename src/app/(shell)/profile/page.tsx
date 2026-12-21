import type { Metadata } from 'next';
import Profile from '@/views/Profile';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Your Profile',
  description: 'Manage your saved allergies, diet preference, health goals, disliked ingredients, and household size.',
  path: '/profile',
  noIndex: true,
});

export default function Page() {
  return <Profile />;
}
