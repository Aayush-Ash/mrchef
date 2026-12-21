import { route, readJson } from '@/lib/http';
import { ScanRequestSchema } from '@/modules/recipes/recipe.schema';
import { scanMeal } from '@/modules/nutrition/scan.service';

export const maxDuration = 90;

/** POST /api/scan: photo (base64) or dish name -> dish, ingredients, calculated nutrition, allergy check. */
export const POST = route('scan', async ({ req, user, store }) => {
  const body = await readJson(req, ScanRequestSchema, 12_500_000);
  return scanMeal(store, user.id, body);
});
