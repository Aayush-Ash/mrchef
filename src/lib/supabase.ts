/**
 * Supabase clients (server only). The service client bypasses RLS, so every
 * query made with it also filters by user_id. The user client carries the
 * signed-in user's JWT, so Postgres row-level security applies as well.
 */
import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';
import { unavailable } from './errors';

let service: SupabaseClient | null = null;

export const supabaseConfigured = () => Boolean(env.supabaseUrl && env.supabaseServiceKey);

export function serviceClient(): SupabaseClient {
  if (!supabaseConfigured()) {
    throw unavailable('Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel and redeploy.');
  }
  if (!/^https?:\/\//i.test(env.supabaseUrl)) {
    throw unavailable('SUPABASE_URL must start with https:// (check your Vercel Environment Variables).');
  }
  service ??= createClient(env.supabaseUrl, env.supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return service;
}

/** A client that acts as the signed-in user, so RLS policies are enforced by Postgres. */
export function userClient(accessToken: string): SupabaseClient {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    throw unavailable('Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in Vercel and redeploy.');
  }
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

/** Verifies a Supabase access token and returns the user id, or null. */
export async function verifySupabaseToken(token: string): Promise<{ id: string; email: string | null } | null> {
  if (!supabaseConfigured()) return null;
  const { data, error } = await serviceClient().auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}
