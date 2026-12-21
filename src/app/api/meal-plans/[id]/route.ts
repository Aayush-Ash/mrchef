import { route } from '@/lib/http';
import { removePlan } from '@/modules/users/library.service';

export const DELETE = route<{ id: string }>('write', async ({ params, user, store }) => removePlan(store, user.id, params.id));
