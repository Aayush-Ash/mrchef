/**
 * Ingredient data access: the bundled catalogue first, then (only when
 * USDA_API_KEY is set) a USDA FoodData Central search for foods the catalogue
 * doesn't know. Results are cached in memory.
 */
import { createCache } from '@/lib/cache';
import { env } from '@/lib/env';
import type { NutritionFacts } from '@/types/nutrition';
import { FOODS, type FoodRecord } from './food-data';
import { cleanName, resolveFood, type FoodMatch } from './ingredient-normaliser';

export const getFood = (name: string): FoodRecord | null => FOODS[name] ?? null;
export const findFood = (name: string): FoodMatch => resolveFood(name);

export interface ExternalFood {
  name: string;
  per100g: NutritionFacts;
  source: string;
  confidence: number;
}

const usdaCache = createCache<ExternalFood | null>(24 * 60 * 60 * 1000, 2000);

interface FdcNutrient { nutrientNumber?: string; nutrientName?: string; unitName?: string; value?: number }
interface FdcFood { description?: string; foodNutrients?: FdcNutrient[] }

const pick = (list: FdcNutrient[], numbers: string[], names: RegExp): number => {
  const byNumber = list.find((n) => n.nutrientNumber && numbers.includes(n.nutrientNumber));
  const hit = byNumber ?? list.find((n) => n.nutrientName && names.test(n.nutrientName));
  return typeof hit?.value === 'number' ? hit.value : 0;
};

/** Looks a food up in USDA FoodData Central. Returns null when not configured, not found or on error. */
export async function lookupUsda(rawName: string, timeoutMs = 6000): Promise<ExternalFood | null> {
  if (!env.usdaKey) return null;
  const query = cleanName(rawName);
  if (!query) return null;
  const cached = usdaCache.get(query);
  if (cached !== undefined) return cached;

  const url = new URL('https://api.nal.usda.gov/fdc/v1/foods/search');
  url.searchParams.set('query', query);
  url.searchParams.set('dataType', 'Foundation,SR Legacy');
  url.searchParams.set('pageSize', '3');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { 'X-Api-Key': env.usdaKey }, signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as { foods?: FdcFood[] };
    const mainWord = query.split(' ').filter((w) => w.length > 2).pop() ?? query;
    const food = (data.foods ?? []).find((f) => String(f.description ?? '').toLowerCase().includes(mainWord));
    if (!food?.foodNutrients?.length) {
      usdaCache.set(query, null);
      return null;
    }
    const n = food.foodNutrients;
    const result: ExternalFood = {
      name: String(food.description),
      source: 'USDA FoodData Central',
      confidence: 0.7,
      per100g: {
        calories: pick(n, ['208', '957', '958'], /^energy/i),
        protein: pick(n, ['203'], /^protein/i),
        carbohydrates: pick(n, ['205'], /^carbohydrate/i),
        fat: pick(n, ['204'], /^total lipid/i),
        fiber: pick(n, ['291'], /^fiber/i),
        sugar: pick(n, ['269'], /^(sugars|total sugars)/i),
        sodium: pick(n, ['307'], /^sodium/i),
      },
    };
    usdaCache.set(query, result);
    return result;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
