import type { Metadata } from 'next';

export const SITE_NAME = 'LeanMenu';
export const DEFAULT_DESCRIPTION =
  'Tell LeanMenu what you feel like eating. It writes a healthier recipe, checks it against your allergies and diet, and works out the nutrition from real ingredient weights.';

/**
 * Resolves the canonical public origin for metadata, sitemaps, and robots.txt.
 * Set NEXT_PUBLIC_SITE_URL in Vercel to your custom domain once connected.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, '');

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) return `https://${vercelProd.replace(/\/$/, '')}`;

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl.replace(/\/$/, '')}`;

  return 'http://localhost:3000';
}

type PageMetadataInput = {
  title: string;
  description: string;
  path: string;
  /** Set true for personal/authenticated/dynamic utility pages. */
  noIndex?: boolean;
  type?: 'website' | 'article';
  image?: string;
};

/** Builds consistent page metadata with canonical URL, OG, and Twitter tags. */
export function buildPageMetadata({
  title,
  description,
  path,
  noIndex = false,
  type = 'website',
  image,
}: PageMetadataInput): Metadata {
  const canonical = path.startsWith('/') ? path : `/${path}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type,
      siteName: SITE_NAME,
      title: `${title} · ${SITE_NAME}`,
      description,
      url: canonical,
      ...(image ? { images: [{ url: image, alt: title }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} · ${SITE_NAME}`,
      description,
      ...(image ? { images: [image] } : {}),
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
