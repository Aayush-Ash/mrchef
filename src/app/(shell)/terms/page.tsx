import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Terms of Service',
  description: 'Terms and conditions for using LeanMenu, including allergy safety disclaimers, AI-generated recipe guidance, and acceptable use.',
  path: '/terms',
});

export default function TermsPage() {
  return (
    <article className="mx-auto w-full max-w-3xl space-y-8 px-5 pb-20 pt-8 sm:px-8">
      <header className="space-y-3 border-b border-cream-300 pb-6">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-olive-soft px-3 py-1 text-[12px] font-semibold text-olive-dark">
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          Legal
        </p>
        <h1 className="text-[32px] font-bold leading-tight tracking-tight text-ink sm:text-[40px]">
          Terms of Service
        </h1>
        <p className="text-sm text-ink-muted">Last updated: December 21, 2026</p>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          By accessing or using LeanMenu, you agree to these terms. Please read them carefully — especially the allergy and nutrition disclaimer below.
        </p>
      </header>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-[14px] leading-relaxed text-amber-950">
        <p className="font-bold">Important allergy &amp; medical disclaimer</p>
        <p className="mt-1">
          LeanMenu uses AI to draft recipes and estimate meal scans, and runs automated rules against ingredient names. It is for informational and culinary inspiration only — <strong>not medical, dietary, or clinical advice</strong>. Automated checks cannot detect factory cross-contamination, unlisted ingredients, or brand-specific formulations. If you have a severe allergy, medical condition, or therapeutic diet, always verify every packaged ingredient label and consult a qualified healthcare professional.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">1. Using LeanMenu</h2>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          You may use LeanMenu for personal, non-commercial cooking and meal planning. You agree not to misuse the service, attempt to bypass rate limits or security controls, scrape content in bulk, or upload unlawful or harmful material.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">2. Nutrition calculations and AI output</h2>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          We calculate nutrition from ingredient weights where matched, and clearly label estimates when an ingredient cannot be precisely measured or matched (for example, in photo scans). Because real-world produce, cooking methods, and brands vary, all nutrition figures should be treated as helpful estimates rather than lab measurements.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">3. Availability and early access</h2>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          LeanMenu is currently offered in early access and may change, pause, or update features over time. We aim to keep the app fast and reliable, but we cannot guarantee uninterrupted availability or permanent storage for guest browser sessions.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">4. Intellectual property</h2>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          The LeanMenu name, design, software, and editorial blog articles belong to LeanMenu. You are welcome to cook, save, and export your generated recipes for personal use.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">5. Limitation of liability</h2>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          To the fullest extent permitted by law, LeanMenu is provided &ldquo;as is&rdquo; without warranties of any kind. LeanMenu is not liable for indirect or consequential damages, allergic reactions, food safety issues, or reliance on AI-generated content or nutrition estimates.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">6. Changes and privacy</h2>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          We may update these terms as the product evolves. Continued use of LeanMenu after updates constitutes acceptance. For details on how data is handled, read our{' '}
          <Link href="/privacy" className="font-semibold text-olive-dark underline hover:text-olive-deep">
            Privacy Policy
          </Link>
          .
        </p>
      </section>

      <section className="rounded-2xl border border-cream-300 bg-cream-100 p-5 text-[14px] leading-relaxed text-ink-soft">
        <p className="font-semibold text-ink">Contact</p>
        <p className="mt-1">
          Questions about these terms? Email{' '}
          <a href="mailto:hello@leanmenu.app" className="font-semibold text-olive-dark underline hover:text-olive-deep">
            hello@leanmenu.app
          </a>{' '}
          (replace with your live support email before launch).
        </p>
      </section>
    </article>
  );
}
