'use client';

import { Loader2, MessageCircle, Send } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { askNutrition } from '@/services/userFeaturesApi';

type Turn = { role: 'user' | 'assistant'; content: string; note?: string | null };

const STARTERS = ['Is paneer good for weight loss?', 'High-protein vegetarian breakfasts?', 'How much fiber should I eat a day?'];

/** Ask the nutrition assistant. It knows the saved allergies and diet, and gives general guidance only. */
export default function NutritionChat() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const send = async (question: string) => {
    const q = question.trim();
    if (!q || busy) return;
    const next: Turn[] = [...turns, { role: 'user', content: q }];
    setTurns(next);
    setText('');
    setBusy(true);
    setError('');
    const res = await askNutrition(next.slice(-10).map(({ role, content }) => ({ role, content })));
    setBusy(false);
    const data = res.data as { reply?: string; note?: string | null } | undefined;
    if (res.success && data?.reply) {
      setTurns([...next, { role: 'assistant', content: data.reply, note: data.note }]);
    } else {
      setError(res.error || 'No answer right now. Please try again.');
    }
    requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(text);
  };

  return (
    <section className="flex min-h-[420px] flex-col rounded-2xl border border-cream-200 bg-white p-6 shadow-sm">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-ink">
        <MessageCircle size={18} className="text-olive" /> Ask about nutrition
      </h2>
      <p className="mt-1 text-xs text-ink-muted">Answers use your saved allergies and diet. General guidance, not medical advice.</p>

      <div ref={listRef} className="mt-4 flex-1 space-y-3 overflow-y-auto" aria-live="polite">
        {turns.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {STARTERS.map((s) => (
              <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-cream-300 px-3 py-1.5 text-xs text-ink-soft hover:bg-cream-100">
                {s}
              </button>
            ))}
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} className={t.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${t.role === 'user' ? 'bg-olive-dark text-white' : 'bg-cream-100 text-ink'}`}>
              {t.content}
              {t.note && <p className="mt-2 border-t border-cream-300 pt-2 text-xs text-ink-muted">{t.note}</p>}
            </div>
          </div>
        ))}
        {busy && (
          <p className="flex items-center gap-2 text-xs text-ink-muted">
            <Loader2 size={14} className="animate-spin" /> Thinking…
          </p>
        )}
        {error && <p className="text-xs text-rose-600">{error}</p>}
      </div>

      <form onSubmit={onSubmit} className="mt-4 flex gap-2">
        <label htmlFor="nutrition-q" className="sr-only">Your question</label>
        <input
          id="nutrition-q"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          placeholder="Ask a food or nutrition question"
          className="min-w-0 flex-1 rounded-full border border-cream-300 px-4 py-2.5 text-sm outline-none focus:border-olive"
        />
        <button type="submit" disabled={busy || !text.trim()} aria-label="Send" className="grid h-10 w-10 place-items-center rounded-full bg-olive-dark text-white disabled:opacity-50">
          <Send size={16} />
        </button>
      </form>
    </section>
  );
}
