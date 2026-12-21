import { route, readJson } from '@/lib/http';
import { ValidateRequestSchema } from '@/modules/recipes/recipe.schema';
import { validateIngredients } from '@/modules/recipes/recipe.service';

/** POST /api/recipes/validate: allergen + nutrition checks on any ingredient list. No AI. */
export const POST = route('write', async ({ req, user, store }) => {
  const body = await readJson(req, ValidateRequestSchema);
  return validateIngredients(store, user.id, body);
});
