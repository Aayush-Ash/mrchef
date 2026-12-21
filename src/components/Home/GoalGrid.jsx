'use client';

import { useNavigate } from '@/lib/navigation'
import { Droplet, Dumbbell, Flame, HeartPulse, Leaf, Smile } from 'lucide-react'
import Section from './Section'

const GOALS = [
  { label: 'High Protein', icon: Dumbbell },
  { label: 'Low Calorie', icon: Flame },
  { label: 'Diabetes Friendly', icon: Droplet },
  { label: 'Heart Healthy', icon: HeartPulse },
  { label: 'Plant Based', icon: Leaf },
  { label: 'Kids Friendly', icon: Smile },
]

export default function GoalGrid() {
  const navigate = useNavigate()
  return (
    <Section title="Browse by health goal" linkTo="/create" linkLabel="All goals">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {GOALS.map(({ label, icon: Icon }) => (
          <button
            key={label}
            type="button"
            onClick={() => navigate('/create', { state: { presetGoals: [label] } })}
            className="flex flex-col items-center gap-2.5 rounded-xl border border-cream-300 bg-white px-3 py-4 text-center text-[13px] font-semibold text-ink transition-colors hover:bg-cream-100"
          >
            <span className="grid h-11 w-11 place-items-center rounded-full bg-cream-200">
              <Icon className="h-5 w-5" />
            </span>
            {label}
          </button>
        ))}
      </div>
    </Section>
  )
}
