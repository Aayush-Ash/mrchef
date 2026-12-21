import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'LeanMenu — Healthier recipes, made simple',
    short_name: 'LeanMenu',
    description:
      'Healthier AI recipes checked against your allergies and diet, with nutrition calculated from real ingredient weights.',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf6ec',
    theme_color: '#3a441c',
    icons: [
      {
        src: '/favicon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
