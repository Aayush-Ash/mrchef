import { route, readJson } from '@/lib/http';
import { ProfilePatchSchema } from '@/modules/recipes/recipe.schema';
import { getProfile, updateProfile } from '@/modules/users/profile.service';

export const GET = route('read', async ({ user, store }) => ({ ...(await getProfile(store, user.id)), account: user.kind }));

/** PATCH /api/profile: allergies and diet saved here apply to every recipe. */
export const PATCH = route('write', async ({ req, user, store }) => {
  const body = await readJson(req, ProfilePatchSchema);
  return { ...(await updateProfile(store, user.id, body)), account: user.kind };
});
