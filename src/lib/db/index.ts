import 'server-only';
import { env } from '@/lib/env';
import { serviceClient, userClient } from '@/lib/supabase';
import type { SessionUser } from '@/types/user';
import { JsonStore } from './json-store';
import { SupabaseStore } from './supabase-store';
import type { Store } from './types';

let testStore: Store | null = null;
export const setStoreForTesting = (s: Store | null) => {
  testStore = s;
};

/**
 * The store for a request. With Supabase and a signed-in Supabase user, the
 * client carries the user's token so RLS applies; guests use the service
 * client with user_id filters.
 */
export function getStore(user?: SessionUser & { accessToken?: string }): Store {
  if (testStore) return testStore;
  if (env.dataStore === 'supabase') {
    if (user?.kind === 'supabase' && user.accessToken) return new SupabaseStore(userClient(user.accessToken));
    return new SupabaseStore(serviceClient());
  }
  return new JsonStore(env.dataDir);
}

export * from './types';
