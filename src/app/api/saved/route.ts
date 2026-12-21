import { z } from 'zod';
import { route, readJson } from '@/lib/http';
import { listSaved, saveForUser } from '@/modules/users/library.service';

export const GET = route('read', async ({ user, store }) => listSaved(store, user.id));

export const POST = route('write', async ({ req, user, store }) => {
  const { recipe_id } = await readJson(req, z.object({ recipe_id: z.string().min(1).max(80) }));
  return saveForUser(store, user.id, recipe_id);
});
