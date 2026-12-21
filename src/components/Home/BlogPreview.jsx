'use client';

import { Link } from '@/lib/navigation'
import Section from './Section'
import { blogPosts } from '../../data/blog'

export default function BlogPreview() {
  return (
    <Section title="From the blog" linkTo="/blog" linkLabel="All articles">
      <div className="grid gap-5 md:grid-cols-3">
        {blogPosts.slice(0, 3).map((post) => (
          <Link key={post.slug} to={`/blog/${post.slug}`} className="group flex flex-col gap-3">
            <img
              src={post.coverImage}
              alt={post.title}
              loading="lazy"
              decoding="async"
              className="aspect-video w-full rounded-xl border border-cream-300 object-cover"
            />
            <span className="w-fit rounded-full bg-cream-200 px-2.5 py-0.5 text-[11px] font-semibold text-ink-soft">
              {post.category}
            </span>
            <span className="text-[15px] font-semibold leading-snug text-ink group-hover:underline">{post.title}</span>
            <span className="text-[12px] text-ink-muted">{post.readTime}</span>
          </Link>
        ))}
      </div>
    </Section>
  )
}
