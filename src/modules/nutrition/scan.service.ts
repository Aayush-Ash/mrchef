/**
 * Meal scan: the model identifies the dish and its ingredients (from a photo
 * or a typed name); calories and macros are then calculated by the backend
 * from those amounts, and the meal is checked against the user's allergies.
 */
import 'server-only';
import { z } from 'zod';
import type { Store } from '@/lib/db';
import { unprocessable } from '@/lib/errors';
import { SCAN_SYSTEM, scanByNamePrompt } from '@/modules/ai/prompts';
import { runWithFallback } from '@/modules/ai/router';
import { recordUsage } from '@/modules/ai/usage';
import { assessRecipeSafety } from '@/modules/allergies/allergen.service';
import { normaliseIngredients } from '@/modules/ingredients/ingredient-normaliser';
import { getProfile } from '@/modules/users/profile.service';
import { computeNutrition, displayStrings, modelEstimateFrom } from './nutrition.service';

const ScanOutSchema = z.object({
  dish_name: z.string().trim().min(1),
  confidence: z.coerce.number().min(0).max(100).optional(),
  category: z.string().optional(),
  cuisine: z.string().optional(),
  servings: z.coerce.number().min(1).max(12).optional(),
  calories: z.union([z.number(), z.string()]).optional(),
  ingredients: z
    .array(z.object({ name: z.string().trim().min(1), amount: z.union([z.number(), z.string()]).nullable().optional(), unit: z.string().optional(), qty: z.string().optional() }))
    .min(1),
});

export async function scanMeal(store: Store, userId: string, input: { image?: string; mimeType?: string; dishName?: string }) {
  const started = Date.now();
  const image = input.image ? { data: input.image.replace(/^data:[^;]+;base64,/, ''), mimeType: input.mimeType ?? 'image/jpeg' } : undefined;
  const prompt = image
    ? input.dishName
      ? `The user says this is "${input.dishName.slice(0, 80)}". Identify the serving in the photo.`
      : 'Identify the meal in this photo.'
    : scanByNamePrompt(input.dishName!);

  const routed = await runWithFallback(
    (p) => p.generateJson({ system: SCAN_SYSTEM, prompt, image, timeoutMs: 45000 }),
    { needsVision: Boolean(image) },
  );
  const parsed = ScanOutSchema.safeParse(routed.result.data);
  await recordUsage(store, userId, {
    task: 'scan', provider: routed.result.provider, model: routed.result.model, attempt: 1, ok: parsed.success,
    outcome: parsed.success ? 'ok' : 'schema', latency_ms: Date.now() - started, used_fallback: routed.usedFallback,
  });
  if (!parsed.success) throw unprocessable("We couldn't read that meal. Try another photo or type the dish name.");

  const out = parsed.data;
  const ingredients = normaliseIngredients(out.ingredients.map((i) => ({ name: i.name, amount: i.amount ?? null, unit: i.unit ?? '', quantity: i.qty })));
  const servings = Math.max(1, Math.round(out.servings ?? 1));
  const nutrition = await computeNutrition(ingredients, servings, modelEstimateFrom(out as unknown as Record<string, unknown>));
  const shown = displayStrings(nutrition);
  const profile = await getProfile(store, userId);
  const safety = assessRecipeSafety({ ingredients, allergies: profile.allergies, diet: profile.diet });

  return {
    dish_name: out.dish_name,
    confidence: Math.round(out.confidence ?? 0),
    category: out.category ?? '',
    cuisine: out.cuisine ?? '',
    calories: shown.calories ?? 0,
    protein: shown.protein,
    fats: shown.fats,
    fiber: shown.fiber,
    sugar: shown.sugar,
    carbohydrates: shown.carbohydrates,
    ingredients: ingredients.map((i) => ({ name: i.name, qty: i.qty })),
    estimated: nutrition.method !== 'calculated' || !image,
    nutrition_meta: nutrition,
    safety,
    source: image ? 'photo' : 'name',
  };
}
