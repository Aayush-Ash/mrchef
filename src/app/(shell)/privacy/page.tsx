import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { buildPageMetadata } from '@/lib/site';

export const metadata: Metadata = buildPageMetadata({
  title: 'Privacy Policy',
  description: 'How LeanMenu collects, uses, stores, and protects your recipes, allergy settings, meal photos, and cookie preferences.',
  path: '/privacy',
});

export default function PrivacyPage() {
  return (
    <article className="mx-auto w-full max-w-3xl space-y-8 px-5 pb-20 pt-8 sm:px-8">
      <header className="space-y-3 border-b border-cream-300 pb-6">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-olive-soft px-3 py-1 text-[12px] font-semibold text-olive-dark">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Legal
        </p>
        <h1 className="text-[32px] font-bold leading-tight tracking-tight text-ink sm:text-[40px]">
          Privacy Policy
        </h1>
        <p className="text-sm text-ink-muted">Last updated: December 21, 2026</p>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          LeanMenu is built to help you cook healthier food while keeping your personal data minimal and transparent. This policy explains what we collect, why we collect it, and the choices you have.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">1. Information we store</h2>
        <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-ink-soft">
          <li>
            <strong>Session identifier:</strong> When you use LeanMenu as a guest, we set a signed, HTTP-only session cookie so your saved recipes, meal plans, shopping list, and allergy settings stay tied to your browser.
          </li>
          <li>
            <strong>Profile preferences:</strong> Optional display name, allergies, allergy severity, diet preference, health goals, disliked ingredients, and household size that you choose to save in your profile.
          </li>
          <li>
            <strong>Kitchen content:</strong> Recipes you generate or bookmark, meal planner entries, shopping list items, and nutrition log entries.
          </li>
          <li>
            <strong>Meal photos:</strong> Photos you upload to the meal scanner are processed to identify the dish and estimate nutrition. They are not made public.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">2. How we use AI and third-party services</h2>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          To generate recipes, answer nutrition questions, or analyze meal photos, LeanMenu sends the relevant prompt (and, when relevant, your saved dietary preferences and allergies) to the server-configured AI provider (such as Google Gemini or NVIDIA Nemotron). API keys remain strictly on the server and are never exposed to the browser.
        </p>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          Where configured, nutrition lookups may query the USDA FoodData Central database using ingredient names only. Hosting and infrastructure may process standard server logs (such as IP address, timestamp, and request path) to keep the service reliable and secure.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">3. Cookies and analytics</h2>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          We use one essential session cookie so the app works properly. Optional analytics cookies are strictly off by default and only load if you choose <strong>Accept all</strong> (or enable analytics) in the cookie preferences banner. You can change your choice anytime using the <strong>Cookie settings</strong> link in the footer.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">4. Data retention and your choices</h2>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          You can update or clear your profile preferences, saved recipes, meal plans, shopping list items, and nutrition logs directly inside the app at any time. Clearing your browser cookies ends a guest session and disconnects your browser from that guest profile.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">5. Allergy and health data note</h2>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          Please avoid entering sensitive medical records or personally identifiable information beyond what is needed to tailor recipes. LeanMenu checks recipes against the ingredient names and rules you provide, but it is not a medical service. See our{' '}
          <Link href="/terms" className="font-semibold text-olive-dark underline hover:text-olive-deep">
            Terms of Service
          </Link>{' '}
          for full details.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-ink">6. Children&apos;s privacy</h2>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          LeanMenu is intended for a general audience and is not directed to children under 13. If you believe a child has submitted personal data, please contact us so we can remove it.
        </p>
      </section>

      <section className="rounded-2xl border border-cream-300 bg-cream-100 p-5 text-[14px] leading-relaxed text-ink-soft">
        <p className="font-semibold text-ink">Questions or data requests?</p>
        <p className="mt-1">
          Reach out to the LeanMenu team at{' '}
          <a href="mailto:privacy@leanmenu.app" className="font-semibold text-olive-dark underline hover:text-olive-deep">
            privacy@leanmenu.app
          </a>{' '}
          (replace with your live support email before launch).
        </p>
      </section>
    </article>
  );
}
