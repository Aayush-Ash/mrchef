import { describe, expect, it } from 'vitest';
import { FOODS } from '@/modules/ingredients/food-data';
import { normaliseIngredient, normaliseIngredients, resolveFood, scaleIngredients } from '@/modules/ingredients/ingredient-normaliser';
import { formatQty, parseQuantity, toGrams } from '@/modules/ingredients/units';
import { calculateNutrition } from '@/modules/nutrition/nutrition.calculator';
import { checkHealthTargets, deriveHealthTargets } from '@/modules/nutrition/health-targets';

describe('quantity parsing', () => {
  it.each([
    ['1 1/2 cups', 1.5, 'cups'],
    ['½ tsp', 0.5, 'tsp'],
    ['2-3 cloves', 2.5, 'cloves'],
    ['200g', 200, 'g'],
    ['1.5 kg', 1.5, 'kg'],
    ['3 tbsp', 3, 'tbsp'],
    ['2', 2, ''],
  ])('%s', (text, amount, unit) => {
    const p = parseQuantity(text);
    expect(p.amount).toBeCloseTo(amount);
    expect(p.unit).toBe(unit);
  });

  it('articles and "to taste"', () => {
    expect(parseQuantity('a pinch of salt')).toMatchObject({ amount: 1, unit: 'pinch', rest: 'salt' });
    expect(parseQuantity('to taste')).toMatchObject({ amount: null, unit: 'to taste' });
  });

  it('formats fractions', () => {
    expect(formatQty(1.5, 'cup')).toBe('1 1/2 cup');
    expect(formatQty(0.25, 'tsp')).toBe('1/4 tsp');
    expect(formatQty(203, 'g')).toBe('205 g');
    expect(formatQty(null, 'to taste')).toBe('to taste');
  });
});

describe('unit conversion to grams', () => {
  it('uses the food record weights', () => {
    expect(toGrams(1, 'tbsp', FOODS['olive oil']).grams).toBeCloseTo(218 / 16);
    expect(toGrams(2, 'cloves', FOODS['garlic']).grams).toBe(6);
    expect(toGrams(1, 'cup', FOODS['spinach']).grams).toBe(30);
    expect(toGrams(1, 'kg', FOODS['potato']).grams).toBe(1000);
    expect(toGrams(2, 'large', FOODS['egg']).grams).toBeCloseTo(130);
    expect(toGrams(1, 'tsp', FOODS['salt']).grams).toBe(6);
  });

  it('refuses to guess a cup of an unknown solid', () => {
    const r = toGrams(1, 'cup', null, 'zorblax');
    expect(r.grams).toBeNull();
  });

  it('marks assumed weights as approximate', () => {
    expect(toGrams(1, 'pinch', FOODS['salt']).approx).toBe(true);
  });
});

describe('ingredient resolution', () => {
  it.each([
    ['Boneless chicken breast, cut into strips', 'chicken breast'],
    ['extra-virgin olive oil', 'olive oil'],
    ['peanut butter', 'peanut butter'],
    ['red bell pepper', 'bell pepper'],
    ['freshly ground black pepper', 'black pepper'],
    ['coconut milk', 'coconut milk'],
    ['water chestnuts', 'water chestnuts'],
    ['cooked chickpeas', 'cooked chickpeas'],
    ['Paneer (cottage cheese)', 'paneer'],
    ['atta', 'whole wheat flour'],
  ])('%s -> %s', (name, canonical) => {
    expect(resolveFood(name).canonical).toBe(canonical);
  });

  it('unknown stays unknown', () => {
    expect(resolveFood('zorblax').food).toBeNull();
  });

  it('pulls a quantity out of the name when the model put it there', () => {
    const n = normaliseIngredient({ name: '2 cloves garlic' });
    expect(n.amount).toBe(2);
    expect(n.name).toBe('Garlic');
    expect(n.grams).toBe(6);
  });

  it('accepts string amounts like "1/2"', () => {
    const n = normaliseIngredient({ name: 'olive oil', amount: '1/2', unit: 'tbsp' });
    expect(n.amount).toBe(0.5);
  });
});

describe('nutrition calculator', () => {
  it('calculates from grams, not from the model', () => {
    const list = normaliseIngredients([
      { name: 'chicken breast', amount: 100, unit: 'g' },
      { name: 'olive oil', amount: 10, unit: 'g' },
    ]);
    const meta = calculateNutrition(list, 1, { calories: 50 });
    expect(meta.method).toBe('calculated');
    expect(meta.perServing!.calories).toBe(Math.round(120 + 88.4));
    expect(meta.perServing!.protein).toBeCloseTo(22.5, 1);
    expect(meta.modelEstimate).toEqual({ calories: 50 });
  });

  it('divides by servings and scales', () => {
    const list = normaliseIngredients([{ name: 'cooked white rice', amount: 400, unit: 'g' }]);
    expect(calculateNutrition(list, 2).perServing!.calories).toBe(260);
    const doubled = scaleIngredients(list, 2);
    expect(calculateNutrition(doubled, 4).perServing!.calories).toBe(260);
  });

  it('is "unavailable" when most of the weight is unknown', () => {
    const list = normaliseIngredients([
      { name: 'zorblax', amount: 300, unit: 'g' },
      { name: 'spinach', amount: 100, unit: 'g' },
    ]);
    const meta = calculateNutrition(list, 2);
    expect(meta.method).toBe('unavailable');
    expect(meta.perServing).toBeNull();
    expect(meta.missing.map((m) => m.ingredient)).toContain('Zorblax');
  });

  it('is "estimated" when salt has no amount (sodium unknown)', () => {
    const list = normaliseIngredients([
      { name: 'potato', amount: 300, unit: 'g' },
      { name: 'salt', amount: null, unit: 'to taste' },
    ]);
    expect(calculateNutrition(list, 2).method).toBe('estimated');
  });

  it('health targets use calculated numbers', () => {
    const plan = deriveHealthTargets({ dish: 'low calorie pasta', goals: [] });
    expect(plan.labels).toContain('Low calorie');
    const problems = checkHealthTargets(
      { ingredients: [{ name: 'pasta' }], steps: [] },
      { calories: 620, protein: 20, carbohydrates: 80, fat: 10, fiber: 6, sugar: 5, sodium: 300 },
      plan,
    );
    expect(problems.join(' ')).toMatch(/Calories is 620 kcal/);
  });
});

describe('cooking state changes the food', () => {
  it.each([
    ['ground roasted chickpea', 'roasted chickpeas'],
    ['roasted chana', 'roasted chickpeas'],
    ['1 cup dried chickpeas, soaked overnight', 'dried chickpeas'],
    ['chickpea', 'cooked chickpeas'],
  ])('%s -> %s', (name, food) => {
    expect(resolveFood(name).food?.name).toBe(food);
  });
});
