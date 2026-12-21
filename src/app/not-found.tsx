import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-cream px-6 text-center">
      <div>
        <h1 className="text-3xl font-semibold text-ink">Page not found</h1>
        <p className="mt-2 text-ink-muted">That page doesn&apos;t exist.</p>
        <Link href="/" className="mt-6 inline-block rounded-full bg-olive-dark px-5 py-2 text-sm font-semibold text-white">
          Go home
        </Link>
      </div>
    </main>
  );
}
