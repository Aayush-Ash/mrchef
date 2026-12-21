import Link from 'next/link';
import { ArrowLeft, Leaf, Sparkles } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-cream px-6 py-16 text-center">
      <div className="max-w-md rounded-3xl border border-cream-300 bg-cream-100 p-8 shadow-card sm:p-10">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-olive-soft text-olive-dark">
          <Leaf className="h-7 w-7" aria-hidden="true" />
        </span>
        <p className="type-eyebrow mt-5">Error 404</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Page not found</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          We couldn&apos;t find the page you were looking for. It may have been moved or doesn&apos;t exist.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-olive-dark px-5 py-2.5 text-sm font-semibold text-white hover:bg-olive-deep"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Go home
          </Link>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 rounded-full border border-cream-300 bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-cream-200"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Create a recipe
          </Link>
        </div>
      </div>
    </main>
  );
}
