import { describe, expect, it } from 'vitest';
import { assessRecipeSafety, checkAllergen, checkText, resolveAllergies } from '@/modules/allergies/allergen.service';
import { normaliseIngredients } from '@/modules/ingredients/ingredient-normaliser';

const status = (text: string, allergy: string) => checkAllergen(text, resolveAllergies([allergy])[0]).status;

describe('allergen rules: hidden names and derivatives are caught', () => {
  it.each([
    ['Ghee', 'Dairy'], ['GHEE', 'Dairy'], ['paneer cubes', 'Dairy'], ['whey protein', 'Dairy'], ['sodium caseinate', 'Dairy'],
    ['dahi', 'Dairy'], ['khoya', 'Dairy'], ['butter', 'Dairy'], ['malai', 'Dairy'],
    ['mayonnaise', 'Egg'], ['eggs', 'Egg'], ['aioli', 'Egg'],
    ['atta', 'Gluten'], ['maida', 'Gluten'], ['sooji', 'Gluten'], ['soy sauce', 'Gluten'], ['seitan', 'Gluten'], ['panko', 'Gluten'],
    ['kaju', 'Tree Nut'], ['cashews', 'Tree Nut'], ['almond flour', 'Tree Nut'], ['marzipan', 'Tree Nut'],
    ['groundnut oil', 'Peanut'], ['satay sauce', 'Peanut'],
    ['til seeds', 'Sesame'], ['tahini', 'Sesame'], ['hummus', 'Sesame'],
    ['fish sauce', 'Fish'], ['anchovies', 'Fish'],
    ['prawns', 'Shellfish'], ['oyster sauce', 'Shellfish'],
    ['tofu', 'Soy'], ['edamame', 'Soy'], ['miso paste', 'Soy'],
    ['bell pepper', 'Nightshades'], ['potato', 'Nightshades'], ['red pepper flakes', 'Nightshades'], ['paprika', 'Nightshades'],
    ['shallots', 'Onion'], ['spring onion', 'Onion'], ['garlic powder', 'Garlic'], ['cornstarch', 'Corn'], ['polenta', 'Corn'],
    ['white wine', 'Sulfites'], ['sucralose', 'Artificial Sweeteners'], ['dijon mustard', 'Mustard'], ['shiitake', 'Mushroom'],
  ])('"%s" contains %s', (text, allergy) => {
    expect(status(text, allergy)).toBe('contains');
  });
});

describe('allergen rules: false friends are not flagged as containing', () => {
  it.each([
    ['coconut milk', 'Dairy'], ['almond milk', 'Dairy'], ['cocoa butter', 'Dairy'], ['peanut butter', 'Dairy'], ['cream of tartar', 'Dairy'],
    ['butternut squash', 'Dairy'], ['eggplant', 'Egg'], ['nutmeg', 'Tree Nut'], ['water chestnuts', 'Tree Nut'], ['butternut squash', 'Tree Nut'],
    ['black pepper', 'Nightshades'], ['sweet potato', 'Nightshades'], ['peppercorns', 'Corn'], ['oyster mushrooms', 'Shellfish'],
    ['almond flour', 'Gluten'], ['rice flour', 'Gluten'], ['chickpea flour', 'Gluten'], ['lentils', 'Sesame'], ['tilapia', 'Sesame'],
  ])('"%s" is not a %s conflict', (text, allergy) => {
    expect(status(text, allergy)).not.toBe('contains');
  });

  it('plain foods with no link are clear', () => {
    expect(status('black pepper', 'Nightshades')).toBe('clear');
    expect(status('spinach', 'Dairy')).toBe('clear');
    expect(status('eggplant', 'Egg')).toBe('clear');
  });
});

describe('ambiguous, packaged or unknown items are never shown as safe', () => {
  it.each([
    ['tamari', 'Gluten'], ['gluten-free pasta', 'Gluten'], ['rolled oats', 'Gluten'], ['hing', 'Gluten'], ['asafoetida', 'Gluten'], ['buckwheat', 'Gluten'],
    ['worcestershire sauce', 'Fish'], ['vegetable stock', 'Celery'], ['dark chocolate', 'Dairy'], ['dark chocolate', 'Peanut'], ['pesto', 'Tree Nut'],
    ['vegan butter', 'Dairy'], ['coconut milk', 'Tree Nut'], ['curry powder', 'Mustard'], ['baking powder', 'Corn'], ['stevia', 'Artificial Sweeteners'],
    ['thai red curry paste', 'Shellfish'],
  ])('"%s" needs a label check for %s', (text, allergy) => {
    expect(status(text, allergy)).toBe('label_check');
  });

  it('an unknown ingredient is unverified, an unknown packaged one needs a label check', () => {
    expect(status('zorblax', 'Dairy')).toBe('unverified');
    expect(status('zorblax sauce', 'Dairy')).toBe('label_check');
  });

  it('custom allergies (no rule) still work', () => {
    expect(status('kiwi fruit', 'kiwi')).toBe('contains');
    expect(status('kiwis', 'kiwi')).toBe('contains');
    expect(status('apple', 'kiwi')).toBe('clear');
    expect(status('mystery mix', 'kiwi')).toBe('label_check');
  });
});

describe('recipe-level assessment', () => {
  const ing = (names: string[]) => normaliseIngredients(names.map((name) => ({ name, amount: 100, unit: 'g' })));

  it("ignores the model's empty allergen list and finds ghee", () => {
    const r = assessRecipeSafety({ ingredients: ing(['basmati rice', 'ghee', 'cumin seeds']), allergies: ['Dairy'], diet: null, modelAllergens: [] });
    expect(r.verdict).toBe('conflict');
    expect(r.conflicts.join(' ')).toMatch(/Ghee/);
    expect(r.detected).toContain('Dairy');
  });

  it('a model-flagged allergen we cannot find becomes a warning, never a silent pass', () => {
    const r = assessRecipeSafety({ ingredients: ing(['spinach', 'cooked chickpeas']), allergies: ['Dairy'], diet: null, modelAllergens: ['Dairy'] });
    expect(r.verdict).toBe('ok');
    expect(r.labelChecks.join(' ')).toMatch(/dairy/i);
  });

  it('always includes a cross-contact warning naming the allergies', () => {
    const r = assessRecipeSafety({ ingredients: ing(['spinach']), allergies: ['Peanut', 'Sesame'], diet: null });
    expect(r.crossContactWarning).toMatch(/cross-contact/i);
    expect(r.crossContactWarning).toMatch(/peanut, sesame/);
  });

  it('diet rules: vegetarian, vegan, jain, dairy-free', () => {
    expect(checkText('chicken stock', [], 'Vegetarian').status).toBe('contains');
    expect(checkText('cooked chickpeas', [], 'Vegetarian').status).toBe('clear');
    expect(checkText('honey', [], 'Vegan').status).toBe('contains');
    expect(checkText('coconut milk', [], 'Vegan').status).not.toBe('contains');
    expect(checkText('onion', [], 'Jain').status).toBe('contains');
    expect(checkText('potato', [], 'Jain').status).toBe('contains');
    expect(checkText('eggplant', [], 'Jain').status).toBe('clear');
    expect(checkText('paneer', [], 'Dairy Free').status).toBe('contains');
    expect(checkText('pork belly', [], 'Halal').status).toBe('contains');
  });

  it('kosher does not mix meat and dairy', () => {
    const r = assessRecipeSafety({ ingredients: ing(['chicken breast', 'butter']), allergies: [], diet: 'Kosher' });
    expect(r.verdict).toBe('conflict');
  });
});

describe('a line that names what it replaces is judged on what it is', () => {
  const peanut = resolveAllergies(['Peanut'])[0];
  it.each([
    'Ground roasted chickpeas (instead of peanuts)',
    'roasted chana, in place of peanuts',
    'Sunflower seed butter, as a substitute for peanut butter',
  ])('%s is not "contains peanut"', (line) => {
    expect(checkAllergen(line, peanut).status).not.toBe('contains');
  });
  it('a real peanut next to the phrase is still caught', () => {
    expect(checkAllergen('Crushed peanuts (instead of cashews)', peanut).status).toBe('contains');
  });
});
