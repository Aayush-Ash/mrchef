import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JsonStore } from '@/lib/db/json-store';
import { AppError, ProviderError } from '@/lib/errors';
import { RecipeOrchestrator } from '@/modules/ai/orchestrator';
import { demoRecipe, MockProvider } from '@/modules/ai/providers/mock';
import { setProvidersForTesting } from '@/modules/ai/router';
import { getRecipe } from '@/modules/recipes/recipe.repository';
import { updateProfile } from '@/modules/users/profile.service';

const freshStore = () => new JsonStore(mkdtempSync(path.join(tmpdir(), 'lm-test-')));

const withIngredient = (name: string, amount = 2, unit = 'tbsp') => {
  const r = demoRecipe('Spinach chickpea skillet');
  r.ingredients = [...r.ingredients.filter((i) => i.name !== 'olive oil'), { name, amount, unit, prep: '', group: 'Pantry' }];
  return r;
};

let store: JsonStore;
beforeEach(() => {
  store = freshStore();
});
afterEach(() => setProvidersForTesting(null));

describe('RecipeOrchestrator', () => {
  it('generates, verifies, calculates nutrition itself and saves', async () => {
    const claimed = { ...demoRecipe('Chickpea skillet'), calories: 99 };
    const ai = new MockProvider([claimed]);
    setProvidersForTesting({ primary: ai, fallback: null });
    const view = await new RecipeOrchestrator(store, 'g_a').generate({ dish: 'Chickpea skillet' });
    expect(view.generation).toMatchObject({ provider: 'mock', attempts: 1 });
    expect(view.nutrition_meta.method).not.toBe('unavailable');
    expect(view.calories).not.toBe(99);
    expect(view.nutrition_meta.modelEstimate?.calories).toBe(99);
    expect(view.safety.crossContactWarning).toBeTruthy();
    expect(await getRecipe(store, view.id, 'g_a')).not.toBeNull();
  });

  it('regenerates once when an allergen slips in, with the reason as feedback', async () => {
    const ai = new MockProvider([withIngredient('ghee'), withIngredient('olive oil')]);
    setProvidersForTesting({ primary: ai, fallback: null });
    const view = await new RecipeOrchestrator(store, 'g_a').generate({ dish: 'Spinach chickpea skillet', allergies: ['Dairy'] });
    expect(ai.calls).toHaveLength(2);
    expect(ai.calls[1].prompt).toMatch(/ALLERGY\/DIET CONFLICTS/);
    expect(ai.calls[1].prompt).toMatch(/Ghee/);
    expect(view.generation.attempts).toBe(2);
    expect(view.ingredients.some((i) => /ghee/i.test(i.name))).toBe(false);
  });

  it('rejects with 422 after the bounded number of attempts, never returning the unsafe recipe', async () => {
    const ai = new MockProvider([withIngredient('ghee'), withIngredient('butter'), withIngredient('paneer')]);
    setProvidersForTesting({ primary: ai, fallback: null });
    const run = new RecipeOrchestrator(store, 'g_a', 2).generate({ dish: 'Spinach chickpea skillet', allergies: ['Dairy'] });
    await expect(run).rejects.toMatchObject({ status: 422 });
    expect(ai.calls).toHaveLength(2);
    expect(await store.list('recipes', { user_id: 'g_a' })).toHaveLength(0);
  });

  it('saved profile allergies apply even when the request has none', async () => {
    await updateProfile(store, 'g_b', { allergies: ['Peanut'] });
    const ai = new MockProvider([withIngredient('peanuts', 30, 'g'), withIngredient('olive oil')]);
    setProvidersForTesting({ primary: ai, fallback: null });
    const view = await new RecipeOrchestrator(store, 'g_b').generate({ dish: 'Spinach chickpea skillet', allergies: [] });
    expect(ai.calls).toHaveLength(2);
    expect(view.safety.userAllergies).toContain('Peanut');
  });

  it('a schema failure is fed back and retried', async () => {
    const ai = new MockProvider([{ dish_name: 'X', ingredients: [], steps: [] }, demoRecipe('Chickpea skillet')]);
    setProvidersForTesting({ primary: ai, fallback: null });
    const view = await new RecipeOrchestrator(store, 'g_a').generate({ dish: 'Chickpea skillet' });
    expect(ai.calls[1].prompt).toMatch(/did not match the schema/);
    expect(view.generation.attempts).toBe(2);
  });

  it('drops substitutes that contain the allergy', async () => {
    const r = demoRecipe('Chickpea skillet');
    r.substitutions = [
      { ingredient: 'spinach', substitute: '100 g paneer', note: '' },
      { ingredient: 'spinach', substitute: '150 g kale', note: '' },
    ];
    setProvidersForTesting({ primary: new MockProvider([r]), fallback: null });
    const view = await new RecipeOrchestrator(store, 'g_a').generate({ dish: 'Chickpea skillet', allergies: ['Dairy'] });
    expect(view.details.substitutions.map((s) => s.substitute)).toEqual(['150 g kale']);
  });
});

describe('provider router', () => {
  it('uses the configured fallback only when the primary fails to answer', async () => {
    const primary = new MockProvider([new ProviderError('gemini', 'quota', 429, true)]);
    const fallback = new MockProvider([demoRecipe('Chickpea skillet')]);
    setProvidersForTesting({ primary, fallback });
    const view = await new RecipeOrchestrator(store, 'g_a').generate({ dish: 'Chickpea skillet' });
    expect(fallback.calls).toHaveLength(1);
    expect(view.generation.provider).toBe('mock');
    const usage = await store.list('generation_usage', { user_id: 'g_a' });
    expect(usage.some((u) => u.used_fallback === true)).toBe(true);
  });

  it('does not use the fallback to get around failed checks', async () => {
    const primary = new MockProvider([withIngredient('ghee'), withIngredient('ghee')]);
    const fallback = new MockProvider([demoRecipe('x')]);
    setProvidersForTesting({ primary, fallback });
    await expect(new RecipeOrchestrator(store, 'g_a', 2).generate({ dish: 'Skillet', allergies: ['Dairy'] })).rejects.toBeInstanceOf(AppError);
    expect(fallback.calls).toHaveLength(0);
  });

  it('without a fallback, a provider outage is an error', async () => {
    setProvidersForTesting({ primary: new MockProvider([new ProviderError('gemini', 'down', 503, true)]), fallback: null });
    await expect(new RecipeOrchestrator(store, 'g_a').generate({ dish: 'Skillet' })).rejects.toBeInstanceOf(ProviderError);
  });
});
