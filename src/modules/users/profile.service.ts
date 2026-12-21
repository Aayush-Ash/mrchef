/**
 * The user's saved profile. Its allergies and diet are hard constraints: they
 * are merged into every recipe request and can't be switched off per request.
 */
import { newId, nowIso, type Row, type Store } from '@/lib/db';
import type { RecipeRequest, MergedRecipeRequest } from '@/types/recipe';
import type { UserProfile } from '@/types/user';

type ProfileRow = UserProfile & Row;

const empty = (userId: string): UserProfile => ({
  user_id: userId,
  display_name: null,
  allergies: [],
  allergy_severity: 'moderate',
  diet: null,
  goals: [],
  dislikes: [],
  household_size: 2,
  updated_at: nowIso(),
});

const strip = ({ id: _id, created_at: _c, ...rest }: ProfileRow): UserProfile => {
  void _id;
  void _c;
  return rest;
};

export async function getProfile(store: Store, userId: string): Promise<UserProfile> {
  const row = await store.findOne<ProfileRow>('user_profiles', { user_id: userId });
  return row ? strip(row) : empty(userId);
}

const cleanList = (list: string[] | undefined) =>
  list === undefined ? undefined : [...new Set(list.map((s) => s.trim()).filter((s) => s && !/^none$/i.test(s)))];

export async function updateProfile(store: Store, userId: string, patch: Partial<Omit<UserProfile, 'user_id' | 'updated_at'>>): Promise<UserProfile> {
  const changes = {
    ...patch,
    allergies: cleanList(patch.allergies),
    goals: cleanList(patch.goals),
    dislikes: cleanList(patch.dislikes),
    diet: patch.diet === undefined ? undefined : patch.diet && !/^no preference$/i.test(patch.diet) ? patch.diet : null,
  };
  const defined = Object.fromEntries(Object.entries(changes).filter(([, v]) => v !== undefined));
  const existing = await store.findOne<ProfileRow>('user_profiles', { user_id: userId });
  let saved: ProfileRow;
  if (existing) {
    saved = (await store.update<ProfileRow>('user_profiles', existing.id, userId, { ...defined, updated_at: nowIso() }))!;
  } else {
    saved = await store.insert<ProfileRow>('user_profiles', { ...empty(userId), ...defined, id: newId(), created_at: nowIso(), updated_at: nowIso() });
  }
  if (changes.allergies) {
    // Normalised copy for reporting and RLS-scoped queries (brief's user_allergies table).
    await store.remove('user_allergies', { user_id: userId });
    await store.insertMany(
      'user_allergies',
      changes.allergies.map((a) => ({ id: newId(), user_id: userId, allergy: a, severity: saved.allergy_severity, created_at: nowIso() })),
    );
  }
  return strip(saved);
}

/** Step 3: request + saved hard constraints. Profile allergies always apply; the request can only add more. */
export function mergeConstraints(req: RecipeRequest, profile: UserProfile): MergedRecipeRequest {
  const requestAllergies = (req.allergies ?? []).filter((a) => a && !/^none$/i.test(a));
  const allergies = [...new Set([...profile.allergies, ...requestAllergies].map((a) => a.trim()).filter(Boolean))];
  const reqDiet = req.dietaryPreferences && !/^no preference$/i.test(req.dietaryPreferences) ? req.dietaryPreferences : null;
  return {
    ...req,
    allergies,
    profileAllergies: profile.allergies,
    goals: [...new Set([...(req.goals ?? []), ...(req.goals?.length ? [] : profile.goals)])],
    diet: reqDiet ?? profile.diet,
    dislikes: profile.dislikes,
    servings: req.servings ?? 2,
  };
}
