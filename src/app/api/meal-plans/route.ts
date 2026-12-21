import { route, readJson } from '@/lib/http';
import { MealPlanSchema } from '@/modules/recipes/recipe.schema';
import { addPlan, listPlans } from '@/modules/users/library.service';

export const GET = route('read', async ({ user, store }) => listPlans(store, user.id));

export const POST = route('write', async ({ req, user, store }) => {
  const body = await readJson(req, MealPlanSchema);
  return addPlan(store, user.id, body);
});
