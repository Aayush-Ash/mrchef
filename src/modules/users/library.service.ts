/** Saved recipes, meal plans, shopping list and the nutrition log. All scoped to the owner. */
import { newId, nowIso, type Row, type Store } from '@/lib/db';
import { notFound } from '@/lib/errors';
import { getRecipe, getRecipes } from '@/modules/recipes/recipe.repository';
import type { NutritionLogEntry, NutritionMethod } from '@/types/nutrition';

// ---- Saved recipes
interface SavedRow extends Row { recipe_id: string }

export async function listSaved(store: Store, userId: string) {
  const rows = await store.list<SavedRow>('saved_recipes', { user_id: userId }, { orderBy: 'created_at', desc: true });
  const recipes = await getRecipes(store, rows.map((r) => r.recipe_id), userId);
  const byId = new Map(recipes.map((r) => [r.id, r]));
  return rows.map((r) => byId.get(r.recipe_id)).filter(Boolean);
}

export async function saveForUser(store: Store, userId: string, recipeId: string) {
  if (!(await getRecipe(store, recipeId, userId))) throw notFound('Recipe not found.');
  const existing = await store.findOne<SavedRow>('saved_recipes', { user_id: userId, recipe_id: recipeId });
  if (!existing) await store.insert<SavedRow>('saved_recipes', { id: newId(), user_id: userId, recipe_id: recipeId, created_at: nowIso() });
  return { recipe_id: recipeId };
}

export async function unsave(store: Store, userId: string, recipeId: string) {
  await store.remove('saved_recipes', { user_id: userId, recipe_id: recipeId });
  return null;
}

// ---- Meal plans
interface PlanRow extends Row { plan_date: string; meal_type: string; recipe_id: string }

export async function listPlans(store: Store, userId: string) {
  const rows = await store.list<PlanRow>('meal_plans', { user_id: userId }, { orderBy: 'plan_date' });
  const recipes = await getRecipes(store, [...new Set(rows.map((r) => r.recipe_id))], userId);
  const byId = new Map(recipes.map((r) => [r.id, r]));
  return rows.map((p) => ({ ...p, recipes: byId.get(p.recipe_id) ?? null }));
}

export async function addPlan(store: Store, userId: string, input: { plan_date: string; meal_type: string; recipe_id: string }) {
  if (!(await getRecipe(store, input.recipe_id, userId))) throw notFound('Recipe not found.');
  return store.insert<PlanRow>('meal_plans', { id: newId(), user_id: userId, created_at: nowIso(), ...input });
}

export async function removePlan(store: Store, userId: string, id: string) {
  if (!(await store.remove('meal_plans', { id, user_id: userId }))) throw notFound('Meal plan not found.');
  return null;
}

// ---- Shopping list
interface ItemRow extends Row { ingredient_name: string; quantity: string; is_checked: boolean }

export const listItems = (store: Store, userId: string) =>
  store.list<ItemRow>('shopping_items', { user_id: userId }, { orderBy: 'created_at', desc: true });

export const addItem = (store: Store, userId: string, input: { ingredient_name: string; quantity?: string }) =>
  store.insert<ItemRow>('shopping_items', { id: newId(), user_id: userId, created_at: nowIso(), ingredient_name: input.ingredient_name, quantity: input.quantity ?? '', is_checked: false });

export async function setItemChecked(store: Store, userId: string, id: string, checked: boolean) {
  const row = await store.update<ItemRow>('shopping_items', id, userId, { is_checked: checked });
  if (!row) throw notFound('Item not found.');
  return row;
}

export async function removeItem(store: Store, userId: string, id: string) {
  if (!(await store.remove('shopping_items', { id, user_id: userId }))) throw notFound('Item not found.');
  return null;
}

// ---- Nutrition log
type LogRow = NutritionLogEntry & Row;

export async function listLog(store: Store, userId: string): Promise<NutritionLogEntry[]> {
  return store.list<LogRow>('nutrition_logs', { user_id: userId }, { orderBy: 'logged_at', desc: true, limit: 200 });
}

export async function addLog(
  store: Store,
  userId: string,
  input: { dish_name: string; calories?: number | null; protein?: number | null; fats?: number | null; fiber?: number | null; sugar?: number | null; method: NutritionMethod; source: 'scan' | 'recipe' | 'manual'; recipe_id?: string | null },
): Promise<NutritionLogEntry> {
  const now = nowIso();
  return store.insert<LogRow>('nutrition_logs', {
    id: newId(),
    user_id: userId,
    created_at: now,
    logged_at: now,
    dish_name: input.dish_name,
    calories: input.calories ?? null,
    protein: input.protein ?? null,
    fats: input.fats ?? null,
    fiber: input.fiber ?? null,
    sugar: input.sugar ?? null,
    method: input.method,
    source: input.source,
    recipe_id: input.recipe_id ?? null,
  });
}

export async function removeLog(store: Store, userId: string, id: string) {
  if (!(await store.remove('nutrition_logs', { id, user_id: userId }))) throw notFound('Entry not found.');
  return null;
}
