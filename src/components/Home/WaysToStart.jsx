'use client';

import { Link } from '@/lib/navigation'
import { Camera, ChevronRight, Clock, ShoppingBasket } from 'lucide-react'
import Section from './Section'

const WAYS = [
  {
    icon: ShoppingBasket,
    title: 'Ingredients I have',
    text: "Add what's in your fridge and get a recipe built around it.",
    cta: 'Add ingredients',
    to: '/create',
    state: { mode: 'ingredients' },
  },
  {
    icon: Clock,
    title: "What's left: 10-minute meal",
    text: 'Use only your leftovers plus salt, oil and basic spices.',
    cta: 'Make it quick',
    to: '/create',
    state: { mode: 'leftovers' },
  },
  {
    icon: Camera,
    title: 'Scan a meal',
    text: 'Snap any plate to see its nutrition and get a healthier version.',
    cta: 'Open scanner',
    to: '/scan',
  },
]

export default function WaysToStart() {
  return (
    <Section title="Three ways to start">
      <div className="grid gap-4 md:grid-cols-3">
        {WAYS.map(({ icon: Icon, title, text, cta, to, state }) => (
          <Link
            key={title}
            to={to}
            state={state}
            className="flex flex-col gap-3 rounded-xl border border-cream-300 bg-white p-5 transition-colors hover:bg-cream-100"
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-cream-200 text-ink">
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-[16px] font-semibold text-ink">{title}</span>
            <span className="text-[13px] leading-relaxed text-ink-soft">{text}</span>
            <span className="mt-auto flex items-center gap-1 pt-1 text-[13px] font-semibold text-ink">
              {cta}
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ))}
      </div>
    </Section>
  )
}
