/** Telemetry for every AI call (generation_usage): provider, model, latency, outcome. No prompts or keys. */
import { newId, nowIso, type Store } from '@/lib/db';

export interface UsageEvent {
  task: 'recipe' | 'swap' | 'scan' | 'chat' | 'image';
  provider: string;
  model: string;
  attempt: number;
  ok: boolean;
  /** Why an attempt was rejected or failed (schema, allergen conflict, provider error). */
  outcome: string;
  latency_ms: number;
  used_fallback?: boolean;
  input_tokens?: number | null;
  output_tokens?: number | null;
}

export async function recordUsage(store: Store, userId: string, e: UsageEvent): Promise<void> {
  try {
    await store.insert('generation_usage', {
      id: newId(),
      user_id: userId,
      created_at: nowIso(),
      ...e,
      used_fallback: e.used_fallback ?? false,
      input_tokens: e.input_tokens ?? null,
      output_tokens: e.output_tokens ?? null,
      outcome: e.outcome.slice(0, 300),
    });
  } catch (err) {
    // Telemetry must never break a request.
    console.warn('[usage] could not record', (err as Error).message);
  }
}
