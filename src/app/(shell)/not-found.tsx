import Link from 'next/link';
import { ArrowLeft, Leaf, Sparkles } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto grid min-h-[65vh] max-w-3xl place-items-center px-5 py-16 text-center sm:px-8">
      <div className="w-full max-w-md rounded-3xl border border-cream-300 bg-cream-100 p-8 shadow-card sm:p-10">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-olive-soft text-olive-dark">
          <Leaf className="h-7 w-7" aria-hidden="true" />
        </span>
        <p className="type-eyebrow mt-5">Error 404</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Page not found</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          That page doesn&apos;t exist. Use the menu or jump back to cooking below.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-olive-dark px-5 py-2.5 text-sm font-semibold text-white hover:bg-olive-deep"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back home
          </Link>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 rounded-full border border-cream-300 bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-cream-200"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Create recipe
          </Link>
        </div>
      </div>
    </div>
  );
}
