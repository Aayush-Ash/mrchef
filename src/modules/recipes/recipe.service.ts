/** Recipe operations after generation: read, rename, rescale, delete, swap an ingredient, validate, photo. */
import 'server-only';
import { z } from 'zod';
import { env } from '@/lib/env';
import type { Store } from '@/lib/db';
import { notFound, unprocessable } from '@/lib/errors';
import { buildSwapPrompt, SWAP_SYSTEM } from '@/modules/ai/prompts';
import { runWithFallback } from '@/modules/ai/router';
import { recordUsage } from '@/modules/ai/usage';
import { assessRecipeSafety, checkText } from '@/modules/allergies/allergen.service';
import { normaliseIngredient, normaliseIngredients, resolveFood, scaleIngredients, type NormalisedIngredient } from '@/modules/ingredients/ingredient-normaliser';
import { deriveHealthTargets } from '@/modules/nutrition/health-targets';
import { computeNutrition, displayStrings } from '@/modules/nutrition/nutrition.service';
import { getProfile, mergeConstraints } from '@/modules/users/profile.service';
import type { RecipeIngredient, RecipeView } from '@/types/recipe';
import { deleteRecipe, getRecipe, replaceRecipe } from './recipe.repository';
import { AiIngredientSchema, AiRecipeSchema, AiStepSchema, ValidateRequestSchema } from './recipe.schema';
import { toRecipeIngredient, verifyRecipe } from './recipe.verify';

export async function getOwnedRecipe(store: Store, id: string, userId: string): Promise<RecipeView> {
  const r = await getRecipe(store, id, userId);
  if (!r) throw notFound('This recipe was not found in your account.');
  return r;
}

/** Back from the stored shape to the normaliser's shape (keeps the original match). */
const fromStored = (i: RecipeIngredient): NormalisedIngredient => ({
  name: i.name,
  amount: i.amount,
  unit: i.unit,
  qty: i.qty,
  prep: i.prep,
  group: i.group,
  grams: i.grams,
  gramsApprox: false,
  match: i.matchedFood ? { ...resolveFood(i.matchedFood), confidence: i.matchConfidence } : resolveFood(i.name),
});

/** Business rule: change servings by scaling every amount, then recalculate nutrition per serving. */
export async function rescaleRecipe(store: Store, recipe: RecipeView, servings: number): Promise<RecipeView> {
  if (servings === recipe.servings) return recipe;
  const factor = servings / recipe.servings;
  const scaled = scaleIngredients(recipe.ingredients.map(fromStored), factor);
  const nutrition = await computeNutrition(scaled, servings, null);
  const shown = displayStrings(nutrition);
  const note = `Amounts were scaled from ${recipe.servings} to ${servings} servings; times in the steps stay the same, but quantities written inside the steps are for ${recipe.servings}.`;
  const next: RecipeView = {
    ...recipe,
    servings,
    ingredients: scaled.map(toRecipeIngredient),
    calories: shown.calories,
    protein: shown.protein,
    fats: shown.fats,
    fiber: shown.fiber,
    sodium: shown.sodium,
    nutrition_meta: { ...nutrition, modelEstimate: recipe.nutrition_meta.modelEstimate },
    details: {
      ...recipe.details,
      nutrition: { carbohydrates: shown.carbohydrates, sugar: shown.sugar },
      preparationNotes: [note, ...recipe.details.preparationNotes.filter((n) => !n.startsWith('Amounts were scaled'))],
    },
  };
  return (await replaceRecipe(store, next)) ?? next;
}

export async function patchRecipe(store: Store, id: string, userId: string, patch: { dish_name?: string; servings?: number }) {
  let r = await getOwnedRecipe(store, id, userId);
  if (patch.servings !== undefined) r = await rescaleRecipe(store, r, patch.servings);
  if (patch.dish_name !== undefined && patch.dish_name !== r.dish_name) r = (await replaceRecipe(store, { ...r, dish_name: patch.dish_name })) ?? r;
  return r;
}

export async function removeRecipe(store: Store, id: string, userId: string) {
  if (!(await deleteRecipe(store, id, userId))) throw notFound('This recipe was not found in your account.');
}

const SwapOutSchema = z.object({
  dish_name: z.string().trim().min(2).optional(),
  substitute: z.object({ name: z.string().trim().min(1), amount: z.union([z.number(), z.string()]).nullable().optional(), unit: z.string().optional() }),
  why: z.string().optional(),
  ingredients: z.array(AiIngredientSchema).min(3),
  steps: z.array(AiStepSchema).min(2),
});

/** Swap one ingredient with the AI, then run the same checks as a new recipe. */
export async function swapIngredient(store: Store, id: string, userId: string, ingredient: string, substitute?: string) {
  const recipe = await getOwnedRecipe(store, id, userId);
  const profile = await getProfile(store, userId);
  const merged = mergeConstraints(
    {
      dish: recipe.preferences.dish || recipe.dish_name,
      goals: recipe.preferences.goals,
      allergies: recipe.preferences.allergies,
      dietaryPreferences: recipe.preferences.dietaryPreference ?? undefined,
      spiceLevel: recipe.preferences.spiceLevel ?? undefined,
      servings: recipe.servings,
    },
    profile,
  );

  if (substitute) {
    const pre = checkText(substitute, merged.allergies, merged.diet);
    if (pre.status === 'contains') throw unprocessable(`${substitute} doesn't fit your allergies or diet: ${pre.reasons.join(' ')}`);
  }

  const prompt = buildSwapPrompt(
    {
      dish_name: recipe.dish_name,
      servings: recipe.servings,
      ingredients: recipe.ingredients.map((i) => ({ name: i.name, amount: i.amount, unit: i.unit, prep: i.prep, group: i.group })),
      steps: recipe.steps,
    },
    ingredient,
    substitute,
    merged.allergies,
    merged.diet,
  );
  const started = Date.now();
  const routed = await runWithFallback((p) => p.generateJson({ system: SWAP_SYSTEM, prompt }));
  const out = SwapOutSchema.safeParse(routed.result.data);
  await recordUsage(store, userId, {
    task: 'swap', provider: routed.result.provider, model: routed.result.model, attempt: 1, ok: out.success,
    outcome: out.success ? 'ok' : 'schema', latency_ms: Date.now() - started, used_fallback: routed.usedFallback,
  });
  if (!out.success) throw unprocessable("The swap didn't come back complete. Please try again.");

  const candidate = AiRecipeSchema.parse({
    dish_name: out.data.dish_name || recipe.dish_name,
    servings: recipe.servings,
    ingredients: out.data.ingredients,
    steps: out.data.steps,
    totalTime: recipe.details.totalTime,
    allergens: [],
  });
  const health = deriveHealthTargets({ dish: merged.dish, goals: merged.goals });
  const v = await verifyRecipe(candidate, merged, health);
  if (v.hardProblems.length) {
    throw unprocessable(`That swap doesn't fit your allergies or diet: ${v.hardProblems.join(' ')}`);
  }
  const sub = normaliseIngredient({ name: out.data.substitute.name, amount: out.data.substitute.amount ?? null, unit: out.data.substitute.unit ?? '' });
  const next: RecipeView = {
    ...recipe,
    dish_name: v.view.dish_name,
    ingredients: v.view.ingredients,
    steps: v.view.steps,
    calories: v.view.calories,
    protein: v.view.protein,
    fats: v.view.fats,
    fiber: v.view.fiber,
    sodium: v.view.sodium,
    safety: v.safety,
    nutrition_meta: v.nutrition,
    details: {
      ...recipe.details,
      nutrition: v.view.details.nutrition,
      allergens: v.view.details.allergens,
      unmetTargets: v.softProblems.filter((p) => !/^(Write the recipe for exactly|You listed an allergen)/.test(p)),
      substitutions: recipe.details.substitutions.filter((s) => s.ingredient.toLowerCase() !== ingredient.toLowerCase()),
    },
  };
  const saved = (await replaceRecipe(store, next)) ?? next;
  return { recipe: saved, swap: { from: ingredient, to: { name: sub.name, quantity: sub.qty }, why: out.data.why ?? '' } };
}

/** POST /api/recipes/validate: deterministic checks on any ingredient list, no AI. */
export async function validateIngredients(store: Store, userId: string, input: z.infer<typeof ValidateRequestSchema>) {
  const profile = input.useProfile ? await getProfile(store, userId) : null;
  const allergies = [...new Set([...(profile?.allergies ?? []), ...(input.allergies ?? [])])];
  const diet = input.diet ?? profile?.diet ?? null;
  const ingredients = normaliseIngredients(input.ingredients);
  const safety = assessRecipeSafety({ ingredients, allergies, diet });
  const nutrition = await computeNutrition(ingredients, input.servings, null);
  return {
    ingredients: ingredients.map(toRecipeIngredient),
    safety,
    nutrition,
    valid: safety.verdict !== 'conflict',
  };
}

/** Dish photo (needs IMAGE_GENERATION=gemini and a billed key). */
export async function generateRecipeImage(store: Store, id: string, userId: string): Promise<string | null> {
  const recipe = await getOwnedRecipe(store, id, userId);
  if (recipe.image_url) return recipe.image_url;
  if (!env.imageGeneration) return null;
  const visible = recipe.ingredients.map((i) => i.name).filter((n) => !/\b(salt|pepper|oil|water|stock|powder|spice|masala)\b/i.test(n)).slice(0, 7).join(', ');
  const prompt = `Professional food photograph of ${recipe.dish_name}. ${recipe.details.imagePrompt || recipe.description} Visible ingredients: ${visible}. Show exactly this dish and nothing not listed. Natural plating, 45-degree angle, soft daylight, photorealistic. No text, no people.`;
  const started = Date.now();
  const routed = await runWithFallback(async (p) => (p.generateImage ? p.generateImage(prompt) : null));
  await recordUsage(store, userId, {
    task: 'image', provider: routed.provider.name, model: 'image', attempt: 1, ok: Boolean(routed.result), outcome: routed.result ? 'ok' : 'no image', latency_ms: Date.now() - started,
  });
  if (!routed.result) return null;
  await replaceRecipe(store, { ...recipe, image_url: routed.result });
  return routed.result;
}

