'use client';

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
 * Home page, laid out as in the approved wireframes: hero, three ways to
 * start, goals, recent recipes, popular recipes, planner strip, blog, footer.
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
      <SiteFooter />
    </div>
  )
}
