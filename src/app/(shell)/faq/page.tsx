import type { Metadata } from 'next';
import { FAQ_ITEMS } from '@/data/faq';
import FaqView from '@/views/Faq';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'FAQ',
  description: 'Answers to common questions about LeanMenu allergen checks, nutrition calculations, guest sessions, meal scanning, privacy, and pricing.',
  path: '/faq',
});

export default function FaqPage() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <FaqView />
    </>
  );
}
