/**
 * Step 9: nutrition from measured quantities. Each ingredient's grams times its
 * per-100 g record, summed and divided by servings. The model's own numbers
 * are kept only as a reference and never shown as the real value.
 */
import { MATCH_THRESHOLD, type NormalisedIngredient } from '@/modules/ingredients/ingredient-normaliser';
import type { NutritionFacts, NutritionLine, NutritionMeta, NutritionMethod } from '@/types/nutrition';

const KEYS: (keyof NutritionFacts)[] = ['calories', 'protein', 'carbohydrates', 'fat', 'fiber', 'sugar', 'sodium'];
export const zeroFacts = (): NutritionFacts => ({ calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0 });

const round = (n: number, step = 1) => Math.round(n / step) * step;
export function roundFacts(f: NutritionFacts): NutritionFacts {
  return {
    calories: round(f.calories),
    protein: round(f.protein, 0.1),
    carbohydrates: round(f.carbohydrates, 0.1),
    fat: round(f.fat, 0.1),
    fiber: round(f.fiber, 0.1),
    sugar: round(f.sugar, 0.1),
    sodium: round(f.sodium),
  };
}

/** Amounts below this many grams barely move the totals ("a pinch", garnish). */
const NEGLIGIBLE_G = 3;
/** Ingredients that add nothing worth counting when they have no quantity. */
const ZERO_IF_UNMEASURED = /\b(water|ice)\b/i;
/** Salt and salty sauces without a quantity make sodium unknown, not zero. */
const SALTY = /\b(salt|soy sauce|tamari|fish sauce|stock|broth|bouillon|chaat masala)\b/i;

export interface CalcIngredient extends Pick<NormalisedIngredient, 'name' | 'grams' | 'gramsApprox' | 'gramsReason' | 'match'> {
  /** Extra source for this line (e.g. USDA lookup) when the local catalogue had no match. */
  external?: { name: string; per100g: NutritionFacts; source: string; confidence: number } | null;
}

export function calculateNutrition(
  ingredients: CalcIngredient[],
  servings: number,
  modelEstimate: Partial<NutritionFacts> | null = null,
): NutritionMeta {
  const s = Math.max(1, Math.round(servings) || 1);
  const total = zeroFacts();
  const lines: NutritionLine[] = [];
  const missing: { ingredient: string; reason: string }[] = [];
  const sources = new Set<string>();
  let matchedG = 0;
  let unmatchedG = 0;
  let approxHeavyG = 0;
  let sodiumUnknown = false;
  let significantUnknown = 0;

  for (const ing of ingredients) {
    const food = ing.match.food && ing.match.confidence >= MATCH_THRESHOLD ? ing.match.food : null;
    const record = food
      ? { name: food.name, per100g: food.per100g, source: food.source === 'IFCT' ? 'IFCT 2017' : 'USDA FoodData Central' }
      : ing.external && ing.external.confidence >= MATCH_THRESHOLD
        ? ing.external
        : null;

    if (ing.grams === null) {
      if (ZERO_IF_UNMEASURED.test(ing.name)) {
        lines.push({ ingredient: ing.name, matchedFood: record?.name ?? null, grams: null, source: record?.source ?? null, counted: true, reason: 'adds no calories' });
        continue;
      }
      const reason = ing.gramsReason ?? 'no quantity';
      if (SALTY.test(ing.name)) sodiumUnknown = true;
      // "To taste" seasonings and garnishes are small; anything else unmeasured is a real gap.
      if (!/to taste/.test(reason) && !/garnish/i.test(ing.name)) significantUnknown += 1;
      missing.push({ ingredient: ing.name, reason });
      lines.push({ ingredient: ing.name, matchedFood: record?.name ?? null, grams: null, source: record?.source ?? null, counted: false, reason });
      continue;
    }

    if (!record) {
      if (ing.grams >= NEGLIGIBLE_G) {
        unmatchedG += ing.grams;
        missing.push({ ingredient: ing.name, reason: 'no matching food record' });
      }
      lines.push({ ingredient: ing.name, matchedFood: null, grams: ing.grams, source: null, counted: false, reason: 'no matching food record' });
      continue;
    }

    for (const k of KEYS) total[k] += (record.per100g[k] * ing.grams) / 100;
    matchedG += ing.grams;
    if (ing.gramsApprox) approxHeavyG += ing.grams;
    sources.add(record.source);
    lines.push({ ingredient: ing.name, matchedFood: record.name, grams: ing.grams, source: record.source, counted: true, reason: ing.gramsApprox ? 'typical weight assumed' : undefined });
  }

  const knownG = matchedG + unmatchedG;
  const coverage = knownG > 0 ? matchedG / knownG : 0;

  let method: NutritionMethod;
  if (matchedG === 0 || coverage < 0.6 || significantUnknown > 2) method = 'unavailable';
  else if (coverage >= 0.97 && significantUnknown === 0 && !sodiumUnknown && approxHeavyG / knownG < 0.15) method = 'calculated';
  else method = 'estimated';

  const perServing = zeroFacts();
  for (const k of KEYS) perServing[k] = total[k] / s;

  return {
    method,
    coverage: Math.round(coverage * 100) / 100,
    servings: s,
    perServing: method === 'unavailable' ? null : roundFacts(perServing),
    total: method === 'unavailable' ? null : roundFacts(total),
    missing: sodiumUnknown ? [...missing, { ingredient: 'Sodium', reason: 'salt or a salty sauce has no measured amount, so sodium is a minimum' }] : missing,
    lines,
    modelEstimate,
    sources: [...sources],
  };
}
