import type { NutritionMeta } from './nutrition';

/** What the client asks for. Validated by RecipeRequestSchema. */
export interface RecipeRequest {
  dish: string;
  ingredients?: string[];
  goals?: string[];
  allergies?: string[];
  dietaryPreferences?: string;
  cuisine?: string;
  mealType?: string;
  spiceLevel?: string;
  superfoods?: string[];
  equipment?: string[];
  maxTotalMinutes?: number;
  leftoverMode?: boolean;
  servings?: number;
}

/** The request after the saved profile's hard constraints are merged in. */
export interface MergedRecipeRequest extends RecipeRequest {
  allergies: string[];
  goals: string[];
  servings: number;
  diet: string | null;
  dislikes: string[];
  /** Allergies that came from the saved profile (cannot be switched off per request). */
  profileAllergies: string[];
}

/** One ingredient line in the shape the app stores. */
export interface RecipeIngredient {
  name: string;
  /** Amount for the whole recipe, in `unit`. null when the model gave none (e.g. "to taste"). */
  amount: number | null;
  unit: string;
  /** Human-readable quantity, e.g. "1 1/2 tbsp". */
  qty: string;
  prep: string;
  group: string;
  grams: number | null;
  matchedFood: string | null;
  matchConfidence: number;
}

export interface RecipeStep {
  title: string;
  time: string;
  heatLevel: string;
  instructions: string[];
  chefTip: string;
  commonMistakes: string;
}

export interface Substitution {
  ingredient: string;
  substitute: string;
  note: string;
  /** Set when the substitute itself needs a label check for the user's allergies. */
  safetyNote?: string;
}

export type AllergenStatus = 'contains' | 'label_check' | 'unverified' | 'clear';

export interface IngredientSafety {
  ingredient: string;
  status: AllergenStatus;
  /** Allergen ids this line is linked to (contains or needs a check). */
  allergens: string[];
  reasons: string[];
}

export interface SafetyReport {
  /**
   * ok: no conflicts for this user's allergies or diet, with label checks still listed.
   * conflict: an ingredient contains something the user must avoid (never returned to the client as a recipe).
   * no_allergies: the user has no allergies on file; detected allergens are listed for information.
   */
  verdict: 'ok' | 'conflict' | 'no_allergies';
  userAllergies: string[];
  diet: string | null;
  /** Allergens the backend detected in the ingredients (not the model's list). */
  detected: string[];
  items: IngredientSafety[];
  conflicts: string[];
  labelChecks: string[];
  unverified: string[];
  /** Allergens the model listed. Advisory only. */
  modelFlagged: string[];
  warnings: string[];
  crossContactWarning: string;
}

export interface RecipeDetails {
  subtitle: string;
  prepTime: string;
  cookTime: string;
  totalTime: string;
  spiceLevel: string;
  nutrition: { carbohydrates: string; sugar: string };
  equipment: string[];
  preparationNotes: string[];
  chefTips: string[];
  substitutions: Substitution[];
  variations: string[];
  servingSuggestions: string[];
  storageInstructions: string[];
  reheatingInstructions: string[];
  allergens: string[];
  dietaryTags: string[];
  healthBenefits: string[];
  proteinBoost: string;
  imagePrompt: string;
  healthTargets: string[];
  unmetTargets: string[];
}

/** The recipe as the pages read it. */
export interface RecipeView {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  dish_name: string;
  category: string;
  description: string;
  /** Per serving, from the nutrition calculator. null when unavailable. */
  calories: number | null;
  protein: string;
  fiber: string;
  fats: string;
  sodium: string;
  cooking_time: string;
  servings: number;
  difficulty: string;
  cuisine: string;
  diet_type: string;
  meal_type: string;
  best_for: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  healthier_explanation: string;
  image_url: string | null;
  details: RecipeDetails;
  safety: SafetyReport;
  nutrition_meta: NutritionMeta;
  preferences: {
    dish: string;
    goals: string[];
    allergies: string[];
    dietaryPreference: string | null;
    spiceLevel: string | null;
  };
  generation: {
    provider: string;
    model: string;
    attempts: number;
  };
}

/** Fields the history and saved lists need. */
export type RecipeListItem = Pick<
  RecipeView,
  'id' | 'dish_name' | 'category' | 'cuisine' | 'description' | 'image_url' | 'calories' | 'protein' | 'fats' | 'fiber' | 'created_at'
> & { nutrition_method: NutritionMeta['method'] };
