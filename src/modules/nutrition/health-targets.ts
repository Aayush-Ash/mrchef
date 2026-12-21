/**
 * Business rules for health goals. Goals and words in the request ("low
 * calorie pizza", "keto paneer") become per-serving targets. They go into the
 * prompt and are checked afterwards against the CALCULATED nutrition, so a
 * recipe can't earn a "healthy" label from the model's own arithmetic.
 */
import type { NutritionFacts } from '@/types/nutrition';

export interface Targets {
  maxCalories?: number;
  maxFat?: number;
  maxCarbs?: number;
  maxSugar?: number;
  maxSodium?: number;
  minProtein?: number;
  minFiber?: number;
}

interface HealthRule {
  id: string;
  label: string;
  goals: string[];
  keywords: RegExp[];
  targets: Targets;
  rules: string[];
  forbidden: string[];
}

const RULES: HealthRule[] = [
  {
    id: 'low-calorie', label: 'Low calorie',
    goals: ['weight loss', 'lower calories', 'low calorie', 'low-calorie', 'calorie deficit'],
    keywords: [/\blow[\s-]?cal(orie|ories)?\b/, /\blight\b/, /\bdiet\b/, /\bweight[\s-]?loss\b/, /\bunder \d{3} ?(kcal|cal)/, /\bguilt[\s-]?free\b/, /\bskinny\b/],
    targets: { maxCalories: 450, maxFat: 15, maxSugar: 10, minFiber: 5 },
    rules: [
      'Keep the dish at or under 450 kcal per serving.',
      'No deep or shallow frying; bake, air-fry, grill, steam or sauté with at most 1 tsp oil per serving.',
      'No cream, butter, ghee, full-fat cheese, mayonnaise, sugary sauces or refined-flour batters.',
      'Fill the plate with vegetables and lean protein (>=5 g fiber, >=15 g protein).',
    ],
    forbidden: ['deep fry', 'deep-fry', 'deep fried', 'deep-fried', 'heavy cream', 'double cream', 'whipping cream', 'mayonnaise', 'mayo', 'lard', 'shortening', 'condensed milk', 'white sugar', 'caster sugar', 'icing sugar'],
  },
  {
    id: 'low-fat', label: 'Low fat', goals: ['low fat', 'low-fat', 'heart healthy', 'low cholesterol'],
    keywords: [/\blow[\s-]?fat\b/, /\bfat[\s-]?free\b/, /\bheart[\s-]?healthy\b/, /\bcholesterol\b/],
    targets: { maxFat: 15 },
    rules: ['Keep total fat at or under 15 g per serving, mostly from olive/mustard oil, nuts or seeds; no butter, ghee, cream or fatty cuts.'],
    forbidden: ['deep fry', 'deep-fry', 'deep fried', 'heavy cream', 'lard', 'bacon'],
  },
  {
    id: 'low-sugar', label: 'Low sugar / diabetes friendly', goals: ['diabetes friendly', 'blood sugar friendly', 'low sugar', 'sugar free'],
    keywords: [/\b(low|no)[\s-]?sugar\b/, /\bsugar[\s-]?free\b/, /\bdiabet(es|ic)\b/],
    targets: { maxSugar: 8, maxCarbs: 45, minFiber: 6 },
    rules: ['No added sugar, honey, jaggery, syrups or juice. Low-GI carbs in a measured portion: <=45 g carbs and >=6 g fiber per serving.'],
    forbidden: ['white sugar', 'brown sugar', 'honey', 'jaggery', 'maple syrup', 'corn syrup', 'agave', 'condensed milk'],
  },
  {
    id: 'low-carb', label: 'Low carb', goals: ['low carb', 'low-carb'], keywords: [/\blow[\s-]?carb\b/],
    targets: { maxCarbs: 25 },
    rules: ['Keep carbohydrates at or under 25 g per serving: use cauliflower rice, zucchini noodles, lettuce wraps or extra vegetables.'],
    forbidden: [],
  },
  {
    id: 'keto', label: 'Keto', goals: ['keto', 'keto friendly'], keywords: [/\bketo\b/],
    targets: { maxCarbs: 12, maxSugar: 5 },
    rules: ['Keto: <=12 g carbs per serving; no grains, sugar, potatoes or legumes.'],
    forbidden: ['white rice', 'basmati rice', 'wheat flour', 'potato', 'potatoes', 'white sugar', 'honey'],
  },
  {
    id: 'high-protein', label: 'High protein', goals: ['high protein', 'muscle gain', 'high in protein'],
    keywords: [/\bhigh[\s-]?protein\b/, /\bprotein[\s-]?(rich|packed)\b/, /\bmuscle\b/],
    targets: { minProtein: 25 },
    rules: ['At least 25 g protein per serving from whole foods (lean meat, fish, eggs, paneer, tofu, legumes, Greek yogurt).'],
    forbidden: [],
  },
  {
    id: 'high-fiber', label: 'High fiber', goals: ['high fiber', 'high fibre', 'gut friendly', 'better digestion', 'gut health'],
    keywords: [/\bhigh[\s-]?fib(er|re)\b/],
    targets: { minFiber: 8 },
    rules: ['At least 8 g fiber per serving from vegetables, legumes, whole grains, seeds.'],
    forbidden: [],
  },
  {
    id: 'low-sodium', label: 'Low sodium', goals: ['low sodium', 'low-sodium', 'hypertension'], keywords: [/\blow[\s-]?(sodium|salt)\b/],
    targets: { maxSodium: 450 },
    rules: ['At or under 450 mg sodium per serving. Measure salt (max 1/4 tsp per serving); no stock cubes, regular soy sauce or pickles.'],
    forbidden: ['stock cube', 'bouillon cube', 'msg'],
  },
];

const BASELINE_RULES = [
  'This is a HEALTHY recipe: no deep frying, at most 1 tsp refined sugar per serving, oil measured in tsp/tbsp (max 1 tbsp per serving), whole grains preferred.',
];
const BASELINE_TARGETS: Targets = { maxCalories: 700, maxSugar: 15, maxSodium: 800, maxFat: 25 };

export interface HealthPlan {
  active: string[];
  labels: string[];
  targets: Targets;
  promptBlock: string;
  forbidden: string[];
}

export function deriveHealthTargets(input: { dish?: string; goals?: string[] }): HealthPlan {
  const goals = (input.goals ?? []).filter((g) => typeof g === 'string').map((g) => g.toLowerCase().trim());
  const text = String(input.dish ?? '').toLowerCase();
  const active = RULES.filter((r) => r.goals.some((g) => goals.includes(g)) || r.keywords.some((re) => re.test(text)));

  const targets: Targets = { ...BASELINE_TARGETS };
  for (const r of active) {
    for (const [k, v] of Object.entries(r.targets) as [keyof Targets, number][]) {
      if (k.startsWith('max')) targets[k] = Math.min(targets[k] ?? Infinity, v);
      else targets[k] = Math.max(targets[k] ?? 0, v);
    }
  }
  const forbidden = [...new Set(active.flatMap((r) => r.forbidden))];
  const t = targets;
  const numbers = [
    t.maxCalories && `calories <= ${t.maxCalories} kcal`,
    t.maxFat && `fat <= ${t.maxFat} g`,
    t.maxCarbs && `carbohydrates <= ${t.maxCarbs} g`,
    t.maxSugar && `sugar <= ${t.maxSugar} g`,
    t.maxSodium && `sodium <= ${t.maxSodium} mg`,
    t.minProtein && `protein >= ${t.minProtein} g`,
    t.minFiber && `fiber >= ${t.minFiber} g`,
  ].filter(Boolean);

  const promptBlock = [
    'NUTRITION TARGETS PER SERVING (the backend recalculates nutrition from your quantities and rejects recipes that miss them):',
    `- ${numbers.join('; ')}`,
    ...BASELINE_RULES.map((r) => `- ${r}`),
    ...active.flatMap((r) => r.rules.map((line) => `- [${r.label}] ${line}`)),
    forbidden.length ? `- Do NOT use: ${forbidden.join(', ')}.` : '',
  ].filter(Boolean).join('\n');

  return { active: active.map((r) => r.id), labels: active.map((r) => r.label), targets, promptBlock, forbidden };
}

const wordRe = (term: string) => new RegExp(`(^|[^a-z])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`, 'i');

/**
 * Problems with a recipe against the plan. `facts` should be the calculated
 * per-serving nutrition; when it's null (unavailable) only the ingredient and
 * method rules are checked.
 */
export function checkHealthTargets(
  recipe: { ingredients: { name: string }[]; steps: { title?: string; instructions?: string[] }[] },
  facts: NutritionFacts | null,
  plan: HealthPlan,
): string[] {
  const problems: string[] = [];
  const tag = plan.labels.length ? ` (${plan.labels.join(', ')})` : '';
  const t = plan.targets;
  if (facts) {
    const over = (v: number, lim: number | undefined, name: string, unit: string) => {
      if (lim !== undefined && v > lim) problems.push(`${name} is ${Math.round(v)}${unit} per serving (calculated), must be <= ${lim}${unit}${tag}.`);
    };
    const under = (v: number, min: number | undefined, name: string, unit: string) => {
      if (min !== undefined && v < min) problems.push(`${name} is ${Math.round(v)}${unit} per serving (calculated), must be >= ${min}${unit}${tag}.`);
    };
    over(facts.calories, t.maxCalories, 'Calories', ' kcal');
    over(facts.fat, t.maxFat, 'Fat', ' g');
    over(facts.carbohydrates, t.maxCarbs, 'Carbohydrates', ' g');
    over(facts.sugar, t.maxSugar, 'Sugar', ' g');
    over(facts.sodium, t.maxSodium, 'Sodium', ' mg');
    under(facts.protein, t.minProtein, 'Protein', ' g');
    under(facts.fiber, t.minFiber, 'Fiber', ' g');
  }

  const ingredientText = recipe.ingredients.map((i) => i.name).join(' | ').toLowerCase();
  const methodText = recipe.steps.map((s) => `${s.title ?? ''} ${(s.instructions ?? []).join(' ')}`).join(' ').toLowerCase();
  const allText = `${ingredientText} ${methodText}`;
  const used = plan.forbidden.filter((term) => {
    const hit = wordRe(term).test(term.includes(' ') ? allText : ingredientText);
    return hit && !new RegExp(`(no|not|never|instead of|avoid|without)\\s+(\\w+\\s+)?${term}`).test(allText);
  });
  if (used.length) problems.push(`Uses ingredients or methods that break the health goal: ${used.join(', ')}.`);
  if (/\bdeep[\s-]?fr(y|ied|ying)\b/.test(methodText) && !/(no|not|instead of|without)\s+deep[\s-]?fr/.test(methodText)) {
    problems.push('Deep frying is not allowed in a healthy recipe; bake, air-fry or pan-sear with measured oil.');
  }
  return [...new Set(problems)];
}
