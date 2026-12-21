'use client';

import { useEffect, useState } from 'react'
import { ChevronRight, UserRound } from 'lucide-react'
import { Link } from '@/lib/navigation'
import { getProfile } from '@/services/userFeaturesApi'

export const PROFILE_UPDATED = 'leanmenu:profile-updated'

/**
 * Bottom-of-sidebar card: who you are and how many allergies are saved.
 * Opens the profile page, where allergies and diet are set.
 */
export default function UserProfile({ onNavigate }) {
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    let active = true
    const load = () =>
      getProfile().then((res) => {
        if (active && res.success && res.data) setProfile(res.data)
      })
    load()
    window.addEventListener(PROFILE_UPDATED, load)
    return () => {
      active = false
      window.removeEventListener(PROFILE_UPDATED, load)
    }
  }, [])

  const name = profile?.display_name || (profile?.account === 'supabase' ? 'Your account' : 'Guest')
  const count = profile?.allergies?.length ?? 0
  const sub = profile ? (count ? `${count} ${count === 1 ? 'allergy' : 'allergies'} saved` : 'Add your allergies') : 'Your profile'

  return (
    <Link
      to="/profile"
      onClick={onNavigate}
      className="flex w-full items-center gap-3 rounded-2xl border border-cream-300 bg-cream-100 px-3 py-2.5 text-left transition-colors hover:bg-cream-200"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-olive-soft text-olive-dark ring-1 ring-cream-300">
        <UserRound className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-bold text-ink">{name}</span>
        <span className="block truncate text-xs text-ink-muted">{sub}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={2} />
    </Link>
  )
}
