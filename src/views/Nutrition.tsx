'use client';

import { Camera, Droplet, Dumbbell, Flame, Trash2, Wheat, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import NutritionChat from '@/components/Nutrition/NutritionChat';
import { useNavigate } from '@/lib/navigation';
import { getNutritionLog, removeNutritionLog } from '@/services/userFeaturesApi';
import type { NutritionLogEntry } from '@/types/nutrition';

const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

const METHOD_LABEL: Record<NutritionLogEntry['method'], string> = {
  calculated: 'calculated',
  estimated: 'estimate',
  unavailable: 'not available',
};

/**
 * Calorie tracking plus the nutrition assistant. Meals are added from the
 * Scan page ("Log calories to today"), so there is one place to upload a photo.
 */
export default function Nutrition() {
  const navigate = useNavigate();
  const [log, setLog] = useState<NutritionLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await getNutritionLog();
    if (res.success && Array.isArray(res.data)) {
      setLog(res.data as NutritionLogEntry[]);
      setError('');
    } else setError(res.error || 'Could not load your log.');
    setLoading(false);
  }, []);

  useEffect(() => {
    // Initial fetch after mount; the server render shows the loading state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const remove = async (id: string) => {
    setLog((l) => l.filter((e) => e.id !== id));
    const res = await removeNutritionLog(id);
    if (!res.success) void load();
  };

  const today = useMemo(() => log.filter((e) => isSameDay(new Date(e.logged_at), new Date())), [log]);
  const totals = today.reduce(
    (t, e) => ({
      calories: t.calories + (e.calories ?? 0),
      protein: t.protein + (e.protein ?? 0),
      fats: t.fats + (e.fats ?? 0),
      fiber: t.fiber + (e.fiber ?? 0),
    }),
    { calories: 0, protein: 0, fats: 0, fiber: 0 },
  );

  return (
    <div className="mx-auto max-w-5xl p-6 sm:p-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-olive-dark">Nutrition</h1>
          <p className="mt-1 text-sm text-ink-soft">Calories from the meals you scanned and logged today, and answers to your food questions.</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/scan')}
          className="inline-flex items-center gap-2 rounded-full bg-olive-dark px-5 py-2.5 text-sm font-semibold text-white hover:bg-olive-deep"
        >
          <Camera size={16} /> Scan a meal
        </button>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile icon={Flame} color="text-amber" label="Calories today" value={`${Math.round(totals.calories)} kcal`} />
        <Tile icon={Dumbbell} color="text-blue-500" label="Protein" value={`${Math.round(totals.protein)} g`} />
        <Tile icon={Droplet} color="text-orange-500" label="Fat" value={`${Math.round(totals.fats)} g`} />
        <Tile icon={Wheat} color="text-emerald-600" label="Fiber" value={`${Math.round(totals.fiber)} g`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section className="rounded-2xl border border-cream-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-semibold text-ink">Logged meals</h2>
          {error && <p className="mb-3 text-sm text-rose-600">{error}</p>}
          {loading ? (
            <p className="text-sm text-ink-muted">Loading…</p>
          ) : log.length === 0 ? (
            <p className="text-sm text-ink-soft">
              Nothing logged yet. Scan a meal and tap <strong>Log calories to today</strong>.
            </p>
          ) : (
            <ul className="divide-y divide-cream-200">
              {log.slice(0, 30).map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{e.dish_name}</span>
                    <span className="text-xs text-ink-muted">
                      {new Date(e.logged_at).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}
                      {' · '}P {e.protein ?? '—'} g · F {e.fats ?? '—'} g · Fiber {e.fiber ?? '—'} g · {METHOD_LABEL[e.method]}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="font-semibold text-olive">{e.calories ?? '—'} kcal</span>
                    <button type="button" onClick={() => remove(e.id)} aria-label={`Remove ${e.dish_name}`} className="text-ink-muted hover:text-red-500">
                      <Trash2 size={15} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <NutritionChat />
      </div>
    </div>
  );
}

function Tile({ icon: Icon, color, label, value }: { icon: LucideIcon; color: string; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-cream-100 p-4">
      <Icon className={`h-5 w-5 ${color}`} />
      <p className="mt-2 text-xl font-bold text-ink">{value}</p>
      <p className="text-xs uppercase tracking-wide text-ink-muted">{label}</p>
    </div>
  );
}
