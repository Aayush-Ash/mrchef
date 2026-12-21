import { z } from 'zod';
import { route, readJson } from '@/lib/http';
import { removeItem, setItemChecked } from '@/modules/users/library.service';

type P = { id: string };

export const PATCH = route<P>('write', async ({ req, params, user, store }) => {
  const { is_checked } = await readJson(req, z.object({ is_checked: z.boolean() }));
  return setItemChecked(store, user.id, params.id, is_checked);
});

export const DELETE = route<P>('write', async ({ params, user, store }) => removeItem(store, user.id, params.id));
