/** Nutrition chat (POST /api/nutrition/chat). Profile-aware, general guidance only. */
import 'server-only';
import type { Store } from '@/lib/db';
import { NUTRITION_SYSTEM } from '@/modules/ai/prompts';
import type { ChatTurn } from '@/modules/ai/providers/types';
import { runWithFallback } from '@/modules/ai/router';
import { recordUsage } from '@/modules/ai/usage';
import { getProfile } from '@/modules/users/profile.service';

const MEDICAL = /\b(diabet|insulin|kidney|renal|pregnan|breastfeed|medication|medicine|pill|blood pressure|hypertension|cholesterol|eating disorder|anorexi|bulimi|allerg(y|ic) reaction|anaphyla|symptom|disease|cancer|heart attack|stroke|diagnos)/i;

export const MEDICAL_NOTE = 'This is general information, not medical advice. Please check with a doctor or registered dietitian for your situation.';

export async function answerNutritionQuestion(store: Store, userId: string, messages: ChatTurn[]) {
  const profile = await getProfile(store, userId);
  const started = Date.now();
  const routed = await runWithFallback((p) => p.answerNutritionQuery({ system: NUTRITION_SYSTEM(profile), messages }));
  await recordUsage(store, userId, {
    task: 'chat', provider: routed.provider.name, model: routed.provider.model, attempt: 1, ok: true, outcome: 'ok',
    latency_ms: Date.now() - started, used_fallback: routed.usedFallback,
  });
  const last = messages.filter((m) => m.role === 'user').at(-1)?.content ?? '';
  return {
    reply: routed.result,
    note: MEDICAL.test(last) ? MEDICAL_NOTE : null,
    provider: routed.provider.name,
  };
}
