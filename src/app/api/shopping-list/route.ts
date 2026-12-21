import { route, readJson } from '@/lib/http';
import { ShoppingItemSchema } from '@/modules/recipes/recipe.schema';
import { addItem, listItems } from '@/modules/users/library.service';

export const GET = route('read', async ({ user, store }) => listItems(store, user.id));

export const POST = route('write', async ({ req, user, store }) => {
  const body = await readJson(req, ShoppingItemSchema);
  return addItem(store, user.id, body);
});
