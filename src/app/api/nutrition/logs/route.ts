import { route, readJson } from '@/lib/http';
import { NutritionLogSchema } from '@/modules/recipes/recipe.schema';
import { addLog, listLog } from '@/modules/users/library.service';

export const GET = route('read', async ({ user, store }) => listLog(store, user.id));

export const POST = route('write', async ({ req, user, store }) => {
  const body = await readJson(req, NutritionLogSchema);
  return addLog(store, user.id, body);
});
