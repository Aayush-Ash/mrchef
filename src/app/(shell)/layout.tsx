import { Suspense } from 'react';
import AppLayout from '@/layout/AppLayout';

/**
 * The sidebar + top bar shell. It reads the current path (for active links),
 * which isn't known while a /recipe/[id] page is prerendered, so it sits in a
 * Suspense boundary with a plain skeleton as the fallback.
 */
export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AppLayout>{children}</AppLayout>
    </Suspense>
  );
}

function ShellSkeleton() {
  return (
    <div className="min-h-screen bg-cream">
      <div className="fixed inset-y-0 left-0 hidden w-72 border-r border-cream-300 bg-cream-100 lg:block" />
      <div className="lg:ml-72">
        <div className="h-16 border-b border-cream-300 bg-cream" />
        <div className="mx-auto max-w-6xl p-6 sm:p-10">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-cream-200" />
          <div className="mt-4 h-40 animate-pulse rounded-2xl bg-cream-200" />
        </div>
      </div>
    </div>
  );
}
