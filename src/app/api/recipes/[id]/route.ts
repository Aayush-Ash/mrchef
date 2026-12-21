import { route, readJson } from '@/lib/http';
import { RecipePatchSchema } from '@/modules/recipes/recipe.schema';
import { getOwnedRecipe, patchRecipe, removeRecipe } from '@/modules/recipes/recipe.service';

type P = { id: string };

export const GET = route<P>('read', async ({ params, user, store }) => getOwnedRecipe(store, params.id, user.id));

/** PATCH: rename, or change servings (amounts are scaled and nutrition recalculated). */
export const PATCH = route<P>('write', async ({ req, params, user, store }) => {
  const body = await readJson(req, RecipePatchSchema);
  return patchRecipe(store, params.id, user.id, body);
});

export const DELETE = route<P>('write', async ({ params, user, store }) => {
  await removeRecipe(store, params.id, user.id);
  return null;
});
