'use client';

import { ArrowRight, ShieldCheck } from 'lucide-react'
import { Link } from '@/lib/navigation'
import HomeHero from '../components/Home/HomeHero'
import WaysToStart from '../components/Home/WaysToStart'
import GoalGrid from '../components/Home/GoalGrid'
import Section from '../components/Home/Section'
import PlanTrack from '../components/Home/PlanTrack'
import BlogPreview from '../components/Home/BlogPreview'
import SiteFooter from '../components/Home/SiteFooter'
import RecipeCarousel from '../components/RecipeCarousel/RecipeCarousel'
import DietFilterChips from '../components/TrendingRecipes/DietFilterChips'
import TrendingCarousel from '../components/TrendingRecipes/TrendingCarousel'

/**
 * Home page: hero, three ways to start, goals, recent recipes, popular
 * recipes, planner strip, blog, clear CTA, footer.
 */
export default function Home() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-12 px-5 pb-16 pt-2 sm:space-y-14 sm:px-8">
      <HomeHero />
      <WaysToStart />
      <GoalGrid />
      <Section title="Continue cooking" subtitle="Recipes you viewed recently" linkTo="/history" linkLabel="See history">
        <RecipeCarousel />
      </Section>
      <Section
        title="Popular right now"
        subtitle="What people are cooking this week"
        linkTo="/history"
        linkLabel="View all"
      >
        <DietFilterChips />
        <TrendingCarousel />
      </Section>
      <PlanTrack />
      <BlogPreview />
      <section className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-olive/30 bg-olive-soft/70 p-6 sm:p-10 md:flex-row md:items-center">
        <div className="max-w-xl space-y-2">
          <p className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.14em] text-olive-dark">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Free during early access
          </p>
          <h2 className="text-[24px] font-bold leading-tight tracking-tight text-ink sm:text-[28px]">
            Ready to make tonight&apos;s meal healthier?
          </h2>
          <p className="text-[14px] leading-relaxed text-ink-soft sm:text-[15px]">
            Save your allergies once, and every recipe and meal scan is checked against them automatically.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/create"
            className="inline-flex items-center gap-2 rounded-full bg-olive-dark px-6 py-3 text-sm font-semibold text-white hover:bg-olive-deep"
          >
            Create your first recipe
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/profile"
            className="inline-flex items-center rounded-full border border-cream-300 bg-white px-5 py-3 text-sm font-semibold text-ink hover:bg-cream-100"
          >
            Set allergies
          </Link>
        </div>
      </section>
      <SiteFooter />
    </div>
  )
}
