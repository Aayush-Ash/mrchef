'use client';

import { useRef, useState } from 'react'
import { Link, useNavigate } from '@/lib/navigation'
import { Camera, Search, Sparkles } from 'lucide-react'

function greetingForHour(hour) {
  if (hour < 5) return 'Good night'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

const SUGGESTIONS = ['Butter chicken', 'Masala oats', 'Veg biryani']

/** Plain hero: one headline, one search box, a few quick starts. */
export default function HomeHero() {
  const navigate = useNavigate()
  const [dish, setDish] = useState('')
  const [diet, setDiet] = useState('veg')
  const [error, setError] = useState('')
  const fileRef = useRef(null)

  const start = (name) => {
    const value = (name ?? dish).trim()
    if (!value) {
      setError('Enter a dish name or pick a quick suggestion below.')
      return
    }
    setError('')
    navigate('/create', { state: { dish: value, dietPreference: diet } })
  }

  const onFile = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) navigate('/scan', { state: { file } })
  }

  return (
    <section className="rounded-2xl border border-cream-300 bg-cream-100 px-6 py-8 sm:px-10 sm:py-12">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-3 py-1 text-[12px] font-semibold text-ink-soft">
        <Sparkles className="h-3 w-3" />
        {greetingForHour(new Date().getHours())}. Healthy recipes, made for you
      </p>
      <h1 className="mt-4 max-w-2xl text-[30px] font-bold leading-tight tracking-tight text-ink sm:text-[40px]">
        What do you want to cook today?
      </h1>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-soft sm:text-[16px]">
        Type any dish and we&apos;ll make a healthier version that fits your goals, allergies and the time you have.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          start()
        }}
        className="mt-6 flex max-w-2xl flex-col gap-3 sm:flex-row"
      >
        <label className="flex h-12 flex-1 items-center gap-2 rounded-xl border border-cream-300 bg-white px-4 focus-within:border-olive">
          <Search className="h-4.5 w-4.5 shrink-0 text-ink-muted" />
          <input
            value={dish}
            onChange={(e) => {
              setDish(e.target.value)
              if (error) setError('')
            }}
            placeholder="e.g. Paneer tikka, pasta salad, dosa"
            aria-label="Dish name"
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? 'hero-dish-error' : undefined}
            maxLength={120}
            className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none focus-visible:outline-none placeholder:text-ink-muted"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            aria-label="Scan a meal photo"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-muted hover:bg-cream-100 hover:text-ink"
          >
            <Camera className="h-4.5 w-4.5" />
          </button>
        </label>
        <button
          type="submit"
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-olive-dark px-6 text-[15px] font-semibold text-white hover:bg-olive-deep"
        >
          <Sparkles className="h-4 w-4" />
          Generate recipe
        </button>
      </form>
      {error && (
        <p id="hero-dish-error" role="alert" className="mt-2 text-[13px] font-medium text-rose-600">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-ink-soft">Diet:</span>
        {[
          ['veg', 'Veg'],
          ['nonveg', 'Non-veg'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setDiet(value)}
            aria-pressed={diet === value}
            className={
              'rounded-full border px-3.5 py-1.5 font-medium ' +
              (diet === value
                ? 'border-olive-dark bg-olive-dark text-white'
                : 'border-cream-300 bg-white text-ink-soft hover:bg-cream-100')
            }
          >
            {label}
          </button>
        ))}
        <span className="ml-2 text-ink-soft">Try:</span>
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => start(s)}
            className="rounded-full border border-cream-300 bg-white px-3.5 py-1.5 text-ink-soft hover:bg-cream-100"
          >
            {s}
          </button>
        ))}
      </div>

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
      <Link to="/scan" className="sr-only">
        Scan a meal
      </Link>
    </section>
  )
}
