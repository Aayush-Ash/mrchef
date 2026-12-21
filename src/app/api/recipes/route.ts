import { route } from '@/lib/http';
import { listRecipes } from '@/modules/recipes/recipe.repository';

/** GET /api/recipes: the signed-in user's recipes, newest first. */
export const GET = route('read', async ({ req, user, store }) => {
  const limit = Math.min(100, Math.max(1, Number(req.nextUrl.searchParams.get('limit')) || 40));
  return listRecipes(store, user.id, limit);
});
