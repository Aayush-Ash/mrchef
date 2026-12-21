/**
 * Nutrition service: fills gaps from USDA when configured, then runs the
 * calculator. Also builds the client-facing strings ("32 g") from the numbers.
 */
import { lookupUsda } from '@/modules/ingredients/ingredient.repository';
import { MATCH_THRESHOLD, type NormalisedIngredient } from '@/modules/ingredients/ingredient-normaliser';
import type { NutritionFacts, NutritionMeta } from '@/types/nutrition';
import { calculateNutrition, type CalcIngredient } from './nutrition.calculator';

/** Adds USDA records for unmatched ingredients (only when USDA_API_KEY is set). */
export async function withExternalMatches(list: NormalisedIngredient[]): Promise<CalcIngredient[]> {
  return Promise.all(
    list.map(async (ing) => {
      if ((ing.match.food && ing.match.confidence >= MATCH_THRESHOLD) || ing.grams === null) return ing;
      const external = await lookupUsda(ing.name);
      return { ...ing, external };
    }),
  );
}

export async function computeNutrition(
  list: NormalisedIngredient[],
  servings: number,
  modelEstimate: Partial<NutritionFacts> | null,
): Promise<NutritionMeta> {
  const enriched = await withExternalMatches(list);
  return calculateNutrition(enriched, servings, modelEstimate);
}

const g = (n: number | undefined) => (n === undefined ? '' : `${Math.round(n * 10) / 10}g`);

/** Strings in the shape the pages already display. Empty when nutrition is unavailable. */
export function displayStrings(meta: NutritionMeta) {
  const p = meta.perServing;
  return {
    calories: p ? Math.round(p.calories) : null,
    protein: p ? g(p.protein) : '',
    fats: p ? g(p.fat) : '',
    fiber: p ? g(p.fiber) : '',
    sodium: p ? `${Math.round(p.sodium)}mg` : '',
    carbohydrates: p ? g(p.carbohydrates) : '',
    sugar: p ? g(p.sugar) : '',
  };
}

const num = (v: unknown): number | undefined => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const m = String(v ?? '').replace(/,/g, '').match(/[\d.]+/);
  return m ? Number.parseFloat(m[0]) : undefined;
};

/** The model's own per-serving claims, kept for comparison only. */
export function modelEstimateFrom(raw: Record<string, unknown>): Partial<NutritionFacts> | null {
  const est: Partial<NutritionFacts> = {
    calories: num(raw.calories),
    protein: num(raw.protein),
    carbohydrates: num(raw.carbohydrates),
    fat: num(raw.fats ?? raw.fat),
    fiber: num(raw.fiber),
    sugar: num(raw.sugar),
    sodium: num(raw.sodium),
  };
  const clean = Object.fromEntries(Object.entries(est).filter(([, v]) => v !== undefined)) as Partial<NutritionFacts>;
  return Object.keys(clean).length ? clean : null;
}
