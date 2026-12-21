/**
 * Steps 6 to 10 of the pipeline, shared by generation, swaps and the validate
 * endpoint: normalise ingredients, check allergens and diet, calculate
 * nutrition, apply business rules, and build the recipe the pages show.
 */
import { assessRecipeSafety, checkText } from '@/modules/allergies/allergen.service';
import { normaliseIngredients, type NormalisedIngredient } from '@/modules/ingredients/ingredient-normaliser';
import { checkHealthTargets, type HealthPlan } from '@/modules/nutrition/health-targets';
import { computeNutrition, displayStrings, modelEstimateFrom } from '@/modules/nutrition/nutrition.service';
import type { NutritionMeta } from '@/types/nutrition';
import type { MergedRecipeRequest, RecipeIngredient, RecipeStep, RecipeView, SafetyReport, Substitution } from '@/types/recipe';
import { AiSubstitutionSchema, type AiRecipe } from './recipe.schema';

export interface Verified {
  view: Omit<RecipeView, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'generation'>;
  /** Allergen or diet conflicts: the recipe must not be shown. */
  hardProblems: string[];
  /** Missed health targets, time limit, missing superfoods: regenerate if attempts remain, else show with a note. */
  softProblems: string[];
  safety: SafetyReport;
  nutrition: NutritionMeta;
}

const minutes = (t: string) => {
  const s = t.toLowerCase();
  const h = Number(s.match(/([\d.]+)\s*h/)?.[1] ?? 0);
  const m = Number(s.match(/([\d.]+)\s*m/)?.[1] ?? 0);
  return h * 60 + m || Number(s.match(/[\d.]+/)?.[0] ?? 0);
};

export const toRecipeIngredient = (i: NormalisedIngredient): RecipeIngredient => ({
  name: i.name,
  amount: i.amount,
  unit: i.unit,
  qty: i.qty,
  prep: i.prep,
  group: i.group,
  grams: i.grams,
  matchedFood: i.match.canonical,
  matchConfidence: i.match.confidence,
});

export const toSteps = (steps: AiRecipe['steps']): RecipeStep[] =>
  steps.map((s, i) => ({
    title: s.title || `Step ${i + 1}`,
    time: s.time ?? '',
    heatLevel: s.heatLevel ?? '',
    instructions: s.instructions.map((x) => x.trim()).filter(Boolean),
    chefTip: s.chefTip ?? '',
    commonMistakes: s.commonMistakes ?? '',
  }));

/** Drops substitutes that break the user's allergies or diet; flags ones that need a label check. */
export function safeSubstitutions(raw: unknown[], allergies: string[], diet: string | null): Substitution[] {
  const out: Substitution[] = [];
  for (const item of raw) {
    const parsed = AiSubstitutionSchema.safeParse(item);
    if (!parsed.success) continue;
    const s = parsed.data;
    const check = checkText(s.substitute, allergies, diet);
    if (check.status === 'contains') continue;
    out.push({
      ingredient: s.ingredient,
      substitute: s.substitute,
      note: s.note ?? '',
      safetyNote: check.status === 'clear' ? undefined : check.reasons.join(' '),
    });
  }
  return out;
}

export async function verifyRecipe(ai: AiRecipe, req: MergedRecipeRequest, health: HealthPlan): Promise<Verified> {
  const ingredients = normaliseIngredients(ai.ingredients);
  const servings = ai.servings ?? req.servings;
  const steps = toSteps(ai.steps);

  const safety = assessRecipeSafety({ ingredients, allergies: req.allergies, diet: req.diet, modelAllergens: ai.allergens ?? [] });
  const nutrition = await computeNutrition(ingredients, servings, modelEstimateFrom(ai as unknown as Record<string, unknown>));
  const shown = displayStrings(nutrition);

  const hardProblems = [...safety.conflicts];
  const softProblems: string[] = [];
  if (servings !== req.servings) softProblems.push(`Write the recipe for exactly ${req.servings} servings (you wrote ${servings}).`);
  softProblems.push(...checkHealthTargets({ ingredients, steps }, nutrition.perServing, health));
  if (nutrition.method === 'unavailable') {
    softProblems.push('Give every ingredient a measurable amount (g, ml, tsp, tbsp, cup or a count) so nutrition can be calculated.');
  }
  const total = ai.totalTime || ai.cookTime || '';
  if (req.maxTotalMinutes && minutes(total) > req.maxTotalMinutes + 2) {
    softProblems.push(`totalTime must be ${req.maxTotalMinutes} minutes or less.`);
  }
  for (const sf of req.superfoods ?? []) {
    const word = sf.toLowerCase().replace(/s$/, '').split(' ')[0];
    if (!ingredients.some((i) => i.name.toLowerCase().includes(word))) softProblems.push(`Include ${sf} in the ingredients and method.`);
  }
  if (safety.labelChecks.some((l) => l.startsWith('The recipe writer listed'))) {
    softProblems.push(`You listed an allergen the user must avoid (${req.allergies.join(', ')}); remove whatever ingredient contains it.`);
  }

  const view: Verified['view'] = {
    dish_name: ai.dish_name.trim(),
    category: ai.category ?? '',
    description: ai.description ?? '',
    calories: shown.calories,
    protein: shown.protein,
    fiber: shown.fiber,
    fats: shown.fats,
    sodium: shown.sodium,
    cooking_time: total,
    servings,
    difficulty: ai.difficulty || 'Easy',
    cuisine: ai.cuisine || req.cuisine || '',
    diet_type: ai.diet_type ?? '',
    meal_type: ai.meal_type || req.mealType || '',
    best_for: req.goals.join(', '),
    ingredients: ingredients.map(toRecipeIngredient),
    steps,
    healthier_explanation: ai.healthier_explanation ?? '',
    image_url: null,
    details: {
      subtitle: ai.subtitle ?? '',
      prepTime: ai.prepTime ?? '',
      cookTime: ai.cookTime ?? '',
      totalTime: ai.totalTime ?? '',
      spiceLevel: req.spiceLevel ?? '',
      nutrition: { carbohydrates: shown.carbohydrates, sugar: shown.sugar },
      equipment: ai.equipment ?? [],
      preparationNotes: ai.preparationNotes ?? [],
      chefTips: ai.chefTips ?? [],
      substitutions: safeSubstitutions(ai.substitutions ?? [], req.allergies, req.diet),
      variations: ai.variations ?? [],
      servingSuggestions: ai.servingSuggestions ?? [],
      storageInstructions: ai.storageInstructions ?? [],
      reheatingInstructions: ai.reheatingInstructions ?? [],
      allergens: safety.detected,
      dietaryTags: ai.dietaryTags ?? [],
      healthBenefits: ai.healthBenefits ?? [],
      proteinBoost: ai.proteinBoost ?? '',
      imagePrompt: ai.imagePrompt ?? '',
      healthTargets: health.labels,
      unmetTargets: [],
    },
    safety,
    nutrition_meta: nutrition,
    preferences: {
      dish: req.dish,
      goals: req.goals,
      allergies: req.allergies,
      dietaryPreference: req.diet,
      spiceLevel: req.spiceLevel ?? null,
    },
  };
  return { view, hardProblems, softProblems: [...new Set(softProblems)], safety, nutrition };
}
