/** Per-serving (or per-100 g) nutrient amounts. Grams except calories (kcal) and sodium (mg). */
export interface NutritionFacts {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
}

/**
 * How a nutrition value was produced.
 * - calculated: every meaningful ingredient was matched to a food-composition record
 *   and its quantity converted to grams.
 * - estimated: most of the recipe (by weight) was matched; the rest is missing.
 * - unavailable: too little could be matched to give a number we stand behind.
 */
export type NutritionMethod = 'calculated' | 'estimated' | 'unavailable';

export interface NutritionLine {
  ingredient: string;
  matchedFood: string | null;
  grams: number | null;
  source: string | null;
  counted: boolean;
  reason?: string;
}

export interface NutritionMeta {
  method: NutritionMethod;
  /** Share of the recipe's weight that was matched to a record, 0 to 1. */
  coverage: number;
  servings: number;
  perServing: NutritionFacts | null;
  total: NutritionFacts | null;
  /** Ingredients that could not be counted, with the reason. */
  missing: { ingredient: string; reason: string }[];
  lines: NutritionLine[];
  /** What the model claimed. Kept for reference only; never shown as the real value. */
  modelEstimate: Partial<NutritionFacts> | null;
  sources: string[];
}

export interface NutritionLogEntry {
  id: string;
  user_id: string;
  dish_name: string;
  calories: number | null;
  protein: number | null;
  fats: number | null;
  fiber: number | null;
  sugar: number | null;
  method: NutritionMethod;
  source: 'scan' | 'recipe' | 'manual';
  recipe_id: string | null;
  logged_at: string;
}
