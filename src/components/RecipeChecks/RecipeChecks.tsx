'use client';

import { AlertTriangle, Calculator, Minus, Plus, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from '@/lib/navigation';
import type { NutritionMeta } from '@/types/nutrition';
import type { SafetyReport } from '@/types/recipe';

/** What the backend's allergen and diet checks found. Shown with every recipe. */
export function SafetyPanel({ safety }: { safety?: SafetyReport | null }) {
  if (!safety) return null;
  const hasAllergies = safety.userAllergies.length > 0 || Boolean(safety.diet);
  const checks = [...safety.labelChecks, ...safety.unverified];
  const tone = safety.conflicts.length ? 'rose' : checks.length ? 'amber' : 'olive';
  const Icon = tone === 'olive' ? ShieldCheck : ShieldAlert;
  const box = {
    rose: 'border-rose-200 bg-rose-50 text-rose-900',
    amber: 'border-amber-200 bg-amber-50 text-amber-950',
    olive: 'border-olive/30 bg-olive-soft/50 text-olive-deep',
  }[tone];

  return (
    <section aria-label="Allergy and diet check" className={`mb-8 rounded-2xl border p-5 text-sm ${box}`}>
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <Icon size={18} />
        {hasAllergies
          ? `Checked for ${[...safety.userAllergies, safety.diet].filter(Boolean).join(', ').toLowerCase()}`
          : 'Allergy check'}
      </h2>
      {hasAllergies ? (
        checks.length === 0 && safety.conflicts.length === 0 ? (
          <p className="mt-1">No ingredient in this recipe matched your allergies or diet in our checks.</p>
        ) : (
          <p className="mt-1">No ingredient is a known match, but these need you to check before cooking:</p>
        )
      ) : (
        <p className="mt-1">
          You haven&apos;t saved any allergies.{' '}
          <Link to="/profile" className="font-semibold underline">Add them to your profile</Link> and every recipe will be checked for them.
        </p>
      )}

      {safety.conflicts.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 font-medium">
          {safety.conflicts.map((c) => <li key={c}>{c}</li>)}
        </ul>
      )}
      {checks.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {checks.slice(0, 12).map((c) => <li key={c}>{c}</li>)}
        </ul>
      )}
      {safety.detected.length > 0 && (
        <p className="mt-3">
          <span className="font-semibold">Contains:</span> {safety.detected.join(', ')}
        </p>
      )}
      {safety.warnings.length > 0 && !hasAllergies && (
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {safety.warnings.map((w) => <li key={w}>{w}</li>)}
        </ul>
      )}
      <p className="mt-3 flex gap-2 text-xs opacity-90">
        <AlertTriangle size={14} className="mt-0.5 shrink-0" />
        {safety.crossContactWarning}
      </p>
    </section>
  );
}

/** How the nutrition numbers were produced, and what wasn't counted. */
export function NutritionSource({ meta }: { meta?: NutritionMeta | null }) {
  const [open, setOpen] = useState(false);
  if (!meta) return null;
  const label = {
    calculated: 'Calculated from the ingredient weights',
    estimated: 'Estimated: some ingredients could not be measured or matched',
    unavailable: 'Not available: too few ingredients could be matched to food data',
  }[meta.method];
  const est = meta.modelEstimate?.calories;

  return (
    <div className="mb-8 text-xs text-ink-muted">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Calculator size={13} className="text-olive" />
        <span>{label}</span>
        {meta.sources.length > 0 && <span>· {meta.sources.join(', ')}</span>}
        {(meta.missing.length > 0 || meta.lines.length > 0) && (
          <button type="button" onClick={() => setOpen((v) => !v)} className="font-semibold text-olive-dark underline">
            {open ? 'Hide details' : 'Details'}
          </button>
        )}
      </p>
      {meta.method === 'unavailable' && est !== undefined && (
        <p className="mt-1">The recipe writer guessed about {Math.round(est)} kcal per serving. We couldn&apos;t verify it.</p>
      )}
      {open && (
        <div className="mt-2 rounded-xl border border-cream-300 bg-cream-100/60 p-3">
          {meta.missing.length > 0 && (
            <>
              <p className="font-semibold text-ink-soft">Not counted</p>
              <ul className="mb-2 list-disc pl-5">
                {meta.missing.map((m) => <li key={m.ingredient + m.reason}>{m.ingredient}: {m.reason}</li>)}
              </ul>
            </>
          )}
          <p className="font-semibold text-ink-soft">Counted</p>
          <ul className="list-disc pl-5">
            {meta.lines.filter((l) => l.counted && l.grams).map((l) => (
              <li key={l.ingredient}>
                {l.ingredient}: {Math.round(l.grams!)} g as “{l.matchedFood}”{l.reason ? ` (${l.reason})` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Change servings: the server scales every amount and recalculates nutrition. */
export function ServingsControl({ servings, busy, onChange }: { servings: number; busy: boolean; onChange: (n: number) => void }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-cream-300 bg-white px-2 py-1 text-sm">
      <button type="button" aria-label="Fewer servings" disabled={busy || servings <= 1} onClick={() => onChange(servings - 1)} className="grid h-7 w-7 place-items-center rounded-full hover:bg-cream-100 disabled:opacity-40">
        <Minus size={14} />
      </button>
      <span className="min-w-[5.5rem] text-center font-semibold text-ink">{servings} serving{servings === 1 ? '' : 's'}</span>
      <button type="button" aria-label="More servings" disabled={busy || servings >= 12} onClick={() => onChange(servings + 1)} className="grid h-7 w-7 place-items-center rounded-full hover:bg-cream-100 disabled:opacity-40">
        <Plus size={14} />
      </button>
    </div>
  );
}
