import { route } from '@/lib/http';
import { unsave } from '@/modules/users/library.service';

export const DELETE = route<{ recipeId: string }>('write', async ({ params, user, store }) => unsave(store, user.id, params.recipeId));
