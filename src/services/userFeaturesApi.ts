import { apiFetch } from '@/lib/api-client';

export const getHistory = () => apiFetch('/api/recipes');

export const getSavedRecipes = () => apiFetch('/api/saved');
export const saveRecipe = (recipe_id: string) => apiFetch('/api/saved', { method: 'POST', body: { recipe_id } });
export const removeSavedRecipe = (recipe_id: string) => apiFetch(`/api/saved/${encodeURIComponent(recipe_id)}`, { method: 'DELETE' });

export const getMealPlans = () => apiFetch('/api/meal-plans');
export const addMealPlan = (plan_date: string, meal_type: string, recipe_id: string) =>
  apiFetch('/api/meal-plans', { method: 'POST', body: { plan_date, meal_type, recipe_id } });
export const deleteMealPlan = (id: string) => apiFetch(`/api/meal-plans/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const getShoppingList = () => apiFetch('/api/shopping-list');
export const addShoppingListItem = (ingredient_name: string, quantity?: string) =>
  apiFetch('/api/shopping-list', { method: 'POST', body: { ingredient_name, quantity } });
export const toggleShoppingListItem = (id: string, is_checked: boolean) =>
  apiFetch(`/api/shopping-list/${encodeURIComponent(id)}`, { method: 'PATCH', body: { is_checked } });
export const removeShoppingListItem = (id: string) => apiFetch(`/api/shopping-list/${encodeURIComponent(id)}`, { method: 'DELETE' });

export interface LogInput {
  dish_name: string;
  calories?: number | null;
  protein?: number | null;
  fats?: number | null;
  fiber?: number | null;
  sugar?: number | null;
  method?: 'calculated' | 'estimated' | 'unavailable';
  source?: 'scan' | 'recipe' | 'manual';
  recipe_id?: string | null;
}
export const getNutritionLog = () => apiFetch('/api/nutrition/logs');
export const addNutritionLog = (entry: LogInput) => apiFetch('/api/nutrition/logs', { method: 'POST', body: entry });
export const removeNutritionLog = (id: string) => apiFetch(`/api/nutrition/logs/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const getProfile = () => apiFetch('/api/profile');
export const updateProfile = (patch: Record<string, unknown>) => apiFetch('/api/profile', { method: 'PATCH', body: patch });

export const askNutrition = (messages: { role: 'user' | 'assistant'; content: string }[]) =>
  apiFetch('/api/nutrition/chat', { method: 'POST', body: { messages }, timeoutMs: 70000 });

/** Grams from "32g" style strings (or numbers). */
export const grams = (v: unknown) => {
  if (typeof v === 'number') return v;
  const m = String(v ?? '').match(/[\d.]+/);
  return m ? Number.parseFloat(m[0]) : 0;
};
