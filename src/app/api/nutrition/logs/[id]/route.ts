import { route } from '@/lib/http';
import { removeLog } from '@/modules/users/library.service';

export const DELETE = route<{ id: string }>('write', async ({ params, user, store }) => removeLog(store, user.id, params.id));
