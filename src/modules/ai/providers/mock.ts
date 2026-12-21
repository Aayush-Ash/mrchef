/**
 * Offline provider for tests and for running the app with AI_PROVIDER=mock
 * (no keys). Returns a fixed, cookable recipe, or scripted responses in tests.
 * Recipes it makes are labelled "demo" in the app.
 */
import type {
  AIProvider, JsonTaskInput, JsonTaskOutput, NutritionQueryInput, RecipeOutput, RecipePromptInput,
} from './types';

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export function demoRecipe(dish: string) {
  const name = titleCase(dish.replace(/^a recipe (using|featuring)\s+/i, '').slice(0, 60)) || 'Chickpea Spinach Bowl';
  return {
    dish_name: `${name} (demo)`,
    subtitle: 'A demo recipe: set GEMINI_API_KEY for real recipes',
    category: 'Main course',
    description: 'A simple chickpea, spinach and tomato skillet with warm spices. This is a fixed demo recipe used when no AI key is set.',
    healthier_explanation: 'Uses measured olive oil, lots of vegetables and chickpeas for protein and fiber.',
    cuisine: 'Indian',
    meal_type: 'Dinner',
    diet_type: 'Vegan',
    servings: 2,
    prepTime: '10 minutes',
    cookTime: '15 minutes',
    totalTime: '25 minutes',
    difficulty: 'Easy',
    calories: 380,
    protein: 15,
    carbohydrates: 50,
    fats: 12,
    fiber: 14,
    sugar: 9,
    sodium: 420,
    ingredients: [
      { name: 'cooked chickpeas', amount: 300, unit: 'g', prep: 'drained', group: 'Main' },
      { name: 'spinach', amount: 150, unit: 'g', prep: 'washed', group: 'Main' },
      { name: 'tomato', amount: 2, unit: 'medium', prep: 'chopped', group: 'Main' },
      { name: 'onion', amount: 1, unit: 'medium', prep: 'finely chopped', group: 'Main' },
      { name: 'garlic', amount: 2, unit: 'cloves', prep: 'minced', group: 'Aromatics' },
      { name: 'ginger', amount: 1, unit: 'tsp', prep: 'grated', group: 'Aromatics' },
      { name: 'olive oil', amount: 1, unit: 'tbsp', prep: '', group: 'Pantry' },
      { name: 'ground cumin', amount: 1, unit: 'tsp', prep: '', group: 'Spices' },
      { name: 'turmeric', amount: 0.5, unit: 'tsp', prep: '', group: 'Spices' },
      { name: 'salt', amount: 0.5, unit: 'tsp', prep: '', group: 'Spices' },
      { name: 'lemon juice', amount: 1, unit: 'tbsp', prep: '', group: 'Finish' },
    ],
    equipment: ['Large non-stick pan', 'Wooden spoon', 'Knife and board'],
    preparationNotes: ['Chop the onion and tomatoes before you start.'],
    steps: [
      { title: 'Soften the aromatics', time: '5 minutes', heatLevel: 'Medium', instructions: ['Heat 1 tbsp olive oil in the pan over medium heat.', 'Add the onion and cook 4 minutes until soft and golden at the edges.', 'Stir in the garlic and ginger for 30 seconds until fragrant.'], chefTip: 'Keep the heat at medium so the garlic does not burn.', commonMistakes: 'Adding garlic too early makes it bitter.' },
      { title: 'Build the sauce', time: '6 minutes', heatLevel: 'Medium', instructions: ['Add 1 tsp cumin and 1/2 tsp turmeric and stir for 20 seconds.', 'Add the tomatoes and 1/2 tsp salt; cook 5 minutes until they break down.'], chefTip: 'Mash the tomatoes with the spoon for a smoother sauce.', commonMistakes: '' },
      { title: 'Finish', time: '4 minutes', heatLevel: 'Low', instructions: ['Add the chickpeas and 3 tbsp water; simmer 2 minutes.', 'Fold in the spinach until just wilted, about 1 minute.', 'Turn off the heat and stir in 1 tbsp lemon juice.'], chefTip: '', commonMistakes: 'Overcooking the spinach turns it dull.' },
    ],
    chefTips: ['A spoon of yogurt on top is nice if dairy is fine for you.'],
    substitutions: [
      { ingredient: 'cooked chickpeas', substitute: '300 g cooked kidney beans', note: 'Same method.' },
      { ingredient: 'spinach', substitute: '150 g kale, stems removed', note: 'Cook 2 minutes longer.' },
    ],
    variations: ['Add 1/2 cup cooked quinoa for a heartier bowl.'],
    servingSuggestions: ['Serve with a whole wheat roti or brown rice.'],
    storageInstructions: ['Keeps 3 days in the fridge in a closed box.'],
    reheatingInstructions: ['Reheat in a pan with a splash of water.'],
    allergens: [],
    dietaryTags: ['Vegan', 'High fiber'],
    healthBenefits: ['High in fiber and plant protein.'],
    proteinBoost: 'Top with 100 g cubed firm tofu for +17 g protein.',
    imagePrompt: 'A shallow bowl of chickpeas and wilted spinach in a red tomato sauce, lemon wedge on the side.',
  };
}

export class MockProvider implements AIProvider {
  readonly name = 'mock' as const;
  readonly model = 'demo';
  readonly supportsVision = true;
  readonly calls: { kind: string; prompt: string }[] = [];

  /** In tests, pass responses to return in order (objects, or Errors to throw). */
  constructor(private readonly script: unknown[] = []) {}

  private next(fallback: () => unknown): unknown {
    if (!this.script.length) return fallback();
    const item = this.script.shift();
    if (item instanceof Error) throw item;
    return typeof item === 'function' ? (item as () => unknown)() : item;
  }

  async generateRecipe(input: RecipePromptInput): Promise<RecipeOutput> {
    this.calls.push({ kind: 'recipe', prompt: input.prompt });
    const dish = input.prompt.match(/Write the recipe for: "([^"]+)"/)?.[1] ?? 'Chickpea spinach bowl';
    return { data: structuredClone(this.next(() => demoRecipe(dish))), provider: 'mock', model: this.model, latencyMs: 1 };
  }

  async generateJson(input: JsonTaskInput): Promise<JsonTaskOutput> {
    this.calls.push({ kind: 'json', prompt: input.prompt });
    return {
      data: structuredClone(this.next(() => ({
        dish_name: 'Vegetable pulao (demo)', confidence: 40, category: 'Main course', cuisine: 'Indian', servings: 1,
        ingredients: [
          { name: 'cooked white rice', amount: 150, unit: 'g' },
          { name: 'green peas', amount: 40, unit: 'g' },
          { name: 'carrot', amount: 30, unit: 'g' },
          { name: 'vegetable oil', amount: 1, unit: 'tsp' },
          { name: 'salt', amount: 0.25, unit: 'tsp' },
        ],
      }))),
      provider: 'mock',
      model: this.model,
      latencyMs: 1,
    };
  }

  async answerNutritionQuery(input: NutritionQueryInput): Promise<string> {
    this.calls.push({ kind: 'chat', prompt: input.messages.at(-1)?.content ?? '' });
    return String(this.next(() => 'This is a demo answer because no AI key is set. Add GEMINI_API_KEY to get real answers.'));
  }
}
