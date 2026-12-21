'use client';

import { Check, Loader2, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PROFILE_OPTIONS } from '@/components/CreateRecipeWizard/wizardData';
import { PROFILE_UPDATED } from '@/components/Sidebar/UserProfile';
import { getProfile, updateProfile } from '@/services/userFeaturesApi';
import type { UserProfile } from '@/types/user';

type Option = { value: string; label: string; sub?: string };
type Form = Pick<UserProfile, 'display_name' | 'allergies' | 'allergy_severity' | 'diet' | 'goals' | 'dislikes' | 'household_size'>;

const EMPTY: Form = { display_name: '', allergies: [], allergy_severity: 'moderate', diet: null, goals: [], dislikes: [], household_size: 2 };
const SEVERITIES: { value: Form['allergy_severity']; label: string; sub: string }[] = [
  { value: 'mild', label: 'Mild', sub: 'Discomfort only' },
  { value: 'moderate', label: 'Moderate', sub: 'Clear reaction' },
  { value: 'severe', label: 'Severe', sub: 'Anaphylaxis risk' },
];

const allergyOptions = PROFILE_OPTIONS.allergies as Option[];
const dietOptions = PROFILE_OPTIONS.diets as Option[];
const goalOptions = PROFILE_OPTIONS.goals as Option[];
const knownAllergy = (a: string) => allergyOptions.some((o) => o.value.toLowerCase() === a.toLowerCase());

/**
 * Allergies, diet and goals saved here are applied on the server to every
 * recipe, scan and swap. A recipe request can add allergies but never remove these.
 */
export default function Profile() {
  const [form, setForm] = useState<Form>(EMPTY);
  const [account, setAccount] = useState<string>('guest');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [custom, setCustom] = useState('');
  const [dislike, setDislike] = useState('');

  useEffect(() => {
    let active = true;
    getProfile().then((res) => {
      if (!active) return;
      const p = res.data as (UserProfile & { account?: string }) | undefined;
      if (res.success && p) {
        setForm({
          display_name: p.display_name ?? '',
          allergies: p.allergies ?? [],
          allergy_severity: p.allergy_severity ?? 'moderate',
          diet: p.diet ?? null,
          goals: p.goals ?? [],
          dislikes: p.dislikes ?? [],
          household_size: p.household_size ?? 2,
        });
        setAccount(p.account ?? 'guest');
      } else setStatus({ ok: false, text: res.error || 'Could not load your profile.' });
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const toggle = (key: 'allergies' | 'goals', value: string) => {
    setStatus(null);
    setForm((f) => {
      const has = f[key].some((v) => v.toLowerCase() === value.toLowerCase());
      return { ...f, [key]: has ? f[key].filter((v) => v.toLowerCase() !== value.toLowerCase()) : [...f[key], value] };
    });
  };

  const addTo = (key: 'allergies' | 'dislikes', raw: string, clear: () => void) => {
    const items = raw.split(',').map((s) => s.trim()).filter(Boolean);
    if (!items.length) return;
    setStatus(null);
    setForm((f) => ({ ...f, [key]: [...f[key], ...items.filter((i) => !f[key].some((v) => v.toLowerCase() === i.toLowerCase()))] }));
    clear();
  };

  const save = async () => {
    setSaving(true);
    setStatus(null);
    const res = await updateProfile({
      ...form,
      display_name: form.display_name?.trim() || null,
      diet: form.diet && form.diet !== 'No Preference' ? form.diet : null,
    });
    setSaving(false);
    if (res.success) window.dispatchEvent(new Event(PROFILE_UPDATED));
    setStatus(res.success ? { ok: true, text: 'Saved. Every new recipe and scan will be checked against this.' } : { ok: false, text: res.error || 'Could not save.' });
  };

  if (loading) return <div className="p-8 text-center text-ink-soft">Loading your profile...</div>;

  const customAllergies = form.allergies.filter((a) => !knownAllergy(a));

  return (
    <div className="mx-auto max-w-4xl p-6 sm:p-10">
      <h1 className="text-3xl font-semibold text-ink">Your profile</h1>
      <p className="mt-2 text-ink-soft">
        {account === 'guest'
          ? 'You are using LeanMenu as a guest on this browser. Your recipes and settings are kept for this browser only.'
          : 'Signed in. Your settings follow you to every device.'}
      </p>

      <Card title="Name" hint="Optional. Shown in the sidebar.">
        <input
          aria-label="Display name"
          value={form.display_name ?? ''}
          onChange={(e) => setForm({ ...form, display_name: e.target.value })}
          maxLength={60}
          placeholder="Your name"
          className="w-full max-w-sm rounded-xl border border-cream-300 bg-white px-3 py-2 text-sm outline-none focus:border-olive"
        />
      </Card>

      <Card
        title="Allergies and ingredients to avoid"
        hint="Always applied. Recipes that contain these are rejected and rewritten, and anything that needs a label check is flagged."
        icon={<ShieldCheck size={18} className="text-olive-dark" />}
      >
        <div className="flex flex-wrap gap-2">
          {allergyOptions.map((o) => (
            <Chip key={o.value} label={o.label} active={form.allergies.some((a) => a.toLowerCase() === o.value.toLowerCase())} onClick={() => toggle('allergies', o.value)} />
          ))}
        </div>
        <AddRow
          value={custom}
          onChange={setCustom}
          onAdd={() => addTo('allergies', custom, () => setCustom(''))}
          placeholder="Something else, e.g. coconut, cumin"
          label="Add allergy"
        />
        {customAllergies.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {customAllergies.map((a) => (
              <RemovableTag key={a} label={a} onRemove={() => toggle('allergies', a)} />
            ))}
          </div>
        )}
        {form.allergies.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-sm font-semibold text-ink">How serious are your reactions?</p>
            <div className="flex flex-wrap gap-2">
              {SEVERITIES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setForm({ ...form, allergy_severity: s.value })}
                  aria-pressed={form.allergy_severity === s.value}
                  className={`rounded-xl border px-3 py-2 text-left text-sm ${form.allergy_severity === s.value ? 'border-olive bg-olive-soft text-olive-deep' : 'border-cream-300 bg-white text-ink-soft hover:bg-cream-100'}`}
                >
                  <span className="block font-semibold">{s.label}</span>
                  <span className="block text-xs">{s.sub}</span>
                </button>
              ))}
            </div>
            {form.allergy_severity === 'severe' && (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Our checks read ingredient names, not factory processes. With a severe allergy, always read the label of every packaged item and ask about shared equipment.
              </p>
            )}
          </div>
        )}
      </Card>

      <Card title="Diet" hint="Used when a recipe request doesn't choose one.">
        <div className="flex flex-wrap gap-2">
          {dietOptions.map((o) => (
            <Chip
              key={o.value}
              label={o.label}
              active={(form.diet ?? 'No Preference') === o.value}
              onClick={() => setForm({ ...form, diet: o.value === 'No Preference' ? null : o.value })}
            />
          ))}
        </div>
      </Card>

      <Card title="Health goals" hint="Used when a recipe request doesn't pick any.">
        <div className="flex flex-wrap gap-2">
          {goalOptions.map((o) => (
            <Chip key={o.value} label={o.label} active={form.goals.includes(o.value)} onClick={() => toggle('goals', o.value)} />
          ))}
        </div>
      </Card>

      <Card title="Ingredients you don't like" hint="Not allergies. Recipes try to leave these out.">
        <AddRow value={dislike} onChange={setDislike} onAdd={() => addTo('dislikes', dislike, () => setDislike(''))} placeholder="e.g. bitter gourd" label="Add" />
        {form.dislikes.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {form.dislikes.map((d) => (
              <RemovableTag key={d} label={d} onRemove={() => setForm({ ...form, dislikes: form.dislikes.filter((x) => x !== d) })} />
            ))}
          </div>
        )}
      </Card>

      <Card title="Household size" hint="How many people you usually cook for.">
        <input
          aria-label="Household size"
          type="number"
          min={1}
          max={20}
          value={form.household_size}
          onChange={(e) => setForm({ ...form, household_size: Math.min(20, Math.max(1, Number(e.target.value) || 1)) })}
          className="w-24 rounded-xl border border-cream-300 bg-white px-3 py-2 text-sm outline-none focus:border-olive"
        />
      </Card>

      <div className="sticky bottom-20 mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-cream-300 bg-white/95 p-4 shadow-card backdrop-blur lg:bottom-4">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-olive-dark px-6 py-2.5 text-sm font-semibold text-white hover:bg-olive-deep disabled:opacity-60"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          Save profile
        </button>
        {status && <p className={`text-sm ${status.ok ? 'text-olive-dark' : 'text-rose-600'}`}>{status.text}</p>}
      </div>
    </div>
  );
}

function Card({ title, hint, icon, children }: { title: string; hint?: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-6 rounded-2xl border border-cream-300 bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
        {icon}
        {title}
      </h2>
      {hint && <p className="mb-4 mt-1 text-sm text-ink-muted">{hint}</p>}
      {children}
    </section>
  );
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${active ? 'border-olive bg-olive-soft text-olive-deep' : 'border-cream-300 bg-white text-ink-soft hover:bg-cream-100'}`}
    >
      {active && <Check size={13} className="-ml-0.5 mr-1 inline" />}
      {label}
    </button>
  );
}

function AddRow({ value, onChange, onAdd, placeholder, label }: { value: string; onChange: (v: string) => void; onAdd: () => void; placeholder: string; label: string }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onAdd();
      }}
      className="mt-4 flex max-w-md gap-2"
    >
      <input
        aria-label={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={60}
        placeholder={placeholder}
        className="min-w-0 flex-1 rounded-xl border border-cream-300 bg-white px-3 py-2 text-sm outline-none focus:border-olive"
      />
      <button type="submit" className="rounded-xl border border-cream-300 px-4 py-2 text-sm font-semibold text-ink hover:bg-cream-100">
        {label}
      </button>
    </form>
  );
}

function RemovableTag({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-cream-200 py-1 pl-3 pr-1.5 text-sm text-ink">
      {label}
      <button type="button" aria-label={`Remove ${label}`} onClick={onRemove} className="grid h-5 w-5 place-items-center rounded-full hover:bg-cream-300">
        <X size={12} />
      </button>
    </span>
  );
}
