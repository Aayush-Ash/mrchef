import { describe, expect, it } from 'vitest';
import { blogPosts } from '@/data/blog';
import { FAQ_ITEMS } from '@/data/faq';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import manifest from '@/app/manifest';
import { buildPageMetadata, getSiteUrl } from '@/lib/site';

describe('launch readiness', () => {
  it('generates robots.txt disallowing private routes and referencing sitemap', () => {
    const data = robots();
    expect(data.sitemap).toBe(`${getSiteUrl()}/sitemap.xml`);
    const rules = Array.isArray(data.rules) ? data.rules : [data.rules];
    const disallow = rules[0]?.disallow ?? [];
    expect(disallow).toContain('/api/');
    expect(disallow).toContain('/profile');
    expect(disallow).toContain('/saved');
  });

  it('generates sitemap.xml containing core public routes and every blog post', () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    const base = getSiteUrl();
    for (const path of ['/', '/create', '/scan', '/how-it-works', '/blog', '/pricing', '/faq', '/privacy', '/terms']) {
      expect(urls).toContain(`${base}${path}`);
    }
    for (const post of blogPosts) {
      expect(urls).toContain(`${base}/blog/${post.slug}`);
    }
  });

  it('generates web app manifest with brand colors and svg icon', () => {
    const m = manifest();
    expect(m.name).toContain('LeanMenu');
    expect(m.start_url).toBe('/');
    expect(m.icons?.[0]?.src).toBe('/favicon.svg');
  });

  it('builds page metadata with canonical URL, OG, Twitter, and optional noIndex', () => {
    const meta = buildPageMetadata({
      title: 'Test Page',
      description: 'Test description',
      path: '/test-page',
      noIndex: true,
    });
    expect(meta.title).toBe('Test Page');
    expect(meta.alternates?.canonical).toBe('/test-page');
    expect(meta.openGraph?.title).toContain('LeanMenu');
    expect(meta.twitter && 'card' in meta.twitter ? meta.twitter.card : null).toBe('summary_large_image');
    expect(meta.robots).toEqual({ index: false, follow: false });
  });

  it('ships non-empty FAQ items for structured data and page rendering', () => {
    expect(FAQ_ITEMS.length).toBeGreaterThanOrEqual(6);
    for (const item of FAQ_ITEMS) {
      expect(item.q.trim().length).toBeGreaterThan(5);
      expect(item.a.trim().length).toBeGreaterThan(15);
    }
  });
});
