/**
 * Schemas for what comes in (requests) and what the model must return
 * (step 5: the response is validated before anything else touches it).
 */
import { z } from 'zod';

const shortText = (max = 80) => z.string().trim().max(max);
const textList = (maxItems = 20, maxLen = 80) => z.array(shortText(maxLen)).max(maxItems).optional();

export const RecipeRequestSchema = z.object({
  dish: z.string().trim().min(2, 'Tell us which dish to make.').max(200),
  ingredients: textList(30),
  goals: textList(12),
  allergies: textList(25, 60),
  dietaryPreferences: shortText(40).optional(),
  cuisine: shortText(40).optional(),
  mealType: shortText(40).optional(),
  spiceLevel: shortText(40).optional(),
  superfoods: textList(12),
  equipment: textList(10),
  maxTotalMinutes: z.number().int().min(5).max(240).optional(),
  leftoverMode: z.boolean().optional(),
  servings: z.number().int().min(1).max(12).optional(),
});
export type RecipeRequestInput = z.infer<typeof RecipeRequestSchema>;

// ---- Model output -------------------------------------------------------

/** Accepts a single string where a list is expected (models do this). */
const looseList = z.preprocess(
  (v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()) : []),
  z.array(z.string()),
);
const looseText = z.preprocess((v) => (v === null || v === undefined ? '' : typeof v === 'string' ? v : String(v)), z.string());
const looseNumberish = z.union([z.number(), z.string()]).nullable().optional();

export const AiIngredientSchema = z.object({
  name: z.string().trim().min(1),
  amount: z.union([z.number(), z.string()]).nullable().optional(),
  unit: looseText.optional(),
  quantity: looseText.optional(),
  prep: looseText.optional(),
  group: looseText.optional(),
});

export const AiStepSchema = z.object({
  title: looseText.optional(),
  time: looseText.optional(),
  heatLevel: looseText.optional(),
  instructions: z.preprocess(
    (v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()) : v),
    z.array(z.string()).min(1, 'each step needs at least one instruction'),
  ),
  chefTip: looseText.optional(),
  commonMistakes: looseText.optional(),
});

export const AiSubstitutionSchema = z.object({
  ingredient: z.string().trim().min(1),
  substitute: z.string().trim().min(1),
  note: looseText.optional(),
});

export const AiRecipeSchema = z.object({
  dish_name: z.string().trim().min(2),
  subtitle: looseText.optional(),
  category: looseText.optional(),
  description: looseText.optional(),
  healthier_explanation: looseText.optional(),
  cuisine: looseText.optional(),
  meal_type: looseText.optional(),
  diet_type: looseText.optional(),
  servings: z.coerce.number().int().min(1).max(24).optional(),
  prepTime: looseText.optional(),
  cookTime: looseText.optional(),
  totalTime: looseText.optional(),
  difficulty: looseText.optional(),
  calories: looseNumberish,
  protein: looseNumberish,
  carbohydrates: looseNumberish,
  fats: looseNumberish,
  fiber: looseNumberish,
  sugar: looseNumberish,
  sodium: looseNumberish,
  ingredients: z.array(AiIngredientSchema).min(3, 'list every ingredient'),
  equipment: looseList.optional(),
  preparationNotes: looseList.optional(),
  steps: z.array(AiStepSchema).min(2, 'write every step'),
  chefTips: looseList.optional(),
  substitutions: z.preprocess((v) => (Array.isArray(v) ? v : []), z.array(z.unknown())).optional(),
  variations: looseList.optional(),
  servingSuggestions: looseList.optional(),
  storageInstructions: looseList.optional(),
  reheatingInstructions: looseList.optional(),
  allergens: looseList.optional(),
  dietaryTags: looseList.optional(),
  healthBenefits: looseList.optional(),
  proteinBoost: looseText.optional(),
  imagePrompt: looseText.optional(),
});
export type AiRecipe = z.infer<typeof AiRecipeSchema>;

/** Readable summary of schema problems, used as regeneration feedback. */
export function describeIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, 6)
    .map((i) => `${i.path.join('.') || 'response'}: ${i.message}`)
    .join('; ');
}

/**
 * JSON Schema sent to providers that support constrained output. Kept to the
 * subset Gemini accepts; the zod schema above is the real gate.
 */
export const RECIPE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    dish_name: { type: 'string' },
    subtitle: { type: 'string' },
    category: { type: 'string' },
    description: { type: 'string' },
    healthier_explanation: { type: 'string' },
    cuisine: { type: 'string' },
    meal_type: { type: 'string' },
    diet_type: { type: 'string' },
    servings: { type: 'integer' },
    prepTime: { type: 'string' },
    cookTime: { type: 'string' },
    totalTime: { type: 'string' },
    difficulty: { type: 'string', enum: ['Easy', 'Medium', 'Hard'] },
    calories: { type: 'number' },
    protein: { type: 'number' },
    carbohydrates: { type: 'number' },
    fats: { type: 'number' },
    fiber: { type: 'number' },
    sugar: { type: 'number' },
    sodium: { type: 'number' },
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          amount: { type: ['number', 'null'] },
          unit: { type: 'string' },
          prep: { type: 'string' },
          group: { type: 'string' },
        },
        required: ['name', 'amount', 'unit'],
      },
    },
    equipment: { type: 'array', items: { type: 'string' } },
    preparationNotes: { type: 'array', items: { type: 'string' } },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          time: { type: 'string' },
          heatLevel: { type: 'string' },
          instructions: { type: 'array', items: { type: 'string' } },
          chefTip: { type: 'string' },
          commonMistakes: { type: 'string' },
        },
        required: ['title', 'instructions'],
      },
    },
    chefTips: { type: 'array', items: { type: 'string' } },
    substitutions: {
      type: 'array',
      items: {
        type: 'object',
        properties: { ingredient: { type: 'string' }, substitute: { type: 'string' }, note: { type: 'string' } },
        required: ['ingredient', 'substitute'],
      },
    },
    variations: { type: 'array', items: { type: 'string' } },
    servingSuggestions: { type: 'array', items: { type: 'string' } },
    storageInstructions: { type: 'array', items: { type: 'string' } },
    reheatingInstructions: { type: 'array', items: { type: 'string' } },
    allergens: { type: 'array', items: { type: 'string' } },
    dietaryTags: { type: 'array', items: { type: 'string' } },
    healthBenefits: { type: 'array', items: { type: 'string' } },
    proteinBoost: { type: 'string' },
    imagePrompt: { type: 'string' },
  },
  required: ['dish_name', 'servings', 'ingredients', 'steps', 'description', 'totalTime'],
} as const;

// ---- Other requests -----------------------------------------------------

export const ValidateRequestSchema = z.object({
  ingredients: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        amount: z.union([z.number(), z.string()]).nullable().optional(),
        unit: z.string().max(30).optional(),
        quantity: z.string().max(60).optional(),
        prep: z.string().max(120).optional(),
      }),
    )
    .min(1)
    .max(80),
  servings: z.number().int().min(1).max(24).default(2),
  allergies: textList(25, 60),
  diet: shortText(40).nullable().optional(),
  useProfile: z.boolean().default(true),
});

export const RecipePatchSchema = z
  .object({
    dish_name: z.string().trim().min(2).max(120).optional(),
    servings: z.number().int().min(1).max(24).optional(),
  })
  .refine((v) => v.dish_name !== undefined || v.servings !== undefined, 'Nothing to update.');

export const SwapRequestSchema = z.object({
  ingredient: z.string().trim().min(1).max(120),
  substitute: z.string().trim().max(120).optional(),
});

export const ScanRequestSchema = z
  .object({
    image: z.string().max(12_000_000).optional(),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']).optional(),
    dishName: z.string().trim().max(120).optional(),
  })
  .refine((v) => Boolean(v.image || v.dishName), 'Send a photo or a dish name.');

export const ChatRequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(20),
});

export const ProfilePatchSchema = z.object({
  display_name: z.string().trim().max(60).nullable().optional(),
  allergies: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  allergy_severity: z.enum(['mild', 'moderate', 'severe']).optional(),
  diet: z.string().trim().max(40).nullable().optional(),
  goals: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
  dislikes: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  household_size: z.number().int().min(1).max(20).optional(),
});

export const MealPlanSchema = z.object({
  plan_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  meal_type: z.string().trim().min(1).max(30),
  recipe_id: z.string().trim().min(1).max(80),
});

export const ShoppingItemSchema = z.object({
  ingredient_name: z.string().trim().min(1).max(120),
  quantity: z.string().trim().max(60).optional(),
});

export const NutritionLogSchema = z.object({
  dish_name: z.string().trim().min(1).max(120),
  calories: z.number().min(0).max(10000).nullable().optional(),
  protein: z.number().min(0).max(1000).nullable().optional(),
  fats: z.number().min(0).max(1000).nullable().optional(),
  fiber: z.number().min(0).max(1000).nullable().optional(),
  sugar: z.number().min(0).max(1000).nullable().optional(),
  method: z.enum(['calculated', 'estimated', 'unavailable']).default('estimated'),
  source: z.enum(['scan', 'recipe', 'manual']).default('manual'),
  recipe_id: z.string().max(80).nullable().optional(),
});
