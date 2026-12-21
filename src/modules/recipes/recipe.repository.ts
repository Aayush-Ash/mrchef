/** Recipe persistence. Every read and write is scoped to the owner. */
import { newId, nowIso, type Row, type Store } from '@/lib/db';
import type { RecipeListItem, RecipeView } from '@/types/recipe';

interface RecipeRow extends Row {
  updated_at: string;
  dish_name: string;
  calories: number | null;
  nutrition_method: string;
  source_provider: string;
  data: RecipeView;
}

const toRow = (v: RecipeView): RecipeRow => ({
  id: v.id,
  user_id: v.user_id,
  created_at: v.created_at,
  updated_at: v.updated_at,
  dish_name: v.dish_name,
  calories: v.calories,
  nutrition_method: v.nutrition_meta.method,
  source_provider: v.generation.provider,
  data: v,
});

const ingredientRows = (v: RecipeView) =>
  v.ingredients.map((i, position) => ({
    id: newId(),
    user_id: v.user_id,
    recipe_id: v.id,
    created_at: v.updated_at,
    position,
    name: i.name,
    amount: i.amount,
    unit: i.unit,
    grams: i.grams,
    canonical_food: i.matchedFood,
    match_confidence: i.matchConfidence,
  }));

export async function saveRecipe(store: Store, view: RecipeView): Promise<RecipeView> {
  await store.insert<RecipeRow>('recipes', toRow(view));
  await store.insertMany('recipe_ingredients', ingredientRows(view));
  return view;
}

export async function getRecipe(store: Store, id: string, userId: string): Promise<RecipeView | null> {
  const row = await store.getOwned<RecipeRow>('recipes', id, userId);
  return row ? { ...row.data, id: row.id, user_id: row.user_id } : null;
}

export async function getRecipes(store: Store, ids: string[], userId: string): Promise<RecipeView[]> {
  const rows = await store.listByIds<RecipeRow>('recipes', ids, userId);
  return rows.map((r) => ({ ...r.data, id: r.id, user_id: r.user_id }));
}

export const toListItem = (v: RecipeView): RecipeListItem => ({
  id: v.id,
  dish_name: v.dish_name,
  category: v.category,
  cuisine: v.cuisine,
  description: v.description,
  image_url: v.image_url,
  calories: v.calories,
  protein: v.protein,
  fats: v.fats,
  fiber: v.fiber,
  created_at: v.created_at,
  nutrition_method: v.nutrition_meta.method,
});

export async function listRecipes(store: Store, userId: string, limit = 40): Promise<RecipeListItem[]> {
  const rows = await store.list<RecipeRow>('recipes', { user_id: userId }, { orderBy: 'created_at', desc: true, limit });
  return rows.map((r) => toListItem({ ...r.data, id: r.id }));
}

export async function replaceRecipe(store: Store, view: RecipeView): Promise<RecipeView | null> {
  const next = { ...view, updated_at: nowIso() };
  const row = await store.update<RecipeRow>('recipes', view.id, view.user_id, toRow(next));
  if (!row) return null;
  await store.remove('recipe_ingredients', { user_id: view.user_id, recipe_id: view.id });
  await store.insertMany('recipe_ingredients', ingredientRows(next));
  return next;
}

export async function deleteRecipe(store: Store, id: string, userId: string): Promise<boolean> {
  const n = await store.remove('recipes', { id, user_id: userId });
  if (!n) return false;
  await store.remove('recipe_ingredients', { user_id: userId, recipe_id: id });
  await store.remove('saved_recipes', { user_id: userId, recipe_id: id });
  await store.remove('meal_plans', { user_id: userId, recipe_id: id });
  return true;
}
