'use client';

import { Link } from '@/lib/navigation'
import { Plus } from 'lucide-react'

/** Primary "New recipe" button at the top of the sidebar. */
export default function NewRecipeButton({ onNavigate }) {
  return (
    <Link
      to="/create"
      onClick={onNavigate}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-olive-dark px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-olive-deep"
    >
      <Plus className="h-4 w-4" strokeWidth={2.5} />
      New recipe
    </Link>
  )
}
