'use client';

import { Leaf } from 'lucide-react'
import { Link } from '@/lib/navigation'

/** LeanMenu logo: a small leaf mark plus a plain wordmark. */
export default function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 select-none">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-olive-soft text-olive-dark">
        <Leaf className="h-4.5 w-4.5" strokeWidth={2} />
      </span>
      <span className="text-[19px] font-bold tracking-tight text-ink">LeanMenu</span>
    </Link>
  )
}
