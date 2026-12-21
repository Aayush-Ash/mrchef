import type { Metadata } from 'next';
import Home from '@/views/Home';
import { DEFAULT_DESCRIPTION, SITE_NAME, buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: `${SITE_NAME} — Healthier recipes, made simple`,
    description: DEFAULT_DESCRIPTION,
    path: '/',
  }),
  title: { absolute: `${SITE_NAME} — Healthier recipes, made simple` },
};

export default function Page() {
  return <Home />;
}
