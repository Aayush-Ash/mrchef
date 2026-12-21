'use client';

import { Check } from "lucide-react";
import clsx from "clsx";

/** Plain selectable card: icon on the left, label, and a checkbox on the right. */
export default function OptionCard({ option, selected, onSelect }) {
  const Icon = option.icon;

  return (
    <button
      type="button"
      onClick={() => onSelect(option.value)}
      aria-pressed={selected}
      className={clsx(
        "flex items-center gap-3 rounded-xl border bg-white p-3.5 text-left transition-colors",
        selected ? "border-ink ring-1 ring-ink" : "border-cream-300 hover:bg-cream-100"
      )}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cream-200 text-ink">
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold text-ink">{option.label}</span>
        <span className="mt-0.5 block text-[12px] leading-snug text-ink-muted">{option.sub}</span>
      </span>
      <span
        aria-hidden="true"
        className={clsx(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded border",
          selected ? "border-ink bg-ink text-white" : "border-ink-muted"
        )}
      >
        {selected && <Check size={13} strokeWidth={3} />}
      </span>
    </button>
  );
}
